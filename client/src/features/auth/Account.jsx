import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Mail, MessageCircle } from 'lucide-react';
import { api } from '../../api.js';
import AuthForm from './AuthForm.jsx';

const help = 'flex items-center gap-2 font-semibold text-accent underline';

export default function Account({ user, onLogout }) {
  const [error, setError] = useState('');
  if (!user) return <Navigate to="/login" replace />;
  const logout = () => api.logout().then(onLogout, (err) => setError(err.message));

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6">
      <h1 className="text-4xl font-extrabold text-accent">My account</h1>
      <section className="rounded-3xl bg-brand p-7 text-on-brand">
        <h2 className="text-2xl font-extrabold">{user.fullName}</h2>
        <p className="break-all">{user.email}</p>
        <p className="mt-2 inline-block rounded-full bg-brand px-4 py-1 font-semibold text-on-brand first-letter:uppercase">
          {user.role.replaceAll('_', ' ')}
        </p>
      </section>
      <AuthForm action="password" />
      <p className="text-sm text-muted">
        Signed up with Google? Use Forgot password on the login page to set a password.
      </p>
      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-extrabold text-accent">Need help?</h2>
        <a className={help} href="mailto:finughana@gmail.com">
          <Mail size={18} aria-hidden="true" /> Email us
        </a>
        <a
          className={help}
          href="https://whatsapp.com/channel/0029Vb9tql76LwHollHLa03X"
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle size={18} aria-hidden="true" /> Follow our WhatsApp Channel
        </a>
      </section>
      <button
        onClick={logout}
        className="rounded-full border-2 border-accent py-3 font-semibold text-accent"
      >
        Log out
      </button>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
