import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHmac } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';

process.env.APP_URL = 'http://app.test';
process.env.JWT_SECRET = 'x'.repeat(40);

test('sign up, verify, roles and password reset', async (t) => {
  const db = new PGlite();
  await db.exec(await readFile(new URL('../schema.sql', import.meta.url), 'utf8'));
  await db.exec(
    await readFile(new URL('../migrations/001_interest_method.sql', import.meta.url), 'utf8'),
  );
  const query = async (sql, args) => {
    const r = await db.query(sql, args);
    return { rows: r.rows, rowCount: r.affectedRows || r.rows.length };
  };
  const { pool } = await import('../server/db.js');
  pool.query = query;
  pool.connect = async () => ({ query, release() {} });

  const realFetch = globalThis.fetch;
  let token;
  let charge;
  process.env.PAYSTACK_SECRET_KEY = 'sk_test_fake';
  process.env.GOOGLE_CLIENT_ID = 'client-id';
  globalThis.fetch = async (url, options) => {
    if (String(url).includes('oauth2.googleapis.com')) {
      const claims = {
        aud: 'client-id',
        iss: 'https://accounts.google.com',
        exp: 4102444800,
        email_verified: true,
        email: 'kofi@gmail.com',
        name: 'Kofi',
      };
      const id_token = `x.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.x`;
      return { ok: true, json: async () => ({ id_token }) };
    }
    if (String(url).includes('paystack.co')) {
      if (options.body) charge = JSON.parse(options.body);
      const data = options.body
        ? { authorization_url: 'https://checkout.test' }
        : { status: 'success', amount: charge.amount, currency: 'GHS' };
      return { ok: true, json: async () => ({ status: true, data }) };
    }
    if (!String(url).includes('resend.com')) return realFetch(url, options);
    token = JSON.parse(options.body).html.match(/#([a-f0-9]{64})/)[1];
    return { ok: true };
  };
  const { default: app } = await import('../server/app.js');
  const server = app.listen(0);
  t.after(() => server.close());

  const call = async (path, body, cookie = '', method = body ? 'POST' : 'GET') => {
    const res = await realFetch(`http://localhost:${server.address().port}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', Origin: 'http://app.test', Cookie: cookie },
      body: body && JSON.stringify(body),
    });
    return { status: res.status, cookie: res.headers.get('set-cookie')?.split(';')[0] };
  };
  const email = 'ama@example.com';
  const login = (password) => call('/auth/login', { email, currentPassword: password });

  const signup = { fullName: 'Ama Test', email, phone: '0240000000', password: 'first-password' };
  assert.equal((await call('/auth/register', signup)).status, 202);
  assert.equal((await login('first-password')).status, 403);
  assert.equal((await call('/auth/verify', { token })).status, 200);
  assert.equal((await call('/auth/verify', { token })).status, 400);
  const { cookie, status } = await login('first-password');
  assert.equal(status, 200);
  assert.equal((await call('/staff', undefined, cookie)).status, 403);
  await query("UPDATE users SET role = 'super_admin'");
  assert.equal((await call('/staff', undefined, cookie)).status, 200);

  process.env.LENDING_ENABLED = 'true';
  await query("UPDATE users SET role = 'customer'");
  const form = {
    product: 'STU',
    date_of_birth: '2000-01-01',
    amount: '500',
    monthly_income: '100',
    monthly_expenses: '50',
    existing_debts: '0',
  };
  for (const n of [
    'address',
    'id_type',
    'id_number',
    'institution',
    'programme',
    'level',
    'student_number',
    'purpose',
    'repayment_source',
  ])
    form[n] = 'Test';
  form.graduation_date = '2028-06-01';
  assert.equal((await call('/applications', form, cookie)).status, 201);
  assert.equal((await call('/applications/1/submit', {}, cookie)).status, 409); // no ID yet
  const { storage } = await import('../server/services/cloudinary.js');
  storage.put = async () => 'finu/test';
  const send = async (content) => {
    const body = new FormData();
    body.append('kind', 'identification');
    body.append('file', new Blob([content], { type: 'application/pdf' }), 'id.pdf');
    const res = await realFetch(
      `http://localhost:${server.address().port}/api/documents/application/1`,
      { method: 'POST', headers: { Origin: 'http://app.test', Cookie: cookie }, body },
    );
    return res.status;
  };
  assert.equal(await send('not a pdf'), 400);
  assert.equal(await send('%PDF-1.4'), 201);
  assert.equal((await call('/applications/1/submit', {}, cookie)).status, 200);
  assert.equal((await call('/applications/1/submit', {}, cookie)).status, 409);
  assert.match(
    (await query('SELECT reference FROM applications')).rows[0].reference,
    /^FINU-STU-\d{4}-00001$/,
  );

  const act = (action, body) => call(`/review/1/${action}`, body, cookie);
  assert.equal((await call('/review', undefined, cookie)).status, 403);
  await query("UPDATE users SET role = 'loan_officer'");
  assert.equal((await call('/review/1', undefined, cookie)).status, 404);
  await query("UPDATE users SET role = 'admin'");
  assert.equal((await act('approve', {})).status, 409);
  await query("UPDATE users SET role = 'loan_officer'");
  assert.equal((await call('/documents/1/file', undefined, cookie)).status, 404); // not assigned
  await query("UPDATE users SET role = 'admin'");
  await query("UPDATE applications SET status = 'under_review'");
  assert.equal((await act('verify', { outcome: 'passed', note: 'ok' })).status, 200);
  const assessment = { recommendation: 'approve', amount: '400', note: 'ok' };
  assert.equal((await act('assess', assessment)).status, 200);
  assert.equal((await act('approve', {})).status, 409); // own assessment

  const as = (role) => query('UPDATE users SET role = $1 WHERE id = 1', [role]);
  await query(`INSERT INTO users (full_name, email, password_hash) VALUES ('B', 'b@x.co', 'x')`);
  await query('UPDATE assessments SET officer_id = (SELECT max(id) FROM users)');
  assert.equal((await act('approve', {})).status, 200);
  await as('super_admin');
  const post = (path, body = {}) => call(`/loans/${path}`, body, cookie);
  assert.equal((await post('1/issue')).status, 409); // no terms yet
  const terms = { min: '100', max: '1000', rate: '2', fee: '1', months: '3', method: 'reducing' };
  assert.equal((await post('products/STU', terms)).status, 200);
  assert.equal((await post('1/issue')).status, 200);
  await as('customer');
  assert.equal((await post('1/accept')).status, 200);
  await as('super_admin');
  assert.equal((await post('1/disburse', { reference: 'TEST-001' })).status, 200);
  assert.equal((await post('1/disburse', { reference: 'TEST-002' })).status, 409);
  const sum = await query(
    'SELECT sum(principal)::int AS p, count(*)::int AS n FROM repayment_schedules',
  );
  assert.deepEqual(sum.rows[0], { p: 40000, n: 3 });

  await as('customer');
  assert.equal(
    (await call('/payments/start/1', { option: 'next', amount: 1 }, cookie)).status,
    200,
  );
  assert.ok(charge.amount > 1); // the server sets the price
  const payload = JSON.stringify({
    event: 'charge.success',
    data: { reference: charge.reference },
  });
  const hook = async (key) =>
    (
      await realFetch(`http://localhost:${server.address().port}/api/payments/webhook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-paystack-signature': createHmac('sha512', key).update(payload).digest('hex'),
        },
        body: payload,
      })
    ).status;
  assert.equal(await hook('wrong'), 401);
  assert.equal(await hook('sk_test_fake'), 200);
  assert.equal(await hook('sk_test_fake'), 200);
  const paid = await query('SELECT sum(paid)::int AS p FROM repayment_schedules');
  assert.equal(paid.rows[0].p, charge.amount); // credited once

  assert.equal((await call('/reports', undefined, cookie)).status, 403);
  await as('admin');
  await query('UPDATE repayment_schedules SET due_date = current_date - 5');
  const report = await realFetch(`http://localhost:${server.address().port}/api/reports`, {
    headers: { Cookie: cookie },
  }).then((r) => r.json());
  assert.equal(report.totals.overdue_loans, 1);
  assert.equal(report.overdue[0].days, 5);

  const google = async (state) =>
    realFetch(
      `http://localhost:${server.address().port}/api/auth/google/callback?code=c&state=${state}`,
      { redirect: 'manual', headers: { Cookie: 'oauth_state=abc' } },
    );
  assert.equal((await google('wrong')).headers.get('location'), '/login?error=google');
  assert.equal((await google('abc')).headers.get('location'), '/applications');

  await call('/auth/forgot', { email });
  await new Promise((r) => setTimeout(r, 20));
  assert.equal((await call('/auth/reset', { token, password: 'second-password' })).status, 200);
  assert.equal((await call('/auth/me', undefined, cookie)).status, 401);
  assert.equal((await login('second-password')).status, 200);
});

test('application input is rejected when the loan type is unknown', async () => {
  const { parseApplication } = await import('../server/middleware/application.js');
  let code;
  const res = { status: (c) => ((code = c), res), json: () => res };
  await parseApplication({ body: { product: '__proto__' } }, res, () => {});
  assert.equal(code, 400);
});
