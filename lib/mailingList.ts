/** The mailing list for the free kit. It lives in Resend, under Contacts. */
import type { Resend } from 'resend';

/** Starts the lesson emails in Resend. Ignored there while the automation is switched off. */
export const SERIES_EVENT = 'mazal.kit_claimed';

const LIST_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
// Two calls in a row can spend 12 seconds on retries. Twice this limit still fits the sign-up route's maxDuration.
const WAIT_MS = 13_000;
const RETRIES = 3;

export function isListId(value: unknown): value is string {
  return typeof value === 'string' && LIST_ID.test(value);
}

/** Resend takes ten calls a second for the whole team. When it says "too many", wait a moment and ask again. */
export async function retry<T extends { error: { name: string } | null }>(call: () => Promise<T>, waitMs = 1000): Promise<T> {
  for (let left = RETRIES; ; left--) {
    const result = await call();
    if (left === 0 || result.error?.name !== 'rate_limit_exceeded') return result;
    // Spread out, so people who signed up in the same second do not all come back at once.
    await new Promise((done) => setTimeout(done, waitMs * (1 + Math.random())));
  }
}

/** The result, or null when Resend failed or took too long. Nobody waits on the mailing list. */
export async function orNull<T>(work: Promise<T>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, fail) => {
    timer = setTimeout(() => fail(new Error('no answer in time')), WAIT_MS);
  });
  try {
    return await Promise.race([work, late]);
  } catch (err) {
    console.error('[mailing list]', err instanceof Error ? err.message : 'failed');
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** The person's id on the list, added if they are new. `inbox` is the one spelling their address has there (listAddress). */
export async function joinList(contacts: Pick<Resend['contacts'], 'get' | 'create'>, email: string, inbox = email): Promise<string> {
  // Look first: creating someone again would undo an earlier "stop these emails".
  // As typed too, for people who joined before an inbox had one spelling.
  for (const address of new Set([email, inbox])) {
    // Encoded, because the library puts the address into the request path as it was typed.
    const found = await retry(() => contacts.get({ email: encodeURIComponent(address) }));
    if (isListId(found.data?.id)) return found.data.id;
    if (found.error?.name !== 'not_found') throw new Error(`could not look someone up: ${found.error?.name}`);
  }
  const added = await retry(() => contacts.create({ email: inbox }));
  if (!added.data) throw new Error(`could not add someone: ${added.error?.name}`);
  return added.data.id;
}

/** Takes someone off the list. Someone who is not on it gets no emails either, so that counts as done. */
export async function leaveList(contacts: Pick<Resend['contacts'], 'update'>, id: string): Promise<true> {
  const { error } = await retry(() => contacts.update({ id, unsubscribed: true }));
  if (error && error.name !== 'not_found') throw new Error(`could not take someone off: ${error.name}`);
  return true;
}

/** By id, so the lessons go to the person on the list and stop when that person says stop. */
export async function startSeries(events: Pick<Resend['events'], 'send'>, contactId: string): Promise<void> {
  const { error } = await retry(() => events.send({ event: SERIES_EVENT, contactId }));
  if (error) throw new Error(`could not start the lesson emails: ${error.name}`);
}
