/**
 * Local stand-in for apps-script/Code.gs, used only when NODE_ENV is development. Same actions,
 * same answers, stored as JSON under .data/. Keep the two in step.
 */
import { readRows, withLocalLock, writeRows } from '@/lib/localData';
import type { SheetAction, SheetReply } from '@/lib/sheet';

const WAITLIST_FILE = 'waitlist.json';
const CHECK_FILE = 'money-check.json';
const FUNNEL_FILE = 'funnel.json';

type Status = 'subscribed' | 'unsubscribed';
type Emailed = 'pending' | 'yes' | 'no';
type Confirmed = 'yes' | 'no';
type Row = { date: string; email: string; emailed: Emailed; status: Status };
type WaitlistRow = Row & { source: string };
/** Rows saved before the confirm flow have no `confirmed`, which counts as 'no'. */
type CheckRow = Row & { firstName: string; currency: string; result: string; answers: string[]; confirmed?: Confirmed; source?: string };
/** One counter per UTC date, source and event. No person is ever identified here. */
type FunnelRow = { date: string; source: string; event: string; count: number };

type State = { waitlist: WaitlistRow[]; checks: CheckRow[] };
const DIRECT = 'direct';
type Change = { state: State; reply: SheetReply };

/** A confirmation email sent this recently is not sent again. Mirrors CONFIRMATION_WINDOW_MS in apps-script/Code.gs. */
export const CONFIRMATION_WINDOW_MS = 30 * 60 * 1000;

const NOT_FOUND = 'Sheet webhook rejected: not found';

const emailedLabel = (emailed: boolean): Emailed => (emailed ? 'yes' : 'no');

const markAt = <T extends Row>(rows: T[], index: number, emailed: boolean): T[] => {
  if (index < 0) throw new Error(NOT_FOUND);
  return rows.map((row, i) => (i === index ? { ...row, emailed: emailedLabel(emailed) } : row));
};

const unsubscribeRows = <T extends Row>(rows: T[], email: string): T[] =>
  rows.some((row) => row.email === email)
    ? rows.map((row): T => (row.email === email ? { ...row, status: 'unsubscribed' } : row))
    : rows;

/** Taking the quiz again never subscribes an address that has unsubscribed. */
const statusFor = ({ waitlist, checks }: State, email: string): Status =>
  [...waitlist, ...checks].some((row) => row.email === email && row.status === 'unsubscribed')
    ? 'unsubscribed'
    : 'subscribed';

const wasEmailedRecently = (row: CheckRow, now: number): boolean =>
  row.emailed === 'yes' && now - Date.parse(row.date) < CONFIRMATION_WINDOW_MS;

/**
 * One row per address: a repeat submission replaces the newest row's date, name, currency, result and
 * answers, and asks for a fresh confirmation. A confirmation email sent less than thirty minutes ago stays
 * marked as sent, so a retry is not mailed twice.
 */
function upsertCheck(state: State, payload: Extract<SheetAction, { action: 'checkUpsert' }>, date: string): Change {
  const { checks } = state;
  const { firstName, email, currency, result, answers } = payload;
  // A retake without a real tag keeps the tag the row already has.
  const source = payload.source !== DIRECT ? payload.source : (checks[checks.map((r) => r.email).lastIndexOf(email)]?.source ?? DIRECT);
  const index = checks.map((row) => row.email).lastIndexOf(email);
  const existing = index >= 0 ? checks[index] : undefined;
  const recentlyEmailed = existing ? wasEmailedRecently(existing, Date.parse(date)) : false;
  const status = statusFor(state, email);
  const row: CheckRow = {
    date,
    firstName,
    email,
    currency,
    result,
    answers: [...answers],
    emailed: recentlyEmailed ? 'yes' : 'pending',
    status,
    confirmed: 'no',
    source,
  };
  const next = existing ? checks.map((old, i) => (i === index ? row : old)) : [...checks, row];
  return {
    state: { ...state, checks: next },
    reply: { ok: true, duplicate: Boolean(existing), status, recentlyEmailed },
  };
}

/**
 * Marks the newest row confirmed (or, with confirmed false, not confirmed again after a failed send) and
 * reports what the result email needs. An unsubscribed address is never marked.
 */
function confirmCheck(state: State, payload: Extract<SheetAction, { action: 'checkConfirm' }>): Change {
  const { checks } = state;
  const index = checks.map((row) => row.email).lastIndexOf(payload.email);
  if (index < 0) throw new Error(NOT_FOUND);
  if (statusFor(state, payload.email) === 'unsubscribed') return { state, reply: { ok: true, status: 'unsubscribed' } };
  const row = checks[index];
  const confirmed: Confirmed = payload.confirmed ? 'yes' : 'no';
  const next = checks.map((old, i) => (i === index ? { ...old, confirmed } : old));
  return {
    state: { ...state, checks: next },
    reply: {
      ok: true,
      status: 'subscribed',
      alreadyConfirmed: row.confirmed === 'yes',
      firstName: row.firstName,
      result: row.result,
      answers: [...row.answers],
      source: row.source ?? DIRECT,
    },
  };
}

/** Pure: returns the next state, reusing the old list when it did not change. */
function apply(state: State, payload: SheetAction, date: string): Change {
  const { waitlist, checks } = state;
  if (payload.action === 'funnel') return { state, reply: { ok: true } };
  const email = payload.email;
  switch (payload.action) {
    case 'add': {
      if (waitlist.some((row) => row.email === email)) return { state, reply: { ok: true, duplicate: true } };
      const row: WaitlistRow = { date, email, source: payload.source, emailed: 'pending', status: 'subscribed' };
      return { state: { ...state, waitlist: [...waitlist, row] }, reply: { ok: true, duplicate: false } };
    }
    case 'mark': {
      const index = waitlist.findIndex((row) => row.email === email);
      return { state: { ...state, waitlist: markAt(waitlist, index, payload.emailed) }, reply: { ok: true } };
    }
    case 'checkUpsert':
      return upsertCheck(state, payload, date);
    case 'checkMark': {
      const index = checks.map((row) => row.email).lastIndexOf(email);
      return { state: { ...state, checks: markAt(checks, index, payload.emailed) }, reply: { ok: true } };
    }
    case 'checkConfirm':
      return confirmCheck(state, payload);
    case 'unsubscribe': {
      const next = { waitlist: unsubscribeRows(waitlist, email), checks: unsubscribeRows(checks, email) };
      if (next.waitlist === waitlist && next.checks === checks) throw new Error(NOT_FOUND);
      return { state: next, reply: { ok: true } };
    }
  }
}

/** Adds one to the counter for the date, source and event, or starts it at one. */
export const bumpFunnel = (rows: FunnelRow[], date: string, source: string, event: string): FunnelRow[] =>
  rows.some((row) => row.date === date && row.source === source && row.event === event)
    ? rows.map((row) => (row.date === date && row.source === source && row.event === event ? { ...row, count: row.count + 1 } : row))
    : [...rows, { date, source, event, count: 1 }];

async function countLocal(payload: Extract<SheetAction, { action: 'funnel' }>, now: string): Promise<SheetReply> {
  const rows = await readRows<FunnelRow>(FUNNEL_FILE);
  await writeRows(FUNNEL_FILE, bumpFunnel(rows, now.slice(0, 10), payload.source, payload.event));
  return { ok: true };
}

export function callLocalSheet(payload: SheetAction): Promise<SheetReply> {
  return withLocalLock(async () => {
    if (payload.action === 'funnel') return countLocal(payload, new Date().toISOString());
    const before: State = {
      waitlist: await readRows<WaitlistRow>(WAITLIST_FILE),
      checks: await readRows<CheckRow>(CHECK_FILE),
    };
    const { state, reply } = apply(before, payload, new Date().toISOString());
    if (state.waitlist !== before.waitlist) await writeRows(WAITLIST_FILE, state.waitlist);
    if (state.checks !== before.checks) await writeRows(CHECK_FILE, state.checks);
    return reply;
  });
}
