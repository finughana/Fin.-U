import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { randomBytes, createHash } from 'node:crypto';
import * as users from '../store/users.js';
import { pool } from '../db.js';
import { sendLink } from '../services/email.js';
import { startSession, endSession, requireUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { limit } from '../middleware/rateLimit.js';

const router = Router();
const sha = (v) => createHash('sha256').update(v).digest('hex');
const dummyHash = bcrypt.hashSync('not-a-real-password', 12);
const sent = { message: 'If the details are eligible, we have sent you an email.' };
const publicUser = (u) => ({ id: u.id, fullName: u.full_name, email: u.email, role: u.role });

async function issue(user, purpose, minutes, db) {
  const token = randomBytes(32).toString('hex');
  await users.saveToken(user.id, purpose, sha(token), minutes, db);
  return token;
}
const deliver = (to, purpose, token) =>
  sendLink(to, purpose, token).catch((err) => console.error('Email failed:', err.message));

router.post(
  '/register',
  limit(),
  validate('fullName', 'email', 'phone', 'password'),
  async (req, res) => {
    const hash = await bcrypt.hash(req.body.password, 12);
    const token = await users.transaction(async (db) => {
      const user = await users.createUser({ ...req.body, hash }, db);
      return user && issue(user, 'verify_email', 1440, db);
    });
    if (token) deliver(req.body.email, 'verify_email', token);
    res.status(202).json(sent);
  },
);

router.post('/resend', limit(5), validate('email'), async (req, res) => {
  const user = await users.findByEmail(req.body.email);
  if (user && !user.email_verified_at) {
    deliver(user.email, 'verify_email', await issue(user, 'verify_email', 1440));
  }
  res.status(202).json(sent);
});

router.post('/forgot', limit(5), validate('email'), async (req, res) => {
  const user = await users.findByEmail(req.body.email);
  if (user?.status === 'active') {
    deliver(user.email, 'reset_password', await issue(user, 'reset_password', 30));
  }
  res.status(202).json(sent);
});

router.post('/verify', limit(), validate('token'), async (req, res) => {
  const done = await users.transaction(async (db) => {
    const row = await users.useToken(sha(req.body.token), 'verify_email', db);
    if (row) await users.markVerified(row.user_id, db);
    return Boolean(row);
  });
  if (!done) return res.status(400).json({ error: 'This link has expired or was already used' });
  res.json({ message: 'Email confirmed. You can now log in.' });
});

router.post('/reset', limit(), validate('token', 'password'), async (req, res) => {
  const hash = await bcrypt.hash(req.body.password, 12);
  const done = await users.transaction(async (db) => {
    const row = await users.useToken(sha(req.body.token), 'reset_password', db);
    if (!row) return false;
    await users.setPassword(row.user_id, hash, db);
    await users.markVerified(row.user_id, db);
    await users.voidTokens(row.user_id, 'reset_password', db);
    return true;
  });
  if (!done) return res.status(400).json({ error: 'This link has expired or was already used' });
  res.json({ message: 'Password changed. You can now log in.' });
});

router.post('/login', limit(), validate('email', 'currentPassword'), async (req, res) => {
  const user = await users.findByEmail(req.body.email);
  const match = await bcrypt.compare(req.body.currentPassword, user?.password_hash ?? dummyHash);
  if (!user || !match || user.status !== 'active') {
    return res.status(401).json({ error: 'Wrong email or password' });
  }
  if (!user.email_verified_at) {
    return res.status(403).json({ error: 'Confirm your email before logging in' });
  }
  startSession(res, user);
  res.json({ user: publicUser(user) });
});

router.post('/logout', (_req, res) => {
  endSession(res);
  res.status(204).end();
});

router.get('/me', requireUser, (req, res) => res.json({ user: publicUser(req.user) }));

router.post(
  '/password',
  limit(),
  requireUser,
  validate('currentPassword', 'password'),
  async (req, res) => {
    if (!(await bcrypt.compare(req.body.currentPassword, req.user.password_hash))) {
      return res.status(400).json({ error: 'Current password is wrong' });
    }
    const user = await users.setPassword(req.user.id, await bcrypt.hash(req.body.password, 12));
    await users.voidTokens(user.id, 'reset_password', pool);
    startSession(res, user);
    res.json({ message: 'Password changed' });
  },
);

export default router;
