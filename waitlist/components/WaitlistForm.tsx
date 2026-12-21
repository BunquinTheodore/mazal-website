'use client';

import { useState, type FormEvent } from 'react';
import { SITE } from '@/lib/site';

type Status = 'idle' | 'sending' | 'done' | 'error';

export default function WaitlistForm() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === 'sending') return;
    const company = String(new FormData(e.currentTarget).get('mz_trap') ?? '');
    setStatus('sending');
    setMessage('');
    try {
      const res = await fetch('/api/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, company }),
      });
      const data: { ok?: boolean; error?: string } = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setStatus('done');
        return;
      }
      setStatus('error');
      setMessage(data.error || 'Something went wrong. Please try again.');
    } catch {
      setStatus('error');
      setMessage('No connection. Check your internet and try again.');
    }
  }

  if (status === 'done') {
    return (
      <div className="success" role="status">
        <p className="success-title">you&apos;re on the list.</p>
        <p className="success-sub">check your inbox for our welcome email. if you signed up before, we already have you.</p>
        <a className="pill-btn" href={SITE.discord} target="_blank" rel="noopener noreferrer">
          join the discord
        </a>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      <label htmlFor="email" className="sr-only">email address</label>
      <div className="row">
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="youremail@gmail.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={status === 'error'}
          aria-describedby={status === 'error' ? 'form-error' : undefined}
          required
        />
        <button type="submit" className="pill-btn" disabled={status === 'sending'}>
          {status === 'sending' ? 'saving...' : 'tell me first'}
        </button>
      </div>
      <input type="text" name="mz_trap" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
      <p id="form-error" className="error" role="alert">{status === 'error' ? message : ''}</p>
    </form>
  );
}
