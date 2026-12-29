import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api.js';
import { cedis } from '../loans/money.js';

export default function Dashboard() {
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ loading: true });
  const load = useCallback(() => {
    api.reports(page).then(setState, (err) => setState({ error: err.message }));
  }, [page]);
  useEffect(load, [load]);
  if (state.loading) return <p role="status">Loading…</p>;
  if (state.error) {
    return (
      <p role="alert">
        {state.error}{' '}
        <button onClick={load} className="underline">
          Try again
        </button>
      </p>
    );
  }
  const money = Object.entries(state.totals).filter(([k]) => k.startsWith('amount'));
  const counts = Object.entries(state.totals).filter(([k]) => !k.startsWith('amount'));
  const title = (key) => key.replace('amount_', '').replaceAll('_', ' ');

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-4xl font-extrabold text-accent">Dashboard</h1>
      <dl className="grid gap-4 sm:grid-cols-3">
        {money.map(([key, value]) => (
          <div key={key} className="min-w-0 rounded-3xl bg-brand p-6 text-on-brand">
            <dt className="first-letter:uppercase">{title(key)}</dt>
            <dd className="font-display text-2xl font-extrabold break-all lg:text-3xl">
              {cedis(Number(value))}
            </dd>
          </div>
        ))}
      </dl>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {counts.map(([key, value]) => (
          <div key={key} className="rounded-2xl glass p-4">
            <dt className="text-muted first-letter:uppercase">{title(key)}</dt>
            <dd className="text-3xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <h2 className="text-2xl font-extrabold text-accent">Overdue loans</h2>
      {!state.overdue.length && <p className="rounded-2xl glass p-5">No overdue loans here.</p>}
      <ul className="flex flex-col gap-3">
        {state.overdue.map((o) => (
          <li
            key={o.id}
            className="flex flex-wrap justify-between gap-3 rounded-2xl border border-red-200 p-5"
          >
            <div>
              <strong>{o.full_name}</strong>
              <p className="text-sm text-muted">{o.reference}</p>
              {o.phone ? (
                <a href={`tel:${o.phone}`} className="underline">
                  {o.phone}
                </a>
              ) : (
                <p>No phone number</p>
              )}
            </div>
            <div className="text-right">
              <p className="text-xl font-semibold text-red-700">
                {cedis(Number(o.overdue_amount))}
              </p>
              <p>
                {o.days} days late, {o.missed} missed
              </p>
              <p className="text-sm text-muted">Last payment: {o.last_payment || 'none'}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex gap-3">
        {page > 1 && (
          <button className="rounded-full border px-5 py-2" onClick={() => setPage(page - 1)}>
            Previous
          </button>
        )}
        {state.overdue.length === 10 && (
          <button className="rounded-full border px-5 py-2" onClick={() => setPage(page + 1)}>
            Next
          </button>
        )}
      </div>
    </div>
  );
}
