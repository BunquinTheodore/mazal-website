'use client';

import { useState } from 'react';
import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import { DISCORD_URL } from '@/components/funnel/links';
import '@/components/home/home.css';
import '@/components/home/home-sections.css';

const items = [
  {
    question: 'Is MAZAL a signals group?',
    answer:
      'No. Analysts share setups with the reasoning and the reward to risk, so you learn why and build your own system instead of copying clicks.',
  },
  {
    question: 'What if I only want to learn?',
    answer:
      'Join the Discord and start the free 8 part Beginner Trading Workshop. A funded account is only needed for analyst setups, live sessions and mentorship.',
  },
  {
    question: 'Can I lose money?',
    answer:
      'Yes. Trading carries risk and any setup can lose. Nothing here is financial advice or a promise of results, so learn first and only trade what you can afford to lose.',
  },
  {
    question: 'Who is this community for?',
    answer:
      "Anyone curious about trading: complete beginners, experienced traders, students, creators, and brands. If you want to learn the markets with other people instead of alone, MAZAL is for you.",
  },
  {
    question: 'How do I join?',
    answer:
      "Join the Discord at discord.gg/joinmazal. It takes less than a minute. Introduce yourself, pick your channels, and you're in. Joining is free.",
  },
  {
    question: 'What is free and what needs a deposit?',
    answer:
      'Joining, lessons, workshops and events are free, along with market insights and community discussions. Analyst setups, live trading sessions and mentorship need a funded account: a BingX account opened with the MAZAL referral code JOINMAZAL, with a deposit of at least $50 that stays in your own account. MAZAL earns a share of the trading fees from members who join that way. Trading carries risk, and any setup can lose.',
  },
  {
    question: 'What markets do you trade?',
    answer:
      'Primarily crypto and gold. Daily analysis, live sessions, and trade recaps cover both, and the fundamentals we teach (structure, candlesticks, risk management) apply to any market.',
  },
  {
    question: 'Is this beginner friendly?',
    answer:
      "Yes, it's built for beginners. Our free 8 part Beginner Trading Workshop starts from zero: what crypto is, how platforms work, reading charts, and managing risk. No experience needed.",
  },
];

const half = Math.ceil(items.length / 2);

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const handleClick = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const renderItem = (item: (typeof items)[number], index: number) => {
    const isOpen = openIndex === index;
    return (
      <div className={'q' + (isOpen ? ' open' : '')} key={item.question}>
        <button aria-expanded={isOpen} onClick={() => handleClick(index)}>
          {item.question}
        </button>
        <div className="a"><p>{item.answer}</p></div>
      </div>
    );
  };

  // Centered heading over two columns of question cards, so the FAQ does not
  // repeat the sticky split the two chapters above it use.
  return (
    <section id="faq" className="hx-ink">
      <div className="wrap">
        <Reveal as="div" className="rv hz-faq-head">
          <p className="hx-label">FAQ</p>
          <h2 className="hx-h2">
            <Words>
              Questions, <span className="g">answered</span>
            </Words>
          </h2>
          <p className="hx-lede">Eight short answers. Anything else, ask us on Discord.</p>
        </Reveal>
        <Reveal as="div" className="faq rv hz-faq-grid">
          <div className="hz-faq-col">{items.slice(0, half).map((item, i) => renderItem(item, i))}</div>
          <div className="hz-faq-col">
            {items.slice(half).map((item, i) => renderItem(item, i + half))}
            <a className="hz-faq-ask" href={DISCORD_URL} target="_blank" rel="noopener noreferrer">
              <span>Still unsure?</span>
              Ask in the free Discord
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M4 12h15M13 6l6 6-6 6" />
              </svg>
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
