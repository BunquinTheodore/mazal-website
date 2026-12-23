// Run: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allow, errorName, idempotencyKey, imageExtension, isSameOrigin, manyLines, MAX_KEYS, oneLine, PER_IP, readCapped, readForm } from './signupGuard.ts';

const h = (v: Record<string, string>) => new Headers(v);

test('origin', () => {
  assert.ok(isSameOrigin(h({ 'sec-fetch-site': 'same-origin', origin: 'https://preview.test' })));
  assert.ok(!isSameOrigin(h({ 'sec-fetch-site': 'cross-site' })));
  assert.ok(!isSameOrigin(h({ 'sec-fetch-site': 'same-site' })));
  assert.ok(isSameOrigin(h({ origin: 'https://a.test', host: 'a.test' })));
  assert.ok(!isSameOrigin(h({ origin: 'https://evil.test', host: 'a.test' })));
  assert.ok(!isSameOrigin(h({ origin: 'null', host: 'a.test' })));
});

test('origin follows the host the visitor is on, with and without www', () => {
  for (const host of ['www.joinmazal.org', 'joinmazal.org', 'localhost:3000']) {
    assert.ok(isSameOrigin(h({ origin: `https://${host}`, host })));
    assert.ok(!isSameOrigin(h({ origin: `https://${host}.evil.test`, host })));
  }
});

test('image type comes from the bytes', () => {
  assert.equal(imageExtension(Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)), 'png');
  assert.equal(imageExtension(Uint8Array.of(0xff, 0xd8, 0xff, 0xe0)), 'jpg');
  assert.equal(imageExtension(new TextEncoder().encode('<script>')), null);
  assert.equal(imageExtension(new Uint8Array()), null);
});

test('rate limit is per address and expires', () => {
  for (let i = 0; i < PER_IP; i++) assert.ok(allow('1.1.1.1', 1000));
  assert.ok(!allow('1.1.1.1', 1000));
  assert.ok(allow('2.2.2.2', 1000));
  assert.ok(allow('1.1.1.1', 1000 + 10 * 60 * 1000));
});

test('rate limit remembers a fixed number of addresses, and the newest ones', () => {
  const now = 10_000_000;
  assert.ok(allow('first', now, 1));
  for (let i = 0; i < MAX_KEYS - 2; i++) allow(`other ${i}`, now, 1);
  assert.ok(!allow('first', now, 1), 'still remembered, and used just now');
  for (let i = 0; i < 10; i++) allow(`more ${i}`, now, 1);
  assert.ok(!allow('first', now, 1));
  for (let i = 0; i < MAX_KEYS; i++) allow(`flood ${i}`, now, 1);
  assert.ok(allow('first', now, 1), 'pushed out by newer ones');
});

test('idempotency key follows the content', () => {
  const f = Uint8Array.of(1);
  assert.equal(idempotencyKey('a', { n: 1 }, f), idempotencyKey('a', { n: 1 }, f));
  assert.notEqual(idempotencyKey('a', { n: 1 }, f), idempotencyKey('a', { n: 2 }, f));
  assert.notEqual(idempotencyKey('a', { n: 1 }, f), idempotencyKey('a', { n: 1 }, Uint8Array.of(2)));
  assert.ok(idempotencyKey('workshop-signup', {}).length <= 256);
});

test('typed text loses what cannot be seen and keeps every real letter', () => {
  assert.equal(oneLine('  Ana\t Mari\u0301a\u00A0 Pen\u0303a-O\u2019Neil  '), 'Ana Mari\u0301a Pen\u0303a-O\u2019Neil');
  assert.equal(oneLine('a\u202Eb\u2066c\u200Bd\uFEFFe\u0085f\r\ng\u2028h'), 'abcde f g h');
  assert.equal(oneLine(new File(['x'], 'x')), '');
  assert.equal(oneLine(null), '');
  assert.equal(manyLines(' one\r\ntwo \u0007\r\n\r\nthree\u202E '), 'one\ntwo\n\nthree');
});

test('a body is read up to its limit', async () => {
  const post = (body: BodyInit | null, headers = {}) => new Request('https://a.test', { method: 'POST', body, headers });
  assert.equal((await readCapped(post('12345'), 5))?.toString(), '12345');
  assert.equal(await readCapped(post('123456'), 5), null);
  assert.equal((await readCapped(post(null), 5))?.length, 0);
  const form = new FormData();
  form.set('name', 'Ana');
  assert.equal((await readForm(post(form)))?.get('name'), 'Ana');
  await assert.rejects(readForm(post('x')));
});

test('a log line gets the name of an error, never its message', () => {
  assert.equal(errorName({ name: 'validation_error', message: 'ana@example.com' }), 'validation_error');
  assert.equal(errorName(new TypeError('ana@example.com')), 'TypeError');
  for (const odd of [null, 'ana@example.com', {}, { name: 'ana@example.com' }, { name: 5 }]) assert.equal(errorName(odd), 'unknown');
});
