import { pool } from '../db.js';

export const pingDatabase = () => pool.query('SELECT 1');
