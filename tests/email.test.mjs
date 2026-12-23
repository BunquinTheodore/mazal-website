import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { kitMail } from '../lib/kitMail.ts';
import { isListId, joinList, leaveList, retry } from '../lib/mailingList.ts';
import { TOPICS } from '../lib/lessons.ts';
import { problems, readSeries, saveTemplate, workflow } from '../scripts/email-series.mjs';

const ID = '520784e2-887d-4c25-b53c-4ad46ad38100';
const lessons = TOPICS.flatMap((t) => t.lessons);

test('the kit email links the kit, the Discord and the risk line, with no leftovers', () => {
  const { html, text, from, subject } = kitMail(ID);
  assert.equal(from, 'MAZAL <hello@joinmazal.org>');
  assert.equal(subject, "you're in. here's your free mazal kit");
  for (const body of [html, text]) {
    assert.match(body, /https:\/\/www\.joinmazal\.org\/kit/);
    assert.match(body, /https:\/\/discord\.gg\/joinmazal/);
    assert.match(body, /[Nn]ot financial advice/);
    assert.match(body, /we earn a share of the fees/);
    assert.doesNotMatch(body, /\$\{|\[KIT LINK\]|\[UNSUBSCRIBE|undefined|href="#"|data:image/);
  }
});

test('every picture in the kit email exists on the site', () => {
  const files = [...kitMail(ID).html.matchAll(/<img src="https:\/\/www\.joinmazal\.org(\/mail\/[^"]+)"/g)].map((m) => m[1]);
  assert.equal(files.length, 9);
  for (const file of files) assert.ok(existsSync(`public${file}`), file);
});

test('every file on the kit page exists', () => {
  const page = readFileSync('app/kit/page.tsx', 'utf8');
  const files = [...page.matchAll(/href: '(\/kit\/[^']+)'/g)].map((m) => m[1]);
  assert.equal(files.length, 3);
  for (const file of files) assert.ok(existsSync(`public${file}`), file);
});

test('the kit email can be stopped, by link and by the mail app button', () => {
  const mail = kitMail(ID);
  assert.match(mail.html, new RegExp(`href="https://www.joinmazal.org/stop\\?c=${ID}"`));
  assert.equal(mail.headers['List-Unsubscribe'], `<https://www.joinmazal.org/api/stop?c=${ID}>`);
  assert.equal(mail.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
  const without = kitMail(null);
  assert.match(without.html, /Reply "stop"/);
  assert.equal(without.headers, undefined);
});

test('joining the list never re-adds someone who is already on it', async () => {
  const calls = [];
  const contacts = (found, added) => ({
    get: async (q) => (calls.push(['get', q]), found),
    create: async (q) => (calls.push(['create', q]), added),
  });
  assert.equal(await joinList(contacts({ data: { id: ID, unsubscribed: true } }), 'a@b.co'), ID);
  assert.deepEqual(calls.splice(0), [['get', { email: 'a%40b.co' }]]);
  assert.equal(await joinList(contacts({ data: null, error: { name: 'not_found' } }, { data: { id: ID } }), 'a@b.co'), ID);
  assert.deepEqual(calls.splice(0).at(-1), ['create', { email: 'a@b.co' }]);
  await assert.rejects(joinList(contacts({ data: null, error: { name: 'internal_server_error' } }), 'a@b.co'));
  assert.equal(calls.splice(0).length, 1, 'an unclear answer must not create anyone');
});

test('the list is asked for the typed address first and adds only the one spelling', async () => {
  const calls = [];
  const contacts = {
    get: async ({ email }) => (calls.push(['get', email]), { data: null, error: { name: 'not_found' } }),
    create: async ({ email }) => (calls.push(['create', email]), { data: { id: ID } }),
  };
  await joinList(contacts, 'a.na+x@gmail.com', 'ana@gmail.com');
  assert.deepEqual(calls, [['get', 'a.na%2Bx%40gmail.com'], ['get', 'ana%40gmail.com'], ['create', 'ana@gmail.com']]);
});

test('a typed address cannot change which Resend page is asked', async () => {
  const asked = [];
  const contacts = { get: async ({ email }) => (asked.push(new URL(`https://api.resend.com/contacts/${email}`)), { data: { object: 'list', data: [] } }), create: async () => assert.fail('created') };
  for (const email of ['../domains?@a.co', '?x=@a.co', '#@a.co', 'a/../../emails@a.co', 'a+b@a.co']) {
    // An answer that is not one person is refused, too.
    await assert.rejects(joinList(contacts, email));
    const { pathname, search, hash } = asked.at(-1);
    assert.deepEqual([pathname.split('/').slice(0, 2).join('/'), pathname.split('/').length, search, hash], ['/contacts', 3, '', '']);
    assert.equal(decodeURIComponent(pathname.split('/')[2]), email);
  }
});

test('Resend being busy is retried, anything else is not', async () => {
  const run = async (...names) => {
    let calls = 0;
    const result = await retry(async () => ({ error: names[calls++] ? { name: names[calls - 1] } : null }), 1);
    return [calls, result.error?.name ?? 'sent'];
  };
  const busy = 'rate_limit_exceeded';
  assert.deepEqual(await run(), [1, 'sent']);
  assert.deepEqual(await run(busy, busy), [3, 'sent']);
  assert.deepEqual(await run(busy, busy, busy, busy, busy), [4, busy]);
  assert.deepEqual(await run('daily_quota_exceeded'), [1, 'daily_quota_exceeded']);
});

test('leaving the list only counts when Resend agrees', async () => {
  const contacts = (error) => ({ update: async (q) => (assert.deepEqual(q, { id: ID, unsubscribed: true }), { error }) });
  assert.equal(await leaveList(contacts(null), ID), true);
  assert.equal(await leaveList(contacts({ name: 'not_found' }), ID), true);
  await assert.rejects(leaveList(contacts({ name: 'internal_server_error' }), ID));
});

test('only a real list id is accepted', () => {
  assert.equal(isListId(ID), true);
  for (const bad of [undefined, '', 'x', `${ID}/../x`, `${ID}\n`, [ID], '../../emails']) assert.equal(isListId(bad), false);
});

test('all 14 lessons have a file, and no other lesson file is public', () => {
  assert.equal(lessons.length, 14);
  assert.deepEqual(readdirSync('public/lessons').sort(), lessons.map((l) => `${l.file}.pdf`).sort());
});

test('the emails after the kit are ready to send', () => {
  const emails = readSeries();
  assert.deepEqual(emails.map((e) => e.day), [3, 6, 8, 10, 13, 17, 20, 22, 24, 27, 29, 31, 34, 38, 41, 45, 48]);
  assert.deepEqual(problems(emails), []);
  for (const { file, hook } of lessons) {
    const email = emails.find((e) => e.html.includes(`/lessons/${file}.pdf`));
    assert.equal(email?.subject, hook, file);
    assert.equal(email.html.match(/\/mail\/\d\.\d-\d\d-[\w-]+\.jpg/g).length, 2, `${file} needs two slides`);
  }
  assert.ok(existsSync('public/mail/logo.png'));
});

test('replies to the emails after the kit go to the team inbox', async (t) => {
  const saved = [];
  process.env.RESEND_API_KEY ??= 'test';
  t.mock.method(globalThis, 'fetch', async (url, { method, body }) => (method === 'PATCH' && saved.push(JSON.parse(body)), Response.json({ id: 'x' })));
  await saveTemplate(readSeries()[0]);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].reply_to, 'gnclub.contactus@gmail.com');
  assert.equal(saved[0].from, 'MAZAL <hello@joinmazal.org>');
});

test('the check catches mistakes', () => {
  const [first] = readSeries();
  const broken = (html, day = 1) => problems([{ ...first, day, html }]).join();
  assert.match(broken(`${first.html}[KIT LINK]`), /placeholder/);
  assert.match(broken(first.html.replace('{{{RESEND_UNSUBSCRIBE_URL}}}', '#')), /stop link/);
  assert.match(broken(first.html.replace('1.1-03-futures.jpg', 'nope.jpg')), /missing file/);
  assert.match(problems([1, 2, 3, 4].map((day) => ({ ...first, day }))).join(), /more than three/);
});

test('the automation waits the right number of days and runs once per person', () => {
  const emails = readSeries();
  const { steps, connections } = workflow(emails);
  assert.deepEqual(steps.slice(0, 2).map((s) => s.type), ['trigger', 'skip_repeats']);
  const waited = steps.filter((s) => s.type === 'delay').reduce((sum, s) => sum + parseInt(s.config.duration, 10), 0);
  assert.equal(waited, 48);
  assert.equal(new Set(steps.map((s) => s.key)).size, steps.length);
  assert.equal(connections.length, steps.length - 1);
});
