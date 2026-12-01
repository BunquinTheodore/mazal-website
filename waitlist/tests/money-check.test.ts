import { describe, expect, it } from 'vitest';
import { QUESTIONS } from '@/lib/moneyCheck/questions';
import { buildResult, scoreAnswers, type Answers } from '@/lib/moneyCheck/score';
import { parseIncome, validateSubmission } from '@/lib/moneyCheck/validation';
import { resultHtml, resultText } from '@/lib/moneyCheck/resultEmail';

/** One letter per question, in order. */
const answers = (letters: string): Answers => letters.split('') as Answers;
const build = (letters: string, monthlyIncome = 800, currency = 'USD') =>
  buildResult({ answers: answers(letters), monthlyIncome, currency });

describe('questions', () => {
  it('has the 15 questions with the documented maximum tallies', () => {
    expect(QUESTIONS).toHaveLength(15);
    const max = (k: 'i' | 'm') =>
      QUESTIONS.reduce((sum, q) => sum + Math.max(...q.options.map((o) => o[k] ?? 0)), 0);
    expect(max('i')).toBe(20);
    expect(max('m')).toBe(17);
  });

  it('never mentions crypto, trading or MAZAL', () => {
    const text = JSON.stringify(QUESTIONS).toLowerCase();
    expect(text).not.toMatch(/crypto|trading|mazal/);
  });

  it('splits about 39% / 61% across every possible answer set', () => {
    let a = 0;
    let total = 0;
    QUESTIONS[0].options.forEach((first, firstIndex) => {
      // Distribution of (M minus I) over the remaining questions.
      let dist = new Map<number, number>([[(first.m ?? 0) - (first.i ?? 0), 1]]);
      for (const q of QUESTIONS.slice(1)) {
        const next = new Map<number, number>();
        dist.forEach((count, diff) => {
          for (const o of q.options) {
            const d = diff + (o.m ?? 0) - (o.i ?? 0);
            next.set(d, (next.get(d) ?? 0) + count);
          }
        });
        dist = next;
      }
      dist.forEach((count, diff) => {
        total += count;
        if (firstIndex !== 0 && diff > 0) a += count;
      });
    });
    expect(Math.round((a / total) * 100)).toBe(39);
  });
});

describe('scoreAnswers', () => {
  it('adds the two tallies, with no points for question 3', () => {
    expect(scoreAnswers(answers('AAAAAAAAAAAAAAA'))).toEqual(scoreAnswers(answers('AADAAAAAAAAAAAA')));
  });

  it('always gives the income result when nothing is left over', () => {
    expect(build('ADCCCCACDCDDDCB').kind).toBe('income');
  });

  it('gives the invest result when money is the higher tally', () => {
    expect(build('DDCCCCCABABBAAB').kind).toBe('invest');
  });

  it('gives the income result on a tie', () => {
    const a = answers('BBBCBCAABBDEDAC');
    const tied = scoreAnswers(a);
    expect(tied.income).toBe(tied.money);
    expect(buildResult({ answers: a, monthlyIncome: 800, currency: 'USD' }).kind).toBe('income');
  });

  it('gives the investor variant to someone who invests with rules', () => {
    const r = build('DDCCCCCABADEDCB');
    expect(r.kind).toBe('investor');
    expect(r.steps.join(' ')).toContain('AUDIT');
  });
});

describe('result numbers', () => {
  it('matches the documented example', () => {
    const r = build('BACCBBAACAACACB', 800);
    expect(r.numbers[0]).toBe('You earn about $9,600 a year and keep about $480 of it.');
    expect(r.numbers[1]).toBe('You have worked about 90 months. Your savings cover less than a month.');
    expect(r.numbers[2]).toBe('At this pace, saving one full year of income takes about 20 years.');
  });

  it('reads correctly when nothing is kept and the person has worked over ten years', () => {
    const r = build('AADAAAAAAAAAAAA', 800);
    expect(r.numbers[0]).toBe('You earn about $9,600 a year and keep none of it at month end.');
    expect(r.numbers[1]).toContain('more than 120 months');
    expect(r.numbers[2]).toBe('At this pace, one full year of income saved stays out of reach.');
  });

  it('rounds to two significant figures in any currency', () => {
    expect(build('BACCBBAACAACACB', 23456, 'PHP').numbers[0]).toContain('₱280,000');
  });

  it('never says almost everything is spent to someone who keeps 10% or more', () => {
    const r = build('CAAAAAACAAAAAAA');
    expect(r.kind).toBe('income');
    expect(r.intro).not.toContain('Almost everything');
    expect(r.intro).toContain('You keep part');
  });

  it('keeps the original opening line for people with little or nothing left', () => {
    expect(build('AAAAAAAAAAAAAAA').intro).toContain('Almost everything you earn is spent');
  });

  it('never presents trading as the second source of income', () => {
    const r = build('AAAAAAAAAAAAAAA');
    expect([r.intro, r.meaning, ...r.steps, r.next].join(' ')).not.toMatch(/\btrad(e|ing)\b/i);
  });
});

describe('validateSubmission', () => {
  const good = {
    firstName: '  Ana  ',
    email: ' Ana@Example.com ',
    monthlyIncome: '1,200',
    currency: 'php',
    answers: 'BACCBBAACAACACB'.split(''),
  };

  it('normalises a good submission', () => {
    const r = validateSubmission(good);
    expect(r).toMatchObject({
      ok: true,
      data: { firstName: 'Ana', email: 'ana@example.com', monthlyIncome: 1200, currency: 'PHP' },
    });
  });

  it.each(['Ma. Theresa', 'Juan Jr.', 'J. P.', 'D\'Ana', 'Anne-Marie', 'José'])('accepts the name %s', (firstName) => {
    expect(validateSubmission({ ...good, firstName })).toMatchObject({ ok: true, data: { firstName } });
  });

  it.each([
    ['empty name', { firstName: '' }],
    ['a link as a name', { firstName: 'visit evil.com' }],
    ['a bare domain as a name', { firstName: 'evil.com' }],
    ['a name starting with a period', { firstName: '.Ana' }],
    ['repeated periods in a name', { firstName: 'Ana..com' }],
    ['a period before a hyphen', { firstName: 'evil.-com' }],
    ['markup in a name', { firstName: '<b>Ana</b>' }],
    ['bad email', { email: 'nope' }],
    ['zero income', { monthlyIncome: 0 }],
    ['text income', { monthlyIncome: 'lots' }],
    ['huge income', { monthlyIncome: 1e15 }],
    ['bad currency', { currency: 'PESOS' }],
    ['missing answers', { answers: ['A'] }],
    ['answer that does not exist', { answers: 'ZACCBBAACAACACB'.split('') }],
  ])('rejects %s', (_label, patch) => {
    expect(validateSubmission({ ...good, ...patch }).ok).toBe(false);
  });
});

describe('result email', () => {
  const result = build('BACCBBAACAACACB');
  const opts = {
    firstName: 'Ana',
    result,
    unsubscribeUrl: 'https://x.test/api/unsubscribe?e=a%40b.co&t=1',
    senderName: 'The MAZAL team',
    channel: '#introduce-yourself',
  };

  it('carries the numbers, first step, Discord link and unsubscribe link', () => {
    const text = resultText(opts);
    expect(text).toContain(result.numbers[0]);
    expect(text).toContain(result.steps[0]);
    expect(text).toContain('discord.com/invite/joinmazal');
    expect(text).toContain(opts.unsubscribeUrl);
    expect(resultHtml(opts)).toContain(opts.unsubscribeUrl.replace(/&/g, '&amp;'));
  });

  it('uses no dash punctuation', () => {
    expect(resultText(opts)).not.toMatch(/[–—]/);
    expect(resultHtml(opts)).not.toMatch(/[–—]/);
  });
});

describe('parseIncome', () => {
  it.each<[unknown, number]>([
    ['45000', 45000],
    ['45,000', 45000],
    ['45 000', 45000],
    ['1,234.56', 1234.56],
    ['1,00,000', 100000],
    ['2500.5', 2500.5],
    [1200, 1200],
  ])('reads %p', (input, expected) => {
    expect(parseIncome(input)).toBe(expected);
  });

  // European separators would silently change the number a thousandfold or a hundredfold.
  it.each(['2.500', '1500,50', '2.500,00', '12,34', '45,00,', '1,2345'])('refuses the ambiguous %p', (input) => {
    expect(parseIncome(input)).toBeNull();
  });
});
