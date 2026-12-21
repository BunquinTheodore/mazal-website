import type { RefObject } from 'react';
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

export default function QuestionStep({ index, selected, headingRef, onAnswer, onBack }: Props) {
  const { prompt, options } = QUESTIONS[index];
  const number = index + 1;
  const label = `Question ${number} of ${QUESTIONS.length}`;

  // The top row stays mounted so the bar can move. The question below it is replaced
  // on every step, so no button carries focus or a pressed look into the next one.
  return (
    <div className="mc-narrow mc-quiz">
      <div className="mc-quiz-top">
        <button type="button" className="mc-quiet" onClick={(event) => onBack(event.timeStamp)}>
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
                aria-pressed={selected === LETTERS[i]}
                onClick={(event) => onAnswer(index, LETTERS[i], event.timeStamp)}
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
