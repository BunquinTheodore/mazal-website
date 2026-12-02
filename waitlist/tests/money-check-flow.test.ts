/** The page logic behind /check: screen changes, field checks and the API call. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { afterName, buildRequest, checkIntro, checkRequest, OTHER_CURRENCY } from '@/components/moneyCheck/checks';
import {
  flowReducer,
  initialState,
  shouldWarnBeforeLeave,
  stepKey,
  TAP_LOCK_MS,
  type FlowAction,
  type FlowState,
} from '@/components/moneyCheck/flow';
import { GENERIC_ERROR, OFFLINE_ERROR, readResponse, submitCheck, TIMEOUT_ERROR } from '@/components/moneyCheck/submitCheck';
import { CONFIRM_GENERIC_ERROR, CONFIRM_OFFLINE_ERROR, readConfirmResponse, submitConfirm } from '@/components/moneyCheck/submitConfirm';
import { QUESTIONS } from '@/lib/moneyCheck/questions';
import { buildResult, type Answers } from '@/lib/moneyCheck/score';

const run = (state: FlowState, ...actions: FlowAction[]) => actions.reduce(flowReducer, state);

const filled = run(initialState, { type: 'edit', field: 'monthlyIncome', value: '1,200' });
const started = run(filled, { type: 'start', at: 1000 });
const gate = QUESTIONS.reduce<FlowState>(
  (state, _question, index) => flowReducer(state, { type: 'answer', index, letter: 'A', at: 2000 + index * 1000 }),
  started,
);
const result = buildResult({ answers: gate.answers as Answers, monthlyIncome: 1200, currency: 'USD' });

const fakeFetch = (reply: () => Promise<Response>) => reply as unknown as typeof fetch;

describe('flow', () => {
  it('starts only with a valid intro', () => {
    expect(run(initialState, { type: 'start', at: 1000 }).step.phase).toBe('intro');
    expect(stepKey(started.step)).toBe('question-0');
  });

  it('does not skip a question on a quick second tap or a stale index', () => {
    const one = run(started, { type: 'answer', index: 0, letter: 'B', at: 2000 });
    expect(run(one, { type: 'answer', index: 1, letter: 'B', at: 2000 + TAP_LOCK_MS - 1 })).toBe(one);
    expect(run(one, { type: 'answer', index: 0, letter: 'C', at: 9000 })).toBe(one);
    expect(run(started, { type: 'answer', index: 0, letter: 'A', at: 1001 })).toBe(started);
  });

  it('ignores a letter the question does not offer', () => {
    expect(run(started, { type: 'answer', index: 0, letter: 'E', at: 2000 })).toBe(started);
  });

  it('keeps answers when going back, and returns to the intro from question 1', () => {
    const one = run(started, { type: 'answer', index: 0, letter: 'B', at: 2000 });
    const back = run(one, { type: 'back', at: 3000 });
    expect(stepKey(back.step)).toBe('question-0');
    expect(back.answers[0]).toBe('B');
    expect(run(back, { type: 'back', at: 3100 })).toBe(back);
    const intro = run(back, { type: 'back', at: 4000 });
    expect(intro.step.phase).toBe('intro');
    expect(run(intro, { type: 'start', at: 5000 }).answers[0]).toBe('B');
  });

  it('opens the gate after the last answer, and back returns to the last question', () => {
    expect(gate.step.phase).toBe('gate');
    const back = run(gate, { type: 'back', at: 99_000 });
    expect(stepKey(back.step)).toBe(`question-${QUESTIONS.length - 1}`);
    expect(back.answers.filter(Boolean)).toHaveLength(QUESTIONS.length);
  });

  it('warns before leaving only while answers exist and no result is shown', () => {
    expect(shouldWarnBeforeLeave(initialState)).toBe(false);
    expect(shouldWarnBeforeLeave(started)).toBe(false);
    expect(shouldWarnBeforeLeave(gate)).toBe(true);
    const done = run(gate, { type: 'succeed', result, confirmationSent: true, at: 100_000 });
    expect(shouldWarnBeforeLeave(done)).toBe(false);
  });

  it('shows a result only from the gate, and restart clears answers but keeps the fields', () => {
    expect(run(started, { type: 'succeed', result, confirmationSent: true, at: 1 })).toBe(started);
    const done = run(gate, { type: 'succeed', result, confirmationSent: true, at: 100_000 });
    expect(done.step.phase).toBe('result');
    const again = run(done, { type: 'restart', at: 101_000 });
    expect(again.step.phase).toBe('intro');
    expect(shouldWarnBeforeLeave(again)).toBe(false);
    expect(again.fields.monthlyIncome).toBe('1,200');
  });
});

describe('field checks', () => {
  it('checks the income and a typed currency code', () => {
    const other = { ...filled.fields, currencyChoice: OTHER_CURRENCY, otherCurrency: 'sg' };
    expect(checkIntro(other)).toMatchObject({ ok: false, field: 'otherCurrency' });
    expect(checkIntro({ ...other, otherCurrency: 'sgd' })).toEqual({ ok: true, currency: 'SGD' });
    expect(checkIntro({ ...filled.fields, monthlyIncome: 'lots' })).toMatchObject({ ok: false, field: 'monthlyIncome' });
  });

  it('builds a request only when everything is there, and tidies the name', () => {
    expect(buildRequest(started, '')).toBeNull();
    const named = run(gate, { type: 'edit', field: 'firstName', value: ' D’Ana ' });
    expect(buildRequest(named, '')).toMatchObject({ firstName: "D'Ana", monthlyIncome: '1,200', currency: 'USD' });
  });

  it('says which gate field is wrong', () => {
    const request = buildRequest(run(gate, { type: 'edit', field: 'firstName', value: 'Ana' }), '')!;
    expect(checkRequest(request)).toMatchObject({ ok: false, field: 'email' });
    expect(checkRequest({ ...request, firstName: '' })).toMatchObject({ ok: false, field: 'firstName' });
    expect(checkRequest({ ...request, email: 'a@b.co' })).toEqual({ ok: true });
  });

  it('lowers a headline so it can follow a name', () => {
    expect(afterName('Your money is sitting still')).toBe('your money is sitting still.');
  });
});

describe('submitCheck', () => {
  const request = buildRequest(gate, '')!;
  afterEach(() => vi.useRealTimers());

  it('passes on a server error and rejects a reply of the wrong shape', () => {
    expect(readResponse(false, { ok: false, error: 'Slow down.' })).toEqual({ ok: false, error: 'Slow down.' });
    expect(readResponse(true, { ok: true, result: {} })).toEqual({ ok: false, error: GENERIC_ERROR });
    expect(readResponse(true, null)).toEqual({ ok: false, error: GENERIC_ERROR });
  });

  it('reports a network failure without throwing', async () => {
    const offline = fakeFetch(() => Promise.reject(new TypeError('offline')));
    await expect(submitCheck(request, offline)).resolves.toEqual({ ok: false, error: OFFLINE_ERROR });
  });

  it('returns the timeout message when the request is aborted', async () => {
    vi.useFakeTimers();
    const hang = ((_url: string, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
      })) as unknown as typeof fetch;
    const pending = submitCheck(request, hang);
    await vi.advanceTimersByTimeAsync(60_000);
    await expect(pending).resolves.toEqual({ ok: false, error: TIMEOUT_ERROR });
  });

  it('posts to the relative API path, so the main site rewrite can carry it', async () => {
    const calls: unknown[][] = [];
    const send = (async (...args: unknown[]) => {
      calls.push(args);
      return Response.json({ ok: true, result, confirmationSent: false });
    }) as unknown as typeof fetch;
    await expect(submitCheck(request, send)).resolves.toEqual({ ok: true, result, confirmationSent: false });
    expect(calls[0][0]).toBe('/api/check');
    expect(JSON.parse((calls[0][1] as RequestInit).body as string)).toEqual(request);
  });
});

describe('submitConfirm', () => {
  const request = { email: 'a@b.co', token: 't' };

  it('accepts only a known outcome and passes on a server error', () => {
    expect(readConfirmResponse(true, { ok: true, outcome: 'sent' })).toEqual({ ok: true, outcome: 'sent' });
    expect(readConfirmResponse(true, { ok: true, outcome: 'whatever' })).toEqual({ ok: false, error: CONFIRM_GENERIC_ERROR });
    expect(readConfirmResponse(false, { ok: false, error: 'Slow down.' })).toEqual({ ok: false, error: 'Slow down.' });
    expect(readConfirmResponse(true, null)).toEqual({ ok: false, error: CONFIRM_GENERIC_ERROR });
  });

  it('posts the link to the relative API path and reports a network failure without throwing', async () => {
    const calls: unknown[][] = [];
    const send = (async (...args: unknown[]) => {
      calls.push(args);
      return Response.json({ ok: true, outcome: 'already' });
    }) as unknown as typeof fetch;
    await expect(submitConfirm(request, send)).resolves.toEqual({ ok: true, outcome: 'already' });
    expect(calls[0][0]).toBe('/api/confirm');
    expect(JSON.parse((calls[0][1] as RequestInit).body as string)).toEqual(request);
    const offline = fakeFetch(() => Promise.reject(new TypeError('offline')));
    await expect(submitConfirm(request, offline)).resolves.toEqual({ ok: false, error: CONFIRM_OFFLINE_ERROR });
  });
});
