'use client';

import { useRef, useState, type FormEvent } from 'react';
import { FieldError, Sent, useFieldErrors } from '@/components/FormParts';

type Status = 'idle' | 'submitting' | 'success' | 'error';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];

export default function SignupForm({ workshopType }: { workshopType: 'beginner' | 'live' | 'jumpstart' }) {
  const [status, setStatus] = useState<Status>('idle');
  const [serverError, setServerError] = useState<string | null>(null);
  const { errors, form: formRef, report, clear, field } = useFieldErrors();
  const panel = useRef<HTMLDivElement | null>(null);
  const [height, setHeight] = useState(0);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === 'submitting') return;
    setServerError(null);

    const form = e.currentTarget;
    const formData = new FormData(form);

    // client-side validation
    const nextErrors: Record<string, string> = {};
    const name = String(formData.get('fullName') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const uid = String(formData.get('bingxUid') || '').trim();
    const message = String(formData.get('message') || '').trim();
    const proof = formData.get('proof') as File | null;

    if (!name) nextErrors.fullName = 'Full name is required.';
    if (!/^\S+@\S+\.\S+$/.test(email)) nextErrors.email = 'Add an email so we can send your slot details.';
    // The workshop is free. The deposit proof and BingX UID only matter for desk access,
    // so both are optional, but a proof needs a UID so the team can match it to the account.
    const hasProof = !!proof && proof.size > 0;
    if (uid && !/^[0-9]+$/.test(uid)) {
      nextErrors.bingxUid = 'BingX UID must contain numbers only.';
    } else if (hasProof && !uid) {
      nextErrors.bingxUid = 'Add your BingX UID so we can match your deposit.';
    }
    if (!message) nextErrors.message = 'Tell us why you want to learn trading.';
    if (hasProof && proof) {
      if (!ALLOWED_TYPES.includes(proof.type)) {
        nextErrors.proof = 'Only JPG or PNG images are accepted.';
      } else if (proof.size > MAX_FILE_BYTES) {
        nextErrors.proof = 'File must be 10MB or smaller.';
      }
    }

    if (report(nextErrors)) return;
    setStatus('submitting');

    try {
      const res = await fetch('/api/workshop-signup', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      // The server's check is stricter than ours, so show its message on the field.
      if (data.errors && report(data.errors)) {
        setStatus('idle');
        return;
      }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Request failed');
      }
      // The card keeps its size, so the page under it does not jump.
      setHeight(panel.current?.offsetHeight ?? 0);
      setStatus('success');
    } catch (err) {
      setServerError('Something went wrong sending that. Please try again.');
      setStatus('error');
    }
  }

  if (status === 'success') {
    return (
      <div className="paper" style={{ display: 'grid', minHeight: height }}>
        <Sent title="You&rsquo;re on the List">
          <p>
            Thanks for signing up. Our team will review your submission and reach out with your workshop slot
            details soon. In the meantime, join the community so you don&rsquo;t miss anything.
          </p>
          <a className="btn" href="https://discord.com/invite/joinmazal" target="_blank" rel="noopener">Join our Discord</a>
        </Sent>
      </div>
    );
  }

  return (
    <div className="paper form" ref={panel}>
      <form ref={formRef} onSubmit={handleSubmit} onInput={(e) => clear((e.target as HTMLInputElement).name)} noValidate>
        <input type="hidden" name="workshopType" value={workshopType} />

        {/* honeypot: hidden from real users, bots that fill every field trip this and get silently rejected server-side */}
        <div className="honeypot" aria-hidden="true">
          <label htmlFor="mz-trap">Leave this empty</label>
          <input type="text" id="mz-trap" name="mz_trap" tabIndex={-1} autoComplete="off" />
        </div>

        <div className="field">
          <label htmlFor="fullName">Full name <span className="req">*</span></label>
          <input type="text" id="fullName" name="fullName" required autoComplete="name" placeholder="Your full name" {...field('fullName')} />
          <FieldError name="fullName" text={errors.fullName} />
        </div>

        <div className="field">
          <label htmlFor="email">Email <span className="req">*</span></label>
          <input type="email" id="email" name="email" required autoComplete="email" placeholder="you@example.com" {...field('email')} />
          <FieldError name="email" text={errors.email} />
        </div>

        <div className="field">
          <label htmlFor="proof">Proof of $50 USD deposit (optional)</label>
          <input type="file" id="proof" name="proof" accept="image/jpeg,image/png" {...field('proof', 'proof-hint')} />
          <span className="hint" id="proof-hint">Only needed for desk access. The workshop is free. JPG or PNG, max 10MB. Screenshot of your BingX deposit confirmation.</span>
          <FieldError name="proof" text={errors.proof} />
        </div>

        <div className="field">
          <label htmlFor="bingxUid">BingX UID (optional)</label>
          <input
            type="text"
            id="bingxUid"
            name="bingxUid"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            placeholder="Numbers only"
            {...field('bingxUid')}
          />
          <FieldError name="bingxUid" text={errors.bingxUid} />
        </div>

        <div className="field">
          <label htmlFor="message">Why do you want to learn trading? <span className="req">*</span></label>
          <textarea id="message" name="message" required rows={4} placeholder="Tell us a bit about yourself" {...field('message')} />
          <FieldError name="message" text={errors.message} />
        </div>

        <button type="submit" className="btn" aria-busy={status === 'submitting'}>
          {status === 'submitting' ? 'Submitting…' : 'Reserve my spot'}
        </button>

        {status === 'error' && serverError && <p className="err" role="alert">{serverError}</p>}
      </form>
    </div>
  );
}
