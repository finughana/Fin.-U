import { Router } from 'express';
import { requireUser, requireRole } from '../middleware/auth.js';
import { listUsers, setRole } from '../store/users.js';

const roles = ['customer', 'loan_officer', 'verification_officer', 'finance_officer', 'admin'];
const router = Router();
router.use(requireUser, requireRole('super_admin'));

router.get('/', async (req, res) => {
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 100000);
  res.json({ users: await listUsers(20, (page - 1) * 20), page });
});

router.patch('/:id/role', async (req, res) => {
  const { role } = req.body ?? {};
  if (!/^\d{1,15}$/.test(req.params.id) || !roles.includes(role)) {
    return res.status(400).json({ error: 'Invalid user or role' });
  }
  if (req.params.id === String(req.user.id)) {
    return res.status(400).json({ error: 'You cannot change your own role' });
  }
  const user = await setRole(req.user.id, req.params.id, role, req.ip);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

export default router;
