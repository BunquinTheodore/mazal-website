'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { SITE } from '@/lib/site';
import Gift, { type GiftState } from './Gift';
import Problem from './Problem';
import { useJoin, type JoinStatus } from './useJoin';
import WaitlistForm from './WaitlistForm';

const PROBLEM_ID = 'form-error';

const GIFT: Record<JoinStatus, GiftState> = { idle: 'shut', sending: 'ajar', leaving: 'open', done: 'open' };

/**
 * The first screen. The gift answers the form: it comes ajar while the email is being saved,
 * shuts again when that fails, and opens once you are on the list. The words change in place,
 * so nothing on the page jumps.
 */
export default function Waitlist() {
  const { status, problem, join, clearProblem } = useJoin();
  const [started, setStarted] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const joined = status === 'done';

  // The form is gone once you have joined, so the focus moves to the news instead of getting lost.
  useEffect(() => {
    if (!joined) return;
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [joined]);

  return (
    <section className="hero" data-status={status} onFocus={() => setStarted(true)}>
      {joined ? (
        <Fragment key="joined">
          <h1 className="headline" ref={headingRef} tabIndex={-1} aria-describedby="joined-note">
            you&rsquo;re on the list.
          </h1>
          <div className="say slot">
            <p className="sub" id="joined-note">
              check your inbox for our welcome email. if you signed up before, we already have you.
            </p>
          </div>
        </Fragment>
      ) : (
        <Fragment key="early">
          <h1 className="headline">you&rsquo;re early.</h1>
          <div className="say slot" data-problem={Boolean(problem)}>
            <p className="sub">something is opening at mazal. leave your email and you hear about it first.</p>
            <Problem id={PROBLEM_ID} className="say-problem" message={problem?.message} />
          </div>
        </Fragment>
      )}
      <p className="caption">waitlist members get a surprise.</p>
      {joined ? (
        <a className="btn act" href={SITE.discord} target="_blank" rel="noopener noreferrer">
          join the discord
        </a>
      ) : (
        <WaitlistForm
          sending={status !== 'idle'}
          problem={problem}
          problemId={PROBLEM_ID}
          onJoin={join}
          onEdit={clearProblem}
        />
      )}
      <Gift state={GIFT[status]} filled={started} />
    </section>
  );
}
