/** The 14 free lessons. Each PDF is public/lessons/<file>.pdf. */
export const TOPICS = [
  {
    name: 'the basics',
    lessons: [
      { file: '1.1-spot-futures-long-and-short', title: 'spot, futures, long and short', hook: 'same coin. two very different risks.' },
      { file: '1.2-leverage-and-margin', title: 'leverage and margin', hook: "leverage doesn't raise your loss. size does." },
      { file: '1.3-liquidation-and-your-stop', title: 'liquidation and your stop', hook: 'the exit you never chose' },
      { file: '1.4-four-orders-to-know', title: 'four orders to know', hook: 'four orders. one protects everything else.' },
      { file: '1.5-fees-and-funding', title: 'fees and funding', hook: 'you pay this before price even moves' },
    ],
  },
  {
    name: 'risk',
    lessons: [
      { file: '2.1-the-2-percent-rule', title: 'the 2% rule', hook: 'the rule that decides who survives a bad week' },
      { file: '2.2-position-sizing', title: 'position sizing', hook: 'how much you buy is the real decision' },
      { file: '2.3-where-to-put-your-stop', title: 'where to put your stop', hook: "your stop isn't a number. it's your idea." },
      { file: '2.4-risk-to-reward', title: 'risk to reward', hook: 'wrong more often than right, and still ahead' },
    ],
  },
  {
    name: 'mindset',
    lessons: [
      { file: '3.1-your-trading-plan', title: 'your trading plan', hook: 'bad trades are decided before you click' },
      { file: '3.2-one-trade-means-nothing', title: 'one trade means nothing', hook: "four losses in a row doesn't mean you're wrong" },
      { file: '3.3-trading-traps-and-the-reset', title: 'trading traps and the reset', hook: 'the trade after a loss is the dangerous one' },
    ],
  },
  {
    name: 'your system',
    lessons: [
      { file: '4.1-build-your-system', title: 'build your system', hook: "if you can't write it down, it isn't a system" },
      { file: '4.2-measure-and-improve', title: 'measure and improve', hook: "your journal knows something you don't" },
    ],
  },
] as const;
