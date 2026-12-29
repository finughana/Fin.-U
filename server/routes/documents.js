import { Router } from 'express';
import { requireUser, requireRole } from '../middleware/auth.js';
import { limit } from '../middleware/rateLimit.js';
import { upload } from '../middleware/upload.js';
import { storage } from '../services/cloudinary.js';
import * as store from '../store/documents.js';

const kinds = [
  'identification',
  'student_proof',
  'business_registration',
  'bank_statement',
  'proof_of_address',
  'income_evidence',
];
const formats = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' };
const router = Router();
router.use(requireUser);
const isId = (v) => /^\d{1,15}$/.test(v);

async function application(req, res, next) {
  req.loan = isId(req.params.id) && (await store.findApplication(req.user, req.params.id));
  if (!req.loan) return res.status(404).json({ error: 'Application not found' });
  next();
}

router.get('/application/:id', application, async (req, res) => {
  res.json({ documents: await store.list(req.loan.id) });
});

router.post(
  '/application/:id',
  requireRole('customer'),
  limit(20),
  application,
  upload,
  async (req, res) => {
    if (!['draft', 'info_required'].includes(req.loan.status)) {
      return res.status(409).json({ error: 'Documents cannot be added at this stage' });
    }
    if (!kinds.includes(req.body.kind)) return res.status(400).json({ error: 'Choose a type' });
    if ((await store.list(req.loan.id)).length >= 10) {
      return res.status(409).json({ error: 'You can upload up to 10 documents' });
    }
    const storageId = await storage.put(req.file.buffer);
    await store.add(req.loan.id, req.body.kind, storageId, req.file.mimetype);
    res.status(201).json({ message: 'Uploaded' });
  },
);

router.get('/:id/file', async (req, res) => {
  const file = isId(req.params.id) && (await store.findFile(req.user, req.params.id));
  if (!file) return res.status(404).json({ error: 'Document not found' });
  const data = await storage.get(file.storage_id, formats[file.mime_type]);
  await store.logView(req.user.id, req.params.id, req.ip);
  res.set({
    'Content-Type': file.mime_type,
    'Content-Disposition': `inline; filename="document.${formats[file.mime_type]}"`,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.send(data);
});

export default router;
