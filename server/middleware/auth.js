import jwt from 'jsonwebtoken';
import { findById } from '../store/users.js';

const options = () => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
});

export function startSession(res, user) {
  const token = jwt.sign(
    { sub: String(user.id), pwd: new Date(user.password_changed_at).getTime() },
    process.env.JWT_SECRET,
    { expiresIn: '8h' },
  );
  res.cookie('session', token, { ...options(), maxAge: 8 * 3600 * 1000 });
}

export const endSession = (res) => res.clearCookie('session', options());

export async function requireUser(req, res, next) {
  let claims;
  try {
    claims = jwt.verify(req.cookies.session, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ error: 'Please log in' });
  }
  const user = await findById(claims.sub);
  if (
    !user ||
    user.status !== 'active' ||
    new Date(user.password_changed_at).getTime() !== claims.pwd
  ) {
    return res.status(401).json({ error: 'Please log in' });
  }
  req.user = user;
  next();
}

export const requireRole =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Not allowed' });
