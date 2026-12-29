import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../../api.js';
import Detail from './Detail.jsx';

const pager = 'rounded-full border border-line px-4 py-2';

export default function Review({ user }) {
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [state, setState] = useState({ loading: true });
  const load = useCallback(() => {
    api.queue(page).then(setState, (err) => setState({ error: err.message }));
  }, [page]);
  useEffect(load, [load]);
  if (!user || user.role === 'customer') return <Navigate to="/" replace />;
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
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-4xl font-extrabold text-accent">Application review</h1>
      <div className="grid items-start gap-6 md:grid-cols-[18rem_1fr]">
        <div className="flex flex-col gap-3">
          {!state.applications.length && (
            <p className="rounded-2xl glass p-5">Nothing is waiting for you.</p>
          )}
          {state.applications.map((a) => (
            <button
              key={a.id}
              onClick={() => setSelected(a.id)}
              aria-pressed={selected === a.id}
              className={`rounded-2xl border-2 p-4 text-left ${selected === a.id ? 'border-accent bg-tint' : 'border-line'}`}
            >
              <strong className="block">{a.full_name}</strong>
              <span className="block break-all text-sm text-muted">{a.reference}</span>
              <span className="mt-1 inline-block text-sm font-semibold text-accent first-letter:uppercase">
                {a.status.replaceAll('_', ' ')}
              </span>
            </button>
          ))}
          <div className="flex gap-2">
            {page > 1 && (
              <button className={pager} onClick={() => setPage(page - 1)}>
                Previous
              </button>
            )}
            {state.applications.length === 10 && (
              <button className={pager} onClick={() => setPage(page + 1)}>
                Next
              </button>
            )}
          </div>
        </div>
        {selected ? (
          <Detail
            key={selected}
            id={selected}
            user={user}
            officers={state.officers}
            onChange={load}
          />
        ) : (
          <p className="rounded-2xl border border-dashed border-line p-8 text-muted">
            Choose an application to see its details.
          </p>
        )}
      </div>
    </div>
  );
}
