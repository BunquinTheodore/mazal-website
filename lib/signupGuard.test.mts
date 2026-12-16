// Run: node --test lib/signupGuard.test.mts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allow, idempotencyKey, imageExtension, isSameOrigin, PER_IP } from './signupGuard.ts';

const h = (v: Record<string, string>) => new Headers(v);

test('origin', () => {
  assert.ok(isSameOrigin(h({ 'sec-fetch-site': 'same-origin', origin: 'https://preview.test' })));
  assert.ok(!isSameOrigin(h({ 'sec-fetch-site': 'cross-site' })));
  assert.ok(!isSameOrigin(h({ 'sec-fetch-site': 'same-site' })));
  assert.ok(isSameOrigin(h({ origin: 'https://a.test', host: 'a.test' })));
  assert.ok(!isSameOrigin(h({ origin: 'https://evil.test', host: 'a.test' })));
  assert.ok(!isSameOrigin(h({ origin: 'null', host: 'a.test' })));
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

test('idempotency key follows the content', () => {
  const f = Uint8Array.of(1);
  assert.equal(idempotencyKey('a', { n: 1 }, f), idempotencyKey('a', { n: 1 }, f));
  assert.notEqual(idempotencyKey('a', { n: 1 }, f), idempotencyKey('a', { n: 2 }, f));
  assert.notEqual(idempotencyKey('a', { n: 1 }, f), idempotencyKey('a', { n: 1 }, Uint8Array.of(2)));
  assert.ok(idempotencyKey('workshop-signup', {}).length <= 256);
});
