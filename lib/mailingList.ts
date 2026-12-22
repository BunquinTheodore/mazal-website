/** The mailing list for the free kit. It lives in Resend, under Contacts. */
import type { Resend } from 'resend';

/** Starts the lesson emails in Resend. Ignored there while the automation is switched off. */
export const SERIES_EVENT = 'mazal.kit_claimed';

const LIST_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const WAIT_MS = 5000;

export function isListId(value: unknown): value is string {
  return typeof value === 'string' && LIST_ID.test(value);
}

/** The result, or null when Resend failed or took too long. Nobody waits on the mailing list. */
export async function orNull<T>(work: Promise<T>): Promise<T | null> {
  try {
    return await Promise.race([work, new Promise<never>((_, fail) => setTimeout(() => fail(new Error('no answer in time')), WAIT_MS))]);
  } catch (err) {
    console.error('[mailing list]', err instanceof Error ? err.message : err);
    return null;
  }
}

/** The person's id on the list, added if they are new. */
export async function joinList(contacts: Pick<Resend['contacts'], 'get' | 'create'>, email: string): Promise<string> {
  // Look first: creating someone again would undo an earlier "stop these emails".
  const found = await contacts.get({ email });
  if (found.data) return found.data.id;
  if (found.error?.name !== 'not_found') throw new Error(`could not look someone up: ${found.error?.name}`);
  const added = await contacts.create({ email });
  if (!added.data) throw new Error(`could not add someone: ${added.error?.name}`);
  return added.data.id;
}

/** Takes someone off the list. Someone who is not on it gets no emails either, so that counts as done. */
export async function leaveList(contacts: Pick<Resend['contacts'], 'update'>, id: string): Promise<true> {
  const { error } = await contacts.update({ id, unsubscribed: true });
  if (error && error.name !== 'not_found') throw new Error(`could not take someone off: ${error.name}`);
  return true;
}

export async function startSeries(events: Pick<Resend['events'], 'send'>, email: string): Promise<void> {
  const { error } = await events.send({ event: SERIES_EVENT, email });
  if (error) throw new Error(`could not start the lesson emails: ${error.name}`);
}
