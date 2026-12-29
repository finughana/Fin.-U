import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Briefcase, GraduationCap } from 'lucide-react';
import { api } from '../../api.js';
import { about, profile, finances, idTypes } from './fields.js';

const input = 'w-full rounded-xl border border-line bg-surface px-4 py-3';
const types = [
  ['STU', 'Student loan', GraduationCap],
  ['BIZ', 'Business loan', Briefcase],
];

function Group({ title, fields }) {
  return (
    <fieldset className="rounded-3xl glass p-6 sm:p-8">
      <legend className="sr-only">{title}</legend>
      <h2 className="text-2xl font-extrabold text-accent">{title}</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {fields.map(([name, label, type = 'text']) => (
          <label key={name} className="flex flex-col gap-1 font-semibold">
            {label}
            {type === 'select' ? (
              <select name={name} required className={input}>
                {idTypes.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            ) : (
              <input
                name={name}
                type={type}
                required
                maxLength={500}
                min={type === 'number' ? 0 : undefined}
                step={type === 'number' ? '0.01' : undefined}
                className={input}
              />
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function Apply({ user }) {
  const [product, setProduct] = useState('STU');
  const [state, setState] = useState({});
  const navigate = useNavigate();
  if (!user) return <Navigate to="/login" replace />;

  async function submit(event) {
    event.preventDefault();
    setState({ busy: true });
    try {
      await api.apply({ ...Object.fromEntries(new FormData(event.target)), product });
      navigate('/applications');
    } catch (err) {
      setState({ error: err.message });
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-4xl font-extrabold text-accent">Apply for a loan</h1>
        <p className="mt-2 text-lg text-muted">
          Save your application first. You will then upload your ID and submit it.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {types.map(([code, label, Icon]) => (
          <button
            key={code}
            type="button"
            aria-pressed={product === code}
            onClick={() => setProduct(code)}
            className={`flex flex-col items-start gap-3 rounded-2xl border-2 p-5 text-lg font-semibold ${product === code ? 'border-accent bg-tint' : 'border-line'}`}
          >
            <Icon className="text-accent" aria-hidden="true" /> {label}
          </button>
        ))}
      </div>
      <Group title="About you" fields={about} />
      <Group
        key={product}
        title={product === 'STU' ? 'Your studies' : 'Your business'}
        fields={profile[product]}
      />
      <Group title="Your finances" fields={finances(product)} />
      {state.error && (
        <p role="alert" className="text-red-700">
          {state.error}
        </p>
      )}
      <button
        disabled={state.busy}
        className="rounded-full bg-brand py-4 text-lg font-semibold text-on-brand disabled:opacity-50"
      >
        {state.busy ? 'Saving…' : 'Save and continue'}
      </button>
    </form>
  );
}
