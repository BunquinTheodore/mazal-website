import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listAddress, parseSignup, rateKey, seatMail, teamMail, SESSIONS } from '../lib/mazalSignup.ts';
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

test('an address is plain ASCII, so it cannot pretend to be another one', () => {
  const accepts = (email) => parseSignup({ kind: 'package', email }).ok;
  for (const good of ['a@b.co', "o'neil@example.com", 'a.b+c_d-e@mail.example.co.uk', '1234@example.com', 'x@xn--bcher-kva.example']) assert.equal(accepts(good), true, good);
  for (const bad of [
    '\u0430na@example.com', 'ana@ex\u0430mple.com', 'an\u200Ba@example.com', '\u202Eana@example.com', '"ana"@example.com', '=ana@example.com', '+ana@example.com', '-ana@example.com',
    'ana@127.0.0.1', 'ana@example..com', 'ana@-example.com', 'ana@example', 'ana@example.com@b.co', 'ana @example.com', 'ana@example.com?x', `${'a'.repeat(65)}@example.com`,
  ]) assert.equal(accepts(bad), false, JSON.stringify(bad));
});

test('flags the honeypot', () => {
  assert.equal(parseSignup({ ...pkg, mz_trap: 'spam' }).value.bot, true);
  assert.equal(parseSignup({ ...pkg, website: 'https://autofilled.example' }).value.bot, false);
});

test('address variants of one inbox share a rate limit bucket', () => {
  assert.equal(rateKey('vic.tim+1@gmail.com'), rateKey('victim@gmail.com'));
  assert.equal(rateKey('a+9@work.ph'), 'a@work.ph');
  assert.notEqual(rateKey('a.b@work.ph'), rateKey('ab@work.ph'));
  assert.equal(rateKey('vic.tim+1@googlemail.com'), rateKey('victim@gmail.com'));
});

test('an inbox has one spelling on the mailing list, where that is known for sure', () => {
  for (const [typed, listed] of [
    ['a.na+shop@gmail.com', 'ana@gmail.com'],
    ['ana@googlemail.com', 'ana@gmail.com'],
    ['a.na+x@outlook.com', 'a.na@outlook.com'],
    ['a.na@work.ph', 'a.na@work.ph'],
    ['ana+x@work.ph', null],
  ]) assert.equal(listAddress(typed), listed, typed);
});

test('answers outside the quiz options never reach an email', () => {
  const r = parseSignup({ ...pkg, experience: '<script>x</script>', holding_back: 'i keep losing', commitment: 'http://evil.test' });
  const html = teamMail(r.value).html;
  assert.match(html, /i keep losing/);
  assert.doesNotMatch(html, /script|evil/);
});

test('the team email escapes the visitor address', () => {
  const r = parseSignup({ kind: 'package', email: "a'&b@ex.co" });
  assert.match(teamMail(r.value).html, /a&#39;&amp;b@ex.co/);
});

test('the seat email carries the Discord invite and the right subject', () => {
  const mail = seatMail(parseSignup({ kind: 'booking', email: 'a@b.co', session: '2027 kickoff, january 9' }).value);
  assert.match(mail.html, /discord\.com\/invite\/joinmazal/);
  assert.match(mail.subject, /2027 kickoff/);
  assert.match(mail.text, /venue on January 2/);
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
