import { pool } from '../db.js';
import { visible } from './review.js';

const rows = async (sql, args) => (await pool.query(sql, args)).rows;
const isOwner = (user) => user.role === 'customer';
const access = (user) => (isOwner(user) ? "$1 = 'customer' AND a.user_id = $2" : visible);

export const findApplication = async (user, id) =>
  (
    await rows(`SELECT a.id, a.status FROM applications a WHERE ${access(user)} AND a.id = $3`, [
      user.role,
      user.id,
      id,
    ])
  )[0];

export const list = (applicationId) =>
  rows('SELECT id, kind, uploaded_at FROM documents WHERE application_id = $1 ORDER BY id', [
    applicationId,
  ]);

export const add = (applicationId, kind, storageId, mime) =>
  pool.query(
    'INSERT INTO documents (application_id, kind, storage_id, mime_type) VALUES ($1,$2,$3,$4)',
    [applicationId, kind, storageId, mime],
  );

export const findFile = async (user, id) =>
  (
    await rows(
      `SELECT d.storage_id, d.mime_type FROM documents d
       JOIN applications a ON a.id = d.application_id WHERE ${access(user)} AND d.id = $3`,
      [user.role, user.id, id],
    )
  )[0];

export const logView = (userId, id, ip) =>
  pool.query(
    `INSERT INTO audit_logs (actor_id, action, entity, entity_id, ip)
     VALUES ($1,'document_viewed','document',$2,$3)`,
    [userId, id, ip],
  );
