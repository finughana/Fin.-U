import { Router } from 'express';
import { pingDatabase } from '../store/health.js';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    await pingDatabase();
    res.json({ status: 'ok', database: 'up' });
  } catch {
    res.status(503).json({ status: 'error', database: 'down' });
  }
});

export default router;
