/** Contract between the Money Check page and POST /api/check. */
import type { Letter } from './questions';
import type { MoneyResult } from './score';

export const CHECK_API_PATH = '/api/check';

export type CheckRequest = {
  firstName: string;
  email: string;
  /** As typed. The server parses it, uses it for the numbers, and never stores or logs it. */
  monthlyIncome: string;
  currency: string;
  answers: Letter[];
  /** Honeypot. Must stay empty. */
  company: string;
};

export type CheckResponse = { ok: true; result: MoneyResult; emailed: boolean } | { ok: false; error: string };
