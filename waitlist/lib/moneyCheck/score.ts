import { LETTERS, QUESTIONS, type Letter } from './questions';

/** One chosen letter per question, in question order. */
export type Answers = Letter[];
export type ResultKind = 'invest' | 'investor' | 'income';

export type MoneyResult = {
  kind: ResultKind;
  headline: string;
  intro: string;
  numbers: [string, string, string];
  meaning: string;
  stepsTitle: string;
  steps: string[];
  next: string;
};

export type ResultInput = { answers: Answers; monthlyIncome: number; currency: string };

const Q_KEPT = 0;
const Q_RUNWAY = 1;
const Q_YEARS_EARNING = 2;
const Q_INVESTED = 10;

const KEEP_RATE: Record<string, number> = { A: 0, B: 0.05, C: 0.15, D: 0.25 };
const YEARS_TO_ONE: Record<string, number> = { B: 20, C: 7, D: 4 };
const MONTHS_WORKED: Record<string, string> = {
  A: 'about 12',
  B: 'about 40',
  C: 'about 90',
  D: 'more than 120',
};
const RUNWAY: Record<string, string> = {
  A: 'less than a month',
  B: '1 to 3 months',
  C: '3 to 6 months',
  D: 'more than 6 months',
};
const EXTRA_SHARE = 0.1;
const MONTHS_PER_YEAR = 12;

export function scoreAnswers(answers: Answers): { income: number; money: number } {
  return answers.reduce(
    (tally, letter, index) => {
      const option = QUESTIONS[index]?.options[LETTERS.indexOf(letter)];
      return { income: tally.income + (option?.i ?? 0), money: tally.money + (option?.m ?? 0) };
    },
    { income: 0, money: 0 },
  );
}

export function resultKind(answers: Answers): ResultKind {
  // Someone with nothing left over is never told to invest.
  if (answers[Q_KEPT] === 'A') return 'income';
  const { income, money } = scoreAnswers(answers);
  if (money <= income) return 'income';
  return answers[Q_INVESTED] === 'D' ? 'investor' : 'invest';
}

export function formatMoney(value: number, currency: string): string {
  const rounded = Number(value.toPrecision(2));
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: rounded < 10 ? 2 : 0,
  }).format(rounded);
}

function numberLines({ answers, monthlyIncome, currency }: ResultInput): [string, string, string] {
  const kept = answers[Q_KEPT];
  const annual = monthlyIncome * MONTHS_PER_YEAR;
  const keptPart =
    kept === 'A' ? 'keep none of it at month end' : `keep about ${formatMoney(annual * KEEP_RATE[kept], currency)} of it`;
  const years = YEARS_TO_ONE[kept];
  return [
    `You earn about ${formatMoney(annual, currency)} a year and ${keptPart}.`,
    `You have worked ${MONTHS_WORKED[answers[Q_YEARS_EARNING]]} months. Your savings cover ${RUNWAY[answers[Q_RUNWAY]]}.`,
    years
      ? `At this pace, saving one full year of income takes about ${years} years.`
      : 'At this pace, one full year of income saved stays out of reach.',
  ];
}

const INVEST_COPY = {
  headline: 'Your money is sitting still',
  intro: 'You keep part of what you earn, and that habit is the hard one to build.',
};

export function buildResult(input: ResultInput): MoneyResult {
  const kind = resultKind(input.answers);
  const numbers = numberLines(input);

  if (kind === 'investor') {
    return {
      ...INVEST_COPY,
      kind,
      numbers,
      meaning: 'You already invest with rules. The open question is whether those rules hold on a bad day.',
      stepsTitle: 'Your first step',
      steps: ['Take the 10-trade audit, "Why You Gave It Back". Reply AUDIT in the Discord and we\'ll send it.'],
      next: 'Join our free Discord. You get lessons on money and investing, and people who answer when you ask.',
    };
  }

  if (kind === 'invest') {
    return {
      ...INVEST_COPY,
      kind,
      numbers,
      meaning:
        'If most of what you keep sits in cash or a regular bank account, ask your bank what rate it pays. Then check how much prices rose this year. If prices rose faster, your savings buy less every year you leave them there. Saving protects you. Growing money takes investing, and investing carries risk, so the rules come first and the money second.',
      stepsTitle: 'Your first step',
      steps: [
        'Learn how investing works and write your own rules before you put money in: how much you can afford to risk, and when you get out.',
      ],
      next: 'Join our free Discord. You get beginner lessons on money and investing, and people who answer when you ask.',
    };
  }

  const littleLeft = input.answers[Q_KEPT] === 'A' || input.answers[Q_KEPT] === 'B';
  const extra = input.monthlyIncome * EXTRA_SHARE;
  return {
    kind,
    headline: 'Your income is the ceiling',
    intro: littleLeft
      ? 'Almost everything you earn is spent by month-end. Budgeting harder has a limit, because there is little left to cut.'
      : 'You keep part of what you earn, and your answers still point to income as the limit. Saving harder only goes so far, because the amount coming in sets the pace.',
    numbers,
    meaning: `The amount coming in is the limit. A second source changes the math, even a small one: an extra 10% of your income is about ${formatMoney(extra, input.currency)} a month, or ${formatMoney(extra * MONTHS_PER_YEAR, input.currency)} a year.`,
    stepsTitle: 'Your first steps, in order',
    steps: [
      'Add one source of income outside your main one. Start with a skill you can already sell.',
      'Build a buffer of one month of bills.',
      'Learn how investing works while you build, so the extra money has a plan when it arrives.',
    ],
    next: 'Join our free Discord. You get beginner lessons on money and investing, and a community of people who work and build together.',
  };
}
