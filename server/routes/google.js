import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import * as users from '../store/users.js';
import { startSession } from '../middleware/auth.js';
import { limit } from '../middleware/rateLimit.js';

const router = Router();
const random = () => randomBytes(32).toString('hex');
const redirectUri = () => `${process.env.APP_URL}/api/auth/google/callback`;
const cookie = () => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/api/auth/google',
});

router.get('/', limit(20), (_req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID) return res.redirect('/login?error=google');
  const state = random();
  res.cookie('oauth_state', state, { ...cookie(), maxAge: 10 * 60 * 1000 });
  const query = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri(),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${query}`);
});

// The ID token comes straight from Google over HTTPS in exchange for our secret,
// so its claims are checked here without a separate signature check.
async function identity(code) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri(),
      grant_type: 'authorization_code',
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Google returned ${res.status}`);
  const { id_token: token } = await res.json();
  const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
  const valid =
    claims.aud === process.env.GOOGLE_CLIENT_ID &&
    ['https://accounts.google.com', 'accounts.google.com'].includes(claims.iss) &&
    claims.exp * 1000 > Date.now() &&
    claims.email_verified === true;
  const email = String(claims.email).toLowerCase();
  // Google only vouches for Gmail and Google Workspace addresses.
  if (!valid || !(email.endsWith('@gmail.com') || claims.hd)) throw new Error('Identity refused');
  return { email, fullName: String(claims.name || email).slice(0, 100) };
}

async function accountFor({ email, fullName }) {
  const unusable = await bcrypt.hash(random(), 12);
  return users.transaction(async (db) => {
    await users.createUser({ fullName, email, phone: null, hash: unusable }, db);
    const user = await users.findByEmail(email, db);
    // Staff sign in with a password only.
    if (user.role !== 'customer' || user.status !== 'active') return null;
    if (user.email_verified_at) return user;
    // Nobody had proved ownership, so any password set earlier is removed.
    await users.voidTokens(user.id, 'verify_email', db);
    await users.markVerified(user.id, db);
    return users.setPassword(user.id, unusable, db);
  });
}

router.get('/callback', limit(20), async (req, res) => {
  const { code, state } = req.query;
  const expected = req.cookies.oauth_state;
  res.clearCookie('oauth_state', cookie());
  try {
    if (!expected || state !== expected || typeof code !== 'string') throw new Error('Bad state');
    const user = await accountFor(await identity(code));
    if (!user) return res.redirect('/login?error=google');
    startSession(res, user);
    res.redirect('/applications');
  } catch (err) {
    console.error('Google sign-in failed:', err.message);
    res.redirect('/login?error=google');
  }
});

export default router;
