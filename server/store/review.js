import { pool } from '../db.js';
import { transaction } from './users.js';

// $1 = staff role, $2 = staff id
export const visible = `a.status <> 'draft' AND (
  $1 IN ('admin','super_admin')
  OR ($1 = 'loan_officer' AND a.assigned_to = $2)
  OR ($1 = 'verification_officer' AND a.status IN ('under_review','verification_required')))`;

const base = `FROM applications a
  JOIN users u ON u.id = a.user_id JOIN loan_products p ON p.id = a.product_id`;
const summary = `a.id, a.reference, a.status, a.amount, a.assigned_to, p.code, u.full_name`;

export const queue = async (user, offset) =>
  (
    await pool.query(
      `SELECT ${summary} ${base} WHERE ${visible} ORDER BY a.id DESC LIMIT 10 OFFSET $3`,
      [user.role, user.id, offset],
    )
  ).rows;

export const officers = async () =>
  (
    await pool.query(
      `SELECT id, full_name FROM users WHERE role = 'loan_officer' AND status = 'active'
       ORDER BY full_name LIMIT 100`,
    )
  ).rows;

export async function detail(user, id) {
  const { rows } = await pool.query(
    `SELECT ${summary}, a.user_id, a.purpose, a.financials, u.email, u.phone ${base}
     WHERE ${visible} AND a.id = $3`,
    [user.role, user.id, id],
  );
  const app = rows[0];
  if (!app) return null;
  const table = app.code === 'STU' ? 'student_profiles' : 'business_profiles';
  const get = async (sql, arg = id) => (await pool.query(sql, [arg])).rows;
  return {
    application: app,
    personal: (await get('SELECT * FROM customer_profiles WHERE user_id = $1', app.user_id))[0],
    profile: (await get(`SELECT * FROM ${table} WHERE user_id = $1`, app.user_id))[0],
    verifications: await get(
      'SELECT outcome, notes FROM verifications WHERE application_id = $1 ORDER BY id DESC LIMIT 20',
    ),
    assessments: await get(
      `SELECT score, risk_notes, recommendation, recommended_amount FROM assessments
       WHERE application_id = $1 ORDER BY id DESC LIMIT 20`,
    ),
    history: await get(
      `SELECT status, note, changed_at FROM application_status_history
       WHERE application_id = $1 ORDER BY id DESC LIMIT 50`,
    ),
  };
}

export class Refused extends Error {}

export const act = (user, id, action, input, rule, ip) =>
  transaction(async (db) => {
    const { rows } = await db.query(
      `SELECT a.* FROM applications a WHERE ${visible} AND a.id = $3 FOR UPDATE`,
      [user.role, user.id, id],
    );
    const app = rows[0];
    if (!app || !rule.from.includes(app.status))
      throw new Refused('Not available for this application');
    let status = app.status;

    if (action === 'assign') {
      const officer = await db.query(
        `SELECT 1 FROM users WHERE id = $1 AND role = 'loan_officer' AND status = 'active'`,
        [input.officerId],
      );
      if (!officer.rows.length) throw new Refused('Choose a loan officer');
      await db.query('UPDATE applications SET assigned_to = $2 WHERE id = $1', [
        id,
        input.officerId,
      ]);
      if (status === 'submitted') status = 'under_review';
    } else if (action === 'verify') {
      await db.query(
        'INSERT INTO verifications (application_id, officer_id, outcome, notes) VALUES ($1,$2,$3,$4)',
        [id, user.id, input.outcome, input.note],
      );
      status = {
        passed: 'assessment',
        failed: 'verification_required',
        more_info: 'info_required',
      }[input.outcome];
    } else if (action === 'assess') {
      await db.query(
        `INSERT INTO assessments
           (application_id, officer_id, risk_notes, recommendation, recommended_amount)
         VALUES ($1,$2,$3,$4,$5)`,
        [id, user.id, input.note, input.recommendation, input.amount],
      );
    } else if (action === 'approve') {
      const latest = await db.query(
        `SELECT officer_id, recommendation FROM assessments WHERE application_id = $1
           AND created_at >= (SELECT max(changed_at) FROM application_status_history
             WHERE application_id = $1 AND status = 'assessment')
         ORDER BY id DESC LIMIT 1`,
        [id],
      );
      const found = latest.rows[0];
      if (found?.recommendation !== 'approve')
        throw new Refused('Needs an assessment that recommends approval');
      if (String(found.officer_id) === String(user.id)) {
        throw new Refused('Someone else must approve your assessment');
      }
      status = 'approved';
    } else {
      status = action === 'reject' ? 'rejected' : 'info_required';
    }

    if (status !== app.status) {
      await db.query('UPDATE applications SET status = $2 WHERE id = $1', [id, status]);
      // Only these notes are shown to the applicant.
      const shared = ['info_required', 'rejected'].includes(status) ? input.note : null;
      await db.query(
        `INSERT INTO application_status_history (application_id, status, note, changed_by)
         VALUES ($1,$2,$3,$4)`,
        [id, status, shared, user.id],
      );
      await db.query('INSERT INTO notifications (user_id, message) VALUES ($1,$2)', [
        app.user_id,
        `Application ${app.reference} is now: ${status.replaceAll('_', ' ')}`,
      ]);
    }
    await db.query(
      `INSERT INTO audit_logs (actor_id, action, entity, entity_id, ip)
       VALUES ($1,$2,'application',$3,$4)`,
      [user.id, action, id, ip],
    );
    return { status };
  });
