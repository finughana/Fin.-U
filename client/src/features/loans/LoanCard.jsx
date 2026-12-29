import { cedis } from './money.js';

const badge = {
  Paid: 'bg-emerald-100 text-emerald-900',
  Overdue: 'bg-red-100 text-red-800',
  'Partly paid': 'bg-amber-100 text-amber-900',
  Upcoming: 'bg-line text-muted',
};
const statusOf = (row) => {
  if (Number(row.paid) >= Number(row.due)) return 'Paid';
  if (row.due_date < new Date().toISOString().slice(0, 10)) return 'Overdue';
  return Number(row.paid) > 0 ? 'Partly paid' : 'Upcoming';
};

export default function LoanCard({ loan, rows, busy, onAccept, onPay }) {
  const { id, reference, status, terms } = loan;
  const paid = rows.reduce((sum, r) => sum + Number(r.paid), 0);
  const balance = rows.reduce((sum, r) => sum + Number(r.due) - Number(r.paid), 0);
  const next = rows.find((r) => Number(r.paid) < Number(r.due));
  const facts = [
    ['Loan amount', cedis(terms.principal)],
    ['Interest', `${terms.rateBps / 100}% a month (${terms.method})`],
    ['One-time fee', `${terms.feeBps / 100}%`],
    ['Total to repay', cedis(terms.total)],
  ];
  // Before disbursement there are no dates yet, so show the agreed plan.
  const plan = rows.length
    ? rows
    : terms.plan.map((p) => ({ ...p, due: p.principal + p.interest + p.charges, paid: 0 }));

  return (
    <li className="rounded-3xl glass p-6">
      <p className="break-all text-muted">{reference}</p>
      <h2 className="text-xl font-extrabold text-accent first-letter:uppercase">
        {status.replaceAll('_', ' ')}
      </h2>

      {rows.length > 0 && (
        <div className="mt-4 rounded-2xl bg-brand p-5 text-on-brand">
          <p>Left to repay</p>
          <p className="font-display text-2xl font-extrabold break-words sm:text-4xl">
            {cedis(balance)}
          </p>
          <progress
            className="mt-3 h-2 w-full accent-on-brand"
            value={paid}
            max={terms.total}
            aria-label="Amount repaid"
          />
          {next ? (
            <p className="mt-2">
              Next: {cedis(next.due - next.paid)} by {next.due_date}
            </p>
          ) : (
            <p className="mt-2">Fully repaid. Thank you.</p>
          )}
        </div>
      )}
      {next && (
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            disabled={busy}
            onClick={() => onPay(id, 'next')}
            className="rounded-full bg-brand px-6 py-3 font-semibold text-on-brand disabled:opacity-50"
          >
            Pay next instalment
          </button>
          <button
            disabled={busy}
            onClick={() => onPay(id, 'all')}
            className="rounded-full border-2 border-accent px-6 py-3 font-semibold text-accent disabled:opacity-50"
          >
            Pay full balance
          </button>
        </div>
      )}

      <dl className="mt-5 grid grid-cols-2 gap-3">
        {facts.map(([label, value]) => (
          <div key={label} className="rounded-xl bg-tint p-3">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <details className="mt-5" open={status === 'awaiting_agreement'}>
        <summary className="cursor-pointer font-semibold">Repayment schedule</summary>
        <ul className="mt-3 divide-y divide-line">
          {plan.map((row) => (
            <li
              key={row.instalment}
              className="flex flex-wrap items-center justify-between gap-2 py-3"
            >
              <span>{row.due_date || `Month ${row.instalment}`}</span>
              <span className="font-semibold">{cedis(row.due)}</span>
              {row.due_date && (
                <span className={`rounded-full px-3 py-1 text-sm ${badge[statusOf(row)]}`}>
                  {statusOf(row)}
                </span>
              )}
            </li>
          ))}
        </ul>
      </details>

      {status === 'awaiting_agreement' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onAccept(id);
          }}
          className="mt-5 flex flex-col gap-3 rounded-2xl bg-amber-50 p-5"
        >
          <label className="flex gap-2">
            <input type="checkbox" required /> I have read and accept these loan terms
          </label>
          <button
            disabled={busy}
            className="self-start rounded-full bg-brand px-6 py-3 font-semibold text-on-brand"
          >
            Accept agreement
          </button>
        </form>
      )}
    </li>
  );
}
