import { cedis } from '../loans/money.js';

const label = (s) => s.replaceAll('_', ' ');
const hidden = ['id', 'user_id', 'code', 'assigned_to'];
const show = (key, value) => {
  if (value === null || value === '') return 'None';
  if (/amount|income|expenses|debts/.test(key)) return cedis(Number(value));
  if (/date|_on$|_at$/.test(key)) return String(value).slice(0, 10);
  return String(value);
};

export default function Facts({ title, rows }) {
  return (
    <section className="rounded-2xl glass p-5">
      <h3 className="text-lg font-extrabold text-accent">{title}</h3>
      {!rows.length && <p className="mt-2 text-muted">None yet.</p>}
      {rows.map((row, i) => (
        <dl key={i} className="mt-3 grid gap-3 border-t border-line pt-3 sm:grid-cols-2">
          {Object.entries(row ?? {})
            .filter(([k]) => !hidden.includes(k))
            .map(([k, v]) => (
              <div key={k} className="min-w-0 break-words">
                <dt className="text-sm text-muted first-letter:uppercase">{label(k)}</dt>
                <dd className="font-semibold">{show(k, v)}</dd>
              </div>
            ))}
        </dl>
      ))}
    </section>
  );
}
