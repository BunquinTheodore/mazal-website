/** Step transitions of the Money Check. Pure: no React, no DOM, no clock. */
import { LETTERS, QUESTIONS, type Letter } from '@/lib/moneyCheck/questions';
import type { MoneyResult } from '@/lib/moneyCheck/score';
import { checkIntro } from './checks';

export const DEFAULT_CURRENCY = 'USD';
/** A tap arriving this soon after a screen appears was aimed at the previous screen. */
export const TAP_LOCK_MS = 350;

export type Fields = {
  monthlyIncome: string;
  currencyChoice: string;
  otherCurrency: string;
  firstName: string;
  email: string;
};

export type Step =
  | { phase: 'intro' }
  | { phase: 'question'; index: number }
  | { phase: 'gate' }
  | { phase: 'result'; result: MoneyResult; confirmationSent: boolean };

export type FlowState = {
  step: Step;
  fields: Fields;
  /** One slot per question. Going back keeps what is already here. */
  answers: readonly (Letter | undefined)[];
  /** When the current screen appeared, on the same clock as every `at` below. */
  enteredAt: number;
};

export type FlowAction =
  | { type: 'edit'; field: keyof Fields; value: string }
  | { type: 'start'; at: number }
  | { type: 'answer'; index: number; letter: Letter; at: number }
  | { type: 'back'; at: number }
  | { type: 'succeed'; result: MoneyResult; confirmationSent: boolean; at: number }
  | { type: 'restart'; at: number };

const emptyAnswers = (): FlowState['answers'] => QUESTIONS.map(() => undefined);

export const initialState: FlowState = {
  step: { phase: 'intro' },
  fields: { monthlyIncome: '', currencyChoice: DEFAULT_CURRENCY, otherCurrency: '', firstName: '', email: '' },
  answers: emptyAnswers(),
  enteredAt: -TAP_LOCK_MS,
};

const isTooSoon = (state: FlowState, at: number): boolean => at - state.enteredAt < TAP_LOCK_MS;

const goTo = (state: FlowState, step: Step, at: number): FlowState => ({ ...state, step, enteredAt: at });

function start(state: FlowState, at: number): FlowState {
  if (state.step.phase !== 'intro' || isTooSoon(state, at) || !checkIntro(state.fields).ok) return state;
  return goTo(state, { phase: 'question', index: 0 }, at);
}

function answer(state: FlowState, { index, letter, at }: Extract<FlowAction, { type: 'answer' }>): FlowState {
  if (state.step.phase !== 'question' || state.step.index !== index || isTooSoon(state, at)) return state;
  const option = LETTERS.indexOf(letter);
  if (option < 0 || option >= QUESTIONS[index].options.length) return state;
  const answers = state.answers.map((previous, i) => (i === index ? letter : previous));
  const next: Step = index + 1 < QUESTIONS.length ? { phase: 'question', index: index + 1 } : { phase: 'gate' };
  return goTo({ ...state, answers }, next, at);
}

function back(state: FlowState, at: number): FlowState {
  if (isTooSoon(state, at)) return state;
  if (state.step.phase === 'gate') {
    return goTo(state, { phase: 'question', index: QUESTIONS.length - 1 }, at);
  }
  if (state.step.phase !== 'question') return state;
  const { index } = state.step;
  return goTo(state, index === 0 ? { phase: 'intro' } : { phase: 'question', index: index - 1 }, at);
}

export function flowReducer(state: FlowState, action: FlowAction): FlowState {
  switch (action.type) {
    case 'edit':
      return { ...state, fields: { ...state.fields, [action.field]: action.value } };
    case 'start':
      return start(state, action.at);
    case 'answer':
      return answer(state, action);
    case 'back':
      return back(state, action.at);
    case 'succeed': {
      if (state.step.phase !== 'gate') return state;
      const { result, confirmationSent, at } = action;
      return goTo(state, { phase: 'result', result, confirmationSent }, at);
    }
    case 'restart':
      if (state.step.phase !== 'result') return state;
      return goTo({ ...state, answers: emptyAnswers() }, { phase: 'intro' }, action.at);
  }
}

/** Changes whenever a new screen is shown. */
export const stepKey = (step: Step): string => (step.phase === 'question' ? `question-${step.index}` : step.phase);

/** Leaving only loses something when answers exist and no result has been shown. */
export const shouldWarnBeforeLeave = ({ step, answers }: FlowState): boolean =>
  step.phase !== 'result' && answers.some((letter) => letter !== undefined);
