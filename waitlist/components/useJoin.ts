'use client';

import { useState } from 'react';

/** `leaving` is the short moment between a good answer and the new words, while the form steps back. */
export type JoinStatus = 'idle' | 'sending' | 'leaving' | 'done';

/** `inField` is true when the address itself is wrong, false for anything a second press can fix. */
export type JoinProblem = { message: string; inField: boolean };

/** Keep in step with [data-status='leaving'] in globals.css. */
const LEAVE_MS = 180;

/** Sends one sign-up and keeps track of how it went. */
export function useJoin() {
  const [status, setStatus] = useState<JoinStatus>('idle');
  const [problem, setProblem] = useState<JoinProblem | null>(null);

  function fail(message: string, inField = false) {
    setStatus('idle');
    setProblem({ message, inField });
  }

  async function join(email: string, company: string) {
    if (status !== 'idle') return;
    setStatus('sending');
    setProblem(null);
    try {
      const res = await fetch('/api/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, company }),
      });
      const data: { ok?: boolean; error?: string } = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setStatus('leaving');
        window.setTimeout(() => setStatus('done'), LEAVE_MS);
        return;
      }
      fail(data.error || 'Something went wrong. Please try again.', res.status === 400);
    } catch {
      fail('No connection. Check your internet and try again.');
    }
  }

  return { status, problem, join, clearProblem: () => setProblem(null) };
}
