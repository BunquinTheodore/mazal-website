'use client';

import { useEffect, useRef, useState } from 'react';
import type { ConfirmOutcome } from '@/lib/moneyCheck/api';
import { SITE } from '@/lib/site';
import BusyLabel from '../BusyLabel';
import Problem from '../Problem';
import { submitConfirm } from './submitConfirm';

type Props = { email: string; token: string };

type Screen = { title: string; sub: string };

const DONE: Record<ConfirmOutcome, Screen> = {
  sent: {
    title: 'Your copy is on its way.',
    sub: 'Check your inbox in a minute or two, and your spam folder if it is not there. The lessons for your first step are in our free Discord.',
  },
  already: {
    title: 'You already confirmed.',
    sub: 'Your copy was sent to your inbox. If you cannot find it, check your spam folder.',
  },
  unsubscribed: {
    title: 'This address is unsubscribed.',
    sub: 'We sent nothing, because you asked us not to email you.',
  },
};

/** The one button that confirms. It is a POST, never a plain link, so a mail scanner cannot confirm for someone. */
export default function ConfirmPanel({ email, token }: Props) {
  const [sending, setSending] = useState(false);
  const [outcome, setOutcome] = useState<ConfirmOutcome | null>(null);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const doneRef = useRef<HTMLHeadingElement>(null);

  // The button is gone once this is confirmed, so the focus moves to the outcome.
  useEffect(() => {
    if (outcome) doneRef.current?.focus({ preventScroll: true });
  }, [outcome]);

  async function onConfirm() {
    if (inFlight.current) return;
    inFlight.current = true;
    setSending(true);
    setError('');
    const response = await submitConfirm({ email, token });
    inFlight.current = false;
    setSending(false);
    if (response.ok) setOutcome(response.outcome);
    else setError(response.error);
  }

  if (outcome) {
    const screen = DONE[outcome];
    return (
      <div className="mc" data-dir="on">
        <div className="mc-step" key={outcome}>
          <h1 className="mc-title" ref={doneRef} tabIndex={-1}>
            {screen.title}
          </h1>
          <p className="mc-sub" role="status">{screen.sub}</p>
          {outcome !== 'unsubscribed' && (
            <a className="btn mc-submit" href={SITE.discord} target="_blank" rel="noopener noreferrer">
              Join the free Discord
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mc">
      <div className="mc-step" key="ask">
        <h1 className="mc-title">One tap and your copy is on its way.</h1>
        <div className="slot" data-problem={Boolean(error)}>
          <p className="mc-sub">Confirm that this email address is yours and we will send your Money Check result.</p>
          <Problem id="mc-confirm-error" message={error} />
        </div>
        {/* aria-disabled keeps keyboard focus on the button while the request runs. */}
        <button type="button" className="btn mc-submit" aria-disabled={sending} onClick={onConfirm}>
          <BusyLabel busy={sending} rest="Confirm and send my result" working="One moment..." />
        </button>
        <p className="sr-only" role="status">{sending ? 'One moment...' : ''}</p>
      </div>
    </div>
  );
}
