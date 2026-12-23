'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { LETTERS, QUESTIONS, type Letter } from '@/lib/moneyCheck/questions';

type Props = {
  index: number;
  selected: Letter | undefined;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onAnswer: (index: number, letter: Letter, at: number) => void;
  onBack: (at: number) => void;
};

const PROGRESS_ID = 'mc-progress';
const HEADING_ID = 'mc-question';

/** Long enough to see your answer light up, short enough not to wait for it. */
const SHOW_PICK_MS = 140;

export default function QuestionStep({ index, selected, headingRef, onAnswer, onBack }: Props) {
  const { prompt, options } = QUESTIONS[index];
  const number = index + 1;
  const label = `Question ${number} of ${QUESTIONS.length}`;

  const [picked, setPicked] = useState<{ index: number; letter: Letter } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // The answer lights up first, then the next question comes in. Only the first press counts.
  function pick(letter: Letter, at: number) {
    if (picked) return;
    setPicked({ index, letter });
    timer.current = window.setTimeout(() => {
      setPicked(null);
      onAnswer(index, letter, at);
    }, SHOW_PICK_MS);
  }

  function goBack(at: number) {
    window.clearTimeout(timer.current);
    setPicked(null);
    onBack(at);
  }

  const lit = picked?.letter ?? selected;

  // The top row stays mounted so the bar can move. The question below it is replaced
  // on every step, so no button carries focus or a pressed look into the next one.
  return (
    <div className="mc-quiz">
      <div className="mc-quiz-top">
        <button type="button" className="mc-quiet" onClick={(event) => goBack(event.timeStamp)}>
          Back
        </button>
        <p id={PROGRESS_ID} className="mc-count">
          {label}
        </p>
      </div>
      <div
        className="mc-track"
        role="progressbar"
        aria-label="Progress"
        aria-valuemin={1}
        aria-valuemax={QUESTIONS.length}
        aria-valuenow={number}
        aria-valuetext={label}
      >
        <span className="mc-fill" style={{ transform: `scaleX(${number / QUESTIONS.length})` }} />
      </div>
      <div className="mc-step" key={index}>
        <h1 id={HEADING_ID} className="mc-question" ref={headingRef} tabIndex={-1} aria-describedby={PROGRESS_ID}>
          {prompt}
        </h1>
        <ul className="mc-options" aria-labelledby={HEADING_ID}>
          {options.map((option, i) => (
            <li key={option.label}>
              <button
                type="button"
                className="mc-option"
                aria-pressed={lit === LETTERS[i]}
                onClick={(event) => pick(LETTERS[i], event.timeStamp)}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
