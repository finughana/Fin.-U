import bcrypt from 'bcryptjs';
import { pool } from './server/db.js';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

try {
  if (!email || !password || password.length < 12) {
    throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters');
  }
  const hash = await bcrypt.hash(password, 12);
  const result = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role, email_verified_at)
     VALUES ('Super Admin', $1, $2, 'super_admin', now())
     ON CONFLICT DO NOTHING`,
    [email, hash],
  );
  console.log(
    result.rowCount ? 'Super admin created' : 'That email already exists; nothing changed',
  );
} catch (err) {
  console.error('Seed failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
