import { pool } from '../db.js';
import { transaction } from './users.js';
import { Refused } from './review.js';
import { buildSchedule } from '../services/schedule.js';

const rows = async (sql, args, db = pool) => (await db.query(sql, args)).rows;

export const products = () => rows('SELECT * FROM loan_products ORDER BY code', []);

export const saveProduct = (code, t, userId) =>
  transaction(async (db) => {
    await db.query(
      `UPDATE loan_products SET min_amount=$2, max_amount=$3, interest_bps=$4, fee_bps=$5,
         term_months=$6, interest_method=$7, active=true WHERE code=$1`,
      [code, t.min, t.max, t.rateBps, t.feeBps, t.months, t.method],
    );
    await db.query('INSERT INTO audit_logs (actor_id, action, entity) VALUES ($1,$2,$3)', [
      userId,
      `terms_changed:${code}:${JSON.stringify(t)}`,
      'loan_product',
    ]);
  });

const listSql = `SELECT a.id, a.reference, a.status, u.full_name, g.terms
  FROM applications a JOIN users u ON u.id = a.user_id
  LEFT JOIN agreements g ON g.application_id = a.id`;

export const pending = (offset) =>
  rows(
    `${listSql} WHERE a.status IN ('approved','awaiting_agreement','awaiting_disbursement')
     ORDER BY a.id LIMIT 10 OFFSET $1`,
    [offset],
  );

export const mine = (userId) =>
  rows(`${listSql} WHERE a.user_id = $1 AND g.id IS NOT NULL ORDER BY a.id DESC LIMIT 10`, [
    userId,
  ]);

export const schedule = (userId) =>
  rows(
    `SELECT l.application_id, s.instalment, s.due_date::text, s.paid,
       s.principal + s.interest + s.charges AS due
     FROM repayment_schedules s JOIN loans l ON l.id = s.loan_id
     JOIN applications a ON a.id = l.application_id
     WHERE a.user_id = $1 ORDER BY l.id DESC, s.instalment LIMIT 600`,
    [userId],
  );

async function move(db, id, from, to, userId) {
  const [app] = await rows(
    'UPDATE applications SET status=$3 WHERE id=$1 AND status=$2 RETURNING *',
    [id, from, to],
    db,
  );
  if (!app) throw new Refused('This application is not at that stage');
  await db.query(
    'INSERT INTO application_status_history (application_id, status, changed_by) VALUES ($1,$2,$3)',
    [id, to, userId],
  );
  return app;
}

export const issue = (id, userId) =>
  transaction(async (db) => {
    const app = await move(db, id, 'approved', 'awaiting_agreement', userId);
    const [p] = await rows('SELECT * FROM loan_products WHERE id=$1', [app.product_id], db);
    if (!p.active || !p.interest_method) throw new Refused('Set this product’s loan terms first');
    const [a] = await rows(
      'SELECT recommended_amount FROM assessments WHERE application_id=$1 ORDER BY id DESC LIMIT 1',
      [id],
      db,
    );
    const principal = Number(a.recommended_amount);
    if (principal < Number(p.min_amount) || principal > Number(p.max_amount)) {
      throw new Refused('The approved amount is outside the loan limits');
    }
    const input = {
      principal,
      rateBps: p.interest_bps,
      feeBps: p.fee_bps,
      months: p.term_months,
      method: p.interest_method,
    };
    const plan = buildSchedule(input);
    const total = plan.reduce((sum, r) => sum + r.principal + r.interest + r.charges, 0);
    await db.query('INSERT INTO agreements (application_id, terms) VALUES ($1,$2)', [
      id,
      JSON.stringify({ ...input, total, plan }),
    ]);
  });

export const accept = (id, userId) =>
  transaction(async (db) => {
    const app = await move(db, id, 'awaiting_agreement', 'awaiting_disbursement', userId);
    if (String(app.user_id) !== String(userId)) throw new Refused('Not your agreement');
    await db.query('UPDATE agreements SET accepted_at=now() WHERE application_id=$1', [id]);
  });

export const disburse = (id, reference, userId) =>
  transaction(async (db) => {
    await move(db, id, 'awaiting_disbursement', 'disbursed', userId);
    const [{ terms }] = await rows(
      'SELECT terms FROM agreements WHERE application_id=$1',
      [id],
      db,
    );
    const [used] = await rows('SELECT 1 FROM transactions WHERE reference=$1', [reference], db);
    if (used) throw new Refused('That payment reference was already recorded');
    const [loan] = await rows(
      `INSERT INTO loans (application_id, principal, disbursed_at, disbursement_ref)
       VALUES ($1,$2,now(),$3) RETURNING id`,
      [id, terms.principal, reference],
      db,
    );
    for (const r of terms.plan) {
      await db.query(
        `INSERT INTO repayment_schedules (loan_id, instalment, due_date, principal, interest, charges)
         VALUES ($1,$2,(current_date + make_interval(months => $3))::date,$4,$5,$6)`,
        [loan.id, r.instalment, r.instalment, r.principal, r.interest, r.charges],
      );
    }
    await db.query(
      `INSERT INTO transactions (loan_id, kind, amount, reference, status)
       VALUES ($1,'disbursement',$2,$3,'success')`,
      [loan.id, terms.principal, reference],
    );
    await db.query(
      `INSERT INTO audit_logs (actor_id, action, entity, entity_id)
       VALUES ($1,'disbursed','loan',$2)`,
      [userId, loan.id],
    );
  });
