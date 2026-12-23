'use client';

import { useLayoutEffect, useRef } from 'react';
import { nextSteps, type NextStep } from '@/lib/nextSteps';
import { LINKS, externalProps } from '@/lib/site';
import styles from './RegisterForm.module.css';

/** Lets a long address wrap before the @ instead of in the middle of a word. */
function breakAtSign(email: string) {
  const at = email.lastIndexOf('@');
  return at > 0 ? <>{email.slice(0, at)}<wbr />{email.slice(at)}</> : email;
}

function StepBody({ step }: { step: NextStep }) {
  return (
    <div className={styles.stepBody}>
      <p className={styles.stepTitle}>{step.title}</p>
      {step.note && <p className={styles.stepNote}>{step.note}</p>}
      {step.email && <p className={styles.stepEmail}>{breakAtSign(step.email)}</p>}
      {step.action && (
        <a href={step.action.href} {...externalProps(step.action.href)} className={`btn btn-${step.action.variant} shine`}>
          {step.action.label}
        </a>
      )}
    </div>
  );
}

export default function StepTwo({ email }: { email: string }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const view = nextSteps(email, LINKS);
  // The form is gone, so the focus moves to the news. On a phone the button was far below the top of the card:
  // go there before the next paint, or an empty card glides by first.
  useLayoutEffect(() => {
    const heading = headingRef.current;
    heading?.focus({ preventScroll: true });
    const card = heading?.closest('section');
    if (card && card.getBoundingClientRect().top < 0) card.scrollIntoView({ behavior: 'instant' });
  }, []);

  return (
    <div className={styles.done}>
      <h2 ref={headingRef} tabIndex={-1} className={styles.doneTitle}>{view.heading}</h2>
      <ol className={styles.steps}>
        {view.steps.map((step, index) => (
          <li key={step.id} className={styles.step}>
            <span className={styles.num} aria-hidden="true">{index + 1}</span>
            <StepBody step={step} />
          </li>
        ))}
      </ol>
    </div>
  );
}
