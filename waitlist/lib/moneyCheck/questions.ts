/**
 * The 15 questions of the Money Check, from "MAZAL Lead Magnet Money Check v2" (27 Nov 2026).
 * Each option adds points to one or both tallies: `i` (income is the limit) and `m`
 * (money is sitting idle). Question 3 has no points; it only feeds the numbers.
 * The questions deliberately never name crypto, trading or the brand.
 */
export type Option = { label: string; i?: number; m?: number };
export type Question = { prompt: string; options: readonly Option[] };

export const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;
export type Letter = (typeof LETTERS)[number];

export const QUESTIONS: readonly Question[] = [
  {
    prompt: 'At the end of a normal month, how much of your income is left?',
    options: [
      { label: "Nothing, or I'm short", i: 2 },
      { label: 'A little, under 10%', i: 1 },
      { label: 'Around 10 to 20%', m: 1 },
      { label: 'More than 20%', m: 2 },
    ],
  },
  {
    prompt: 'If your income stopped today, how long could you pay your bills?',
    options: [
      { label: 'Less than a month', i: 2 },
      { label: '1 to 3 months', i: 1 },
      { label: '3 to 6 months', m: 1 },
      { label: 'More than 6 months', m: 2 },
    ],
  },
  {
    prompt: 'How long have you been earning?',
    options: [
      { label: 'Under 2 years' },
      { label: '2 to 5 years' },
      { label: '5 to 10 years' },
      { label: 'More than 10 years' },
    ],
  },
  {
    prompt: 'A surprise bill arrives, about one month of your income. What happens?',
    options: [
      { label: 'I borrow or swipe a credit card', i: 2 },
      { label: 'It wipes out my savings', i: 1 },
      { label: "I pay it and I'm fine", m: 1 },
    ],
  },
  {
    prompt: 'Compared with two years ago, your income buys:',
    options: [{ label: 'Less', i: 1 }, { label: 'About the same' }, { label: 'More' }],
  },
  {
    prompt: 'When did your income last go up enough that you felt it?',
    options: [
      { label: "I can't remember", i: 2 },
      { label: 'More than 2 years ago', i: 1 },
      { label: 'In the last 2 years' },
    ],
  },
  {
    prompt: 'How many sources of income do you have?',
    options: [
      { label: 'One: my job', i: 2 },
      { label: 'My job, plus side work now and then', i: 1 },
      { label: 'Two or more that pay every month', m: 1 },
    ],
  },
  {
    prompt: 'Who depends on your income?',
    options: [
      { label: 'Only me' },
      { label: 'I help family sometimes', i: 1 },
      { label: 'I support family every month', i: 2 },
    ],
  },
  {
    prompt: 'Where does most of your saved money sit?',
    options: [
      { label: 'I have no savings yet', i: 2 },
      { label: 'Cash, an e-wallet or a regular bank account', m: 2 },
      { label: 'A time deposit or a high-interest account', m: 1 },
      { label: 'Part of it is invested', m: 1 },
    ],
  },
  {
    prompt: 'Do you know the interest rate your bank pays you?',
    options: [
      { label: 'No idea', m: 2 },
      { label: "I think it's close to zero", m: 1 },
      { label: 'Yes, I checked' },
    ],
  },
  {
    prompt: 'Have you ever invested?',
    options: [
      { label: 'Never', m: 2 },
      { label: 'I tried once, then stopped or lost money', m: 2 },
      { label: 'Sometimes, with no plan', m: 1 },
      { label: 'Regularly, with rules I follow' },
    ],
  },
  {
    prompt: 'What stops you from investing, or investing more?',
    options: [
      { label: 'I have no extra money', i: 2 },
      { label: "I'm afraid to lose the little I have", m: 1 },
      { label: "I don't know where to start", m: 1 },
      { label: "Too many scams. I don't know who to trust", m: 1 },
      { label: 'Nothing stops me' },
    ],
  },
  {
    prompt: 'Where do you learn about money?',
    options: [
      { label: 'TikTok and YouTube. Every video says something different', m: 1 },
      { label: 'Family and friends', m: 1 },
      { label: 'Nowhere', m: 1 },
      { label: 'Books, courses or a community I trust' },
    ],
  },
  {
    prompt: 'Nothing changes for five years. Where are you?',
    options: [
      { label: 'Exactly where I am today', i: 1, m: 1 },
      { label: 'A little ahead' },
      { label: 'Far ahead' },
    ],
  },
  {
    prompt: 'Which would change your life more in the next 12 months?',
    options: [
      { label: 'A higher or second income', i: 2 },
      { label: 'Savings that grow instead of sitting', m: 2 },
      { label: 'Both', i: 1, m: 1 },
    ],
  },
];

export const CURRENCIES = ['USD', 'PHP', 'AED', 'SAR', 'QAR', 'KWD', 'JPY', 'AUD', 'EUR'] as const;
