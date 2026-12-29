import './helpers/app.mjs';
import { afterEach, beforeEach, describe, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { startServices } from './helpers/fakeServices.mjs';

const { NextRequest } = await import('next/server.js');
const mazal = await import('../app/api/mazal-signup/route.ts');
const join = await import('../app/api/join-signup/route.ts');
const workshop = await import('../app/api/workshop-signup/route.ts');
const stop = await import('../app/api/stop/route.ts');
const login = await import('../app/api/discord/login/route.ts');
const callback = await import('../app/api/discord/callback/route.ts');

const HOST = 'www.joinmazal.org';
const SITE = `https://${HOST}`;
const TEAM = 'gnclub.contactus@gmail.com';
const FROM = 'MAZAL <hello@joinmazal.org>';
const SETTINGS = {
  // As on the live site. The Resend library writes more to the log anywhere else.
  NODE_ENV: 'production',
  RESEND_API_KEY: 're_test',
  RESEND_FROM: FROM,
  TURNSTILE_SITE_KEY: undefined,
  TURNSTILE_SECRET_KEY: undefined,
  DISCORD_CLIENT_ID: '111',
  DISCORD_CLIENT_SECRET: 'shh',
  DISCORD_BOT_TOKEN: 'bot-token',
  DISCORD_GUILD_ID: '999',
};
const PNG = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3);

let services;
let logged;
let tests = 0;
const set = (settings) => {
  for (const [key, value] of Object.entries(settings)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
};

beforeEach(() => {
  set(SETTINGS);
  services = startServices();
  logged = [];
  tests += 1;
  // Every test gets a day of its own, so no limit carries over.
  mock.timers.enable({ apis: ['Date'], now: Date.UTC(2027, 0, tests) });
  mock.method(globalThis, 'fetch', (...args) => services.fetch(...args));
  for (const level of ['log', 'warn', 'error']) mock.method(console, level, (...parts) => logged.push(parts.map((p) => (p instanceof Error ? `${p}` : JSON.stringify(p))).join(' ')));
});
afterEach(() => {
  mock.timers.reset();
  mock.restoreAll();
});

/** Moves past every limit held in memory. What still holds after that holds on every server. */
const onAnotherServer = () => mock.timers.tick(11 * 60 * 1000);

const request = (path, init = {}) =>
  new NextRequest(`${SITE}${path}`, { ...init, headers: { host: HOST, origin: SITE, 'x-real-ip': '192.0.2.1', ...init.headers } });
/** The homepage posts JSON as plain text. */
const signUp = async (fields, headers) => {
  const res = await mazal.POST(request('/api/mazal-signup', { method: 'POST', headers, body: JSON.stringify(fields) }));
  return [res.status, await res.json()];
};
const kit = (email) => signUp({ kind: 'package', email });
const to = (email) => services.sent.filter((mail) => mail.to === email);
const visitors = () => services.sent.filter((mail) => mail.to !== TEAM);
const listed = () => [...services.contacts.values()].map((c) => c.email);
const resendError = (name, message) => Response.json({ name, message, statusCode: 422 }, { status: 422 });

describe('sign-up form on the homepage', () => {
  test('claims the kit: on the list, in the series once, one email to the visitor and one to the team', async () => {
    assert.deepEqual(await kit('Ana@Example.com'), [200, { ok: true, mailed: true }]);
    const [contact] = services.contacts.values();
    assert.equal(contact.email, 'ana@example.com');
    assert.deepEqual(services.events, [{ event: 'mazal.kit_claimed', contact_id: contact.id }]);
    assert.equal(to(TEAM).length, 1);
    assert.equal(to('ana@example.com').length, 1);
    assert.ok(to('ana@example.com')[0].html.includes(`/stop?c=${contact.id}`));
  });

  test('books a seat without touching the list', async () => {
    assert.deepEqual(await signUp({ kind: 'booking', email: 'ana@example.com', session: 'beginner workshop, online' }), [200, { ok: true, mailed: true }]);
    assert.deepEqual([listed(), services.events], [[], []]);
    assert.match(visitors()[0].subject, /^your seat: beginner workshop, online$/);
  });

  test('one inbox is on the list once and gets one kit a day, however it is spelled and on every server', async () => {
    for (const email of ['ana.b@gmail.com', 'anab@gmail.com', 'a.nab+1@gmail.com', 'anab+2@googlemail.com', 'an.ab@googlemail.com']) {
      assert.deepEqual(await kit(email), [200, { ok: true, mailed: true }], email);
      onAnotherServer();
    }
    assert.deepEqual(listed(), ['anab@gmail.com']);
    assert.equal(new Set(services.events.map((e) => e.contact_id)).size, 1);
    assert.equal(visitors().length, 1);
  });

  test('someone who is on the list under an older spelling stays that one person', async () => {
    services.contacts.set('520784e2-887d-4c25-b53c-4ad46ad38100', { id: '520784e2-887d-4c25-b53c-4ad46ad38100', email: 'ana.b+x@gmail.com', unsubscribed: true });
    await kit('ana.b+x@gmail.com');
    assert.deepEqual(listed(), ['ana.b+x@gmail.com']);
  });

  test('someone who stopped the emails gets the kit they ask for and stays off the list', async () => {
    await kit('ana@gmail.com');
    const [contact] = services.contacts.values();
    await stop.POST(request(`/api/stop?c=${contact.id}`, { method: 'POST' }));
    onAnotherServer();
    assert.deepEqual(await kit('a.na+again@gmail.com'), [200, { ok: true, mailed: true }]);
    assert.deepEqual([...services.contacts.values()].map((c) => [c.email, c.unsubscribed]), [['ana@gmail.com', true]]);
  });

  test('a plus tag at an unknown domain gets the kit, and no place on the list', async () => {
    assert.deepEqual(await kit('ana+1@work.example'), [200, { ok: true, mailed: true }]);
    assert.deepEqual([listed(), services.events], [[], []]);
    assert.match(to('ana+1@work.example')[0].html, /Reply "stop"/);
  });

  test('has a limit per inbox, whatever the spelling', async () => {
    const statuses = [];
    for (const n of [1, 2, 3, 4]) statuses.push((await kit(`busy.inbox+${n}@gmail.com`))[0]);
    assert.deepEqual(statuses, [200, 200, 200, 429]);
  });

  test('has a limit per visitor address', async () => {
    const statuses = [];
    for (let n = 0; n <= 60; n += 1) statuses.push((await kit(`person${n}@example.com`))[0]);
    assert.equal(statuses.filter((s) => s === 200).length, 60);
    assert.equal(statuses.at(-1), 429);
  });

  test('says nothing was saved when neither the team nor the list has it, and does not mail the visitor', async () => {
    services.answer = () => resendError('internal_server_error', 'down');
    assert.deepEqual(await kit('ana@example.com'), [502, { ok: false }]);
    assert.deepEqual(services.calls.filter((c) => c.body?.to === 'ana@example.com'), []);
  });

  test('logs the name of an error and never an address', async () => {
    services.answer = (host, path) => (path === '/emails' ? resendError('validation_error', 'cannot send to ana@example.com') : undefined);
    assert.deepEqual(await kit('ana@example.com'), [200, { ok: true, mailed: false }]);
    assert.match(logged.join('\n'), /visitor email failed: validation_error/);
    assert.doesNotMatch(logged.join('\n'), /ana|example\.com|192\.0\.2/);
  });

  test('only takes posts from the host it was opened on', async () => {
    const body = { kind: 'package', email: 'ana@example.com' };
    for (const headers of [
      { origin: 'https://evil.example' },
      { origin: 'null' },
      { origin: `https://${HOST}.evil.example` },
      { origin: 'https://early.joinmazal.org' },
      { 'sec-fetch-site': 'cross-site' },
      { 'sec-fetch-site': 'same-site' },
    ]) assert.equal((await signUp(body, headers))[0], 403, JSON.stringify(headers));
    assert.deepEqual(services.calls, []);

    // Whatever host name serves the site, its own visitors get through. No setting is involved.
    for (const host of ['www.joinmazal.org', 'joinmazal.org', 'mazal-preview.example', 'localhost:3000']) {
      onAnotherServer();
      assert.equal((await signUp(body, { host, origin: `https://${host}` }))[0], 200, host);
    }
  });

  test('reads no more than a few kilobytes, also when the length is not declared', async () => {
    let pulled = 0;
    const endless = new ReadableStream({ pull: (c) => (pulled += 1, c.enqueue(new Uint8Array(1024))) });
    const res = await mazal.POST(request('/api/mazal-signup', { method: 'POST', body: endless, duplex: 'half' }));
    assert.equal(res.status, 413);
    assert.ok(pulled < 10, `read ${pulled} KB`);
  });

  test('refuses a post without the human check once that is switched on', async () => {
    set({ TURNSTILE_SITE_KEY: 'site', TURNSTILE_SECRET_KEY: 'secret' });
    const body = { kind: 'package', email: 'ana@example.com' };
    assert.equal((await signUp(body))[0], 403);
    assert.equal((await signUp({ ...body, turnstile: 'made-up' }))[0], 403);
    assert.equal(services.sent.length, 0);
    assert.equal((await signUp({ ...body, turnstile: 'a-real-person' }))[0], 200);
    assert.deepEqual(await (await mazal.GET()).json(), { siteKey: 'site' });
  });
});

describe('forms with an upload', () => {
  const fill = (fields, file = new File([PNG], 'me.png', { type: 'image/png' })) => {
    const form = new FormData();
    for (const [key, values] of Object.entries(fields)) for (const value of [values].flat()) form.append(key, value);
    if (file) form.set('proof', file);
    return form;
  };
  const JOIN = { fullName: 'Ana Cruz', bingxUid: '123456', reasons: ['Learn'], goals: ['Save'] };
  const WORKSHOP = { workshopType: 'live', fullName: 'Ana Cruz', email: 'ana@example.com', bingxUid: '123456', message: 'Hello' };
  const send = async (route, path, body, headers) => {
    const res = await route.POST(request(path, { method: 'POST', body, headers, duplex: 'half' }));
    return [res.status, await res.json()];
  };
  const both = [
    ['join', (fields, ...rest) => send(join, '/api/join-signup', fill({ ...JOIN, ...fields }, ...rest))],
    ['workshop', (fields, ...rest) => send(workshop, '/api/workshop-signup', fill({ ...WORKSHOP, ...fields }, ...rest))],
  ];

  for (const [name, post] of both) {
    test(`${name}: one email to the team, with the picture under a name of ours`, async () => {
      assert.deepEqual(await post({}, new File([PNG], '../../evil.html', { type: 'image/png' })), [200, { ok: true, emailSent: true }]);
      assert.deepEqual(services.sent.map((m) => m.to), [TEAM]);
      assert.deepEqual(services.sent[0].attachments.map((a) => a.filename), ['deposit-proof.png']);
      if (name === 'workshop') {
        assert.equal(services.sent[0].reply_to, 'ana@example.com');
        assert.match(services.sent[0].html, /ana@example\.com/);
      }
    });

    test(`${name}: typed text is one plain line and escaped`, async () => {
      await post({ fullName: 'Ana\u202E\u200B\r\nBcc: x@evil.example\u0007 <b>Cruz</b>' });
      const [mail] = services.sent;
      assert.ok(mail.subject.endsWith(name === 'join' ? 'Ana Bcc: x@evil.example <b>Cruz</b>' : 'Ana Bcc: x@evil.example <b>Cruz</b> - desk access'), mail.subject);
      assert.match(mail.html, /&lt;b&gt;Cruz&lt;\/b&gt;/);
      assert.doesNotMatch(mail.html, /<b>Cruz/);
    });

    test(`${name}: takes only real JPG and PNG files`, async () => {
      for (const file of [
        new File(['<svg onload="alert(1)"/>'], 'a.png', { type: 'image/png' }),
        new File(['<html>'], 'a.jpg', { type: 'image/jpeg' }),
        new File([PNG], 'a.svg', { type: 'image/svg+xml' }),
      ]) assert.equal((await post({}, file))[0], 400);
      assert.deepEqual(services.sent, []);
    });

    test(`${name}: logs hold no name, no visitor address and no error text`, async () => {
      services.answer = () => resendError('validation_error', 'Ana Cruz 192.0.2.1');
      assert.equal((await post({}))[0], 502);
      await post({ mz_trap: 'x' });
      await post({}, new File(['<html>'], 'a.jpg', { type: 'image/jpeg' }));
      assert.match(logged.join('\n'), /validation_error/);
      assert.match(logged.join('\n'), /honeypot/);
      assert.doesNotMatch(logged.join('\n'), /Ana|Cruz|192\.0\.2/);
    });
  }

  test('workshop: a longer message keeps its line breaks', async () => {
    await both[1][1]({ message: 'one\r\ntwo\u202E\n\nthree' }, null);
    assert.match(services.sent[0].html, />one\ntwo\n\nthree</);
  });

  for (const [name, route, path] of [['join', join, '/api/join-signup'], ['workshop', workshop, '/api/workshop-signup']]) {
    test(`${name}: stops reading at the size limit, also when the length is not declared`, async () => {
      let pulled = 0;
      const endless = new ReadableStream({ pull: (c) => (pulled += 1, c.enqueue(new Uint8Array(1024 * 1024))) });
      const [status] = await send(route, path, endless, { 'content-type': 'multipart/form-data; boundary=x' });
      assert.equal(status, 413);
      assert.ok(pulled <= 13, `read ${pulled} MB`);
      assert.equal((await send(route, path, 'x', { 'content-length': '99999999' }))[0], 413);
      assert.equal((await send(route, path, '{"a":1}', { 'content-type': 'application/json' }))[0], 400);
      assert.equal((await send(route, path, 'x', { origin: 'https://evil.example' }))[0], 403);
    });
  }
});

describe('stop link', () => {
  const ID = '520784e2-887d-4c25-b53c-4ad46ad38100';
  const person = () => services.contacts.set(ID, { id: ID, email: 'ana@example.com', unsubscribed: false }).get(ID);

  test('opening it stops nothing, pressing the button does', async () => {
    const ana = person();
    const opened = stop.GET(request(`/api/stop?c=${ID}`));
    assert.deepEqual([opened.status, opened.headers.get('location'), services.calls.length], [303, `/stop?c=${ID}`, 0]);
    const pressed = await stop.POST(request(`/api/stop?page=1&c=${ID}`, { method: 'POST' }));
    assert.deepEqual([pressed.status, pressed.headers.get('location'), ana.unsubscribed], [303, '/stop?done=1', true]);
  });

  test('takes only an id, and never leaves the site', async () => {
    person();
    for (const bad of ['', 'ana@example.com', `${ID}/../x`, '//evil.example', '../emails']) {
      const query = encodeURIComponent(bad);
      assert.equal((await stop.POST(request(`/api/stop?c=${query}`, { method: 'POST' }))).status, 400);
      for (const res of [stop.GET(request(`/api/stop?c=${query}`)), await stop.POST(request(`/api/stop?page=1&c=${query}`, { method: 'POST' }))]) {
        assert.match(res.headers.get('location'), /^\/stop\?/);
      }
    }
    assert.deepEqual(services.calls, []);
  });
});

describe('join with discord', () => {
  const start = () => {
    const res = login.GET(request('/api/discord/login'));
    return { res, state: new URL(res.headers.get('location')).searchParams.get('state') };
  };
  const comeBack = (query, cookie) => callback.GET(request(`/api/discord/callback?${new URLSearchParams(query)}`, { headers: cookie ? { cookie: `mz_discord_state=${cookie}` } : {} }));

  test('starts at Discord with a short-lived cookie that scripts and other sites cannot use', () => {
    const { res, state } = start();
    assert.match(res.headers.get('location'), /^https:\/\/discord\.com\/oauth2\/authorize\?/);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const cookie = res.headers.get('set-cookie');
    assert.ok(cookie.startsWith(`mz_discord_state=${state};`));
    for (const part of [/Path=\/api\/discord/, /Max-Age=600/, /HttpOnly/i, /Secure/i, /SameSite=lax/i]) assert.match(cookie, part);
  });

  test('comes back to our own page, clears the cookie and keeps nothing', async () => {
    const { state } = start();
    const res = await comeBack({ code: 'one-time', state }, state);
    assert.equal(res.headers.get('location'), '/discord?result=joined');
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.match(res.headers.get('set-cookie'), /^mz_discord_state=;.*Max-Age=0/);
    assert.equal(services.calls.at(-1).path, '/api/v10/oauth2/token/revoke');
  });

  test('never asks Discord anything for a state that is not ours', async () => {
    const { state } = start();
    for (const [asked, cookie] of [['made-up', undefined], ['', undefined], [`${state}x`, undefined], [state, 'another']]) {
      assert.equal((await comeBack({ code: 'x', state: asked }, cookie)).headers.get('location'), '/discord?result=expired');
    }
    assert.equal((await comeBack({ error: 'access_denied', state }, state)).headers.get('location'), '/discord?result=cancelled');
    assert.equal((await comeBack({ state }, state)).headers.get('location'), '/discord?result=error');
    assert.deepEqual(services.calls, []);
  });

  test('shows the normal invite while the bot is not set up', async () => {
    set({ DISCORD_BOT_TOKEN: undefined });
    for (const res of [login.GET(request('/api/discord/login')), await comeBack({ code: 'x', state: 'y' })]) {
      assert.equal(res.headers.get('location'), 'https://discord.com/invite/joinmazal');
    }
  });
});

test('a workshop sign-up needs an email address the team can reply to', async () => {
  for (const email of ['', 'not-an-email', 'a@b.com\r\nBcc: x@evil.example']) {
    const form = new FormData();
    for (const [key, value] of Object.entries({ workshopType: 'live', fullName: 'Ana Cruz', message: 'Hello', email })) form.set(key, value);
    const res = await workshop.POST(new Request('https://www.joinmazal.org/api/workshop-signup', {
      method: 'POST', body: form, headers: { origin: 'https://www.joinmazal.org', host: 'www.joinmazal.org' },
    }));
    assert.equal(res.status, 400, email);
    assert.ok((await res.json()).errors.email);
  }
});
