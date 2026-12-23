'use client';

import { useState } from 'react';
import Reveal from '@/components/Reveal';

const items = [
  {
    question: 'Is it really free?',
    answer:
      'There is no fee for the workshop itself. The $50 deposit is for desk access, and it stays in your own BingX account the entire time.',
  },
  {
    question: 'Why the $50 deposit?',
    answer:
      "It's not a fee. It is what gives you desk access, the part of MAZAL with analyst setups, live sessions and mentorship. The deposit goes straight into your own BingX account, not to us.",
  },
  {
    question: 'Where does my money go?',
    answer:
      'Nowhere near us. The $50 you deposit goes directly into your own personal BingX account, under your own name and control. MAZAL never touches, holds, or has access to your funds.',
  },
  {
    question: 'Do I need experience?',
    answer:
      "None at all. This workshop is built for people who've never traded before. We start from the absolute basics: what crypto is, how exchanges work, and how to read a chart for the first time.",
  },
];

export default function WorkshopFAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const handleClick = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section id="faq">
      <Reveal as="div" className="wrap center rv">
        <p className="eyebrow">FAQ</p>
        <h2>Questions, <span className="g">answered</span></h2>
      </Reveal>
      <Reveal as="div" className="wrap faq rv">
        {items.map((item, index) => {
          const isOpen = openIndex === index;
          return (
            <div className={'q' + (isOpen ? ' open' : '')} key={index}>
              <button type="button" aria-expanded={isOpen} aria-controls={`faq-${index}`} onClick={() => handleClick(index)}>
                {item.question}
              </button>
              <div className="a" id={`faq-${index}`}>
                <p>{item.answer}</p>
              </div>
            </div>
          );
        })}
      </Reveal>
    </section>
  );
}
