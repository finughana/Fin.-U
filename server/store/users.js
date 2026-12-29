import { pool } from '../db.js';

const one = async (sql, args, db = pool) => (await db.query(sql, args)).rows[0];

export async function transaction(work) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const result = await work(db);
    await db.query('COMMIT');
    return result;
  } catch (err) {
    await db.query('ROLLBACK');
    throw err;
  } finally {
    db.release();
  }
}

export const findByEmail = (email, db) =>
  one('SELECT * FROM users WHERE LOWER(email) = $1', [email], db);
export const findById = (id, db) => one('SELECT * FROM users WHERE id = $1', [id], db);

export const createUser = (u, db) =>
  one(
    `INSERT INTO users (full_name, email, phone, password_hash) VALUES ($1,$2,$3,$4)
     ON CONFLICT DO NOTHING RETURNING id`,
    [u.fullName, u.email, u.phone, u.hash],
    db,
  );

export const setPassword = (id, hash, db) =>
  one(
    `UPDATE users SET password_hash = $2, password_changed_at = clock_timestamp()
     WHERE id = $1 RETURNING *`,
    [id, hash],
    db,
  );

export const markVerified = (id, db) =>
  one(
    'UPDATE users SET email_verified_at = COALESCE(email_verified_at, now()) WHERE id = $1',
    [id],
    db,
  );

export const saveToken = (userId, purpose, hash, minutes, db = pool) =>
  db.query(
    `INSERT INTO auth_tokens (user_id, purpose, token_hash, expires_at)
     VALUES ($1,$2,$3, now() + make_interval(mins => $4))`,
    [userId, purpose, hash, minutes],
  );

export const useToken = (hash, purpose, db) =>
  one(
    `UPDATE auth_tokens SET used_at = now()
     WHERE token_hash = $1 AND purpose = $2 AND used_at IS NULL AND expires_at > now()
     RETURNING user_id`,
    [hash, purpose],
    db,
  );

export const voidTokens = (userId, purpose, db) =>
  db.query(
    'UPDATE auth_tokens SET used_at = now() WHERE user_id = $1 AND purpose = $2 AND used_at IS NULL',
    [userId, purpose],
  );

export const listUsers = async (limit, offset) =>
  (
    await pool.query(
      `SELECT id, full_name, email, role, status FROM users ORDER BY id LIMIT $1 OFFSET $2`,
      [limit, offset],
    )
  ).rows;

export const setRole = (actorId, id, role, ip) =>
  transaction(async (db) => {
    const user = await one(
      "UPDATE users SET role = $2 WHERE id = $1 AND role <> 'super_admin' RETURNING id, role",
      [id, role],
      db,
    );
    if (user) {
      await db.query(
        `INSERT INTO audit_logs (actor_id, action, entity, entity_id, ip)
         VALUES ($1, $2, 'user', $3, $4)`,
        [actorId, `role_changed:${role}`, id, ip],
      );
    }
    return user;
  });
