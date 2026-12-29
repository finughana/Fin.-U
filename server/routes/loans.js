import { Router } from 'express';
import { requireUser, requireRole } from '../middleware/auth.js';
import { Refused } from '../store/review.js';
import * as store from '../store/loans.js';

const router = Router();
router.use(requireUser);
const staff = requireRole('finance_officer', 'admin', 'super_admin');
const isId = (v) => /^\d{1,15}$/.test(v);
const number = (v) => (/^\d{1,9}(\.\d{1,2})?$/.test(v) ? Math.round(Number(v) * 100) : NaN);

router.get('/products', requireRole('super_admin'), async (_req, res) => {
  res.json({ products: await store.products() });
});

router.post('/products/:code', requireRole('super_admin'), async (req, res) => {
  const b = req.body ?? {};
  const t = {
    min: number(b.min),
    max: number(b.max),
    rateBps: number(b.rate),
    feeBps: number(b.fee),
    months: Number(b.months),
    method: b.method,
  };
  const valid =
    ['STU', 'BIZ'].includes(req.params.code) &&
    t.min > 0 &&
    t.max >= t.min &&
    t.rateBps <= 10000 &&
    t.feeBps <= 10000 &&
    Number.isInteger(t.months) &&
    t.months >= 1 &&
    t.months <= 60 &&
    ['flat', 'reducing'].includes(t.method);
  if (!valid) return res.status(400).json({ error: 'Check every loan term' });
  await store.saveProduct(req.params.code, t, req.user.id);
  res.json({ message: 'Saved' });
});

router.get('/pending', staff, async (req, res) => {
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 10000);
  res.json({ loans: await store.pending((page - 1) * 10) });
});

router.get('/mine', requireRole('customer'), async (req, res) => {
  res.json({ loans: await store.mine(req.user.id), schedule: await store.schedule(req.user.id) });
});

const actions = {
  issue: [['admin', 'super_admin'], (req) => store.issue(req.params.id, req.user.id)],
  accept: [['customer'], (req) => store.accept(req.params.id, req.user.id)],
  disburse: [
    ['finance_officer', 'super_admin'],
    (req) => store.disburse(req.params.id, req.reference, req.user.id),
  ],
};

router.post('/:id/:action', async (req, res) => {
  const { id, action } = req.params;
  if (!isId(id) || !Object.hasOwn(actions, action))
    return res.status(404).json({ error: 'Not found' });
  const [roles, run] = actions[action];
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Not allowed' });
  req.reference = String(req.body?.reference ?? '').trim();
  if (action === 'disburse' && !/^[\w-]{4,64}$/.test(req.reference)) {
    return res.status(400).json({ error: 'Enter the payment reference (letters and numbers)' });
  }
  try {
    await run(req);
    res.json({ message: 'Saved' });
  } catch (err) {
    if (!(err instanceof Refused)) throw err;
    res.status(409).json({ error: err.message });
  }
});

export default router;
