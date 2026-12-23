/** What a stranger can and cannot do with somebody else's address, and what the logs may hold. */
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as check } from '@/app/api/check/route';
import { POST as confirm } from '@/app/api/confirm/route';
import { POST as event } from '@/app/api/event/route';
import { POST as join } from '@/app/api/join/route';
import { GET as openUnsubscribe, POST as unsubscribe } from '@/app/api/unsubscribe/route';
import UnsubscribePage from '@/app/unsubscribe/page';
import { confirmToken, confirmUrl, UNDATED_LINKS_END, verifyConfirmToken } from '@/lib/confirmToken';
import { MAX_BROWSER_COUNTS } from '@/lib/funnel';
import * as limits from '@/lib/moneyCheck/limits';
import { CONFIRMATIONS_PER_DAY } from '@/lib/moneyCheck/sendConfirmation';
import type { Answers } from '@/lib/moneyCheck/score';
import { registerLimiter } from '@/lib/rateLimit';
import { isAllowedOrigin, mainSiteOrigins } from '@/lib/requestOrigin';
import { callSheet } from '@/lib/sheet';
import { signMessage, siteUrl, unsubscribeUrl, verifyEmailToken } from '@/lib/unsubscribeToken';
import { emailFromLink, validateEmail } from '@/lib/validation';
import { readRows, setupLocalEnv, type LocalEnv } from './helpers/localEnv';

type Mail = { to: string; subject: string; html?: string; text: string; headers?: Record<string, string> };

const send = vi.hoisted(() => vi.fn());
vi.mock('resend', () => ({
  Resend: class {
    emails = { send };
  },
}));
/** Work for after the answer is kept here until a test runs it. Without a queue it runs at once, as it does outside a request. */
const later = vi.hoisted(() => ({ queue: null as null | (() => Promise<unknown>)[] }));
vi.mock('next/server', () => ({
  after: (work: () => Promise<unknown>) => {
    if (!later.queue) throw new Error('outside a request');
    later.queue.push(work);
  },
}));

const DAY = 24 * 60 * 60 * 1000;
const EMAIL = 'ana@example.com';
const TEAM = 'gnclub.contactus@gmail.com';
const ANSWERS = 'AACCBBAACAACACB'.split('') as Answers;
const quiz = { firstName: 'Ana', email: EMAIL, monthlyIncome: '45,000', currency: 'USD', answers: ANSWERS, company: '' };

/** Every email that would really arrive. A repeated key is answered the way Resend documents it. */
let delivered: Mail[];
let keys: Map<string, { payload: string; at: number }>;
let env: LocalEnv;

const resetLimits = () =>
  [registerLimiter, limits.checkIpLimiter, limits.checkEmailLimiter, limits.confirmIpLimiter, limits.confirmEmailLimiter, limits.eventIpLimiter, limits.unsubscribeLimiter]
    .forEach((limiter) => limiter.reset());

beforeEach(async () => {
  env = await setupLocalEnv();
  vi.stubEnv('RESEND_API_KEY', 're_test');
  vi.stubEnv('UNSUBSCRIBE_SECRET', 'test-secret');
  delivered = [];
  keys = new Map();
  later.queue = null;
  resetLimits();
  send.mockReset().mockImplementation(async (mail: Mail, options?: { idempotencyKey?: string }) => {
    const key = options?.idempotencyKey;
    const earlier = key ? keys.get(key) : undefined;
    const payload = JSON.stringify(mail);
    if (earlier && Date.now() - earlier.at < DAY) {
      return earlier.payload === payload
        ? { data: { id: 'earlier' }, error: null }
        : { data: null, error: { name: 'invalid_idempotent_request', message: `different payload for ${mail.to}` } };
    }
    if (key) keys.set(key, { payload, at: Date.now() });
    delivered.push(mail);
    return { data: { id: String(delivered.length) }, error: null };
  });
});
afterEach(async () => {
  vi.useRealTimers();
  await env.cleanup();
});

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://localhost:3008${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'localhost:3008', ...headers },
    body: JSON.stringify(body),
  });
const takeQuiz = async (email = EMAIL) => (await check(post('/api/check', { ...quiz, email }))).json();
const breakSheet = () => {
  vi.stubEnv('SHEETS_WEBHOOK_URL', 'https://script.google.com/macros/s/test/exec');
  vi.stubEnv('SHEETS_WEBHOOK_SECRET', 'sheet-secret');
  vi.stubGlobal('fetch', vi.fn(async () => new Response('down', { status: 500 })));
};

describe('unsubscribe link', () => {
  const status = async () => (await readRows(env.dir, 'waitlist.json'))[0].status;
  const path = (extra = '') => `${unsubscribeUrl(EMAIL)}${extra}`;
  beforeEach(() => callSheet({ action: 'add', email: EMAIL, source: 'test' }));

  it('changes nothing when it is only opened, and leads to a page with a button', async () => {
    const res = openUnsubscribe(new Request(path()));
    expect(res.status).toBe(303);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const next = res.headers.get('location') ?? '';
    expect(next).toMatch(/^\/unsubscribe\?e=ana%40example\.com&t=\w{32}$/);
    expect(await status()).toBe('subscribed');

    const params = Object.fromEntries(new URLSearchParams(next.split('?')[1]));
    const html = renderToStaticMarkup(await UnsubscribePage({ searchParams: Promise.resolve(params) }));
    const action = /<form [^>]*action="([^"]+)" method="post">/.exec(html)?.[1].replaceAll('&amp;', '&') ?? '';
    expect(await status()).toBe('subscribed');

    const pressed = await unsubscribe(new Request(`http://localhost:3008${action}`, { method: 'POST' }));
    expect(pressed.status).toBe(303);
    expect(pressed.headers.get('location')).toBe('/unsubscribed');
    expect(await status()).toBe('unsubscribed');
  });

  it('works in one step for the unsubscribe button of a mail app', async () => {
    const res = await unsubscribe(new Request(path(), { method: 'POST', body: 'List-Unsubscribe=One-Click' }));
    expect(res.status).toBe(204);
    expect(await status()).toBe('unsubscribed');
  });

  it('leads a wrong link to the error page, and does nothing for it', async () => {
    const wrong = [path().replace(/t=.*/, 't=forged'), path().replace(/&t=.*/, ''), path().replace('ana', 'bob'), 'http://localhost:3008/api/unsubscribe'];
    for (const url of wrong) {
      expect(openUnsubscribe(new Request(url)).headers.get('location')).toBe('/unsubscribed?error=1');
      expect((await unsubscribe(new Request(url, { method: 'POST' }))).status).toBe(400);
      const params = Object.fromEntries(new URL(url).searchParams);
      await expect(UnsubscribePage({ searchParams: Promise.resolve(params) })).rejects.toThrow('NEXT_REDIRECT');
    }
    expect(await status()).toBe('subscribed');
  });

  it('keeps working for an address that the form would not take any more', async () => {
    const old = "zoë.o'neil@example.com";
    expect(validateEmail(old).ok).toBe(false);
    await callSheet({ action: 'add', email: old, source: 'test' });
    expect((await unsubscribe(new Request(unsubscribeUrl(old), { method: 'POST' }))).status).toBe(204);
  });

  it('says so when the sheet does not answer, without logging the address or the token', async () => {
    const url = path();
    breakSheet();
    expect((await unsubscribe(new Request(url, { method: 'POST' }))).status).toBe(502);
    expect((await unsubscribe(new Request(`${url}&page=1`, { method: 'POST' }))).headers.get('location')).toBe('/unsubscribed?error=1');
    expect(env.logged()).toContain('[api/unsubscribe]');
    expect(env.logged()).not.toMatch(/ana|example\.com|[0-9a-f]{32}/);
  });

  it('has a limit per address', async () => {
    const statuses = [];
    for (let i = 0; i <= limits.PER_EMAIL_UNSUBSCRIBE; i += 1) statuses.push((await unsubscribe(new Request(path(), { method: 'POST' }))).status);
    expect(statuses.at(-2)).toBe(204);
    expect(statuses.at(-1)).toBe(502);
  });
});

describe('confirm link', () => {
  const NOW = Date.UTC(2027, 0, 10, 12, 0);

  it('works for a week and no longer', () => {
    const token = confirmToken(EMAIL, NOW);
    expect(verifyConfirmToken(EMAIL, token, NOW + 7 * DAY - 1)).toBe(true);
    expect(verifyConfirmToken(EMAIL, token, NOW + 7 * DAY + 30 * 60 * 1000)).toBe(false);
  });

  it('is only good with the end date it was signed with', () => {
    const [end, signature] = confirmToken(EMAIL, NOW).split('-');
    const later = (parseInt(end, 36) + 60).toString(36);
    expect(verifyConfirmToken(EMAIL, `${end}-${signature}`, NOW)).toBe(true);
    expect(verifyConfirmToken(EMAIL, `${later}-${signature}`, NOW)).toBe(false);
    expect(verifyConfirmToken(EMAIL, signature, NOW)).toBe(false);
  });

  it('still takes a link from before there was an end date, for a while', () => {
    const undated = signMessage(`confirm:${EMAIL}`);
    expect(verifyConfirmToken(EMAIL, undated, UNDATED_LINKS_END - 1)).toBe(true);
    expect(verifyConfirmToken(EMAIL, undated, UNDATED_LINKS_END)).toBe(false);
  });

  it('is refused by the server after a week', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    await takeQuiz();
    const token = new URL(confirmUrl(EMAIL)).searchParams.get('t');
    vi.setSystemTime(NOW + 8 * DAY);
    expect((await confirm(post('/api/confirm', { email: EMAIL, token }))).status).toBe(400);
    expect((await readRows(env.dir, 'money-check.json'))[0].confirmed).toBe('no');
  });

  it('cannot stand in for an unsubscribe link, whatever address is put in front of it', () => {
    const undated = signMessage(`confirm:${EMAIL}`);
    expect(emailFromLink(`confirm:${EMAIL}`)).toBeNull();
    expect(verifyEmailToken(EMAIL, undated)).toBe(false);
    expect(openUnsubscribe(new Request(`http://localhost:3008/api/unsubscribe?e=confirm:${EMAIL}&t=${undated}`)).headers.get('location')).toBe('/unsubscribed?error=1');
  });
});

describe('emails to one inbox', () => {
  /** Another server starts with empty memory, so only what Resend remembers still counts. */
  const onAnotherServer = resetLimits;

  it('are at most three confirmations a day, over all servers and spellings', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const start = Date.UTC(2027, 0, 10, 8, 0);
    const spellings = ['ana@gmail.com', 'a.na@gmail.com', 'ana+1@gmail.com', 'ana+2@googlemail.com', 'an.a@gmail.com', 'ana@gmail.com'];
    for (const [i, email] of spellings.entries()) {
      vi.setSystemTime(start + i * 45 * 60 * 1000);
      onAnotherServer();
      expect(await takeQuiz(email)).toMatchObject({ ok: true, confirmationSent: true });
    }
    expect(CONFIRMATIONS_PER_DAY).toBe(3);
    expect(delivered).toHaveLength(3);
    expect(env.logged()).toBe('');

    vi.setSystemTime(start + 25 * 60 * 60 * 1000);
    onAnotherServer();
    await takeQuiz('ana@gmail.com');
    expect(delivered).toHaveLength(4);
  });

  it('are one confirmation for a double click', async () => {
    const answers = await Promise.all([takeQuiz(), takeQuiz()]);
    answers.forEach((answer) => expect(answer).toMatchObject({ confirmationSent: true }));
    expect(delivered).toHaveLength(1);
  });

  it('count as sent while the same email is still on its way from another request', async () => {
    send.mockResolvedValueOnce({ data: null, error: { name: 'concurrent_idempotent_requests', message: 'in progress' } });
    expect(await takeQuiz()).toMatchObject({ confirmationSent: true });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('are one welcome email, however the address is spelled', async () => {
    for (const email of ['ana@gmail.com', 'a.na@gmail.com', 'ana+waitlist@googlemail.com']) {
      expect(await (await join(post('/api/join', { email }))).json()).toEqual({ ok: true });
    }
    expect(delivered).toHaveLength(1);
  });

  it('are one result when the first answer from the email service came too late', async () => {
    await takeQuiz();
    const deliver = send.getMockImplementation() as (...args: unknown[]) => Promise<unknown>;
    send.mockImplementationOnce(async (...args: unknown[]) => {
      await deliver(...args);
      throw new Error('no answer in time');
    });
    const press = () => confirm(post('/api/confirm', { email: EMAIL, token: confirmToken(EMAIL) }));
    expect((await press()).status).toBe(502);
    expect(await (await press()).json()).toEqual({ ok: true, outcome: 'sent' });
    expect(delivered.filter((mail) => mail.subject.startsWith('Your Money Check result'))).toHaveLength(1);
  });
});

describe('the answer to a stranger', () => {
  it('is the same for an address that unsubscribed, and nothing is sent to it', async () => {
    const fresh = await takeQuiz('new@example.com');
    await takeQuiz();
    await callSheet({ action: 'unsubscribe', email: EMAIL });
    delivered.length = 0;
    expect(await takeQuiz()).toEqual(fresh);
    expect(delivered).toEqual([]);
  });

  it('does not wait for the welcome email, so a new address takes as long as a known one', async () => {
    later.queue = [];
    const answers = [await join(post('/api/join', { email: EMAIL })), await join(post('/api/join', { email: EMAIL }))];
    expect(await Promise.all(answers.map((res) => res.json()))).toEqual([{ ok: true }, { ok: true }]);
    expect(delivered).toEqual([]);
    expect(later.queue).toHaveLength(1);
    await Promise.all(later.queue.map((work) => work()));
    expect(delivered.map((mail) => mail.to)).toEqual([EMAIL]);
    expect((await readRows(env.dir, 'waitlist.json'))[0].emailed).toBe('yes');
  });

  it('does not wait for the funnel count, which only a first quiz gets', async () => {
    later.queue = [];
    await takeQuiz();
    await expect(readRows(env.dir, 'funnel.json')).rejects.toThrow('ENOENT');
    for (const work of later.queue) await work();
    expect(await readRows(env.dir, 'funnel.json')).toHaveLength(1);
  });

  it('is an honest no when the sheet script is too old to say whether the address may be mailed', async () => {
    vi.stubEnv('SHEETS_WEBHOOK_URL', 'https://script.google.com/macros/s/test/exec');
    vi.stubEnv('SHEETS_WEBHOOK_SECRET', 'sheet-secret');
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ ok: true })));
    expect(await takeQuiz()).toMatchObject({ ok: true, confirmationSent: false });
    expect(delivered).toEqual([]);
  });
});

describe('when the sheet does not answer', () => {
  beforeEach(breakSheet);

  it.each([
    ['waitlist', () => join(post('/api/join', { email: EMAIL }))],
    ['quiz', () => check(post('/api/check', quiz))],
  ])('a %s sign-up goes to the team by email, and never to the logs', async (form, submit) => {
    const res = await submit();
    expect(res.status).toBe(502);
    expect((await res.json()).error).toContain('try again');

    expect(delivered).toHaveLength(1);
    const [note] = delivered;
    expect(note.to).toBe(TEAM);
    expect(note.subject).toContain(form);
    expect(note.text).toContain(EMAIL);
    expect(JSON.stringify(note)).not.toMatch(/45,?000|Ana\b/);

    expect(env.logged()).toContain('not stored');
    expect(env.logged()).not.toContain('ana');
  });

  it('the team gets one note per inbox a day, not one per try', async () => {
    for (let i = 0; i < 4; i += 1) await join(post('/api/join', { email: EMAIL }));
    expect(delivered).toHaveLength(1);
  });

  it('says in the log that the team was not told either, still without the address', async () => {
    send.mockResolvedValue({ data: null, error: { name: 'daily_quota_exceeded', message: `cannot send ${EMAIL}` } });
    await join(post('/api/join', { email: EMAIL }));
    expect(env.logged()).toContain('daily_quota_exceeded');
    expect(env.logged()).toContain('the team was not told');
    expect(env.logged()).not.toContain('ana');
  });
});

describe('the logs', () => {
  it('hold only the name of an email error, never its message', async () => {
    send.mockResolvedValue({ data: null, error: { name: 'validation_error', message: `Invalid to field: ${EMAIL}` } });
    await join(post('/api/join', { email: EMAIL }));
    await takeQuiz();
    expect(env.logged()).toContain('validation_error');
    expect(env.logged()).not.toContain('ana');
  });
});

describe('email rule', () => {
  it.each(['ana@example.com', 'a.b+c_d-e@mail.example.co.uk', 'x@xn--bcher-kva.example', '1234@example.com', 'ana&bo@example.com', "ANA@EXAMPLE.PH"])(
    'takes %s', (email) => expect(validateEmail(email)).toEqual({ ok: true, email: email.toLowerCase() }));

  it.each([
    ['an invisible character', 'an\u200Ba@example.com'],
    ['a letter that only looks like a', '\u0430na@example.com'],
    ['a look-alike domain', 'ana@ex\u0430mple.com'],
    ['text that runs backwards', '\u202Eana@example.com'],
    ['a line break', 'ana@example.com\nbcc:bob@example.com'],
    ['a colon', 'confirm:ana@example.com'],
    ['a spreadsheet formula', '=ana@example.com'],
    ['a spreadsheet formula with a plus', '+ana@example.com'],
    ['a spreadsheet formula with a minus', '-ana@example.com'],
    ['a number for a domain', 'ana@127.0.0.1'],
    ['an empty part in the domain', 'ana@example..com'],
    ['a domain part that starts with a hyphen', 'ana@-example.com'],
    ['two addresses', 'ana@example.com@example.org'],
    ['a name that is too long', `${'a'.repeat(65)}@example.com`],
  ])('refuses %s', (_label, email) => expect(validateEmail(email).ok).toBe(false));

  it('answers a very long input at once', () => {
    const started = performance.now();
    validateEmail(`${'a'.repeat(100_000)}@${'a.'.repeat(100_000)}`);
    validateEmail(`a@${'a-'.repeat(120)}`);
    expect(performance.now() - started).toBeLessThan(200);
  });
});

describe('configured addresses', () => {
  it.each(['https://early.example.test\n', ' https://early.example.test/ ', 'https://early.example.test/some/path?x=1'])(
    'builds clean links when the setting is %j', (value) => {
      vi.stubEnv('NEXT_PUBLIC_SITE_URL', value);
      expect(siteUrl()).toBe('https://early.example.test');
      expect(confirmUrl(EMAIL)).toMatch(/^https:\/\/early\.example\.test\/confirm\?e=ana%40example\.com&t=[0-9a-z]+-[0-9a-f]{32}$/);
      expect(unsubscribeUrl(EMAIL)).toMatch(/^https:\/\/early\.example\.test\/api\/unsubscribe\?e=ana%40example\.com&t=[0-9a-f]{32}$/);
    });

  it('sends nothing rather than a broken link when the setting is not a web address', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'javascript:alert(1)');
    expect(() => siteUrl()).toThrow('NEXT_PUBLIC_SITE_URL');
    expect(await takeQuiz()).toMatchObject({ confirmationSent: false });
    expect(delivered).toEqual([]);
  });

  it('accepts the main site with and without www, whichever one the setting names', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const live = ['https://www.joinmazal.org', 'https://joinmazal.org'];
    expect(mainSiteOrigins()).toEqual(live);
    for (const setting of ['https://joinmazal.org\n', 'https://www.joinmazal.org/ ', 'https://joinmazal.org,https://www.joinmazal.org']) {
      vi.stubEnv('MAIN_SITE_URL', setting);
      expect(mainSiteOrigins().sort()).toEqual([...live].sort());
    }
    vi.stubEnv('MAIN_SITE_URL', 'http://localhost:3001, http://127.0.0.1:3001, http://[::1]:3001');
    expect(mainSiteOrigins()).toEqual(['http://localhost:3001', 'http://127.0.0.1:3001', 'http://[::1]:3001']);
  });

  it('never refuses a visitor on the host the request arrived on, whatever the setting says', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://joinmazal.org\n');
    const from = (host: string, origin: string) => isAllowedOrigin(new Request(`https://${host}/api/join`, { method: 'POST', headers: { host, origin } }));
    expect(from('early.joinmazal.org', 'https://early.joinmazal.org')).toBe(true);
    expect(from('www.joinmazal.org', 'https://www.joinmazal.org')).toBe(true);
    expect(from('early.joinmazal.org', 'https://early.joinmazal.org.evil.test')).toBe(false);
    expect(from('early.joinmazal.org', 'https://fx.joinmazal.org')).toBe(false);
  });
});

describe('funnel counts', () => {
  it('from browsers stop while enough are under way, so sign-ups always get through to the sheet', async () => {
    const finish: (() => void)[] = [];
    const actions: string[] = [];
    vi.stubEnv('SHEETS_WEBHOOK_URL', 'https://script.google.com/macros/s/test/exec');
    vi.stubEnv('SHEETS_WEBHOOK_SECRET', 'sheet-secret');
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => {
      const { action } = JSON.parse(String(init.body));
      actions.push(action);
      if (action === 'funnel') await new Promise<void>((resolve) => finish.push(resolve));
      return Response.json({ ok: true, duplicate: true });
    }));
    const beacons = Array.from({ length: 50 }, () => event(post('/api/event', { event: 'start', src: 'nav' })));
    await vi.waitFor(() => expect(finish).toHaveLength(MAX_BROWSER_COUNTS));
    expect(await (await join(post('/api/join', { email: EMAIL }))).json()).toEqual({ ok: true });
    expect(actions.filter((action) => action === 'funnel')).toHaveLength(MAX_BROWSER_COUNTS);

    finish.forEach((resolve) => resolve());
    (await Promise.all(beacons)).forEach((res) => expect(res.status).toBe(204));
    const next = event(post('/api/event', { event: 'gate', src: 'nav' }));
    await vi.waitFor(() => expect(finish).toHaveLength(MAX_BROWSER_COUNTS + 1));
    finish.at(-1)?.();
    await next;
  });
});
