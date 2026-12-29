import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import GoogleButton from './GoogleButton.jsx';

export default function SignupModal({ open, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    if (open && !ref.current.open) ref.current.showModal();
    if (!open && ref.current.open) ref.current.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="signup-title"
      className="m-auto text-ink w-[min(92vw,30rem)] rounded-3xl glass p-7 backdrop:bg-black/50 backdrop:backdrop-blur-sm sm:p-11"
    >
      <div className="flex items-start justify-between">
        <p className="font-display text-2xl font-extrabold text-accent">FIN. U</p>
        <button onClick={onClose} aria-label="Close" className="p-1 text-muted">
          <X />
        </button>
      </div>
      <h2 id="signup-title" className="mt-6 text-3xl font-extrabold text-accent">
        Welcome to FIN. U
      </h2>
      <p className="mt-3 text-lg text-muted">
        Sign up or sign in to apply for a loan, track your application and manage repayments.
      </p>
      <div className="mt-7 flex flex-col gap-4">
        <GoogleButton />
        <Link
          to="/register"
          onClick={onClose}
          className="rounded-full bg-brand py-4 text-center text-lg font-semibold text-on-brand"
        >
          Sign up with email
        </Link>
        <p className="text-center">
          Already have an account?{' '}
          <Link to="/login" onClick={onClose} className="font-semibold underline">
            Sign in
          </Link>
        </p>
        <button onClick={onClose} className="text-muted">
          Look around first
        </button>
        <p className="text-center text-sm text-muted">
          By continuing you accept our{' '}
          <Link to="/terms" onClick={onClose} className="underline">
            Terms
          </Link>{' '}
          and{' '}
          <Link to="/privacy" onClick={onClose} className="underline">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </dialog>
  );
}
