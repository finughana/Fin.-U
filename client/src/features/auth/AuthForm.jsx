import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import GoogleButton from '../../components/GoogleButton.jsx';
import { api } from '../../api.js';

const fields = {
  fullName: ['Full name', 'text', 'name'],
  email: ['Email', 'email', 'email'],
  phone: ['Phone number', 'tel', 'tel'],
  currentPassword: ['Password', 'password', 'current-password'],
  password: ['New password (10+ characters)', 'password', 'new-password'],
};
export const forms = {
  login: ['Log in', ['email', 'currentPassword']],
  register: ['Create account', ['fullName', 'email', 'phone', 'password']],
  forgot: ['Send reset link', ['email']],
  resend: ['Resend confirmation email', ['email']],
  password: ['Change password', ['currentPassword', 'password']],
  reset: ['Set new password', ['password']],
  verify: ['Confirm email', []],
};

export default function AuthForm({ action, onLogin }) {
  const [title, names] = forms[action];
  const token = useLocation().hash.slice(1);
  const navigate = useNavigate();
  const [state, setState] = useState({});
  const [show, setShow] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setState({ busy: true });
    const body = Object.fromEntries(new FormData(event.target));
    try {
      const data = await api.auth(action, { ...body, token });
      if (action === 'login') {
        onLogin(data.user);
        navigate('/account');
      } else setState({ message: data.message });
    } catch (err) {
      setState({ error: err.message });
    }
  }

  return (
    <form
      onSubmit={submit}
      className="mx-auto flex max-w-md flex-col gap-4 rounded-3xl glass p-7 sm:p-10"
    >
      <h1 className="text-3xl font-extrabold text-accent">{title}</h1>
      {['login', 'register'].includes(action) && <GoogleButton />}
      {new URLSearchParams(window.location.search).get('error') === 'google' && (
        <p role="alert" className="text-red-700">
          Google sign-in did not work. Use your email.
        </p>
      )}
      {names.map((name) => {
        const [label, type, autoComplete] = fields[name];
        return (
          <label key={name} className="flex flex-col gap-1">
            {label}
            <input
              name={name}
              type={type === 'password' && show ? 'text' : type}
              autoComplete={autoComplete}
              required
              className="rounded-xl border border-line bg-surface px-4 py-3"
            />
          </label>
        );
      })}
      {names.some((n) => /password/i.test(n)) && (
        <label className="flex gap-2 text-sm">
          <input type="checkbox" checked={show} onChange={() => setShow(!show)} /> Show password
        </label>
      )}
      {action === 'register' && (
        <label className="flex gap-2 text-sm">
          <input type="checkbox" required />
          <span>
            I accept the{' '}
            <Link to="/terms" className="underline">
              Terms
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="underline">
              Privacy Policy
            </Link>
          </span>
        </label>
      )}
      <button
        disabled={state.busy}
        className="rounded-full bg-brand py-3 text-lg font-semibold text-on-brand disabled:opacity-50"
      >
        {state.busy ? 'Please wait…' : title}
      </button>
      {state.error && (
        <p role="alert" className="text-red-700">
          {state.error}
        </p>
      )}
      {state.message && <p role="status">{state.message}</p>}
      {action !== 'password' && (
        <p className="flex flex-wrap gap-4 text-sm underline">
          <Link to="/login">Log in</Link>
          <Link to="/register">Create account</Link>
          <Link to="/forgot">Forgot password</Link>
          <Link to="/resend">Resend confirmation</Link>
        </p>
      )}
    </form>
  );
}
