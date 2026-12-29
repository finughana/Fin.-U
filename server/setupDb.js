import { readFile } from 'node:fs/promises';
import { pool } from './db.js';

try {
  const sql = await readFile(new URL('../schema.sql', import.meta.url), 'utf8');
  const migration = await readFile(
    new URL('../migrations/001_interest_method.sql', import.meta.url),
    'utf8',
  );
  await pool.query(`BEGIN; ${sql} ${migration} COMMIT;`);
  console.log('Schema applied');
} catch (err) {
  console.error('Schema failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
