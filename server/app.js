import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import health from './routes/health.js';
import auth from './routes/auth.js';
import staff from './routes/staff.js';
import review from './routes/review.js';
import documents from './routes/documents.js';
import loans from './routes/loans.js';
import payments, { webhook } from './routes/payments.js';
import reports from './routes/reports.js';
import google from './routes/google.js';
import applications from './routes/applications.js';
import { checkOrigin } from './middleware/origin.js';

const app = express();
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../client/dist');

app.set('trust proxy', 1); // Render has one proxy in front of the app
app.disable('x-powered-by');
// Needs the raw body for its signature, and has no browser Origin.
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), webhook);
app.use(express.json({ limit: '100kb' }), cookieParser());
app.use('/api', checkOrigin(process.env.APP_URL));
app.use('/api/health', health);
app.use('/api/auth/google', google);
app.use('/api/auth', auth);
app.use('/api/staff', staff);
app.use('/api/review', review);
app.use('/api/documents', documents);
app.use('/api/loans', loans);
app.use('/api/payments', payments);
app.use('/api/reports', reports);
app.use('/api/applications', applications);
app.get('/api/config', (_req, res) =>
  res.json({
    lending: process.env.LENDING_ENABLED === 'true',
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  }),
);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));
app.use(express.static(dist));
app.use((req, res, next) =>
  req.method === 'GET' ? res.sendFile(path.join(dist, 'index.html')) : next(),
);
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status < 500 ? err.status : 500;
  if (status === 500) console.error('Request failed:', err.message);
  res.status(status).json({ error: 'Something went wrong. Try again.' });
});

export default app;
