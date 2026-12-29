import Documents from '../../components/Documents.jsx';

const open = ['draft', 'submitted', 'info_required'];
const stages = ['Saved', 'Submitted', 'Review', 'Decision'];
const stageOf = {
  draft: 0,
  submitted: 1,
  under_review: 2,
  verification_required: 2,
  info_required: 2,
  assessment: 2,
};

export default function ApplicationCard({ application: a, onAction }) {
  const stage = stageOf[a.status] ?? 3;
  const withdrawn = a.status === 'withdrawn';

  function withdraw() {
    if (window.confirm('Withdraw this application?')) onAction(a.id, 'withdraw');
  }
  function reply(event) {
    event.preventDefault();
    onAction(a.id, 'respond', Object.fromEntries(new FormData(event.target)));
  }

  return (
    <li className="rounded-3xl glass p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-accent">{a.product}</h2>
          <p className="break-all text-muted">{a.reference || 'Not submitted yet'}</p>
        </div>
        <p className="text-2xl font-semibold">GH₵{(a.amount / 100).toLocaleString('en-GH')}</p>
      </div>
      <p className="mt-3 inline-block rounded-full bg-tint px-4 py-1 font-semibold first-letter:uppercase">
        {a.status.replaceAll('_', ' ')}
      </p>
      {!withdrawn && (
        <ol className="mt-4 grid grid-cols-4 gap-2 text-xs sm:text-sm">
          {stages.map((label, i) => (
            <li
              key={label}
              className={`border-t-4 pt-1 ${i <= stage ? 'border-brand font-semibold' : 'border-line text-muted'}`}
            >
              {label}
            </li>
          ))}
        </ol>
      )}
      {a.note && <p className="mt-4 rounded-xl bg-amber-50 p-4">Message from FIN. U: {a.note}</p>}
      {a.status === 'info_required' && (
        <form onSubmit={reply} className="mt-3 flex flex-wrap gap-2">
          <input
            name="note"
            required
            aria-label="Your reply"
            placeholder="Your reply"
            className="min-w-0 flex-1 rounded-xl border border-line px-4 py-2"
          />
          <button className="rounded-full bg-brand px-5 py-2 text-on-brand">Send reply</button>
        </form>
      )}
      <div className="mt-5">
        <Documents applicationId={a.id} canUpload={['draft', 'info_required'].includes(a.status)} />
      </div>
      <div className="mt-5 flex flex-wrap gap-4">
        {a.status === 'draft' && (
          <button
            className="rounded-full bg-brand px-6 py-3 font-semibold text-on-brand"
            onClick={() => onAction(a.id, 'submit')}
          >
            Submit application
          </button>
        )}
        {open.includes(a.status) && (
          <button className="text-muted underline" onClick={withdraw}>
            Withdraw
          </button>
        )}
      </div>
    </li>
  );
}
