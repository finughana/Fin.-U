async function call(path, body, method = body ? 'POST' : 'GET') {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? {} : await res.json().catch(() => ({}));
  if (!res.ok)
    throw Object.assign(new Error(data.error || 'Cannot reach FIN. U'), { status: res.status });
  return data;
}

async function upload(id, form) {
  const res = await fetch(`/api/documents/application/${id}`, { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Upload failed');
  return data;
}

export const api = {
  upload,
  reports: (page) => call(`/reports?page=${page}`),
  staff: (page) => call(`/staff?page=${page}`),
  setRole: (id, role) => call(`/staff/${id}/role`, { role }, 'PATCH'),
  pay: (id, option) => call(`/payments/start/${id}`, { option }),
  checkPayment: (ref) => call(`/payments/verify/${encodeURIComponent(ref)}`, {}),
  loans: (view) => call(`/loans/${view}`),
  loanAction: (id, action, body = {}) => call(`/loans/${id}/${action}`, body),
  saveTerms: (code, body) => call(`/loans/products/${code}`, body),
  documents: (id) => call(`/documents/application/${id}`),
  me: () => call('/auth/me'),
  config: () => call('/config'),
  applications: (page) => call(`/applications?page=${page}`),
  apply: (body) => call('/applications', body),
  applicationAction: (id, action, body = {}) => call(`/applications/${id}/${action}`, body),
  queue: (page) => call(`/review?page=${page}`),
  reviewDetail: (id) => call(`/review/${id}`),
  reviewAction: (id, action, body) => call(`/review/${id}/${action}`, body),
  logout: () => call('/auth/logout', {}),
  auth: (action, body) => call(`/auth/${action}`, body),
};
