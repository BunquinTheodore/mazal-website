import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/check/route';
import { checkEmailLimiter, checkIpLimiter, PER_EMAIL, PER_IP } from '@/lib/moneyCheck/limits';
import { callSheet } from '@/lib/sheet';
import { buildResult, type Answers } from '@/lib/moneyCheck/score';
import { dataFiles, readRows, setupLocalEnv, type LocalEnv } from './helpers/localEnv';

const send = vi.hoisted(() => vi.fn());
vi.mock('resend', () => ({
  Resend: class {
    emails = { send };
  },
}));

const URL_ = 'http://localhost:3008/api/check';
const ANSWERS = 'AACCBBAACAACACB'.split('') as Answers;
const INCOME = '987,654';
const good = {
  firstName: 'Ana',
  email: 'ana@example.com',
  monthlyIncome: INCOME,
  currency: 'USD',
  answers: ANSWERS,
  company: '',
};
const result = buildResult({ answers: ANSWERS, monthlyIncome: 987654, currency: 'USD' });
/** The typed income, its parsed forms and every money amount worked out from it. */
const INCOME_TRACES = [
  '987,654',
  '987654',
  ...[result.numbers[0], result.meaning].flatMap((line) => line.match(/\$[\d,]*\d/g) ?? []),
  'monthlyIncome',
];

/** What the Apps Script web app answers to a first, subscribed submission. */
const SHEET_OK = { ok: true, status: 'subscribed', recentlyEmailed: false };

let env: LocalEnv;

beforeEach(async () => {
  env = await setupLocalEnv();
  send.mockReset().mockResolvedValue({ data: { id: '1' }, error: null });
  checkIpLimiter.reset();
  checkEmailLimiter.reset();
});
afterEach(() => env.cleanup());

const post = (body: unknown, headers: Record<string, string> = {}) =>
  POST(
    new Request(URL_, {
      method: 'POST',
      headers: { 'content-type': 'application/json', host: 'localhost:3008', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );

const expectNoIncome = (text: string) => INCOME_TRACES.forEach((trace) => expect(text).not.toContain(trace));

const useRemoteSheet = (fetchMock: ReturnType<typeof vi.fn>) => {
  vi.stubEnv('SHEETS_WEBHOOK_URL', 'https://script.google.com/macros/s/test/exec');
  vi.stubEnv('SHEETS_WEBHOOK_SECRET', 'sheet-secret');
  vi.stubGlobal('fetch', fetchMock);
};

describe('POST /api/check with no secrets (local development)', () => {
  it('returns the result, saves the lead and writes the confirmation email to the outbox', async () => {
    const res = await post(good);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, result, confirmationSent: true });

    const rows = await readRows(env.dir, 'money-check.json');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toEqual({
      date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      firstName: 'Ana',
      email: 'ana@example.com',
      currency: 'USD',
      result: result.kind,
      answers: ANSWERS,
      emailed: 'yes',
      status: 'subscribed',
      confirmed: 'no',
      source: 'direct',
    });

    const outbox = (await dataFiles(env.dir)).filter(([name]) => name.startsWith('outbox/'));
    expect(outbox).toHaveLength(1);
    expect(outbox[0][0]).toMatch(/money-check-confirm.*\.html$/);
    expect(outbox[0][1]).toContain('Confirm and send my result');
    expect(outbox[0][1]).toContain('/confirm?e=ana%40example.com&amp;t=');
    expect(outbox[0][1]).not.toContain(result.headline);
    expect(outbox[0][1]).toContain('/api/unsubscribe?e=ana%40example.com');
    expect(send).not.toHaveBeenCalled();
  });

  it('never writes or logs the income, in the records, the outbox or the console', async () => {
    expect(INCOME_TRACES.length).toBeGreaterThan(4);
    await post(good);
    const files = await dataFiles(env.dir);
    expect(files.length).toBeGreaterThanOrEqual(2);
    files.forEach(([, content]) => expectNoIncome(content));
    expectNoIncome(env.logged());
  });

  it('never logs the income when the local store cannot be read', async () => {
    const { mkdir, writeFile } = await import('node:fs/promises');
    await mkdir(`${env.dir}/.data`, { recursive: true });
    await writeFile(`${env.dir}/.data/money-check.json`, '{ broken');
    const res = await post(good);
    expect(res.status).toBe(502);
    expectNoIncome(env.logged());
  });
});

describe('POST /api/check saving', () => {
  it('sends the sheet only the lead, never the income', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => Response.json(SHEET_OK));
    useRemoteSheet(fetchMock);
    await post(good);
    const payloads = fetchMock.mock.calls.map(([, init]) => String((init as RequestInit).body));
    expect(JSON.parse(payloads[0])).toEqual({
      action: 'checkUpsert',
      firstName: 'Ana',
      email: 'ana@example.com',
      currency: 'USD',
      result: result.kind,
      answers: ANSWERS,
      source: 'direct',
      secret: 'sheet-secret',
    });
    // The count is a separate call that comes last, so the lead calls are checked without it.
    const others = payloads.map((p) => JSON.parse(p)).filter((p) => p.action !== 'funnel');
    expect(others[1]).toMatchObject({ action: 'checkMark', email: 'ana@example.com', emailed: true });
    payloads.forEach(expectNoIncome);
    // No local records with a real sheet. The unsent email still lands in the outbox.
    const files = await dataFiles(env.dir);
    expect(files.map(([name]) => name.split('/')[0])).toEqual(['outbox']);
    files.forEach(([, content]) => expectNoIncome(content));
  });

  it.each([
    ['the webhook is down', () => Promise.reject(new Error('connect ECONNREFUSED'))],
    ['the webhook errors', async () => new Response('nope', { status: 500 })],
    ['the webhook refuses', async () => Response.json({ ok: false, error: 'forbidden' })],
  ])('answers 502 with friendly copy when %s', async (_label, impl) => {
    useRemoteSheet(vi.fn().mockImplementation(impl));
    const res = await post(good);
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.error).toContain('try again');
    expect(send).not.toHaveBeenCalled();
    expect(env.logged()).toContain('lead not stored');
    expect(env.logged()).not.toContain('ana@example.com');
    expectNoIncome(env.logged());
  });

  it('fails loudly with 503 in production when the sheet is not configured', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const res = await post(good);
    expect(res.status).toBe(503);
    expect(await dataFiles(env.dir)).toEqual([]);
    expect(env.logged()).toContain('SHEETS_WEBHOOK_URL');
    expectNoIncome(env.logged());
  });

  it.each(['staging', 'test', ''])('fails closed with 503 when NODE_ENV is %p and the sheet is not configured', async (value) => {
    vi.stubEnv('NODE_ENV', value);
    const res = await post(good);
    expect(res.status).toBe(503);
    expect(await dataFiles(env.dir)).toEqual([]);
  });

  it('fails closed with 503 when NODE_ENV is unset and the sheet is not configured', async () => {
    vi.stubEnv('NODE_ENV', undefined as unknown as string);
    expect((await post(good)).status).toBe(503);
    expect(await dataFiles(env.dir)).toEqual([]);
  });

  it('answers 503 and sends nothing when the webhook address is not a Google Apps Script address', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => Response.json(SHEET_OK));
    useRemoteSheet(fetchMock);
    vi.stubEnv('SHEETS_WEBHOOK_URL', 'https://sheet.test/exec');
    vi.stubEnv('NODE_ENV', 'production');
    expect((await post(good)).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('still returns the result when marking the email status fails', async () => {
    useRemoteSheet(
      vi
        .fn()
        .mockImplementationOnce(async () => Response.json(SHEET_OK))
        .mockImplementation(async () => new Response('', { status: 500 })),
    );
    const res = await post(good);
    expect(res.status).toBe(200);
    expectNoIncome(env.logged());
  });
});

describe('POST /api/check email', () => {
  beforeEach(() => {
    vi.stubEnv('RESEND_API_KEY', 're_test');
    vi.stubEnv('UNSUBSCRIBE_SECRET', 'test-secret');
  });

  it('sends the confirmation, not the result, with unsubscribe headers and the default sender', async () => {
    const res = await post(good);
    expect(await res.json()).toMatchObject({ ok: true, confirmationSent: true });
    const message = send.mock.calls[0][0];
    expect(message.to).toBe('ana@example.com');
    expect(message.subject).toBe('Confirm your email for your MAZAL Money Check copy');
    expect(message.html).not.toContain(result.headline);
    expect(message.text).not.toContain(result.numbers[1]);
    expect(message.text).toContain('The MAZAL team, MAZAL');
    expect(message.headers['List-Unsubscribe']).toMatch(/^<http.*\/api\/unsubscribe\?e=ana%40example\.com&t=\w+>$/);
    expect(message.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
    expect((await readRows(env.dir, 'money-check.json'))[0].emailed).toBe('yes');
    expect((await dataFiles(env.dir)).filter(([name]) => name.startsWith('outbox/'))).toEqual([]);
  });

  it('uses the configured sender name', async () => {
    vi.stubEnv('MAIL_SENDER_NAME', 'Team Test');
    await post(good);
    expect(send.mock.calls[0][0].text).toContain('Team Test, MAZAL');
  });

  it.each([
    [
      'rejects it',
      () => Promise.resolve({ data: null, error: { name: 'validation_error', message: `bad ${result.numbers[0]}` } }),
    ],
    ['throws', () => Promise.reject(new Error(`boom ${result.numbers[0]}`))],
  ])('still shows the result when the provider %s, without logging figures', async (_label, impl) => {
    send.mockImplementation(impl);
    const res = await post(good);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, result, confirmationSent: false });
    expect(env.logged()).toContain('[api/check]');
    expectNoIncome(env.logged());
  });

  it('gives up on a provider that never answers, in time to still show the result', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      send.mockImplementation(() => new Promise(() => undefined));
      const pending = post(good);
      await vi.waitFor(() => expect(send).toHaveBeenCalled(), { timeout: 5000, interval: 1 });
      await vi.advanceTimersByTimeAsync(8000);
      expect(await (await pending).json()).toEqual({ ok: true, result, confirmationSent: false });
    } finally {
      vi.useRealTimers();
    }
  });

  it('treats a missing unsubscribe secret in production as a failed send, without crashing', async () => {
    useRemoteSheet(vi.fn().mockImplementation(async () => Response.json(SHEET_OK)));
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://waitlist.example.test');
    vi.stubEnv('UNSUBSCRIBE_SECRET', '');
    const res = await post(good);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, confirmationSent: false });
    expect(send).not.toHaveBeenCalled();
    expect(env.logged()).toContain('UNSUBSCRIBE_SECRET');
    expect(await dataFiles(env.dir)).toEqual([]);
  });

  it('treats a missing site URL in production as a failed send, without crashing', async () => {
    useRemoteSheet(vi.fn().mockImplementation(async () => Response.json(SHEET_OK)));
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    const res = await post(good);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, confirmationSent: false });
    expect(send).not.toHaveBeenCalled();
    expect(env.logged()).toContain('NEXT_PUBLIC_SITE_URL');
  });

  it.each(['staging', 'test'])('does not write the email to the outbox when NODE_ENV is %s', async (value) => {
    useRemoteSheet(vi.fn().mockImplementation(async () => Response.json(SHEET_OK)));
    vi.stubEnv('RESEND_API_KEY', '');
    vi.stubEnv('NODE_ENV', value);
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://waitlist.example.test');
    expect(await (await post(good)).json()).toMatchObject({ ok: true, confirmationSent: false });
    expect(await dataFiles(env.dir)).toEqual([]);
    expect(env.logged()).toContain('RESEND_API_KEY');
  });

  it('reports confirmationSent false in production when the email key is missing', async () => {
    useRemoteSheet(vi.fn().mockImplementation(async () => Response.json(SHEET_OK)));
    vi.stubEnv('RESEND_API_KEY', '');
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://waitlist.example.test');
    const res = await post(good);
    expect(await res.json()).toMatchObject({ ok: true, confirmationSent: false });
    expect(env.logged()).toContain('RESEND_API_KEY');
    expect(await dataFiles(env.dir)).toEqual([]);
  });
});

describe('POST /api/check repeat and unsubscribed addresses', () => {
  beforeEach(() => {
    vi.stubEnv('RESEND_API_KEY', 're_test');
    vi.stubEnv('UNSUBSCRIBE_SECRET', 'test-secret');
  });

  it('sends nothing to an address that has unsubscribed, keeps it unsubscribed, and does not say so', async () => {
    await callSheet({ action: 'checkUpsert', firstName: 'Ana', email: good.email, currency: 'USD', result: 'income', answers: ['A'], source: 'direct' });
    await callSheet({ action: 'unsubscribe', email: good.email });
    const res = await post(good);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, result, confirmationSent: true });
    expect(send).not.toHaveBeenCalled();
    const rows = await readRows(env.dir, 'money-check.json');
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('unsubscribed');
  });

  it('sends one confirmation and keeps one row when the same person retries within half an hour', async () => {
    const first = await (await post(good)).json();
    const second = await (await post({ ...good, firstName: 'Anna' })).json();
    expect(first).toMatchObject({ ok: true, confirmationSent: true });
    expect(second).toMatchObject({ ok: true, confirmationSent: true });
    expect(send).toHaveBeenCalledTimes(1);
    const rows = await readRows(env.dir, 'money-check.json');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ firstName: 'Anna', emailed: 'yes' });
  });

  it('sends again when the earlier confirmation failed', async () => {
    send.mockResolvedValueOnce({ data: null, error: { name: 'rate_limit', message: 'slow' } });
    expect(await (await post(good)).json()).toMatchObject({ confirmationSent: false });
    expect(await (await post(good)).json()).toMatchObject({ confirmationSent: true });
    expect(send).toHaveBeenCalledTimes(2);
    expect(await readRows(env.dir, 'money-check.json')).toHaveLength(1);
  });

  it('sends another confirmation once half an hour has passed', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-01-01T10:00:00Z'));
      await post(good);
      vi.setSystemTime(new Date('2026-01-01T10:31:00Z'));
      await post(good);
      expect(send).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('POST /api/check origin', () => {
  it.each([
    ['no origin', {}],
    ['its own origin', { origin: 'http://localhost:3008' }],
    ['the local main site through the proxy', { origin: 'http://localhost:3001' }],
  ])('accepts %s', async (_label, headers) => {
    expect((await post(good, headers)).status).toBe(200);
  });

  it.each([
    ['another site', { origin: 'https://evil.test' }],
    ['an opaque origin', { origin: 'null' }],
    ['a spoofed forwarded host', { origin: 'https://evil.test', 'x-forwarded-host': 'evil.test' }],
    ['the main site host on the wrong scheme', { origin: 'https://localhost:3001' }],
  ])('rejects %s', async (_label, headers) => {
    const res = await post(good, headers);
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ ok: false, error: 'Request rejected.' });
    expect(await dataFiles(env.dir)).toEqual([]);
  });

  it('allows both production main site origins by default, and not the local one', async () => {
    useRemoteSheet(vi.fn().mockImplementation(async () => Response.json(SHEET_OK)));
    vi.stubEnv('NODE_ENV', 'production');
    expect((await post(good, { origin: 'https://www.joinmazal.org' })).status).toBe(200);
    expect((await post(good, { origin: 'https://joinmazal.org' })).status).toBe(200);
    expect((await post(good, { origin: 'http://localhost:3001' })).status).toBe(403);
  });

  it('lets MAIN_SITE_URL replace the defaults', async () => {
    vi.stubEnv('MAIN_SITE_URL', 'https://preview.example.test/some/path');
    expect((await post(good, { origin: 'https://preview.example.test' })).status).toBe(200);
    expect((await post(good, { origin: 'http://localhost:3001' })).status).toBe(403);
  });

  it('accepts several comma separated origins in MAIN_SITE_URL', async () => {
    vi.stubEnv('MAIN_SITE_URL', 'https://www.joinmazal.org, https://joinmazal.org/path ,https://preview.example.test');
    expect((await post(good, { origin: 'https://www.joinmazal.org' })).status).toBe(200);
    expect((await post(good, { origin: 'https://joinmazal.org' })).status).toBe(200);
    expect((await post(good, { origin: 'https://preview.example.test' })).status).toBe(200);
    expect((await post(good, { origin: 'https://evil.test' })).status).toBe(403);
    expect((await post(good, { origin: 'http://localhost:3001' })).status).toBe(403);
  });

  it('ignores a bad entry in MAIN_SITE_URL and keeps the good ones', async () => {
    vi.stubEnv('MAIN_SITE_URL', 'nonsense, https://preview.example.test');
    expect((await post(good, { origin: 'https://preview.example.test' })).status).toBe(200);
    expect((await post(good, { origin: 'https://evil.test' })).status).toBe(403);
  });
});

describe('POST /api/check input', () => {
  it('rejects a body over 4 KB', async () => {
    const res = await post({ ...good, padding: 'x'.repeat(4096) });
    expect(res.status).toBe(413);
    expect((await res.json()).ok).toBe(false);
  });

  it('counts bytes rather than characters', async () => {
    expect((await post({ ...good, padding: '€'.repeat(1500) })).status).toBe(413);
  });

  it('stops reading a streamed body once it passes the cap', async () => {
    let pulled = 0;
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1;
        if (pulled > 1000) return controller.close();
        controller.enqueue(new Uint8Array(1024));
      },
      cancel() {
        cancelled = true;
      },
    });
    const init = { method: 'POST', headers: { host: 'localhost:3008' }, body, duplex: 'half' };
    const res = await POST(new Request(URL_, init as RequestInit));
    expect(res.status).toBe(413);
    expect(cancelled).toBe(true);
    expect(pulled).toBeLessThan(10);
  });

  it.each(['', 'not json', '[1,2]', '"text"', 'null'])('rejects the body %p', async (body) => {
    const res = await post(body);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ ok: false, error: 'Invalid request.' });
  });

  it('rejects a filled honeypot', async () => {
    const res = await post({ ...good, company: 'Acme' });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ ok: false, error: 'Request rejected.' });
    expect(await dataFiles(env.dir)).toEqual([]);
  });

  it('returns the validation message', async () => {
    const res = await post({ ...good, email: 'nope' });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('email');
    expect(await dataFiles(env.dir)).toEqual([]);
  });
});

describe('POST /api/check rate limits', () => {
  it('allows three results per email in ten minutes', async () => {
    expect(PER_EMAIL).toBe(3);
    for (let i = 0; i < 3; i += 1) {
      expect((await post(good, { 'x-real-ip': `10.0.0.${i}` })).status).toBe(200);
    }
    const res = await post({ ...good, email: ' ANA@example.com ' }, { 'x-real-ip': '10.0.0.9' });
    expect(res.status).toBe(429);
    expect(Number(res.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect((await res.json()).ok).toBe(false);
  });

  it('shares one allowance between spellings of the same mailbox', async () => {
    const variants = ['ana@gmail.com', 'A.na+promo@gmail.com', 'an.a@googlemail.com'];
    for (const [i, email] of variants.entries()) {
      expect((await post({ ...good, email }, { 'x-real-ip': `10.0.1.${i}` })).status).toBe(200);
    }
    const res = await post({ ...good, email: 'a.n.a+again@GMAIL.com' }, { 'x-real-ip': '10.0.1.9' });
    expect(res.status).toBe(429);
  });

  it('ignores a +tag on other providers but keeps their dots', async () => {
    for (let i = 0; i < PER_EMAIL; i += 1) {
      expect((await post({ ...good, email: `ana+${i}@example.com` }, { 'x-real-ip': `10.0.2.${i}` })).status).toBe(200);
    }
    expect((await post({ ...good, email: 'ana+x@example.com' }, { 'x-real-ip': '10.0.2.9' })).status).toBe(429);
    expect((await post({ ...good, email: 'a.na@example.com' }, { 'x-real-ip': '10.0.2.9' })).status).toBe(200);
  });

  it('allows the per address limit of submissions per client address in ten minutes', async () => {
    const from = { 'x-real-ip': '10.1.1.1' };
    for (let i = 0; i < PER_IP; i += 1) {
      expect((await post({ ...good, email: `p${i}@example.com` }, from)).status).toBe(200);
    }
    expect((await post({ ...good, email: 'last@example.com' }, from)).status).toBe(429);
    expect((await post({ ...good, email: 'last@example.com' }, { 'x-real-ip': '10.1.1.2' })).status).toBe(200);
  });
});

describe('POST /api/check from a host that is not on the list', () => {
  const origin = 'https://mazal-website-git-preview.vercel.app';

  it('accepts a request the browser marks as same-origin', async () => {
    expect((await post(good, { origin, 'sec-fetch-site': 'same-origin' })).status).toBe(200);
  });

  it.each(['cross-site', 'same-site', 'none'])('still refuses one the browser marks as %s', async (site) => {
    expect((await post(good, { origin, 'sec-fetch-site': site })).status).toBe(403);
  });
});
