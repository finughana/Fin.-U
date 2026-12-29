const box = 'w-full rounded-xl border border-line bg-surface px-4 py-2';
const main = 'rounded-full bg-brand px-5 py-2 font-semibold text-on-brand disabled:opacity-50';
const open = ['submitted', 'under_review', 'verification_required', 'info_required', 'assessment'];

function Select({ name, label, options }) {
  return (
    <select name={name} aria-label={label} className={box}>
      {options.map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </select>
  );
}

// Shows only the steps this role can take at this stage. The server checks again.
export default function Actions({ status, role, officers, busy, onSubmit }) {
  const admin = ['admin', 'super_admin'].includes(role);
  const officer = admin || role === 'loan_officer';
  const can = {
    assign: admin && open.includes(status) && officers.length > 0,
    verify:
      (admin || role === 'verification_officer') &&
      ['under_review', 'verification_required'].includes(status),
    assess: officer && status === 'assessment',
    info: officer && ['under_review', 'assessment'].includes(status),
    approve: admin && status === 'assessment',
    reject: admin && open.includes(status),
  };
  if (!Object.values(can).some(Boolean)) {
    return <p className="rounded-2xl glass p-5">There is nothing for you to do at this stage.</p>;
  }
  const button = (value, text, style = main) => (
    <button value={value} disabled={busy} className={style}>
      {text}
    </button>
  );

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-2xl glass p-5">
      <h3 className="text-lg font-extrabold text-accent">Your decision</h3>
      <textarea
        name="note"
        rows="3"
        aria-label="Note"
        placeholder="Note. The applicant sees it on rejection or an information request."
        className={box}
      />
      {can.assign && (
        <div className="flex flex-wrap gap-2">
          <Select
            name="officerId"
            label="Loan officer"
            options={officers.map((o) => [o.id, o.full_name])}
          />
          {button('assign', 'Assign officer')}
        </div>
      )}
      {can.verify && (
        <div className="flex flex-wrap gap-2">
          <Select
            name="outcome"
            label="Verification outcome"
            options={[
              ['passed', 'Passed'],
              ['failed', 'Failed'],
              ['more_info', 'Needs more information'],
            ]}
          />
          {button('verify', 'Save verification')}
        </div>
      )}
      {can.assess && (
        <div className="flex flex-col gap-2">
          <Select
            name="recommendation"
            label="Recommendation"
            options={[
              ['approve', 'Recommend approval'],
              ['reject', 'Recommend rejection'],
              ['escalate', 'Escalate'],
            ]}
          />
          <input
            name="amount"
            type="number"
            step="0.01"
            aria-label="Recommended amount"
            placeholder="Recommended amount (GH₵)"
            className={box}
          />
          {button('assess', 'Save assessment')}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {can.approve && button('approve', 'Approve')}
        {can.info &&
          button(
            'request_info',
            'Ask for information',
            'rounded-full border-2 border-accent px-5 py-2 font-semibold text-accent',
          )}
        {can.reject &&
          button(
            'reject',
            'Reject',
            'rounded-full border-2 border-red-700 px-5 py-2 font-semibold text-red-700',
          )}
      </div>
    </form>
  );
}
