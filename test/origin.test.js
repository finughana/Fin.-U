import test from 'node:test';
import assert from 'node:assert/strict';
import { checkOrigin } from '../server/middleware/origin.js';

const run = (method, origin) => {
  let code = 200;
  const res = { status: (c) => ((code = c), res), json: () => res };
  checkOrigin('https://finu.example')({ method, get: () => origin }, res, () => {});
  return code;
};

test('origin check', () => {
  assert.equal(run('GET', undefined), 200);
  assert.equal(run('POST', 'https://finu.example'), 200);
  assert.equal(run('POST', 'https://evil.example'), 403);
  assert.equal(run('POST', undefined), 403);
});
