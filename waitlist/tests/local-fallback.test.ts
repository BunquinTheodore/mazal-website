import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mainSiteOrigins } from '@/lib/requestOrigin';
import { sendEmail } from '@/lib/mailer';
import { POST as join } from '@/app/api/join/route';
import { GET as unsubscribeGet, POST as unsubscribePost } from '@/app/api/unsubscribe/route';
import { registerLimiter } from '@/lib/rateLimit';
import { callSheet, SheetNotConfiguredError } from '@/lib/sheet';
import { signEmail, unsubscribeUrl, verifyEmailToken } from '@/lib/unsubscribeToken';
import { dataFiles, readRows, setupLocalEnv, type LocalEnv } from './helpers/localEnv';

let env: LocalEnv;
beforeEach(async () => {
  env = await setupLocalEnv();
  registerLimiter.reset();
});
afterEach(() => env.cleanup());

const add = (email: string) => callSheet({ action: 'add', email, source: 'test' });
const checkAdd = (email: string, firstName = 'Ana') =>
  callSheet({ action: 'checkUpsert', firstName, email, currency: 'USD', result: 'income', answers: ['A'], source: 'direct' });

describe('local sheet', () => {
  it('adds once and reports duplicates', async () => {
    expect(await add('a@b.co')).toEqual({ ok: true, duplicate: false });
    expect(await add('a@b.co')).toEqual({ ok: true, duplicate: true });
    expect(await readRows(env.dir, 'waitlist.json')).toEqual([
      { date: expect.any(String), email: 'a@b.co', source: 'test', emailed: 'pending', status: 'subscribed' },
    ]);
  });

  it('marks the welcome email status', async () => {
    await add('a@b.co');
    await callSheet({ action: 'mark', email: 'a@b.co', emailed: true });
    expect((await readRows(env.dir, 'waitlist.json'))[0].emailed).toBe('yes');
  });

  it('marks the quiz row of the address and no other', async () => {
    await checkAdd('a@b.co');
    await checkAdd('c@b.co');
    await callSheet({ action: 'checkMark', email: 'a@b.co', emailed: true });
    expect((await readRows(env.dir, 'money-check.json')).map((r) => r.emailed)).toEqual(['yes', 'pending']);
  });

  it('keeps one quiz row per address and updates it on a repeat', async () => {
    expect(await checkAdd('a@b.co')).toEqual({ ok: true, duplicate: false, status: 'subscribed', recentlyEmailed: false });
    expect(await checkAdd('a@b.co', 'Anna')).toEqual({ ok: true, duplicate: true, status: 'subscribed', recentlyEmailed: false });
    const rows = await readRows(env.dir, 'money-check.json');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ firstName: 'Anna', emailed: 'pending', status: 'subscribed' });
  });

  describe('recently emailed', () => {
    afterEach(() => vi.useRealTimers());

    it('is true for a confirmation email marked sent less than thirty minutes ago, and false after', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date('2026-01-01T10:00:00Z'));
      await checkAdd('a@b.co');
      await callSheet({ action: 'checkMark', email: 'a@b.co', emailed: true });

      vi.setSystemTime(new Date('2026-01-01T10:29:59Z'));
      expect(await checkAdd('a@b.co')).toMatchObject({ duplicate: true, recentlyEmailed: true });
      expect((await readRows(env.dir, 'money-check.json'))[0].emailed).toBe('yes');

      vi.setSystemTime(new Date('2026-01-01T11:00:00Z'));
      expect(await checkAdd('a@b.co')).toMatchObject({ duplicate: true, recentlyEmailed: false });
      expect((await readRows(env.dir, 'money-check.json'))[0].emailed).toBe('pending');
    });

    it('is false when the confirmation email failed', async () => {
      await checkAdd('a@b.co');
      await callSheet({ action: 'checkMark', email: 'a@b.co', emailed: false });
      expect(await checkAdd('a@b.co')).toMatchObject({ recentlyEmailed: false });
    });
  });

  describe('checkConfirm', () => {
    const confirm = (email: string, confirmed = true) => callSheet({ action: 'checkConfirm', email, confirmed });

    it('marks the newest row, answers with what the result email needs and reports a repeat', async () => {
      await checkAdd('a@b.co');
      await checkAdd('c@b.co');
      expect(await confirm('a@b.co')).toEqual({
        ok: true,
        status: 'subscribed',
        alreadyConfirmed: false,
        firstName: 'Ana',
        result: 'income',
        answers: ['A'],
        source: 'direct',
      });
      expect(await confirm('a@b.co')).toMatchObject({ alreadyConfirmed: true });
      expect((await readRows(env.dir, 'money-check.json')).map((r) => r.confirmed)).toEqual(['yes', 'no']);
    });

    it('can undo a confirmation after a failed send', async () => {
      await checkAdd('a@b.co');
      await confirm('a@b.co');
      await confirm('a@b.co', false);
      expect(await confirm('a@b.co')).toMatchObject({ alreadyConfirmed: false });
    });

    it('treats a row saved before the flow as not confirmed', async () => {
      await mkdir(`${env.dir}/.data`, { recursive: true });
      const old = { date: new Date().toISOString(), firstName: 'Old', email: 'o@b.co', currency: 'USD', result: 'invest', answers: ['B'], emailed: 'yes', status: 'subscribed' };
      await writeFile(`${env.dir}/.data/money-check.json`, JSON.stringify([old]));
      expect(await confirm('o@b.co')).toMatchObject({ alreadyConfirmed: false, firstName: 'Old' });
    });

    it('asks a repeat submission to confirm again', async () => {
      await checkAdd('a@b.co');
      await confirm('a@b.co');
      await checkAdd('a@b.co', 'Anna');
      expect(await confirm('a@b.co')).toMatchObject({ alreadyConfirmed: false, firstName: 'Anna' });
    });

    it('never marks an unsubscribed address', async () => {
      await checkAdd('a@b.co');
      await callSheet({ action: 'unsubscribe', email: 'a@b.co' });
      expect(await confirm('a@b.co')).toEqual({ ok: true, status: 'unsubscribed' });
      expect((await readRows(env.dir, 'money-check.json'))[0].confirmed).toBe('no');
    });
  });

  it('unsubscribes the address in both lists', async () => {
    await add('a@b.co');
    await checkAdd('a@b.co');
    await checkAdd('other@b.co');
    await callSheet({ action: 'unsubscribe', email: 'a@b.co' });
    expect((await readRows(env.dir, 'waitlist.json'))[0].status).toBe('unsubscribed');
    expect((await readRows(env.dir, 'money-check.json')).map((r) => r.status)).toEqual(['unsubscribed', 'subscribed']);
  });

  it('unsubscribes an address found in only one list', async () => {
    await checkAdd('quiz@b.co');
    await expect(callSheet({ action: 'unsubscribe', email: 'quiz@b.co' })).resolves.toEqual({ ok: true });
    await add('wait@b.co');
    await expect(callSheet({ action: 'unsubscribe', email: 'wait@b.co' })).resolves.toEqual({ ok: true });
  });

  it('keeps an address unsubscribed when it retakes the quiz', async () => {
    await checkAdd('a@b.co');
    await callSheet({ action: 'unsubscribe', email: 'a@b.co' });
    expect(await checkAdd('a@b.co')).toMatchObject({ duplicate: true, status: 'unsubscribed' });
    expect((await readRows(env.dir, 'money-check.json'))[0].status).toBe('unsubscribed');
  });

  it.each(['mark', 'checkMark', 'checkConfirm', 'unsubscribe'] as const)('rejects %s for an unknown address', async (action) => {
    await expect(callSheet({ action, email: 'no@b.co', emailed: true, confirmed: true })).rejects.toThrow('not found');
  });

  it('keeps every record under concurrent writes', async () => {
    const emails = Array.from({ length: 40 }, (_, i) => `p${i}@b.co`);
    await Promise.all(emails.flatMap((email) => [add(email), checkAdd(email), add(email)]));
    const waitlist = await readRows(env.dir, 'waitlist.json');
    expect(waitlist.map((r) => r.email).sort()).toEqual([...emails].sort());
    expect(await readRows(env.dir, 'money-check.json')).toHaveLength(emails.length);
    expect((await dataFiles(env.dir)).map(([name]) => name).sort()).toEqual(['money-check.json', 'waitlist.json']);
  });

  it('refuses to overwrite a damaged file and keeps working once it is fixed', async () => {
    await mkdir(`${env.dir}/.data`, { recursive: true });
    await writeFile(`${env.dir}/.data/waitlist.json`, '{ broken');
    await expect(add('a@b.co')).rejects.toThrow('waitlist.json');
    expect(await readFile(`${env.dir}/.data/waitlist.json`, 'utf8')).toBe('{ broken');
    await writeFile(`${env.dir}/.data/waitlist.json`, '[]');
    await expect(add('a@b.co')).resolves.toMatchObject({ ok: true });
  });

  it('is never used in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    await expect(add('a@b.co')).rejects.toBeInstanceOf(SheetNotConfiguredError);
    expect(await dataFiles(env.dir)).toEqual([]);
  });


  it.each(['SHEETS_WEBHOOK_URL', 'SHEETS_WEBHOOK_SECRET'])('is not used when only %s is set', async (name) => {
    vi.stubEnv(name, 'https://sheet.test/exec');
    await expect(add('a@b.co')).rejects.toBeInstanceOf(SheetNotConfiguredError);
    expect(await dataFiles(env.dir)).toEqual([]);
  });
});

/** Anything but the exact value 'development' must behave like production. */
const NOT_DEVELOPMENT: [string, () => void][] = [
  ['production', () => vi.stubEnv('NODE_ENV', 'production')],
  ['staging', () => vi.stubEnv('NODE_ENV', 'staging')],
  ['test', () => vi.stubEnv('NODE_ENV', 'test')],
  ['empty', () => vi.stubEnv('NODE_ENV', '')],
  ['unset', () => vi.stubEnv('NODE_ENV', undefined as unknown as string)],
];

describe.each(NOT_DEVELOPMENT)('with NODE_ENV %s (fail closed)', (_label, apply) => {
  beforeEach(apply);

  it('does not store records locally', async () => {
    await expect(add('a@b.co')).rejects.toBeInstanceOf(SheetNotConfiguredError);
    await expect(checkAdd('a@b.co')).rejects.toBeInstanceOf(SheetNotConfiguredError);
    expect(await dataFiles(env.dir)).toEqual([]);
  });

  it('does not write an email to the outbox and reports it as not sent', async () => {
    const sent = await sendEmail({
      logTag: '[test]',
      kind: 'welcome',
      to: 'a@b.co',
      subject: 's',
      html: '<p>x</p>',
      text: 'x',
      unsubscribeUrl: 'https://x.test/u',
      localHtml: '<p>x</p>',
    });
    expect(sent).toBe(false);
    expect(env.logged()).toContain('RESEND_API_KEY');
    expect(await dataFiles(env.dir)).toEqual([]);
  });

  it('has no fallback unsubscribe secret or site address', () => {
    expect(() => signEmail('a@b.co')).toThrow('UNSUBSCRIBE_SECRET');
    expect(verifyEmailToken('a@b.co', 'anything')).toBe(false);
    vi.stubEnv('UNSUBSCRIBE_SECRET', 'real-secret');
    expect(() => unsubscribeUrl('a@b.co')).toThrow('NEXT_PUBLIC_SITE_URL');
  });

  it('allows the production main site origins and not localhost', () => {
    expect(mainSiteOrigins()).toEqual(['https://www.joinmazal.org', 'https://joinmazal.org']);
  });
});

describe('with NODE_ENV development', () => {
  it('allows the local main site origin', () => {
    expect(mainSiteOrigins()).toEqual(['http://localhost:3001']);
  });
});

describe('webhook address', () => {
  const okFetch = () => vi.fn().mockImplementation(async () => Response.json({ ok: true }));
  const useWebhook = (url: string, fetchMock = okFetch()) => {
    vi.stubEnv('SHEETS_WEBHOOK_URL', url);
    vi.stubEnv('SHEETS_WEBHOOK_SECRET', 'secret');
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  };

  it.each([
    'https://script.google.com/macros/s/abc/exec',
    'https://script.googleusercontent.com/macros/echo?user_content_key=x',
  ])('sends to %s outside development', async (url) => {
    vi.stubEnv('NODE_ENV', 'production');
    const fetchMock = useWebhook(url);
    await expect(add('a@b.co')).resolves.toMatchObject({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    'http://script.google.com/macros/s/abc/exec',
    'https://sheet.test/exec',
    'https://script.google.com.evil.test/exec',
    'https://evil.test/script.google.com',
    'https://user@evil.test/',
    'not a url',
  ])('refuses %s outside development, without sending the secret', async (url) => {
    vi.stubEnv('NODE_ENV', 'production');
    const fetchMock = useWebhook(url);
    await expect(add('a@b.co')).rejects.toBeInstanceOf(SheetNotConfiguredError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses an untrusted address in staging too', async () => {
    vi.stubEnv('NODE_ENV', 'staging');
    const fetchMock = useWebhook('https://sheet.test/exec');
    await expect(add('a@b.co')).rejects.toBeInstanceOf(SheetNotConfiguredError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('accepts any address in development, for local testing', async () => {
    const fetchMock = useWebhook('http://localhost:9999/exec');
    await expect(add('a@b.co')).resolves.toMatchObject({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('local join and unsubscribe', () => {
  const joinRequest = (email: string) =>
    new Request('http://localhost:3008/api/join', {
      method: 'POST',
      headers: { 'content-type': 'application/json', host: 'localhost:3008', origin: 'http://localhost:3008' },
      body: JSON.stringify({ email, company: '' }),
    });

  it('runs signup to unsubscribe with no secrets', async () => {
    expect(await (await join(joinRequest('a@b.co'))).json()).toEqual({ ok: true });
    expect(await (await join(joinRequest('a@b.co'))).json()).toEqual({ ok: true });
    expect((await readRows(env.dir, 'waitlist.json'))[0].emailed).toBe('yes');

    const outbox = (await dataFiles(env.dir)).filter(([name]) => name.startsWith('outbox/'));
    expect(outbox).toHaveLength(1);
    const link = /href="([^"]*\/api\/unsubscribe[^"]*)"/.exec(outbox[0][1])?.[1].replace(/&amp;/g, '&');
    expect(link).toBe(unsubscribeUrl('a@b.co'));

    // Opening the link leads to a page with a button. The button is what unsubscribes.
    const opened = unsubscribeGet(new Request(link as string));
    expect(opened.status).toBe(303);
    expect(opened.headers.get('location')).toMatch(/^\/unsubscribe\?e=a%40b\.co&t=\w+$/);
    expect((await readRows(env.dir, 'waitlist.json'))[0].status).toBe('subscribed');

    const pressed = await unsubscribePost(new Request(`${link}&page=1`, { method: 'POST' }));
    expect(pressed.status).toBe(303);
    expect(pressed.headers.get('location')).toBe('/unsubscribed');
    expect((await readRows(env.dir, 'waitlist.json'))[0].status).toBe('unsubscribed');
  });

  it('accepts the one click unsubscribe locally and rejects a forged token', async () => {
    await checkAdd('a@b.co');
    const ok = await unsubscribePost(new Request(unsubscribeUrl('a@b.co'), { method: 'POST' }));
    expect(ok.status).toBe(204);
    const forged = new Request('http://localhost:3008/api/unsubscribe?e=a%40b.co&t=forged', { method: 'POST' });
    expect((await unsubscribePost(forged)).status).toBe(400);
  });

  it('has no fallback unsubscribe secret in production', () => {
    const devToken = signEmail('a@b.co');
    expect(verifyEmailToken('a@b.co', devToken)).toBe(true);
    vi.stubEnv('NODE_ENV', 'production');
    expect(verifyEmailToken('a@b.co', devToken)).toBe(false);
    expect(() => signEmail('a@b.co')).toThrow('UNSUBSCRIBE_SECRET');
  });

  it('signs with a configured secret in production, and needs the site address for links', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('UNSUBSCRIBE_SECRET', 'real-secret');
    expect(verifyEmailToken('a@b.co', signEmail('a@b.co'))).toBe(true);
    expect(() => unsubscribeUrl('a@b.co')).toThrow('NEXT_PUBLIC_SITE_URL');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://waitlist.example.test');
    expect(unsubscribeUrl('a@b.co')).toMatch(/^https:\/\/waitlist\.example\.test\/api\/unsubscribe\?e=a%40b\.co&t=\w+$/);
  });

  it('answers 503 in production when the sheet is not configured', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect((await join(joinRequest('a@b.co'))).status).toBe(503);
    expect(await dataFiles(env.dir)).toEqual([]);
  });
});
