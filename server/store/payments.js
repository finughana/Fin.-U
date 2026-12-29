import { pool } from '../db.js';
import { transaction } from './users.js';

const rows = async (sql, args, db = pool) => (await db.query(sql, args)).rows;

export const balance = async (userId, applicationId) =>
  (
    await rows(
      `SELECT l.id AS loan_id,
         sum(s.principal + s.interest + s.charges - s.paid) AS total,
         (array_agg(s.principal + s.interest + s.charges - s.paid ORDER BY s.instalment)
           FILTER (WHERE s.paid < s.principal + s.interest + s.charges))[1] AS next
       FROM loans l JOIN applications a ON a.id = l.application_id
       JOIN repayment_schedules s ON s.loan_id = l.id
       WHERE a.user_id = $1 AND a.id = $2 GROUP BY l.id`,
      [userId, applicationId],
    )
  )[0];

export const addPending = (loanId, amount, reference) =>
  pool.query(
    `INSERT INTO transactions (loan_id, kind, amount, reference, status)
     VALUES ($1,'repayment',$2,$3,'pending')`,
    [loanId, amount, reference],
  );

export const find = async (reference) =>
  (
    await rows(
      `SELECT t.*, a.user_id FROM transactions t JOIN loans l ON l.id = t.loan_id
       JOIN applications a ON a.id = l.application_id
       WHERE t.reference = $1 AND t.kind = 'repayment'`,
      [reference],
    )
  )[0];

export const markFailed = (reference) =>
  pool.query(`UPDATE transactions SET status='failed' WHERE reference=$1 AND status='pending'`, [
    reference,
  ]);

// Credits a payment once. A repeat call finds it already successful and does nothing.
export const credit = (reference, userId) =>
  transaction(async (db) => {
    const [tx] = await rows(
      `UPDATE transactions SET status='success'
       WHERE reference=$1 AND status <> 'success' RETURNING loan_id, amount`,
      [reference],
      db,
    );
    if (!tx) return;
    let left = Number(tx.amount);
    const due = await rows(
      `SELECT id, principal + interest + charges - paid AS owing FROM repayment_schedules
       WHERE loan_id=$1 ORDER BY instalment FOR UPDATE`,
      [tx.loan_id],
      db,
    );
    for (const row of due) {
      const part = Math.min(left, Number(row.owing));
      if (part <= 0) continue;
      await db.query('UPDATE repayment_schedules SET paid = paid + $2 WHERE id=$1', [row.id, part]);
      left -= part;
    }
    await db.query(
      `UPDATE loans SET status='closed' WHERE id=$1 AND NOT EXISTS
         (SELECT 1 FROM repayment_schedules
          WHERE loan_id=$1 AND paid < principal + interest + charges)`,
      [tx.loan_id],
    );
    // Money beyond the balance is flagged for a manual refund.
    if (left > 0) {
      await db.query(`INSERT INTO audit_logs (action, entity, entity_id) VALUES ($1,'loan',$2)`, [
        `overpayment:${left}:${reference}`,
        tx.loan_id,
      ]);
    }
    await db.query('INSERT INTO notifications (user_id, message) VALUES ($1,$2)', [
      userId,
      `Payment received: ${reference}`,
    ]);
  });
