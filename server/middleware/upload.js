import multer from 'multer';

const signatures = {
  'application/pdf': [0x25, 0x50, 0x44, 0x46],
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47],
};
const parse = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 2 },
}).single('file');

// Checks the file's first bytes, not just the type the browser claims.
export const upload = (req, res, next) =>
  parse(req, res, (err) => {
    const signature = signatures[req.file?.mimetype];
    if (err || !signature?.every((byte, i) => req.file.buffer[i] === byte)) {
      return res.status(400).json({ error: 'Upload a PDF, JPG or PNG of up to 5 MB' });
    }
    next();
  });
