'use client';

import { useRef, useState, type FormEvent, type RefObject } from 'react';
import type { CheckRequest } from '@/lib/moneyCheck/api';
import type { MoneyResult } from '@/lib/moneyCheck/score';
import { MAX_NAME_LENGTH } from '@/lib/moneyCheck/validation';
import BusyLabel from '../BusyLabel';
import Problem from '../Problem';
import { checkRequest, MISSING_ANSWERS_ERROR } from './checks';
import type { Fields } from './flow';
import { submitCheck } from './submitCheck';
import TextField from './TextField';

type Props = {
  fields: Fields;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onEdit: (field: keyof Fields, value: string) => void;
  onBack: (at: number) => void;
  /** Null when something needed for the result is missing. */
  makeRequest: (company: string) => CheckRequest | null;
  onSuccess: (result: MoneyResult, confirmationSent: boolean) => void;
};

/** `field` is unset when the problem is not one particular input, such as no connection. */
type GateProblem = { error: string; field?: 'firstName' | 'email' };

const MAX_EMAIL_LENGTH = 254;

function useGateSubmit({ makeRequest, onSuccess }: Pick<Props, 'makeRequest' | 'onSuccess'>) {
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<GateProblem | null>(null);
  const inFlight = useRef(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const company = String(new FormData(event.currentTarget).get('mz_trap') ?? '');
    const request = makeRequest(company);
    if (!request) {
      setProblem({ error: MISSING_ANSWERS_ERROR });
      return;
    }
    const checked = checkRequest(request);
    if (!checked.ok) {
      setProblem(checked);
      (checked.field === 'firstName' ? nameRef : emailRef).current?.focus();
      return;
    }
    inFlight.current = true;
    setSending(true);
    setProblem(null);
    const response = await submitCheck(request);
    inFlight.current = false;
    setSending(false);
    if (response.ok) onSuccess(response.result, response.confirmationSent);
    else setProblem({ error: response.error });
  }

  return { sending, problem, clearProblem: () => setProblem(null), onSubmit, nameRef, emailRef };
}

export default function GateStep({ fields, headingRef, onEdit, onBack, makeRequest, onSuccess }: Props) {
  const { sending, problem, clearProblem, onSubmit, nameRef, emailRef } = useGateSubmit({ makeRequest, onSuccess });

  function edit(field: keyof Fields, value: string) {
    clearProblem();
    onEdit(field, value);
  }

  return (
    <div className="mc-step mc-gate">
      <h1 className="mc-title" ref={headingRef} tabIndex={-1}>
        Your result is ready.
      </h1>
      <p className="mc-sub">Where should we send it?</p>
      <form className="mc-form" onSubmit={onSubmit} noValidate>
        <TextField
          ref={nameRef}
          id="mc-name"
          label="First name"
          type="text"
          autoComplete="given-name"
          autoCapitalize="words"
          enterKeyHint="next"
          maxLength={MAX_NAME_LENGTH}
          required
          readOnly={sending}
          value={fields.firstName}
          onValue={(value) => edit('firstName', value)}
          invalid={problem?.field === 'firstName'}
          errorId="mc-name-error"
          error={problem?.field === 'firstName' ? problem.error : null}
        />
        <TextField
          ref={emailRef}
          id="mc-email"
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          enterKeyHint="send"
          maxLength={MAX_EMAIL_LENGTH}
          required
          readOnly={sending}
          value={fields.email}
          onValue={(value) => edit('email', value)}
          invalid={problem?.field === 'email'}
          errorId="mc-email-error"
          error={problem?.field === 'email' ? problem.error : null}
        />
        <input type="text" name="mz_trap" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
        <Problem id="mc-gate-error" message={problem && !problem.field ? problem.error : null} />
        {/* aria-disabled keeps keyboard focus on the button while the request runs. */}
        <button type="submit" className="btn mc-submit" aria-disabled={sending}>
          <BusyLabel busy={sending} rest="Show my result" working="One moment..." />
        </button>
        <p className="mc-help">Your result shows right away. Confirm your email to get a copy and new free lessons. Unsubscribe anytime.</p>
        <p className="sr-only" role="status">
          {sending ? 'Getting your result.' : ''}
        </p>
      </form>
      <button type="button" className="mc-quiet mc-aside" disabled={sending} onClick={(event) => onBack(event.timeStamp)}>
        Back
      </button>
    </div>
  );
}
