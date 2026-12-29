import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function GoogleButton() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    api.config().then(
      (c) => setEnabled(c.google),
      () => setEnabled(false),
    );
  }, []);
  if (!enabled) return null;
  return (
    <>
      <a
        href="/api/auth/google"
        className="flex items-center justify-center gap-3 rounded-full border border-line bg-surface py-3 text-lg font-semibold hover:border-accent"
      >
        <span aria-hidden="true" className="font-display text-xl text-blue-600">
          G
        </span>
        Continue with Google
      </a>
      <p className="flex items-center gap-4 text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        or
      </p>
    </>
  );
}
