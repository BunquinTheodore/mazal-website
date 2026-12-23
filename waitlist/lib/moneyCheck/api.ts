/** Contract between the Money Check page and POST /api/check. */
import type { Letter } from './questions';
import type { MoneyResult } from './score';

export const CHECK_API_PATH = '/api/check';
export const CONFIRM_API_PATH = '/api/confirm';
export const EVENT_API_PATH = '/api/event';

export type CheckRequest = {
  firstName: string;
  email: string;
  /** As typed. The server parses it, uses it for the numbers, and never stores or logs it. */
  monthlyIncome: string;
  currency: string;
  answers: Letter[];
  /** Honeypot. Must stay empty. */
  company: string;
  /** Where the visitor came from (the ?src= tag of the page). Optional, and cleaned up by the server. */
  src?: string;
};

/**
 * confirmationSent is false only when sending failed. It is also true when nothing was sent because the address got one
 * in the last 30 minutes, has had today's three, or unsubscribed: the answer must not tell a stranger which.
 */
export type CheckResponse = { ok: true; result: MoneyResult; confirmationSent: boolean } | { ok: false; error: string };

export type ConfirmRequest = { email: string; token: string };

/** sent: the result email is on its way. already: it was sent before. unsubscribed: nothing was sent. */
export type ConfirmOutcome = 'sent' | 'already' | 'unsubscribed';
export type ConfirmResponse = { ok: true; outcome: ConfirmOutcome } | { ok: false; error: string };
