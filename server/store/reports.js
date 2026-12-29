import { pool } from '../db.js';

const rows = async (sql, args = []) => (await pool.query(sql, args)).rows;
const count = (table, where) => `(SELECT count(*) FROM ${table} WHERE ${where})::int`;
const byProduct = (code) =>
  `(SELECT count(*) FROM applications a JOIN loan_products p ON p.id = a.product_id
    WHERE p.code = '${code}' AND a.status <> 'draft')::int`;
const overdueRow = `s.due_date < current_date AND s.paid < s.principal + s.interest + s.charges`;

export const totals = async () =>
  (
    await rows(`SELECT
      ${count('users', "role = 'customer'")} AS customers,
      ${byProduct('STU')} AS student_applications,
      ${byProduct('BIZ')} AS business_applications,
      ${count('applications', "status IN ('submitted','under_review','verification_required','assessment')")} AS awaiting_review,
      (SELECT count(DISTINCT application_id) FROM application_status_history
        WHERE status = 'approved')::int AS approved,
      ${count('applications', "status = 'rejected'")} AS rejected,
      ${count('loans', "status <> 'closed'")} AS active_loans,
      (SELECT count(DISTINCT s.loan_id) FROM repayment_schedules s WHERE ${overdueRow})::int
        AS overdue_loans,
      (SELECT COALESCE(sum(amount),0) FROM transactions
        WHERE kind = 'disbursement' AND status = 'success')::bigint AS amount_disbursed,
      (SELECT COALESCE(sum(amount),0) FROM transactions
        WHERE kind = 'repayment' AND status = 'success')::bigint AS amount_repaid,
      (SELECT COALESCE(sum(principal + interest + charges - paid),0)
        FROM repayment_schedules)::bigint AS amount_outstanding`)
  )[0];

export const overdue = (offset) =>
  rows(
    `SELECT l.id, a.reference, u.full_name, u.phone,
       sum(s.principal + s.interest + s.charges - s.paid)::bigint AS overdue_amount,
       count(*)::int AS missed,
       current_date - min(s.due_date) AS days,
       (SELECT max(t.created_at)::date::text FROM transactions t
         WHERE t.loan_id = l.id AND t.kind = 'repayment' AND t.status = 'success') AS last_payment
     FROM repayment_schedules s
     JOIN loans l ON l.id = s.loan_id
     JOIN applications a ON a.id = l.application_id
     JOIN users u ON u.id = a.user_id
     WHERE ${overdueRow}
     GROUP BY l.id, a.reference, u.full_name, u.phone
     ORDER BY days DESC, l.id LIMIT 10 OFFSET $1`,
    [offset],
  );
