import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
const checkAdd = (email: string) =>
  callSheet({ action: 'checkAdd', firstName: 'Ana', email, currency: 'USD', result: 'income', answers: ['A'] });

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

  it('marks only the newest quiz row', async () => {
    await checkAdd('a@b.co');
    await checkAdd('a@b.co');
    await callSheet({ action: 'checkMark', email: 'a@b.co', emailed: true });
    expect((await readRows(env.dir, 'money-check.json')).map((r) => r.emailed)).toEqual(['pending', 'yes']);
  });

  it('unsubscribes the address in both lists', async () => {
    await add('a@b.co');
    await checkAdd('a@b.co');
    await checkAdd('a@b.co');
    await checkAdd('other@b.co');
    await callSheet({ action: 'unsubscribe', email: 'a@b.co' });
    expect((await readRows(env.dir, 'waitlist.json'))[0].status).toBe('unsubscribed');
    expect((await readRows(env.dir, 'money-check.json')).map((r) => r.status)).toEqual([
      'unsubscribed',
      'unsubscribed',
      'subscribed',
    ]);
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
    await checkAdd('a@b.co');
    expect((await readRows(env.dir, 'money-check.json'))[1].status).toBe('unsubscribed');
  });

  it.each(['mark', 'checkMark', 'unsubscribe'] as const)('rejects %s for an unknown address', async (action) => {
    await expect(callSheet({ action, email: 'no@b.co', emailed: true })).rejects.toThrow('not found');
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

describe('local join and unsubscribe', () => {
  const joinRequest = (email: string) =>
    new Request('http://localhost:3008/api/join', {
      method: 'POST',
      headers: { 'content-type': 'application/json', host: 'localhost:3008', origin: 'http://localhost:3008' },
      body: JSON.stringify({ email, company: '' }),
    });

  it('runs signup to unsubscribe with no secrets', async () => {
    expect(await (await join(joinRequest('a@b.co'))).json()).toEqual({ ok: true });
    expect(await (await join(joinRequest('a@b.co'))).json()).toEqual({ ok: true, already: true });
    expect((await readRows(env.dir, 'waitlist.json'))[0].emailed).toBe('no');

    const outbox = (await dataFiles(env.dir)).filter(([name]) => name.startsWith('outbox/'));
    expect(outbox).toHaveLength(1);
    const link = /href="([^"]*\/api\/unsubscribe[^"]*)"/.exec(outbox[0][1])?.[1].replace(/&amp;/g, '&');
    expect(link).toBe(unsubscribeUrl('a@b.co'));

    const res = await unsubscribeGet(new Request(link as string));
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('http://localhost:3008/unsubscribed');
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
    expect(signEmail('a@b.co')).not.toBe(devToken);
  });

  it('answers 503 in production when the sheet is not configured', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect((await join(joinRequest('a@b.co'))).status).toBe(503);
    expect(await dataFiles(env.dir)).toEqual([]);
  });
});
