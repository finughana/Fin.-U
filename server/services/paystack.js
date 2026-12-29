import { createHmac, timingSafeEqual } from 'node:crypto';

async function call(path, body) {
  const res = await fetch(`https://api.paystack.co${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const json = await res.json();
  if (!res.ok || !json.status) throw new Error(`Paystack returned ${res.status}`);
  return json.data;
}

export const initialize = (body) => call('/transaction/initialize', body);
export const verify = (reference) => call(`/transaction/verify/${encodeURIComponent(reference)}`);

export function validSignature(raw, signature) {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key || !Buffer.isBuffer(raw) || typeof signature !== 'string') return false;
  const expected = Buffer.from(createHmac('sha512', key).update(raw).digest('hex'));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
