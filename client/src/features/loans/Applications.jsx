import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../../api.js';
import ApplicationCard from './ApplicationCard.jsx';

const pager = 'rounded-full border border-line px-5 py-2';

export default function Applications({ user }) {
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ loading: true });
  const load = useCallback(() => {
    if (!user) return;
    api.applications(page).then(
      (data) => setState({ items: data.applications }),
      (err) => setState({ error: err.message }),
    );
  }, [page, user]);
  useEffect(load, [load]);
  if (!user) return <Navigate to="/login" replace />;

  const act = (id, action, body) =>
    api.applicationAction(id, action, body).then(
      () => {
        setState((s) => ({ ...s, notice: null }));
        load();
      },
      (err) => setState((s) => ({ ...s, notice: err.message })),
    );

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
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-extrabold text-accent">My applications</h1>
        <Link to="/apply" className="rounded-full bg-brand px-6 py-3 font-semibold text-on-brand">
          New application
        </Link>
      </div>
      {state.notice && (
        <p role="alert" className="sticky top-20 rounded-xl bg-red-50 p-4 text-red-800">
          {state.notice}
        </p>
      )}
      {!state.items.length && (
        <p className="rounded-3xl glass p-8 text-lg">
          No applications here yet. Start one with New application.
        </p>
      )}
      <ul className="flex flex-col gap-5">
        {state.items.map((a) => (
          <ApplicationCard key={a.id} application={a} onAction={act} />
        ))}
      </ul>
      <div className="flex gap-4">
        {page > 1 && (
          <button className={pager} onClick={() => setPage(page - 1)}>
            Previous
          </button>
        )}
        {state.items.length === 10 && (
          <button className={pager} onClick={() => setPage(page + 1)}>
            Next
          </button>
        )}
      </div>
    </div>
  );
}
