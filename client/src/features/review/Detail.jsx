import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api.js';
import Documents from '../../components/Documents.jsx';
import Facts from './Facts.jsx';
import Actions from './Actions.jsx';

export default function Detail({ id, user, officers, onChange }) {
  const [state, setState] = useState({ loading: true });
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    api.reviewDetail(id).then(
      (data) => setState({ data }),
      (err) => setState({ error: err.message }),
    );
  }, [id]);
  useEffect(load, [load]);
  if (state.loading) return <p role="status">Loading…</p>;
  if (state.error) return <p role="alert">{state.error}</p>;
  const { application: a, personal, profile, verifications, assessments, history } = state.data;

  function submit(event) {
    event.preventDefault();
    const action = event.nativeEvent.submitter.value;
    if (
      ['approve', 'reject'].includes(action) &&
      !window.confirm(`Confirm: ${action} ${a.reference}?`)
    )
      return;
    setBusy(true);
    api
      .reviewAction(id, action, Object.fromEntries(new FormData(event.target)))
      .then(
        () => {
          setNotice('Saved');
          load();
          onChange();
        },
        (err) => setNotice(err.message),
      )
      .finally(() => setBusy(false));
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h2 className="break-all text-2xl font-extrabold text-accent">{a.reference}</h2>
      {notice && (
        <p role="status" className="rounded-xl bg-amber-50 p-3 font-semibold">
          {notice}
        </p>
      )}
      <Actions
        status={a.status}
        role={user.role}
        officers={officers}
        busy={busy}
        onSubmit={submit}
      />
      <Facts title="Application" rows={[a, a.financials]} />
      <Facts title="Applicant" rows={[personal, profile].filter(Boolean)} />
      <div className="rounded-2xl glass p-5">
        <Documents applicationId={id} />
      </div>
      <Facts title="Verification" rows={verifications} />
      <Facts title="Assessment" rows={assessments} />
      <Facts title="History" rows={history} />
    </div>
  );
}
