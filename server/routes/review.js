import { Router } from 'express';
import { requireUser, requireRole } from '../middleware/auth.js';
import * as store from '../store/review.js';

const admins = ['admin', 'super_admin'];
const open = ['submitted', 'under_review', 'verification_required', 'info_required', 'assessment'];
const rules = {
  assign: { roles: admins, from: open },
  verify: {
    roles: ['verification_officer', ...admins],
    from: ['under_review', 'verification_required'],
  },
  assess: { roles: ['loan_officer', ...admins], from: ['assessment'] },
  request_info: { roles: ['loan_officer', ...admins], from: ['under_review', 'assessment'] },
  approve: { roles: admins, from: ['assessment'] },
  reject: { roles: admins, from: open },
};

const router = Router();
router.use(requireUser, requireRole('loan_officer', 'verification_officer', ...admins));
const isId = (v) => /^\d{1,15}$/.test(v);

router.get('/', async (req, res) => {
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 10000);
  res.json({
    applications: await store.queue(req.user, (page - 1) * 10),
    officers: admins.includes(req.user.role) ? await store.officers() : [],
  });
});

router.get('/:id', async (req, res) => {
  const found = isId(req.params.id) && (await store.detail(req.user, req.params.id));
  if (!found) return res.status(404).json({ error: 'Application not found' });
  res.json(found);
});

router.post('/:id/:action', async (req, res) => {
  const { id, action } = req.params;
  if (!isId(id) || !Object.hasOwn(rules, action))
    return res.status(404).json({ error: 'Not found' });
  if (!rules[action].roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Not allowed' });
  }
  const body = req.body ?? {};
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 1000) : '';
  const fail = (error) => res.status(400).json({ error });
  if (action !== 'assign' && action !== 'approve' && !note) return fail('Add a note');
  const input = { note };
  if (action === 'assign') {
    if (!isId(body.officerId)) return fail('Choose a loan officer');
    input.officerId = body.officerId;
  }
  if (action === 'verify') {
    if (!['passed', 'failed', 'more_info'].includes(body.outcome)) return fail('Choose an outcome');
    input.outcome = body.outcome;
  }
  if (action === 'assess') {
    if (!['approve', 'reject', 'escalate'].includes(body.recommendation)) {
      return fail('Choose a recommendation');
    }
    if (!/^\d{1,9}(\.\d{1,2})?$/.test(body.amount) || Number(body.amount) <= 0) {
      return fail('Enter the recommended amount in cedis');
    }
    input.recommendation = body.recommendation;
    input.amount = Math.round(Number(body.amount) * 100);
  }
  try {
    res.json(await store.act(req.user, id, action, input, rules[action], req.ip));
  } catch (err) {
    if (!(err instanceof store.Refused)) throw err;
    res.status(409).json({ error: err.message });
  }
});

export default router;
