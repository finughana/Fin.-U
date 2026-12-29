import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

const kinds = [
  'identification',
  'student_proof',
  'business_registration',
  'bank_statement',
  'proof_of_address',
  'income_evidence',
];

export default function Documents({ applicationId, canUpload }) {
  const [state, setState] = useState({ loading: true });
  const [notice, setNotice] = useState('');
  const load = useCallback(() => {
    api.documents(applicationId).then(
      (data) => setState({ items: data.documents }),
      (err) => setState({ error: err.message }),
    );
  }, [applicationId]);
  useEffect(load, [load]);

  function submit(event) {
    event.preventDefault();
    const form = event.target;
    setNotice('Uploading…');
    api.upload(applicationId, new FormData(form)).then(
      () => {
        setNotice('Uploaded');
        form.reset();
        load();
      },
      (err) => setNotice(err.message),
    );
  }

  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-bold">Documents</h3>
      {state.loading && <p role="status">Loading…</p>}
      {state.error && <p role="alert">{state.error}</p>}
      {state.items?.length === 0 && <p>No documents yet.</p>}
      {state.items?.map((d) => (
        <a
          key={d.id}
          href={`/api/documents/${d.id}/file`}
          target="_blank"
          rel="noreferrer"
          className="rounded-xl bg-tint px-4 py-2 font-semibold first-letter:uppercase hover:underline"
        >
          {d.kind.replaceAll('_', ' ')}
        </a>
      ))}
      {canUpload && (
        <form onSubmit={submit} className="flex flex-col gap-2">
          {/* "kind" comes before the file so the server receives it */}
          <select
            name="kind"
            aria-label="Document type"
            className="rounded-xl border border-line bg-surface px-4 py-2"
          >
            {kinds.map((k) => (
              <option key={k} value={k}>
                {k.replaceAll('_', ' ')}
              </option>
            ))}
          </select>
          <input name="file" type="file" aria-label="File" accept=".pdf,.jpg,.jpeg,.png" required />
          <button className="self-start rounded-full border-2 border-accent px-5 py-2 font-semibold text-accent">
            Upload document
          </button>
        </form>
      )}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
