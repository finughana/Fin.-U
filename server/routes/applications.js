import { Router } from 'express';
import { requireUser, requireRole } from '../middleware/auth.js';
import { limit } from '../middleware/rateLimit.js';
import { parseApplication } from '../middleware/application.js';
import * as store from '../store/applications.js';

const router = Router();
router.use(requireUser, requireRole('customer'));

const open = (_req, res, next) =>
  process.env.LENDING_ENABLED === 'true'
    ? next()
    : res.status(403).json({ error: 'Applications are not open yet' });

router.get('/', async (req, res) => {
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 10000);
  res.json({ applications: await store.listMine(req.user.id, (page - 1) * 10) });
});

router.post('/', open, limit(20), parseApplication, async (req, res) => {
  res.status(201).json({ id: await store.createDraft(req.user.id, req.application) });
});

const actions = {
  submit: [['draft'], 'submitted'],
  withdraw: [['draft', 'submitted', 'info_required'], 'withdrawn'],
  respond: [['info_required'], 'under_review'],
};

router.post('/:id/:action', async (req, res) => {
  const { id, action } = req.params;
  if (!/^\d{1,15}$/.test(id) || !Object.hasOwn(actions, action)) {
    return res.status(404).json({ error: 'Not found' });
  }
  if (action === 'submit' && process.env.LENDING_ENABLED !== 'true') {
    return res.status(403).json({ error: 'Applications are not open yet' });
  }
  const note = String(req.body?.note ?? '')
    .trim()
    .slice(0, 1000);
  if (action === 'respond' && !note) return res.status(400).json({ error: 'Write your reply' });
  const done = await store.changeStatus(req.user.id, id, ...actions[action], note || null);
  if (!done)
    return res.status(409).json({
      error:
        action === 'submit'
          ? 'Upload your identification first. Only drafts can be submitted.'
          : 'This application cannot be changed',
    });
  res.json(done);
});

export default router;
