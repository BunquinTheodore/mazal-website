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
  html: string;
  text: string;
  unsubscribeUrl: string;
  /** Resend drops a repeat with the same key for 24 hours, on every server instance. */
  idempotencyKey?: string;
  /** The version written to .data/outbox/ in development. It must hold nothing that may not be stored. */
  localHtml: string;
  /**
   * True when the content is private. Provider error messages can quote what was sent,
   * so only the error name is logged.
   */
  isPrivate?: boolean;
};

const describe = (error: { name?: string; message?: string }, isPrivate = false) =>
  isPrivate ? { name: error.name } : { name: error.name, message: error.message };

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

/** Returns true when Resend accepted the email (in development: when it was written to the outbox). Never throws: the record is already saved. */
export async function sendEmail(email: OutgoingEmail): Promise<boolean> {
  const { logTag, isPrivate, unsubscribeUrl } = email;
  const apiKey = process.env.RESEND_API_KEY;
  try {
    if (!apiKey) {
      if (isDevelopment()) {
        // Written to .data/outbox/, which counts as delivered so the whole flow can be tried locally.
        await keepLocally(email);
        return true;
      }
      console.error(`${logTag} RESEND_API_KEY is not set, email not sent`);
      return false;
    }
    const sending = new Resend(apiKey).emails.send({
      from: process.env.RESEND_FROM || DEFAULT_FROM,
      to: email.to,
      replyTo: process.env.REPLY_TO_EMAIL || undefined,
      subject: email.subject,
      html: email.html,
      text: email.text,
      headers: {
        'List-Unsubscribe': `<${unsubscribeUrl}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
    }, email.idempotencyKey ? { idempotencyKey: email.idempotencyKey } : undefined);
    const { error } = await withTimeout(sending, SEND_TIMEOUT_MS);
    if (error) {
      console.error(`${logTag} Resend rejected the email`, describe(error, isPrivate));
      return false;
    }
    return true;
  } catch (err) {
    console.error(`${logTag} email failed`, describe(err instanceof Error ? err : {}, isPrivate));
    return false;
  }
}
