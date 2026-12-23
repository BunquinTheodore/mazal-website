/** Lead source tags and the anonymous funnel counts: sanitiser, counters, /api/event, report formatting. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as eventPost } from '@/app/api/event/route';
import { POST as checkPost } from '@/app/api/check/route';
import { POST as confirmPost } from '@/app/api/confirm/route';
import { confirmToken } from '@/lib/confirmToken';
import { countFunnel } from '@/lib/funnel';
import { checkEmailLimiter, checkIpLimiter, confirmEmailLimiter, confirmIpLimiter, eventIpLimiter } from '@/lib/moneyCheck/limits';
import type { Answers } from '@/lib/moneyCheck/score';
import { DIRECT_SOURCE, sanitizeSource } from '@/lib/moneyCheck/source';
import { callSheet } from '@/lib/sheet';
import { formatFunnelReport } from '../scripts/funnelReport.mjs';
import { dataFiles, readRows, setupLocalEnv, type LocalEnv } from './helpers/localEnv';

vi.mock('resend', () => ({
  Resend: class {
    emails = { send: vi.fn().mockResolvedValue({ data: { id: '1' }, error: null }) };
  },
}));

const ANSWERS = 'AACCBBAACAACACB'.split('') as Answers;
const EMAIL = 'ana@example.com';
const good = { firstName: 'Ana', email: EMAIL, monthlyIncome: '987,654', currency: 'USD', answers: ANSWERS, company: '' };
const today = () => new Date().toISOString().slice(0, 10);

let env: LocalEnv;
beforeEach(async () => {
  env = await setupLocalEnv();
  [checkIpLimiter, checkEmailLimiter, confirmIpLimiter, confirmEmailLimiter, eventIpLimiter].forEach((l) => l.reset());
});
afterEach(() => env.cleanup());

const req = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://localhost:3008${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'localhost:3008', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
const postEvent = (body: unknown, headers: Record<string, string> = {}) => eventPost(req('/api/event', body, headers));
const postCheck = (body: Record<string, unknown> = good) => checkPost(req('/api/check', body));
const funnel = async () => readRows(env.dir, 'funnel.json');
const counts = async () => Object.fromEntries((await funnel()).map((r) => [`${r.source}/${r.event}`, r.count]));

describe('sanitizeSource', () => {
  it.each([
    ['home-hero', 'home-hero'],
    ['Home-CTA', 'home-cta'],
    ['a', 'a'],
    ['x'.repeat(30), 'x'.repeat(30)],
    ['nav_2', 'nav_2'],
  ])('keeps %j as %j', (input, out) => expect(sanitizeSource(input)).toBe(out));

  it.each([
    ['too long', 'x'.repeat(31)],
    ['symbols', 'a b'],
    ['symbols 2', 'a<script>'],
    ['leading dash', '-abc'],
    ['leading underscore', '_abc'],
    ['unicode', 'cafÃ©'],
    ['unicode 2', 'ｈｏｍｅ'],
    ['empty', ''],
    ['array', ['home']],
    ['number', 5],
    ['null', null],
    ['undefined', undefined],
    ['newline tail', 'abc\n'],
  ])('turns %s into direct', (_label, input) => expect(sanitizeSource(input)).toBe(DIRECT_SOURCE));
});

describe('source on the lead', () => {
  it('stores the sanitised tag, and direct when absent or bad', async () => {
    await postCheck({ ...good, src: 'Home-Hero' });
    expect((await readRows(env.dir, 'money-check.json'))[0].source).toBe('home-hero');
    await postCheck({ ...good, email: 'b@example.com', src: '../etc' });
    await postCheck({ ...good, email: 'c@example.com' });
    const rows = await readRows(env.dir, 'money-check.json');
    expect(rows.map((r) => r.source)).toEqual(['home-hero', 'direct', 'direct']);
  });

  it('keeps a real tag on a retake without one, and replaces it with another real tag', async () => {
    await postCheck({ ...good, src: 'nav' });
    await postCheck({ ...good });
    expect((await readRows(env.dir, 'money-check.json'))[0].source).toBe('nav');
    await postCheck({ ...good, src: 'bad tag!' });
    expect((await readRows(env.dir, 'money-check.json'))[0].source).toBe('nav');
    checkEmailLimiter.reset(); // the per address limit is three per window
    await postCheck({ ...good, src: 'home-cta' });
    expect((await readRows(env.dir, 'money-check.json')).map((r) => r.source)).toEqual(['home-cta']);
  });
});

describe('funnel counters in the local store', () => {
  it('increments per date, source and event', async () => {
    await callSheet({ action: 'funnel', event: 'start', source: 'nav' });
    await callSheet({ action: 'funnel', event: 'start', source: 'nav' });
    await callSheet({ action: 'funnel', event: 'gate', source: 'nav' });
    await callSheet({ action: 'funnel', event: 'start', source: 'direct' });
    expect(await funnel()).toEqual([
      { date: today(), source: 'nav', event: 'start', count: 2 },
      { date: today(), source: 'nav', event: 'gate', count: 1 },
      { date: today(), source: 'direct', event: 'start', count: 1 },
    ]);
  });

  it('does not lose counts under concurrent increments', async () => {
    await Promise.all(Array.from({ length: 25 }, () => callSheet({ action: 'funnel', event: 'start', source: 'nav' })));
    expect(await counts()).toEqual({ 'nav/start': 25 });
  });

  it('counts result in /api/check and confirmed in /api/confirm with the stored source', async () => {
    await postCheck({ ...good, src: 'home-hero' });
    await postCheck({ ...good, email: 'b@example.com', src: 'nav' });
    await vi.waitFor(async () => expect(await counts()).toEqual({ 'home-hero/result': 1, 'nav/result': 1 }));
    const res = await confirmPost(req('/api/confirm', { email: EMAIL, token: confirmToken(EMAIL) }));
    expect(await res.json()).toEqual({ ok: true, outcome: 'sent' });
    await vi.waitFor(async () => expect((await counts())['home-hero/confirmed']).toBe(1));
  });

  it('counts result only for a new lead, not for a retake', async () => {
    await postCheck({ ...good, src: 'nav' });
    await vi.waitFor(async () => expect(await counts()).toEqual({ 'nav/result': 1 }));
    await postCheck({ ...good, src: 'nav' });
    await postCheck({ ...good, src: 'nav' });
    // A different address is new, so it proves the retakes had time to be counted if they were going to be.
    await postCheck({ ...good, email: 'c@example.com', src: 'nav' });
    await vi.waitFor(async () => expect(await counts()).toEqual({ 'nav/result': 2 }));
  });

  it('holds no income and no email', async () => {
    await postCheck({ ...good, src: 'nav' });
    await postEvent({ event: 'start', src: 'nav' });
    await vi.waitFor(async () => expect(await counts()).toHaveProperty(['nav/result']));
    const text = (await dataFiles(env.dir)).filter(([n]) => n === 'funnel.json').map(([, c]) => c).join('');
    // The whole income, in any notation: three digits alone can also be the time in a file name.
    expect(text).not.toMatch(/987\D?654/);
    expect(text).not.toContain('example.com');
    expect(env.logged()).not.toMatch(/987\D?654/);
  });

  it('a failed count never breaks the check and logs only the event name', async () => {
    const { mkdir, writeFile } = await import('node:fs/promises');
    await mkdir(`${env.dir}/.data`, { recursive: true });
    await writeFile(`${env.dir}/.data/funnel.json`, '{ broken');
    const res = await postCheck({ ...good, src: 'secret-tag' });
    expect(res.status).toBe(200);
    await vi.waitFor(() => expect(env.logged()).toContain('result'));
    const log = env.logged();
    expect(log).toContain('result');
    expect(log).not.toContain('secret-tag');
    expect(log).not.toContain(EMAIL);
  });

  it('countFunnel never throws', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    await expect(countFunnel('start', 'nav')).resolves.toBeUndefined();
  });
});

describe('counting never delays or changes the answer', () => {
  const neverCounts = () => new Promise<never>(() => undefined);
  const sheetFetch = (onFunnel: () => Promise<unknown>) =>
    vi.fn(async (_url: unknown, init: { body: string }) => {
      const payload = JSON.parse(init.body);
      if (payload.action === 'funnel') return onFunnel();
      return Response.json({ ok: true, duplicate: false, status: 'subscribed', recentlyEmailed: true });
    });

  beforeEach(() => {
    vi.stubEnv('SHEETS_WEBHOOK_URL', 'https://script.google.com/macros/s/x/exec');
    vi.stubEnv('SHEETS_WEBHOOK_SECRET', 's3cret');
  });
  afterEach(() => vi.unstubAllGlobals());

  it('/api/check answers while a slow count is still pending', async () => {
    const fetchMock = sheetFetch(neverCounts);
    vi.stubGlobal('fetch', fetchMock);
    const res = await postCheck({ ...good, src: 'nav' });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, confirmationSent: true });
    const bodies = fetchMock.mock.calls.map(([, init]) => JSON.parse(init.body).action);
    expect(bodies).toContain('funnel');
  });

  it('a rejecting count gives no unhandled rejection and the same answer', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    try {
      vi.stubGlobal('fetch', sheetFetch(async () => Promise.reject(new Error('sheet down'))));
      const res = await postCheck({ ...good, src: 'nav' });
      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({ ok: true, confirmationSent: true });
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', unhandled);
    }
  });

  it('/api/confirm answers while a slow count is still pending', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: unknown, init: { body: string }) => {
        const payload = JSON.parse(init.body);
        if (payload.action === 'funnel') return neverCounts();
        return Response.json({ ok: true, status: 'subscribed', alreadyConfirmed: false, firstName: 'Ana', result: 'income', answers: ANSWERS, source: 'nav' });
      }),
    );
    const res = await confirmPost(req('/api/confirm', { email: EMAIL, token: confirmToken(EMAIL) }));
    expect(await res.json()).toEqual({ ok: true, outcome: 'sent' });
  });
});

describe('POST /api/event', () => {
  it('counts start and gate and answers 204', async () => {
    expect((await postEvent({ event: 'start', src: 'Nav' })).status).toBe(204);
    expect((await postEvent({ event: 'gate', src: 'nav' })).status).toBe(204);
    expect(await counts()).toEqual({ 'nav/start': 1, 'nav/gate': 1 });
  });

  it('turns a bad or missing src into direct', async () => {
    await postEvent({ event: 'start', src: 'x y' });
    await postEvent({ event: 'start' });
    await postEvent({ event: 'start', src: ['nav'] });
    expect(await counts()).toEqual({ 'direct/start': 3 });
  });

  it('rejects a foreign origin', async () => {
    const res = await postEvent({ event: 'start' }, { origin: 'https://evil.example' });
    expect(res.status).toBe(403);
    expect(await dataFiles(env.dir)).toEqual([]);
  });

  it.each(['result', 'confirmed', 'other', '', 5, null])('rejects the event %j', async (event) => {
    const res = await postEvent({ event, src: 'nav' });
    expect(res.status).toBe(400);
    expect(await dataFiles(env.dir)).toEqual([]);
  });

  it('rejects an oversize body, and malformed JSON', async () => {
    expect((await postEvent({ event: 'start', src: 'nav', pad: 'x'.repeat(600) })).status).toBe(413);
    expect((await postEvent('{ nope')).status).toBe(400);
    expect((await postEvent('[1]')).status).toBe(400);
  });

  it('is rate limited per IP with a generic answer', async () => {
    let last = 204;
    for (let i = 0; i < 400 && last === 204; i += 1) last = (await postEvent({ event: 'start' }, { 'x-real-ip': '9.9.9.9' })).status;
    expect(last).toBe(429);
    expect((await postEvent({ event: 'start' }, { 'x-real-ip': '8.8.8.8' })).status).toBe(204);
  });

  it('never throws to the client when the store is broken', async () => {
    const { mkdir, writeFile } = await import('node:fs/promises');
    await mkdir(`${env.dir}/.data`, { recursive: true });
    await writeFile(`${env.dir}/.data/funnel.json`, '{ broken');
    const res = await postEvent({ event: 'start', src: 'nav' });
    expect(res.status).toBe(204);
    expect(env.logged()).not.toContain('nav');
  });

  it('fails closed outside development: nothing is written', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const res = await postEvent({ event: 'start', src: 'nav' }, { origin: 'https://www.joinmazal.org' });
    expect([204, 503]).toContain(res.status);
    expect(await dataFiles(env.dir)).toEqual([]);
  });
});

describe('formatFunnelReport', () => {
  const rows = [
    { date: '2026-12-01', source: 'nav', event: 'start', count: 10 },
    { date: '2026-12-02', source: 'nav', event: 'start', count: 10 },
    { date: '2026-12-01', source: 'nav', event: 'gate', count: 10 },
    { date: '2026-12-01', source: 'nav', event: 'result', count: 5 },
    { date: '2026-12-01', source: 'nav', event: 'confirmed', count: 1 },
    { date: '2026-12-01', source: 'direct', event: 'start', count: 3 },
  ];

  it('prints one line per source with the percentage of the previous step', () => {
    const out = formatFunnelReport(rows, []);
    const nav = out.split('\n').find((l) => l.startsWith('nav'));
    expect(nav).toBeDefined();
    expect(nav!.split(/\s+/)).toEqual(['nav', '20', '10', '50%', '5', '50%', '1', '20%']);
    const direct = out.split('\n').find((l) => l.startsWith('direct'));
    expect(direct!.split(/\s+/)).toEqual(['direct', '3', '0', '0%', '0', 'n/a', '0', 'n/a']);
    expect(out).toContain('Total');
  });

  it('says so when there is no data', () => {
    expect(formatFunnelReport([], [])).toContain('No funnel data');
  });

  it('ignores malformed rows and never prints an email', () => {
    const out = formatFunnelReport([{ source: 5, event: 'start', count: 'x' }, null, ...rows], [{ email: EMAIL, source: 'nav' }]);
    expect(out).not.toContain('example.com');
    expect(out).toContain('nav');
  });
});

describe('browser side', () => {
  it('reads the page tag, and nothing when absent', async () => {
    const { readSourceTag } = await import('@/components/moneyCheck/funnelEvents');
    expect(readSourceTag('?src=home-hero')).toBe('home-hero');
    expect(readSourceTag('?a=1')).toBeNull();
    expect(readSourceTag('?src=')).toBeNull();
    expect(readSourceTag(`?src=${'x'.repeat(200)}`)!.length).toBe(64);
  });

  it('sends only the event and the tag, with keepalive, and never throws or logs', async () => {
    const { sendFunnelEvent } = await import('@/components/moneyCheck/funnelEvents');
    const ok = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    sendFunnelEvent('start', 'nav', ok as unknown as typeof fetch);
    expect(ok).toHaveBeenCalledWith('/api/event', expect.objectContaining({ method: 'POST', keepalive: true, body: '{"event":"start","src":"nav"}' }));
    sendFunnelEvent('gate', null, ok as unknown as typeof fetch);
    expect(ok.mock.calls[1][1].body).toBe('{"event":"gate"}');
    const rejecting = vi.fn().mockRejectedValue(new Error('offline'));
    const throwing = vi.fn(() => {
      throw new Error('sync');
    });
    expect(() => sendFunnelEvent('start', 'nav', rejecting as unknown as typeof fetch)).not.toThrow();
    expect(() => sendFunnelEvent('start', 'nav', throwing as unknown as typeof fetch)).not.toThrow();
    await new Promise((r) => setTimeout(r, 5));
    expect(env.logged()).toBe('');
  });
});
