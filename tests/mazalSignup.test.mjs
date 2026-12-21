import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSignup, rateKey, visitorMail, teamMail, SESSIONS } from '../lib/mazalSignup.ts';
import { turnstileKeys, verifyTurnstile } from '../lib/turnstile.ts';

const pkg = { kind: 'package', email: ' You@Example.com ' };

test('accepts a package signup and normalises the email', () => {
  const r = parseSignup(pkg);
  assert.equal(r.ok, true);
  assert.equal(r.value.email, 'you@example.com');
  assert.equal(r.value.session, '');
});

test('accepts every session offered on the page', () => {
  for (const s of Object.keys(SESSIONS)) {
    assert.equal(parseSignup({ kind: 'booking', email: 'a@b.co', session: s }).ok, true);
  }
});

test('rejects forged session names, including prototype keys', () => {
  for (const s of ['', 'free money', 'toString', '__proto__', '<b>x</b>']) {
    assert.equal(parseSignup({ kind: 'booking', email: 'a@b.co', session: s }).ok, false);
  }
});

test('rejects bad kinds, bad emails and non objects', () => {
  for (const b of [null, 'x', { kind: 'other', email: 'a@b.co' }, { kind: 'package', email: 'nope' }, { kind: 'package', email: 'a@b.co,c@d.co' }, { kind: 'package', email: 'a@b.co\nbcc:x@y.co' }]) {
    assert.equal(parseSignup(b).ok, false);
  }
});

test('flags the honeypot', () => {
  assert.equal(parseSignup({ ...pkg, mz_trap: 'spam' }).value.bot, true);
  assert.equal(parseSignup({ ...pkg, website: 'https://autofilled.example' }).value.bot, false);
});

test('address variants of one inbox share a rate limit bucket', () => {
  assert.equal(rateKey('vic.tim+1@gmail.com'), rateKey('victim@gmail.com'));
  assert.equal(rateKey('a+9@work.ph'), 'a@work.ph');
  assert.notEqual(rateKey('a.b@work.ph'), rateKey('ab@work.ph'));
});

test('answers outside the quiz options never reach an email', () => {
  const r = parseSignup({ ...pkg, experience: '<script>x</script>', holding_back: 'i keep losing', commitment: 'http://evil.test' });
  const html = teamMail(r.value).html;
  assert.match(html, /i keep losing/);
  assert.doesNotMatch(html, /script|evil/);
});

test('the team email escapes the visitor address', () => {
  const r = parseSignup({ kind: 'package', email: 'a"&b@ex.co' });
  assert.match(teamMail(r.value).html, /a&quot;&amp;b@ex.co/);
});

test('visitor emails carry the Discord invite and the right subject', () => {
  const a = visitorMail(parseSignup(pkg).value);
  assert.match(a.html, /discord\.com\/invite\/joinmazal/);
  const b = visitorMail(parseSignup({ kind: 'booking', email: 'a@b.co', session: '2027 kickoff, january 9' }).value);
  assert.match(b.subject, /2027 kickoff/);
  assert.match(b.text, /venue on January 2/);
});

test('the human check is on only when both keys are set', () => {
  assert.equal(turnstileKeys({}), null);
  assert.equal(turnstileKeys({ TURNSTILE_SITE_KEY: 'a' }), null);
  assert.deepEqual(turnstileKeys({ TURNSTILE_SITE_KEY: 'a', TURNSTILE_SECRET_KEY: 'b' }), { siteKey: 'a', secret: 'b' });
});

test('the human check fails closed', async () => {
  const reply = (success) => async () => Response.json({ success });
  assert.equal(await verifyTurnstile('t', 's', null, reply(true)), true);
  assert.equal(await verifyTurnstile('t', 's', null, reply(false)), false);
  assert.equal(await verifyTurnstile(undefined, 's', null, reply(true)), false);
  assert.equal(await verifyTurnstile('t', 's', null, async () => { throw new Error('offline'); }), false);
});
