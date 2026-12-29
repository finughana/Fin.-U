const rules = {
  email: [(v) => v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Enter a valid email'],
  fullName: [(v) => v.length >= 2 && v.length <= 100, 'Enter your full name'],
  phone: [(v) => /^\+?\d{9,15}$/.test(v), 'Enter a valid phone number, digits only'],
  password: [
    (v) => v.length >= 10 && Buffer.byteLength(v) <= 72,
    'Use a password of 10 to 72 characters',
  ],
  currentPassword: [(v) => v.length > 0 && v.length <= 200, 'Enter your current password'],
  token: [(v) => /^[a-f0-9]{64}$/.test(v), 'This link is not valid'],
};

export const validate =
  (...fields) =>
  (req, res, next) => {
    const body = {};
    for (const field of fields) {
      let value = req.body?.[field];
      if (typeof value !== 'string') value = '';
      if (!/password/i.test(field)) value = value.trim();
      if (field === 'email') value = value.toLowerCase();
      const [ok, message] = rules[field];
      if (!ok(value)) return res.status(400).json({ error: message });
      body[field] = value;
    }
    req.body = body;
    next();
  };
