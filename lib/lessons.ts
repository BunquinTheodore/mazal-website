/** The 14 free lessons. Each PDF is public/lessons/<file>.pdf. */
export const TOPICS = [
  {
    name: 'The Basics',
    lessons: [
      { file: '1.1-spot-futures-long-and-short', title: 'Spot, Futures, Long and Short', hook: 'same coin. two very different risks.' },
      { file: '1.2-leverage-and-margin', title: 'Leverage and Margin', hook: "leverage doesn't raise your loss. size does." },
      { file: '1.3-liquidation-and-your-stop', title: 'Liquidation and Your Stop', hook: 'the exit you never chose' },
      { file: '1.4-four-orders-to-know', title: 'Four Orders to Know', hook: 'four orders. one protects everything else.' },
      { file: '1.5-fees-and-funding', title: 'Fees and Funding', hook: 'you pay this before price even moves' },
    ],
  },
  {
    name: 'Risk',
    lessons: [
      { file: '2.1-the-2-percent-rule', title: 'The 2% Rule', hook: 'the rule that decides who survives a bad week' },
      { file: '2.2-position-sizing', title: 'Position Sizing', hook: 'how much you buy is the real decision' },
      { file: '2.3-where-to-put-your-stop', title: 'Where to Put Your Stop', hook: "your stop isn't a number. it's your idea." },
      { file: '2.4-risk-to-reward', title: 'Risk to Reward', hook: 'wrong more often than right, and still ahead' },
    ],
  },
  {
    name: 'Mindset',
    lessons: [
      { file: '3.1-your-trading-plan', title: 'Your Trading Plan', hook: 'bad trades are decided before you click' },
      { file: '3.2-one-trade-means-nothing', title: 'One Trade Means Nothing', hook: "four losses in a row doesn't mean you're wrong" },
      { file: '3.3-trading-traps-and-the-reset', title: 'Trading Traps and the Reset', hook: 'the trade after a loss is the dangerous one' },
    ],
  },
  {
    name: 'Your System',
    lessons: [
      { file: '4.1-build-your-system', title: 'Build Your System', hook: "if you can't write it down, it isn't a system" },
      { file: '4.2-measure-and-improve', title: 'Measure and Improve', hook: "your journal knows something you don't" },
    ],
  },
] as const;
