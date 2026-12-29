import { pool } from '../db.js';
import { transaction } from './users.js';

const select = `SELECT a.id, a.reference, a.status, a.amount, a.purpose, a.created_at, p.name AS product,
  (SELECT h.note FROM application_status_history h WHERE h.application_id = a.id
     AND h.status = a.status ORDER BY h.id DESC LIMIT 1) AS note
  FROM applications a JOIN loan_products p ON p.id = a.product_id`;

const upsert = (db, table, userId, data) => {
  const cols = Object.keys(data); // column names come from our own field lists, never the request
  return db.query(
    `INSERT INTO ${table} (user_id, ${cols.join()})
     VALUES ($1, ${cols.map((_, i) => `$${i + 2}`).join()})
     ON CONFLICT (user_id) DO UPDATE SET ${cols.map((c) => `${c} = EXCLUDED.${c}`).join()}`,
    [userId, ...Object.values(data)],
  );
};

const addHistory = (db, id, status, userId, note = null) =>
  db.query(
    'INSERT INTO application_status_history (application_id, status, changed_by, note) VALUES ($1,$2,$3,$4)',
    [id, status, userId, note],
  );

export const findProduct = async (code) =>
  (await pool.query('SELECT * FROM loan_products WHERE code = $1', [code])).rows[0];

export const createDraft = (userId, d) =>
  transaction(async (db) => {
    await upsert(db, 'customer_profiles', userId, d.personal);
    await upsert(db, d.table, userId, d.details);
    const { rows } = await db.query(
      `INSERT INTO applications (user_id, product_id, amount, purpose, financials)
       VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [userId, d.productId, d.amount, d.purpose, JSON.stringify(d.financials)],
    );
    await addHistory(db, rows[0].id, 'draft', userId);
    return rows[0].id;
  });

export const listMine = async (userId, offset) =>
  (
    await pool.query(`${select} WHERE a.user_id = $1 ORDER BY a.id DESC LIMIT 10 OFFSET $2`, [
      userId,
      offset,
    ])
  ).rows;

export const changeStatus = (userId, id, from, to, note) =>
  transaction(async (db) => {
    const { rows } = await db.query(
      `UPDATE applications a SET status = $4,
         reference = CASE WHEN $4 = 'submitted' AND a.reference IS NULL THEN
           'FINU-' || p.code || '-' || to_char(now(), 'YYYY') || '-' ||
           lpad(nextval('application_ref_seq')::text, 5, '0')
           ELSE a.reference END
       FROM loan_products p
       WHERE p.id = a.product_id AND a.id = $1 AND a.user_id = $2 AND a.status = ANY($3)
         AND ($4 <> 'submitted' OR EXISTS (SELECT 1 FROM documents d
           WHERE d.application_id = a.id AND d.kind = 'identification'))
       RETURNING a.reference`,
      [id, userId, from, to],
    );
    if (rows[0]) await addHistory(db, id, to, userId, note);
    return rows[0];
  });
