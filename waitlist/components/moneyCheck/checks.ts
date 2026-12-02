/** Field checks, request building and result wording. Pure. */
import type { CheckRequest } from '@/lib/moneyCheck/api';
import { QUESTIONS, type Letter } from '@/lib/moneyCheck/questions';
import { INCOME_ERROR, parseCurrency, parseIncome, validateSubmission } from '@/lib/moneyCheck/validation';
import type { Fields, FlowState } from './flow';

/** The select value that reveals the code field. Too long to ever be a currency code. */
export const OTHER_CURRENCY = 'OTHER';
export { INCOME_ERROR };
export const CURRENCY_ERROR = 'Use a three letter currency code, like USD.';
export const MISSING_ANSWERS_ERROR = 'Some answers are missing. Please start again.';

/** Stands in for the typed email to find out which of the two gate fields is wrong. */
const KNOWN_GOOD_EMAIL = 'name@example.com';

export type IntroCheck =
  | { ok: true; currency: string }
  | { ok: false; field: 'monthlyIncome' | 'otherCurrency'; error: string };

export type GateCheck = { ok: true } | { ok: false; field: 'firstName' | 'email'; error: string };

export function checkIntro(fields: Fields): IntroCheck {
  if (parseIncome(fields.monthlyIncome) === null) {
    return { ok: false, field: 'monthlyIncome', error: INCOME_ERROR };
  }
  const typed = fields.currencyChoice === OTHER_CURRENCY ? fields.otherCurrency : fields.currencyChoice;
  const currency = parseCurrency(typed);
  return currency ? { ok: true, currency } : { ok: false, field: 'otherCurrency', error: CURRENCY_ERROR };
}

function completeAnswers(answers: FlowState['answers']): Letter[] | null {
  const given = answers.filter((letter): letter is Letter => letter !== undefined);
  return given.length === QUESTIONS.length ? given : null;
}

/** Phone keyboards type a curly apostrophe. The name rule accepts the straight one. */
export const tidyName = (name: string): string => name.replace(/’/g, "'").trim();

/** Null when the income, currency or any answer is missing. */
export function buildRequest({ fields, answers }: FlowState, company: string): CheckRequest | null {
  const intro = checkIntro(fields);
  const complete = completeAnswers(answers);
  if (!intro.ok || !complete) return null;
  return {
    firstName: tidyName(fields.firstName),
    email: fields.email.trim(),
    monthlyIncome: fields.monthlyIncome,
    currency: intro.currency,
    answers: complete,
    company,
  };
}

/** Same rules as the server, so most mistakes are caught before anything is sent. */
export function checkRequest(request: CheckRequest): GateCheck {
  const checked = validateSubmission(request);
  if (checked.ok) return { ok: true };
  const nameIsFine = validateSubmission({ ...request, email: KNOWN_GOOD_EMAIL }).ok;
  return { ok: false, field: nameIsFine ? 'email' : 'firstName', error: checked.error };
}

/** "Your money is sitting still" becomes "your money is sitting still." to follow a name. */
export function afterName(headline: string): string {
  const text = headline.trim().replace(/\.+$/, '');
  return `${text.charAt(0).toLowerCase()}${text.slice(1)}.`;
}
