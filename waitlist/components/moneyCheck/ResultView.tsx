import type { RefObject } from 'react';
import type { MoneyResult } from '@/lib/moneyCheck/score';
import { SITE } from '@/lib/site';
import { afterName, tidyName } from './checks';

type Props = {
  firstName: string;
  result: MoneyResult;
  confirmationSent: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onRestart: (at: number) => void;
};

function Steps({ steps }: { steps: string[] }) {
  if (steps.length === 1) return <p>{steps[0]}</p>;
  return (
    <ol className="mc-steps">
      {steps.map((step) => (
        <li key={step}>{step}</li>
      ))}
    </ol>
  );
}

export default function ResultView({ firstName, result, confirmationSent, headingRef, onRestart }: Props) {
  return (
    <div className="mc-step mc-result">
      <h1 className="mc-title" ref={headingRef} tabIndex={-1}>
        {tidyName(firstName)}, <span className="grad">{afterName(result.headline)}</span>
      </h1>
      <p className="mc-sub">{result.intro}</p>
      <div className="mc-cards">
        <section className="mc-card" aria-labelledby="mc-numbers">
          <h2 id="mc-numbers">Your numbers</h2>
          <ul className="mc-numbers">
            {result.numbers.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
        <section className="mc-card" aria-labelledby="mc-meaning">
          <h2 id="mc-meaning">What it means</h2>
          <p>{result.meaning}</p>
        </section>
        <section className="mc-card mc-wide" aria-labelledby="mc-first-steps">
          <h2 id="mc-first-steps">{result.stepsTitle}</h2>
          <Steps steps={result.steps} />
        </section>
      </div>
      <div className="mc-next">
        <p>{result.next}</p>
        <a className="pill-btn mc-submit" href={SITE.discord} target="_blank" rel="noopener noreferrer">
          Join the free Discord
        </a>
        <p className="mc-help" role="status">
          {confirmationSent
            ? 'Check your inbox for a link to confirm your email and get a copy of this result.'
            : 'We could not send the confirmation email, so keep this page open or take a screenshot. Your result is all here.'}
        </p>
        <button type="button" className="mc-quiet" onClick={(event) => onRestart(event.timeStamp)}>
          Take it again
        </button>
      </div>
    </div>
  );
}
