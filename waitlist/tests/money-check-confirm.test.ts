/** The "show the result, email only on confirm" flow: POST /api/check, the confirm token, POST /api/confirm. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as confirmRoute from '@/app/api/confirm/route';
import { POST as confirm } from '@/app/api/confirm/route';
import { POST as check } from '@/app/api/check/route';
import { GET as unsubscribeGet } from '@/app/api/unsubscribe/route';
import { confirmToken, confirmUrl, verifyConfirmToken } from '@/lib/confirmToken';
import { checkEmailLimiter, checkIpLimiter, confirmEmailLimiter, confirmIpLimiter, PER_EMAIL_CONFIRM } from '@/lib/moneyCheck/limits';
import { buildResult, type Answers } from '@/lib/moneyCheck/score';
import { callSheet } from '@/lib/sheet';
import { signEmail, verifyEmailToken } from '@/lib/unsubscribeToken';
import { dataFiles, readRows, setupLocalEnv, type LocalEnv } from './helpers/localEnv';

const send = vi.hoisted(() => vi.fn());
vi.mock('resend', () => ({
  Resend: class {
    emails = { send };
  },
}));

const ANSWERS = 'AACCBBAACAACACB'.split('') as Answers;
const INCOME = '987,654';
const EMAIL = 'ana@example.com';
const good = { firstName: 'Ana', email: EMAIL, monthlyIncome: INCOME, currency: 'USD', answers: ANSWERS, company: '' };
const result = buildResult({ answers: ANSWERS, monthlyIncome: 987654, currency: 'USD' });
const INCOME_TRACES = [
  '987,654',
  '987654',
  ...[result.numbers[0], result.meaning].flatMap((line) => line.match(/\$[\d,]*\d/g) ?? []),
  'monthlyIncome',
];
const CONFIRM_SUBJECT = 'Confirm your email for your MAZAL Money Check copy';
const SHEET_OK = { ok: true, status: 'subscribed', recentlyEmailed: false };

let env: LocalEnv;

beforeEach(async () => {
  env = await setupLocalEnv();
  send.mockReset().mockResolvedValue({ data: { id: '1' }, error: null });
  [checkIpLimiter, checkEmailLimiter, confirmIpLimiter, confirmEmailLimiter].forEach((limiter) => limiter.reset());
});
afterEach(() => env.cleanup());

const request = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://localhost:3008${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'localhost:3008', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
const postCheck = (body: unknown = good, headers: Record<string, string> = {}) => check(request('/api/check', body, headers));
const postConfirm = (body: unknown, headers: Record<string, string> = {}) => confirm(request('/api/confirm', body, headers));
const withToken = (email = EMAIL) => ({ email, token: confirmToken(email) });

const useMail = () => {
  vi.stubEnv('RESEND_API_KEY', 're_test');
  vi.stubEnv('UNSUBSCRIBE_SECRET', 'test-secret');
};
const expectNoIncome = (text: string) => INCOME_TRACES.forEach((trace) => expect(text).not.toContain(trace));
const sentTo = (subject: string) => send.mock.calls.map(([message]) => message).filter((message) => message.subject === subject);
const confirmationLink = (text: string) => /https?:\/\/\S+\/confirm\?\S+/.exec(text)?.[0] ?? '';

describe('confirm token', () => {
  it('signs the lowercased address and verifies it', () => {
    expect(verifyConfirmToken('ANA@Example.com', confirmToken(EMAIL))).toBe(true);
    expect(verifyConfirmToken('other@example.com', confirmToken(EMAIL))).toBe(false);
    expect(verifyConfirmToken(EMAIL, '')).toBe(false);
    expect(verifyConfirmToken(EMAIL, 'bad')).toBe(false);
  });

  it('is never interchangeable with the unsubscribe token', () => {
    expect(confirmToken(EMAIL)).not.toBe(signEmail(EMAIL));
    expect(verifyConfirmToken(EMAIL, signEmail(EMAIL))).toBe(false);
    expect(verifyEmailToken(EMAIL, confirmToken(EMAIL))).toBe(false);
  });

  it('builds a link on the site address and fails closed in production', () => {
    expect(confirmUrl(EMAIL)).toBe(`http://localhost:3008/confirm?e=ana%40example.com&t=${confirmToken(EMAIL)}`);
    vi.stubEnv('NODE_ENV', 'production');
    expect(() => confirmToken(EMAIL)).toThrow('UNSUBSCRIBE_SECRET');
    expect(verifyConfirmToken(EMAIL, 'anything')).toBe(false);
    vi.stubEnv('UNSUBSCRIBE_SECRET', 'real-secret');
    expect(() => confirmUrl(EMAIL)).toThrow('NEXT_PUBLIC_SITE_URL');
    expect(verifyConfirmToken(EMAIL, confirmToken(EMAIL))).toBe(true);
  });
});

describe('POST /api/check sends only a confirmation email', () => {
  beforeEach(useMail);

  it('returns the result at once and sends one fixed confirmation email', async () => {
    const res = await postCheck();
    expect(await res.json()).toEqual({ ok: true, result, confirmationSent: true });
    expect(send).toHaveBeenCalledTimes(1);
    const message = send.mock.calls[0][0];
    expect(message.to).toBe(EMAIL);
    expect(message.subject).toBe(CONFIRM_SUBJECT);
    expect(message.html).toContain('Confirm and send my result');
    expect(message.headers['List-Unsubscribe']).toMatch(/\/api\/unsubscribe\?e=ana%40example\.com&t=\w+>$/);
    expect(message.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
    const link = new URL(confirmationLink(message.text));
    expect(link.pathname).toBe('/confirm');
    expect(link.searchParams.get('e')).toBe(EMAIL);
    expect(verifyConfirmToken(EMAIL, link.searchParams.get('t') ?? '')).toBe(true);
    expect((await readRows(env.dir, 'money-check.json'))[0]).toMatchObject({ emailed: 'yes', confirmed: 'no' });
  });

  it('puts no name, result or figure in the confirmation email', async () => {
    await postCheck({ ...good, firstName: 'Zelda' });
    const { html, text } = send.mock.calls[0][0];
    [html, text].forEach((body) => {
      expect(body).not.toContain('Zelda');
      expect(body).not.toContain(result.headline);
      expectNoIncome(body);
      expect(body).not.toMatch(/[–—]/);
    });
  });

  it('sends once per half hour window and again after it', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-01-01T10:00:00Z'));
      await postCheck();
      vi.setSystemTime(new Date('2026-01-01T10:29:00Z'));
      expect(await (await postCheck({ ...good, firstName: 'Anna' })).json()).toMatchObject({ confirmationSent: true });
      expect(send).toHaveBeenCalledTimes(1);
      vi.setSystemTime(new Date('2026-01-01T11:00:00Z'));
      await postCheck();
      expect(send).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('sends nothing to an unsubscribed address', async () => {
    await callSheet({ action: 'checkUpsert', firstName: 'Ana', email: EMAIL, currency: 'USD', result: 'income', answers: ['A'], source: 'direct' });
    await callSheet({ action: 'unsubscribe', email: EMAIL });
    expect(await (await postCheck()).json()).toEqual({ ok: true, result, confirmationSent: false });
    expect(send).not.toHaveBeenCalled();
  });

  it('reports confirmationSent false when the provider rejects, and tries again next time', async () => {
    send.mockResolvedValueOnce({ data: null, error: { name: 'rate_limit', message: 'slow' } });
    expect(await (await postCheck()).json()).toMatchObject({ confirmationSent: false });
    expect(await (await postCheck()).json()).toMatchObject({ confirmationSent: true });
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('writes the confirmation to the outbox in development, with a working link', async () => {
    vi.stubEnv('RESEND_API_KEY', '');
    vi.stubEnv('UNSUBSCRIBE_SECRET', '');
    expect(await (await postCheck()).json()).toMatchObject({ ok: true, confirmationSent: true });
    const outbox = (await dataFiles(env.dir)).filter(([name]) => name.startsWith('outbox/'));
    expect(outbox).toHaveLength(1);
    expect(outbox[0][0]).toMatch(/money-check-confirm/);
    const href = /href="([^"]*\/confirm\?[^"]*)"/.exec(outbox[0][1])?.[1].replace(/&amp;/g, '&');
    expect(href).toBe(confirmUrl(EMAIL));
    expect(send).not.toHaveBeenCalled();
  });

  it('treats a missing unsubscribe secret in production as not sent, without crashing', async () => {
    vi.stubEnv('SHEETS_WEBHOOK_URL', 'https://script.google.com/macros/s/test/exec');
    vi.stubEnv('SHEETS_WEBHOOK_SECRET', 'sheet-secret');
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => Response.json(SHEET_OK)));
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://waitlist.example.test');
    vi.stubEnv('UNSUBSCRIBE_SECRET', '');
    const res = await postCheck();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ confirmationSent: false });
    expect(send).not.toHaveBeenCalled();
    expect(env.logged()).toContain('UNSUBSCRIBE_SECRET');
  });
});

describe('POST /api/confirm', () => {
  beforeEach(useMail);

  it('marks the row confirmed and sends exactly one result email', async () => {
    await postCheck();
    send.mockClear();
    const res = await postConfirm(withToken());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, outcome: 'sent' });
    expect(send).toHaveBeenCalledTimes(1);
    const message = send.mock.calls[0][0];
    expect(message.to).toBe(EMAIL);
    expect(message.subject).toBe('Your Money Check result, Ana');
    expect(message.html).toContain(result.headline);
    expect(message.headers['List-Unsubscribe']).toContain('/api/unsubscribe?e=ana%40example.com');
    expect((await readRows(env.dir, 'money-check.json'))[0].confirmed).toBe('yes');
  });

  it('sends nothing more on a second confirm', async () => {
    await postCheck();
    send.mockClear();
    await postConfirm(withToken());
    const again = await postConfirm(withToken());
    expect(await again.json()).toEqual({ ok: true, outcome: 'already' });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('sends one email when two clicks arrive together', async () => {
    await postCheck();
    send.mockClear();
    const outcomes = await Promise.all([postConfirm(withToken()), postConfirm(withToken())].map(async (p) => (await (await p).json()).outcome));
    expect(outcomes.sort()).toEqual(['already', 'sent']);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('keeps every income figure out of the result email, but keeps the savings lines', async () => {
    await postCheck();
    send.mockClear();
    await postConfirm(withToken());
    const { html, text } = send.mock.calls[0][0];
    [html, text].forEach((body) => {
      expectNoIncome(body);
      expect(body).not.toMatch(/\$\s?\d|₱|\d{1,3},\d{3}/);
    });
    expect(text).toContain(result.numbers[1]);
    expect(text).toContain(result.numbers[2]);
    expect(text).not.toContain(result.numbers[0]);
  });

  it('refuses a missing, wrong or unsubscribe token, and sends nothing', async () => {
    await postCheck();
    send.mockClear();
    const bad = [
      { email: EMAIL },
      { email: EMAIL, token: '' },
      { email: EMAIL, token: 'forged' },
      { email: EMAIL, token: signEmail(EMAIL) },
      { email: 'other@example.com', token: confirmToken(EMAIL) },
      { token: confirmToken(EMAIL) },
      { email: 'not an email', token: 'x' },
      { email: EMAIL, token: 42 },
    ];
    for (const body of bad) {
      const res = await postConfirm(body);
      expect(res.status).toBe(400);
      expect((await res.json()).ok).toBe(false);
    }
    expect(send).not.toHaveBeenCalled();
    expect((await readRows(env.dir, 'money-check.json'))[0].confirmed).toBe('no');
  });

  it('refuses an unsubscribe link for a confirm token', async () => {
    await postCheck();
    const res = await unsubscribeGet(new Request(`http://localhost:3008/api/unsubscribe?e=${encodeURIComponent(EMAIL)}&t=${confirmToken(EMAIL)}`));
    expect(res.headers.get('location')).toContain('error=1');
    expect((await readRows(env.dir, 'money-check.json'))[0].status).toBe('subscribed');
  });

  it('sends nothing to an address that unsubscribed after the quiz', async () => {
    await postCheck();
    send.mockClear();
    await callSheet({ action: 'unsubscribe', email: EMAIL });
    expect(await (await postConfirm(withToken())).json()).toEqual({ ok: true, outcome: 'unsubscribed' });
    expect(send).not.toHaveBeenCalled();
    expect((await readRows(env.dir, 'money-check.json'))[0].confirmed).toBe('no');
  });

  it('lets the person try again when the result email could not be sent', async () => {
    await postCheck();
    send.mockReset().mockResolvedValueOnce({ data: null, error: { name: 'rate_limit', message: 'slow' } });
    send.mockResolvedValue({ data: { id: '2' }, error: null });
    const failed = await postConfirm(withToken());
    expect(failed.status).toBe(502);
    expect((await readRows(env.dir, 'money-check.json'))[0].confirmed).toBe('no');
    expect(await (await postConfirm(withToken())).json()).toEqual({ ok: true, outcome: 'sent' });
  });

  it('answers with a generic error for an address with no quiz row', async () => {
    const res = await postConfirm(withToken('nobody@example.com'));
    expect(res.status).toBe(502);
    expect(send).not.toHaveBeenCalled();
  });

  it('exposes no GET handler, so a mail scanner opening the link confirms nothing', () => {
    expect((confirmRoute as Record<string, unknown>).GET).toBeUndefined();
  });

  it('never stores or logs the income through the whole flow', async () => {
    await postCheck();
    await postConfirm(withToken());
    (await dataFiles(env.dir)).forEach(([, content]) => expectNoIncome(content));
    expectNoIncome(env.logged());
    send.mock.calls.forEach(([message]) => expectNoIncome(JSON.stringify(message)));
  });

  it('never logs the address or token', async () => {
    await postConfirm(withToken('nobody@example.com'));
    expect(env.logged()).not.toContain('nobody@example.com');
    expect(env.logged()).not.toContain(confirmToken('nobody@example.com'));
  });
});

describe('POST /api/confirm guards', () => {
  beforeEach(useMail);

  it.each([
    ['another site', { origin: 'https://evil.test' }],
    ['an opaque origin', { origin: 'null' }],
  ])('rejects %s', async (_label, headers) => {
    const res = await postConfirm(withToken(), headers);
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ ok: false, error: 'Request rejected.' });
  });

  it('accepts its own origin and the local main site', async () => {
    await postCheck();
    expect((await postConfirm(withToken(), { origin: 'http://localhost:3001' })).status).toBe(200);
  });

  it('rejects a body over 1 KB and a body that is not an object', async () => {
    expect((await postConfirm({ ...withToken(), padding: 'x'.repeat(2048) })).status).toBe(413);
    expect((await postConfirm('not json')).status).toBe(400);
    expect((await postConfirm('[1]')).status).toBe(400);
  });

  it('limits attempts per address, counting only valid links', async () => {
    await postCheck();
    for (let i = 0; i < PER_EMAIL_CONFIRM; i += 1) {
      expect((await postConfirm(withToken(), { 'x-real-ip': `10.0.0.${i}` })).status).toBe(200);
    }
    const blocked = await postConfirm(withToken(), { 'x-real-ip': '10.0.0.99' });
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('Retry-After'))).toBeGreaterThan(0);
    // Forged links never spend the real owner's allowance.
    confirmEmailLimiter.reset();
    for (let i = 0; i < PER_EMAIL_CONFIRM + 2; i += 1) {
      expect((await postConfirm({ email: EMAIL, token: 'forged' }, { 'x-real-ip': `10.0.1.${i}` })).status).toBe(400);
    }
    expect((await postConfirm(withToken(), { 'x-real-ip': '10.0.2.1' })).status).toBe(200);
  });

  it('limits attempts per client address', async () => {
    const from = { 'x-real-ip': '10.1.1.1' };
    let status = 0;
    for (let i = 0; i < 400 && status !== 429; i += 1) status = (await postConfirm({ email: EMAIL, token: 'forged' }, from)).status;
    expect(status).toBe(429);
  });
});

describe('POST /api/confirm in production', () => {
  const useSheet = (fetchMock: ReturnType<typeof vi.fn>) => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('SHEETS_WEBHOOK_URL', 'https://script.google.com/macros/s/test/exec');
    vi.stubEnv('SHEETS_WEBHOOK_SECRET', 'sheet-secret');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://waitlist.example.test');
    vi.stubGlobal('fetch', fetchMock);
  };

  it('answers 503 when the sheet is not configured, and stores nothing', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('UNSUBSCRIBE_SECRET', 'real-secret');
    const res = await postConfirm(withToken());
    expect(res.status).toBe(503);
    expect(await dataFiles(env.dir)).toEqual([]);
    expect(send).not.toHaveBeenCalled();
  });

  it.each(['staging', 'test', ''])('fails closed when NODE_ENV is %p', async (value) => {
    vi.stubEnv('NODE_ENV', value);
    const res = await postConfirm({ email: EMAIL, token: 'anything' });
    expect([400, 503]).toContain(res.status);
    expect(await dataFiles(env.dir)).toEqual([]);
  });

  it('refuses every link and contacts nothing when the signing secret is missing', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => Response.json(SHEET_OK));
    useSheet(fetchMock);
    const res = await postConfirm({ email: EMAIL, token: 'a'.repeat(32) });
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it('does not use the public development secret', async () => {
    const devToken = confirmToken(EMAIL);
    const fetchMock = vi.fn().mockImplementation(async () => Response.json(SHEET_OK));
    useSheet(fetchMock);
    vi.stubEnv('UNSUBSCRIBE_SECRET', 'real-secret');
    expect((await postConfirm({ email: EMAIL, token: devToken })).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('confirms through the sheet web app with a valid link, sending no income', async () => {
    const fetchMock = vi.fn().mockImplementation(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      return Response.json(
        body.action === 'checkConfirm'
          ? { ok: true, status: 'subscribed', alreadyConfirmed: false, firstName: 'Ana', result: 'income', answers: ANSWERS }
          : SHEET_OK,
      );
    });
    useSheet(fetchMock);
    vi.stubEnv('UNSUBSCRIBE_SECRET', 'real-secret');
    vi.stubEnv('RESEND_API_KEY', 're_test');
    const res = await postConfirm({ email: EMAIL, token: confirmToken(EMAIL) });
    expect(await res.json()).toEqual({ ok: true, outcome: 'sent' });
    expect(JSON.parse(String(fetchMock.mock.calls[0][1].body))).toEqual({
      action: 'checkConfirm',
      email: EMAIL,
      confirmed: true,
      secret: 'sheet-secret',
    });
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0].html).toContain('https://waitlist.example.test/api/unsubscribe');
    expect(await dataFiles(env.dir)).toEqual([]);
  });

  it('does not email when the sheet reply is malformed, and lets the person retry', async () => {
    const calls: unknown[] = [];
    useSheet(
      vi.fn().mockImplementation(async (_url: string, init: RequestInit) => {
        calls.push(JSON.parse(String(init.body)));
        return Response.json({ ok: true, status: 'subscribed', alreadyConfirmed: false, firstName: 'Ana', result: 'nonsense', answers: ['Z'] });
      }),
    );
    vi.stubEnv('UNSUBSCRIBE_SECRET', 'real-secret');
    vi.stubEnv('RESEND_API_KEY', 're_test');
    const res = await postConfirm({ email: EMAIL, token: confirmToken(EMAIL) });
    expect(res.status).toBe(502);
    expect(send).not.toHaveBeenCalled();
    expect(calls[1]).toMatchObject({ action: 'checkConfirm', email: EMAIL, confirmed: false });
  });
});
