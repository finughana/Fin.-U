import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api.js';
import { cedis } from '../loans/money.js';

const main = 'rounded-full bg-brand px-5 py-2 font-semibold text-on-brand disabled:opacity-50';

export default function Finance({ user }) {
  const [state, setState] = useState({ loading: true });
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    api.loans('pending').then(setState, (err) => setState({ error: err.message }));
  }, []);
  useEffect(load, [load]);
  if (state.loading) return <p role="status">Loading…</p>;
  if (state.error) return <p role="alert">{state.error}</p>;

  function act(event, loan, action) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.target));
    const question = `Record ${cedis(loan.terms?.principal ?? 0)} as paid to ${loan.full_name}? This cannot be undone here.`;
    if (action === 'disburse' && !window.confirm(question)) return;
    setBusy(true);
    api
      .loanAction(loan.id, action, body)
      .then(
        () => {
          setNotice('Saved');
          load();
        },
        (err) => setNotice(err.message),
      )
      .finally(() => setBusy(false));
  }
  const canIssue = ['admin', 'super_admin'].includes(user.role);
  const canPay = ['finance_officer', 'super_admin'].includes(user.role);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <h1 className="text-4xl font-extrabold text-accent">Agreements and disbursement</h1>
      {notice && (
        <p role="status" className="rounded-xl bg-amber-50 p-3 font-semibold">
          {notice}
        </p>
      )}
      {!state.loans.length && <p className="rounded-3xl glass p-8">Nothing is waiting.</p>}
      {state.loans.map((l) => (
        <section key={l.id} className="flex flex-col gap-3 rounded-3xl glass p-6">
          <div className="flex flex-wrap justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold text-accent">{l.full_name}</h2>
              <p className="break-all text-muted">{l.reference}</p>
            </div>
            {l.terms && <p className="text-2xl font-semibold">{cedis(l.terms.principal)}</p>}
          </div>
          <p className="self-start rounded-full bg-tint px-4 py-1 font-semibold first-letter:uppercase">
            {l.status.replaceAll('_', ' ')}
          </p>
          {l.status === 'approved' && canIssue && (
            <form onSubmit={(e) => act(e, l, 'issue')}>
              <button disabled={busy} className={main}>
                Issue agreement
              </button>
            </form>
          )}
          {l.status === 'awaiting_disbursement' && canPay && (
            <form onSubmit={(e) => act(e, l, 'disburse')} className="flex flex-wrap gap-2">
              <input
                name="reference"
                required
                aria-label="Payment reference"
                placeholder="Payment reference"
                className="min-w-0 flex-1 rounded-xl border border-line px-4 py-2"
              />
              <button disabled={busy} className={main}>
                Record disbursement
              </button>
            </form>
          )}
        </section>
      ))}
    </div>
  );
}
