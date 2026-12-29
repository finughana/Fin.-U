import { Router } from 'express';
import { requireUser, requireRole } from '../middleware/auth.js';
import * as store from '../store/reports.js';

const router = Router();
router.use(requireUser, requireRole('finance_officer', 'admin', 'super_admin'));

router.get('/', async (req, res) => {
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 10000);
  res.json({ totals: await store.totals(), overdue: await store.overdue((page - 1) * 10) });
});

export default router;
