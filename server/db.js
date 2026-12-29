import pg from 'pg';

const url = process.env.DATABASE_URL;
const local = url && /localhost|127\.0\.0\.1/.test(url);

export const pool = new pg.Pool({
  connectionString: url,
  ssl: local ? false : { rejectUnauthorized: true },
});

pool.on('error', (err) => console.error('Database pool error:', err.message));
