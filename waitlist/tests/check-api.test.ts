import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/check/route';
import { checkEmailLimiter, checkIpLimiter } from '@/lib/moneyCheck/limits';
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
  vi.stubEnv('SHEETS_WEBHOOK_URL', 'https://sheet.test/exec');
  vi.stubEnv('SHEETS_WEBHOOK_SECRET', 'sheet-secret');
  vi.stubGlobal('fetch', fetchMock);
};

describe('POST /api/check with no secrets (local development)', () => {
  it('returns the result, saves the lead and writes the email to the outbox', async () => {
    const res = await post(good);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, result, emailed: false });

    const rows = await readRows(env.dir, 'money-check.json');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toEqual({
      date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      firstName: 'Ana',
      email: 'ana@example.com',
      currency: 'USD',
      result: result.kind,
      answers: ANSWERS,
      emailed: 'no',
      status: 'subscribed',
    });

    const outbox = (await dataFiles(env.dir)).filter(([name]) => name.startsWith('outbox/'));
    expect(outbox).toHaveLength(1);
    expect(outbox[0][0]).toMatch(/money-check.*\.html$/);
    expect(outbox[0][1]).toContain(result.headline);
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
    const fetchMock = vi.fn().mockImplementation(async () => Response.json({ ok: true }));
    useRemoteSheet(fetchMock);
    await post(good);
    const payloads = fetchMock.mock.calls.map(([, init]) => String((init as RequestInit).body));
    expect(JSON.parse(payloads[0])).toEqual({
      action: 'checkAdd',
      firstName: 'Ana',
      email: 'ana@example.com',
      currency: 'USD',
      result: result.kind,
      answers: ANSWERS,
      secret: 'sheet-secret',
    });
    expect(JSON.parse(payloads[1])).toMatchObject({ action: 'checkMark', email: 'ana@example.com', emailed: false });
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
    expect(env.logged()).toContain('ana@example.com');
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

  it('still returns the result when marking the email status fails', async () => {
    useRemoteSheet(
      vi
        .fn()
        .mockImplementationOnce(async () => Response.json({ ok: true }))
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

  it('sends the result with unsubscribe headers and the default sender and channel', async () => {
    const res = await post(good);
    expect(await res.json()).toMatchObject({ ok: true, emailed: true });
    const message = send.mock.calls[0][0];
    expect(message.to).toBe('ana@example.com');
    expect(message.subject).toBe('Your Money Check result, Ana');
    expect(message.html).toContain(result.numbers[0]);
    expect(message.text).toContain('The MAZAL team, MAZAL');
    expect(message.text).toContain('#introduce-yourself');
    expect(message.headers['List-Unsubscribe']).toMatch(/^<http.*\/api\/unsubscribe\?e=ana%40example\.com&t=\w+>$/);
    expect(message.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
    expect((await readRows(env.dir, 'money-check.json'))[0].emailed).toBe('yes');
    expect((await dataFiles(env.dir)).filter(([name]) => name.startsWith('outbox/'))).toEqual([]);
  });

  it('uses the configured sender name and channel', async () => {
    vi.stubEnv('MAIL_SENDER_NAME', 'Team Test');
    vi.stubEnv('DISCORD_RESULT_CHANNEL', '#results');
    await post(good);
    expect(send.mock.calls[0][0].text).toContain('Team Test, MAZAL');
    expect(send.mock.calls[0][0].text).toContain('#results');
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
    expect(await res.json()).toEqual({ ok: true, result, emailed: false });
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
      expect(await (await pending).json()).toEqual({ ok: true, result, emailed: false });
    } finally {
      vi.useRealTimers();
    }
  });

  it('reports emailed false in production when the email key is missing', async () => {
    useRemoteSheet(vi.fn().mockImplementation(async () => Response.json({ ok: true })));
    vi.stubEnv('RESEND_API_KEY', '');
    vi.stubEnv('NODE_ENV', 'production');
    const res = await post(good);
    expect(await res.json()).toMatchObject({ ok: true, emailed: false });
    expect(env.logged()).toContain('RESEND_API_KEY');
    expect(await dataFiles(env.dir)).toEqual([]);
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
    useRemoteSheet(vi.fn().mockImplementation(async () => Response.json({ ok: true })));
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
    for (let i = 0; i < 3; i += 1) {
      expect((await post(good, { 'x-real-ip': `10.0.0.${i}` })).status).toBe(200);
    }
    const res = await post({ ...good, email: ' ANA@example.com ' }, { 'x-real-ip': '10.0.0.9' });
    expect(res.status).toBe(429);
    expect(Number(res.headers.get('Retry-After'))).toBeGreaterThan(0);
    expect((await res.json()).ok).toBe(false);
  });

  it('allows thirty submissions per client address in ten minutes', async () => {
    const from = { 'x-real-ip': '10.1.1.1' };
    for (let i = 0; i < 120; i += 1) {
      expect((await post({ ...good, email: `p${i}@example.com` }, from)).status).toBe(200);
    }
    expect((await post({ ...good, email: 'last@example.com' }, from)).status).toBe(429);
    expect((await post({ ...good, email: 'last@example.com' }, { 'x-real-ip': '10.1.1.2' })).status).toBe(200);
  });
});
