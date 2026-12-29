import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { requireUser, requireRole } from '../middleware/auth.js';
import { limit } from '../middleware/rateLimit.js';
import * as paystack from '../services/paystack.js';
import * as store from '../store/payments.js';

// Status, amount and currency all come from Paystack, never from the browser.
async function settle(tx) {
  const data = await paystack.verify(tx.reference);
  const matches = Number(data.amount) === Number(tx.amount) && data.currency === 'GHS';
  if (data.status === 'success' && matches) {
    await store.credit(tx.reference, tx.user_id);
    return 'success';
  }
  if (data.status === 'success') console.error('Payment mismatch:', tx.reference);
  if (data.status === 'failed') await store.markFailed(tx.reference);
  return data.status === 'failed' ? 'failed' : 'pending';
}

export async function webhook(req, res) {
  if (!paystack.validSignature(req.body, req.get('x-paystack-signature'))) {
    return res.sendStatus(401);
  }
  const event = JSON.parse(req.body.toString('utf8'));
  if (event.event === 'charge.success') {
    const tx = await store.find(String(event.data?.reference));
    if (tx) await settle(tx);
  }
  res.sendStatus(200);
}

const router = Router();
router.use(requireUser, requireRole('customer'));

router.post('/start/:id', limit(20), async (req, res) => {
  if (!process.env.PAYSTACK_SECRET_KEY) {
    return res.status(503).json({ error: 'Online payment is not set up yet' });
  }
  const id = req.params.id;
  const owed = /^\d{1,15}$/.test(id) && (await store.balance(req.user.id, id));
  const amount = Number(req.body?.option === 'all' ? owed?.total : owed?.next);
  if (!amount) return res.status(409).json({ error: 'There is nothing to pay on this loan' });
  const reference = `FINU-${randomUUID()}`;
  await store.addPending(owed.loan_id, amount, reference);
  const data = await paystack.initialize({
    email: req.user.email,
    amount,
    currency: 'GHS',
    reference,
    callback_url: `${process.env.APP_URL}/loans`,
  });
  res.json({ url: data.authorization_url });
});

router.post('/verify/:reference', limit(30), async (req, res) => {
  const tx = await store.find(req.params.reference);
  if (!tx || String(tx.user_id) !== String(req.user.id)) {
    return res.status(404).json({ error: 'Payment not found' });
  }
  res.json({ status: tx.status === 'success' ? 'success' : await settle(tx) });
});

export default router;
