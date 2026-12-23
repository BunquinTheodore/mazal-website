'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import BusyLabel from './BusyLabel';
import type { JoinProblem } from './useJoin';

type Props = {
  sending: boolean;
  problem: JoinProblem | null;
  /** Id of the text that explains the problem. */
  problemId: string;
  onJoin: (email: string, company: string) => void;
  onEdit: () => void;
};

export default function WaitlistForm({ sending, problem, problemId, onJoin, onEdit }: Props) {
  const [email, setEmail] = useState('');
  const emailRef = useRef<HTMLInputElement>(null);
  const wrongAddress = Boolean(problem?.inField);

  // A wrong address puts the cursor back in the field. For anything else the focus stays
  // on the button, ready to be pressed again.
  useEffect(() => {
    if (problem?.inField) emailRef.current?.focus();
  }, [problem]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onJoin(email, String(new FormData(e.currentTarget).get('mz_trap') ?? ''));
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      <label htmlFor="email" className="sr-only">email address</label>
      <input
        ref={emailRef}
        id="email"
        className="field"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        enterKeyHint="send"
        placeholder="youremail@gmail.com"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          onEdit();
        }}
        readOnly={sending}
        aria-invalid={wrongAddress}
        aria-describedby={problem ? problemId : undefined}
        required
      />
      {/* aria-disabled keeps the focus on the button while the email is being saved. */}
      <button type="submit" className="btn" aria-disabled={sending}>
        <BusyLabel busy={sending} rest="tell me first" working="saving..." />
      </button>
      <input type="text" name="mz_trap" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
      <p className="sr-only" role="status">{sending ? 'saving...' : ''}</p>
    </form>
  );
}
