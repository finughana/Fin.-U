// Blocks data-changing requests that do not come from our own site.
// The Paystack webhook (Phase 5) is mounted before this and checked by signature.
export function checkOrigin(appUrl) {
  const allowed = appUrl ? new URL(appUrl).origin : null;
  return (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    if (allowed && req.get('origin') === allowed) return next();
    return res.status(403).json({ error: 'Request origin not allowed' });
  };
}
