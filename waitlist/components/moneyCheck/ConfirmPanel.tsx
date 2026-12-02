'use client';

import { useRef, useState } from 'react';
import type { ConfirmOutcome } from '@/lib/moneyCheck/api';
import { SITE } from '@/lib/site';
import { submitConfirm } from './submitConfirm';

type Props = { email: string; token: string };

type Screen = { title: string; grad: string; sub: string };

const DONE: Record<ConfirmOutcome, Screen> = {
  sent: {
    title: 'Your copy is',
    grad: 'on its way.',
    sub: 'Check your inbox in a minute or two, and your spam folder if it is not there. The lessons for your first step are in our free Discord.',
  },
  already: {
    title: 'You already',
    grad: 'confirmed.',
    sub: 'Your copy was sent to your inbox. If you cannot find it, check your spam folder.',
  },
  unsubscribed: {
    title: 'This address is',
    grad: 'unsubscribed.',
    sub: 'We sent nothing, because you asked us not to email you.',
  },
};

/** The one button that confirms. It is a POST, never a plain link, so a mail scanner cannot confirm for someone. */
export default function ConfirmPanel({ email, token }: Props) {
  const [sending, setSending] = useState(false);
  const [outcome, setOutcome] = useState<ConfirmOutcome | null>(null);
  const [error, setError] = useState('');
  const inFlight = useRef(false);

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
      <div className="mc-step mc-narrow mc-centered">
        <h1 className="mc-title">
          {screen.title} <span className="grad">{screen.grad}</span>
        </h1>
        <p className="mc-sub" role="status">{screen.sub}</p>
        {outcome !== 'unsubscribed' && (
          <a className="pill-btn mc-submit" href={SITE.discord} target="_blank" rel="noopener noreferrer">
            Join the free Discord
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="mc-step mc-narrow mc-centered">
      <h1 className="mc-title">
        One tap and your copy is <span className="grad">on its way.</span>
      </h1>
      <p className="mc-sub">Confirm that this email address is yours and we will send your Money Check result.</p>
      <p className="mc-error" role="alert">{error}</p>
      {/* aria-disabled keeps keyboard focus on the button while the request runs. */}
      <button type="button" className="pill-btn mc-submit" aria-disabled={sending} onClick={onConfirm}>
        {sending ? 'One moment...' : 'Confirm and send my result'}
      </button>
    </div>
  );
}
