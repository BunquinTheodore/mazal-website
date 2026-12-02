import { validateEmail } from '@/lib/validation';
import { LETTERS, QUESTIONS, type Letter } from './questions';
import type { Answers } from './score';

export type Submission = {
  firstName: string;
  email: string;
  monthlyIncome: number;
  currency: string;
  answers: Answers;
};

export type SubmissionResult = { ok: true; data: Submission } | { ok: false; error: string };

export const MAX_NAME_LENGTH = 40;
export const MAX_INCOME = 1_000_000_000_000;

/**
 * Letters, marks, spaces, apostrophes and hyphens, plus a period only before a space or
 * at the end ("Ma. Theresa", "Juan Jr."). The name is printed in an email sent to
 * whatever address was typed, so links and markup must not get through.
 */
const NAME_RE = /^[\p{L}\p{M}](?:[\p{L}\p{M}' -]|\.(?= |$))*$/u;
const CURRENCY_RE = /^[A-Z]{3}$/;

/**
 * Plain digits, or digits grouped by commas (45,000 or 1,00,000), with at most two decimals.
 * "2.500" and "1500,50" are refused: read the wrong way they are off by 1000 or 100 times.
 */
const INCOME_RE = /^(?:\d+|\d{1,3}(?:,\d{2,3})*,\d{3})(?:\.\d{1,2})?$/;
export const INCOME_ERROR = 'Enter your monthly income as a number of at least 1, like 45000 or 45,000.';

export function parseIncome(input: unknown): number | null {
  // Spaces are dropped first, since some people group thousands with them.
  const raw = typeof input === 'string' ? input.replace(/\s/g, '') : input;
  if (typeof raw !== 'number' && (typeof raw !== 'string' || !INCOME_RE.test(raw))) return null;
  const value = Number(typeof raw === 'string' ? raw.replace(/,/g, '') : raw);
  return Number.isFinite(value) && value >= 1 && value <= MAX_INCOME ? value : null;
}

export function parseCurrency(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const code = input.trim().toUpperCase();
  return CURRENCY_RE.test(code) ? code : null;
}

export function parseAnswers(input: unknown): Answers | null {
  if (!Array.isArray(input) || input.length !== QUESTIONS.length) return null;
  const valid = input.every((letter, i) => {
    const index = LETTERS.indexOf(letter as Letter);
    return index >= 0 && index < QUESTIONS[i].options.length;
  });
  return valid ? (input as Answers) : null;
}

export function validateSubmission(input: Record<string, unknown>): SubmissionResult {
  const firstName = typeof input.firstName === 'string' ? input.firstName.trim() : '';
  if (!firstName) return { ok: false, error: 'Enter your first name.' };
  if (firstName.length > MAX_NAME_LENGTH || !NAME_RE.test(firstName)) {
    return { ok: false, error: 'Use letters only for your first name.' };
  }

  const email = validateEmail(input.email);
  if (!email.ok) return { ok: false, error: email.error };

  const monthlyIncome = parseIncome(input.monthlyIncome);
  if (monthlyIncome === null) return { ok: false, error: INCOME_ERROR };

  const currency = parseCurrency(input.currency);
  if (!currency) return { ok: false, error: 'Use a three letter currency code, like USD.' };

  const answers = parseAnswers(input.answers);
  if (!answers) return { ok: false, error: 'Some answers are missing. Please start again.' };

  return { ok: true, data: { firstName, email: email.email, monthlyIncome, currency, answers } };
}
