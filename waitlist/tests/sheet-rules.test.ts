/** Rules for the records, checked in the sheet script and in its local stand-in: the two must answer the same. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { callLocalSheet, FUNNEL_ROWS_PER_DAY } from '@/lib/localSheet';
import { mailbox } from '@/lib/mailbox';
import type { SheetAction } from '@/lib/sheet';
import { startScript } from './helpers/fakeGoogle';
import { readRows, setupLocalEnv, type LocalEnv } from './helpers/localEnv';

const ANSWERS = 'AACCBBAACAACACB'.split('') as Extract<SheetAction, { action: 'checkUpsert' }>['answers'];

let env: LocalEnv;
let script: ReturnType<typeof startScript>;
beforeEach(async () => {
  env = await setupLocalEnv();
  script = startScript();
});
afterEach(() => env.cleanup());

/** Sends one action to both. Fails when they answer differently, and returns the answer. */
async function both(action: SheetAction): Promise<Record<string, unknown>> {
  const local = await callLocalSheet(action).catch((err: Error) => ({ ok: false, error: err.message.replace('Sheet webhook rejected: ', '') }));
  const answer = script.call(action);
  expect(local).toEqual(answer);
  return answer;
}
const add = (email: string) => both({ action: 'add', email, source: 'test' });
const quiz = (email: string, firstName = 'Ana') =>
  both({ action: 'checkUpsert', firstName, email, currency: 'USD', result: 'income', answers: ANSWERS, source: 'nav' });
const confirm = (email: string) => both({ action: 'checkConfirm', email, confirmed: true });
const quizRows = async () => {
  const local = (await readRows(env.dir, 'money-check.json')).map((row) => [row.firstName, row.confirmed, row.status]);
  expect(local).toEqual(script.sheets['Money Check'].rows.slice(1).map((row) => [row[1], row[22], row[21]]));
  return local;
};

describe('one inbox is one person', () => {
  it.each([
    ['a.na+shop@gmail.com', 'ana@gmail.com'],
    ['ANA@GoogleMail.com', 'ana@gmail.com'],
    ['ana+x@outlook.com', 'ana@outlook.com'],
    ['a.na@outlook.com', 'a.na@outlook.com'],
    ['ana+x@example.com', 'ana+x@example.com'],
    ['+x@gmail.com', '+x@gmail.com'],
    ['no-at-sign', 'no-at-sign'],
  ])('reads %s as %s', (address, inbox) => expect(mailbox(address)).toBe(inbox));

  it('adds an inbox to the waitlist once, however it is spelled', async () => {
    expect(await add('a.na+shop@gmail.com')).toEqual({ ok: true, duplicate: false });
    expect(await add('ana@googlemail.com')).toEqual({ ok: true, duplicate: true });
    expect(await both({ action: 'mark', email: 'ana@gmail.com', emailed: true })).toEqual({ ok: true });
  });

  it('keeps names apart at a service that is not known to join them', async () => {
    await add('ana+1@example.com');
    expect(await add('ana+2@example.com')).toEqual({ ok: true, duplicate: false });
  });

  it('respects an unsubscribe in every spelling, in both lists', async () => {
    await add('ana@gmail.com');
    await quiz('ana@gmail.com');
    expect(await both({ action: 'unsubscribe', email: 'a.na+news@gmail.com' })).toEqual({ ok: true });
    expect(await quiz('an.a@googlemail.com')).toMatchObject({ status: 'unsubscribed' });
    expect(await confirm('ana@gmail.com')).toEqual({ ok: true, status: 'unsubscribed' });
    expect(await both({ action: 'unsubscribe', email: 'nobody@gmail.com' })).toEqual({ ok: false, error: 'not found' });
  });
});

describe('a confirmed answer', () => {
  it('stays as it is when the quiz is taken again for the same address', async () => {
    await quiz('ana@example.com');
    await both({ action: 'checkMark', email: 'ana@example.com', emailed: true });
    expect(await confirm('ana@example.com')).toMatchObject({ alreadyConfirmed: false, firstName: 'Ana' });

    expect(await quiz('ana@example.com', 'Someone')).toMatchObject({ duplicate: true, recentlyEmailed: true });
    await quiz('ana@example.com', 'Else');
    expect(await quizRows()).toEqual([['Ana', 'yes', 'subscribed'], ['Else', 'no', 'subscribed']]);
  });

  it('can be followed by a new one, which counts once it is confirmed too', async () => {
    await quiz('ana@example.com');
    await confirm('ana@example.com');
    await quiz('ana@example.com', 'Anna');
    expect(await confirm('ana@example.com')).toMatchObject({ alreadyConfirmed: false, firstName: 'Anna' });
    expect(await confirm('ana@example.com')).toMatchObject({ alreadyConfirmed: true });
    expect(await quizRows()).toEqual([['Ana', 'yes', 'subscribed'], ['Anna', 'yes', 'subscribed']]);
  });
});

describe('funnel counters', () => {
  it('have a limit per day, and what comes after it counts as direct', async () => {
    const count = (source: string) => both({ action: 'funnel', event: 'start', source });
    await count('nav');
    for (let i = 0; i < FUNNEL_ROWS_PER_DAY + 20; i += 1) await count(`tag${i}`);
    await count('nav');

    const today = new Date().toISOString().slice(0, 10);
    const rows = await readRows(env.dir, 'funnel.json');
    expect(rows).toEqual(script.sheets.Funnel.rows.slice(1).map(([date, source, event, n]) => ({ date, source, event, count: n })));
    expect(rows).toHaveLength(FUNNEL_ROWS_PER_DAY + 1);
    expect(rows[0]).toEqual({ date: today, source: 'nav', event: 'start', count: 2 });
    expect(rows.at(-1)).toEqual({ date: today, source: 'direct', event: 'start', count: 21 });
  });
});
