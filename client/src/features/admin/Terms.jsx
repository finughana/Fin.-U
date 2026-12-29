import { useState } from 'react';
import { api } from '../../api.js';

const fields = {
  min: 'Minimum (GH₵)',
  max: 'Maximum (GH₵)',
  rate: 'Interest % per month',
  fee: 'One-time fee %',
  months: 'Months to repay',
};

export default function Terms() {
  const [notice, setNotice] = useState('');
  function submit(event) {
    event.preventDefault();
    const { code, ...body } = Object.fromEntries(new FormData(event.target));
    api.saveTerms(code, body).then(
      () => setNotice(`Saved ${code} terms`),
      (err) => setNotice(err.message),
    );
  }
  return (
    <form
      onSubmit={submit}
      className="mx-auto flex max-w-md flex-col gap-4 rounded-3xl glass p-7 sm:p-10"
    >
      <h1 className="text-3xl font-extrabold text-accent">Loan terms</h1>
      <p className="text-muted">
        Interest is charged per month. Changes apply to agreements issued from now on.
      </p>
      <select
        name="code"
        aria-label="Loan type"
        className="rounded-xl border border-line bg-surface px-4 py-3"
      >
        <option value="STU">Student loan</option>
        <option value="BIZ">Business loan</option>
      </select>
      {Object.entries(fields).map(([name, label]) => (
        <label key={name} className="flex flex-col">
          {label}
          <input
            name={name}
            type="number"
            step={name === 'months' ? 1 : 0.01}
            min="0"
            required
            className="rounded-xl border border-line bg-surface px-4 py-3"
          />
        </label>
      ))}
      <select
        name="method"
        aria-label="Interest method"
        className="rounded-xl border border-line bg-surface px-4 py-3"
      >
        <option value="reducing">Reducing balance</option>
        <option value="flat">Flat</option>
      </select>
      <button className="rounded-full bg-brand py-3 font-semibold text-on-brand">Save terms</button>
      {notice && <p role="status">{notice}</p>}
    </form>
  );
}
