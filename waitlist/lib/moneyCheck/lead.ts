import type { Letter } from './questions';
import type { ResultKind } from './score';
import type { Submission } from './validation';

/** Everything that is kept about a Money Check. Income is deliberately not part of it. */
export type Lead = {
  firstName: string;
  email: string;
  currency: string;
  result: ResultKind;
  answers: Letter[];
  /** Which link the visitor came from, already sanitised. */
  source: string;
};

/** Fields are copied one by one, never spread, so nothing else can slip into storage. */
export const toLead = (
  { firstName, email, currency, answers }: Submission,
  result: ResultKind,
  source: string,
): Lead => ({
  firstName,
  email,
  currency,
  result,
  answers: [...answers],
  source,
});
