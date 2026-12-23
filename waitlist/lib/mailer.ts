import { Resend } from 'resend';
import { isDevelopment } from '@/lib/env';
import { writeOutbox } from '@/lib/localData';

const DEFAULT_FROM = 'onboarding@resend.dev';
/** The visitor is waiting, so a slow provider must not hold back the response. */
const SEND_TIMEOUT_MS = 6_000;

export type OutgoingEmail = {
  /** Log prefix, such as [api/join]. */
  logTag: string;
  /** Short name used in the outbox file name. */
  kind: string;
  to: string;
  subject: string;
  /** Left out for a plain note to the team. */
  html?: string;
  text: string;
  /** Left out for a plain note to the team. */
  unsubscribeUrl?: string;
  /** Resend takes one email per key in 24 hours, on every server instance. See Delivery for what a repeat gives. */
  idempotencyKey?: string;
  /** The version written to .data/outbox/ in development. It must hold nothing that may not be stored. */
  localHtml: string;
};

/**
 * sent: accepted for delivery, by this call or by an earlier one for exactly the same email.
 * used: the key already went to a different email in the last 24 hours, so nothing was sent.
 */
export type Delivery = 'sent' | 'used' | 'failed';

/** Only the name is ever logged: the provider's messages can quote the address or the content. */
const nameOf = (error: unknown): string => (error as { name?: string } | null)?.name ?? 'unknown';

async function keepLocally({ logTag, kind, localHtml }: OutgoingEmail): Promise<void> {
  const file = await writeOutbox(kind, localHtml);
  console.info(`${logTag} RESEND_API_KEY is not set, email written to ${file}`);
}

/** Rejects with a TimeoutError if the task has not settled in time. */
async function withTimeout<T>(task: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expiry = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(Object.assign(new Error(`No answer in ${ms} ms`), { name: 'TimeoutError' })), ms);
  });
  try {
    return await Promise.race([task, expiry]);
  } finally {
    clearTimeout(timer);
  }
}

/** Hands the email to Resend (in development: to the outbox). Never throws: the record is already saved. */
export async function deliver(email: OutgoingEmail): Promise<Delivery> {
  const { logTag, unsubscribeUrl } = email;
  const apiKey = process.env.RESEND_API_KEY;
  try {
    if (!apiKey) {
      if (isDevelopment()) {
        // Written to .data/outbox/, which counts as delivered so the whole flow can be tried locally.
        await keepLocally(email);
        return 'sent';
      }
      console.error(`${logTag} RESEND_API_KEY is not set, email not sent`);
      return 'failed';
    }
    const sending = new Resend(apiKey).emails.send({
      from: process.env.RESEND_FROM || DEFAULT_FROM,
      to: email.to,
      replyTo: process.env.REPLY_TO_EMAIL || undefined,
      subject: email.subject,
      html: email.html,
      text: email.text,
      headers: unsubscribeUrl
        ? { 'List-Unsubscribe': `<${unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
        : undefined,
    }, email.idempotencyKey ? { idempotencyKey: email.idempotencyKey } : undefined);
    const { error } = await withTimeout(sending, SEND_TIMEOUT_MS);
    if (!error) return 'sent';
    if (error.name === 'invalid_idempotent_request') return 'used';
    // The same email is on its way from another request, such as the first half of a double click.
    if (error.name === 'concurrent_idempotent_requests') return 'sent';
    console.error(`${logTag} Resend rejected the email`, nameOf(error));
  } catch (err) {
    console.error(`${logTag} email failed`, nameOf(err));
  }
  return 'failed';
}

/** True when the email was accepted for delivery. */
export const sendEmail = async (email: OutgoingEmail): Promise<boolean> => (await deliver(email)) === 'sent';
