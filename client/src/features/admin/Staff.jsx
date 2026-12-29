import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api.js';

const roles = ['customer', 'loan_officer', 'verification_officer', 'finance_officer', 'admin'];

export default function Staff({ user }) {
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ loading: true });
  const [notice, setNotice] = useState('');
  const load = useCallback(() => {
    api.staff(page).then(setState, (err) => setState({ error: err.message }));
  }, [page]);
  useEffect(load, [load]);
  if (state.loading) return <p role="status">Loading…</p>;
  if (state.error) return <p role="alert">{state.error}</p>;

  function save(event, person) {
    event.preventDefault();
    const role = new FormData(event.target).get('role');
    if (!window.confirm(`Make ${person.full_name} a ${role.replaceAll('_', ' ')}?`)) return;
    api.setRole(person.id, role).then(
      () => {
        setNotice('Role saved');
        load();
      },
      (err) => setNotice(err.message),
    );
  }
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <h1 className="text-4xl font-extrabold text-accent">Staff and roles</h1>
      {notice && <p role="status">{notice}</p>}
      {!state.users.length && <p>No users on this page.</p>}
      {state.users.map((person) => (
        <form
          key={person.id}
          onSubmit={(e) => save(e, person)}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl glass p-5"
        >
          <div className="min-w-0">
            <strong>{person.full_name}</strong>
            <p className="break-all text-muted">{person.email}</p>
          </div>
          {String(person.id) === String(user.id) || person.role === 'super_admin' ? (
            <span>{person.role.replaceAll('_', ' ')}</span>
          ) : (
            <div className="flex gap-2">
              <select
                name="role"
                aria-label="Role"
                defaultValue={person.role}
                className="rounded-xl border border-line bg-surface px-3 py-2"
              >
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {r.replaceAll('_', ' ')}
                  </option>
                ))}
              </select>
              <button className="rounded-full bg-brand px-5 py-2 font-semibold text-on-brand">
                Save
              </button>
            </div>
          )}
        </form>
      ))}
      <div className="flex gap-4 underline">
        {page > 1 && <button onClick={() => setPage(page - 1)}>Previous</button>}
        {state.users.length === 20 && <button onClick={() => setPage(page + 1)}>Next</button>}
      </div>
    </div>
  );
}
