import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api.js';
import LoanCard from './LoanCard.jsx';

export default function MyLoans() {
  const [state, setState] = useState({ loading: true });
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    api.loans('mine').then(setState, (err) => setState({ error: err.message }));
  }, []);
  useEffect(load, [load]);
  // Paystack sends the customer back here with a payment reference.
  useEffect(() => {
    const reference = new URLSearchParams(window.location.search).get('reference');
    if (!reference) return;
    api.checkPayment(reference).then(
      ({ status }) => {
        setNotice(status === 'success' ? 'Payment received' : `Payment ${status}`);
        window.history.replaceState(null, '', '/loans');
        load();
      },
      (err) => setNotice(err.message),
    );
  }, [load]);

  const fail = (err) => {
    setNotice(err.message);
    setBusy(false);
  };
  const pay = (id, option) => {
    setBusy(true);
    api.pay(id, option).then(({ url }) => window.location.assign(url), fail);
  };
  const accept = (id) => {
    setBusy(true);
    api.loanAction(id, 'accept').then(() => {
      setBusy(false);
      load();
    }, fail);
  };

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
      <h1 className="text-4xl font-extrabold text-accent">My loans</h1>
      {notice && (
        <p role="status" className="rounded-xl bg-tint p-4 font-semibold">
          {notice}
        </p>
      )}
      {!state.loans.length && (
        <p className="rounded-3xl glass p-8 text-lg">
          No loans yet. An approved application appears here once its agreement is ready.
        </p>
      )}
      <ul className="flex flex-col gap-5">
        {state.loans.map((loan) => (
          <LoanCard
            key={loan.id}
            loan={loan}
            rows={state.schedule.filter((s) => String(s.application_id) === String(loan.id))}
            busy={busy}
            onAccept={accept}
            onPay={pay}
          />
        ))}
      </ul>
    </div>
  );
}
