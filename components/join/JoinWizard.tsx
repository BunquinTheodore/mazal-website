'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { FieldError, Sent, useFieldErrors } from '@/components/FormParts';

type Step = 'details' | 'choice' | 'exclusive' | 'exclusive-success';
type From = 'next' | 'back';

const REASONS = [
  'Build a second income',
  'Understand the markets',
  'Learn a real skill',
  'Connect with a community',
  'Prepare for full-time trading',
  'Curiosity / just starting out',
];

const GOALS = [
  'Consistent side income',
  'Financial independence',
  'Master a skill I can teach others',
  'Build a trading career',
  'Grow a portfolio long-term',
  'Learn to manage risk properly',
];

const EXCLUSIVE_PERKS = [
  'Premium winning trade signals',
  'Access to elite traders',
  'Job opportunities & remote work referrals',
  'Premium training and 1-on-1 tips',
  'Priority Discord support channel',
  'Early access to new workshops and live sessions',
  'An exclusive Mazal Elite member badge',
];

const FREE_PERKS = [
  'Free beginner workshop and learning library',
  'Full community access on Discord',
  'Real community events',
  'No deposit needed to join the Discord',
];

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];
const DISCORD_URL = 'https://discord.com/invite/joinmazal';
const REFERRAL_CODE = 'JOINMAZAL';
const MIN_SEL = 1;
const MAX_SEL = 3;

/** One step. It comes in from the side the visitor is heading to and takes the focus along to its headline. */
function StepShell({ from, children }: { from?: From; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!from) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    ref.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  }, [from]);

  return (
    <div ref={ref} className="jstep" data-from={from}>
      {children}
    </div>
  );
}

function Chips({
  id,
  label,
  options,
  selected,
  onToggle,
  error,
}: {
  id: string;
  label: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  error?: string;
}) {
  const full = selected.length >= MAX_SEL;
  const [nudges, setNudges] = useState(0);

  return (
    <div className="field" role="group" aria-labelledby={`${id}-label`} aria-describedby={error ? `${id}-error` : undefined} data-invalid={error ? '' : undefined}>
      <p className="flabel" id={`${id}-label`}>
        {label} <span className="jchiphint">(pick 1&ndash;3)</span>
      </p>
      <div className="jchips">
        {options.map((opt) => {
          const isSel = selected.includes(opt);
          const blocked = full && !isSel;
          return (
            <button
              type="button"
              key={opt}
              className="jchip"
              aria-pressed={isSel}
              aria-disabled={blocked || undefined}
              onClick={() => (blocked ? setNudges((n) => n + 1) : onToggle(opt))}
            >
              {opt}
            </button>
          );
        })}
      </div>
      <p className={full ? 'jcount full' : 'jcount'} aria-live="polite">
        <span key={nudges} className={nudges ? 'nudge' : undefined}>{selected.length} of 3 selected</span>
      </p>
      <FieldError name={id} text={error} />
    </div>
  );
}

export default function JoinWizard() {
  const [step, setStep] = useState<Step>('details');
  const [from, setFrom] = useState<From>();
  const [fullName, setFullName] = useState('');
  const [reasons, setReasons] = useState<string[]>([]);
  const [goals, setGoals] = useState<string[]>([]);
  const [uid, setUid] = useState('');
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'error'>('idle');
  const [serverError, setServerError] = useState<string | null>(null);
  const { errors, form, report, clear, field } = useFieldErrors();
  const code = useRef<HTMLSpanElement | null>(null);

  const stepIndex = step === 'details' ? 0 : step === 'choice' ? 1 : 2;

  function go(next: Step, side: From) {
    report({});
    setServerError(null);
    setFrom(side);
    setStep(next);
  }

  function toggle(name: string, list: string[], set: (v: string[]) => void, value: string) {
    clear(name);
    set(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }

  function handleDetails(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!fullName.trim()) nextErrors.fullName = 'Please tell us your name.';
    if (reasons.length < MIN_SEL || reasons.length > MAX_SEL) {
      nextErrors.reasons = `Choose ${MIN_SEL} to ${MAX_SEL} reasons you want to learn trading.`;
    }
    if (goals.length < MIN_SEL || goals.length > MAX_SEL) {
      nextErrors.goals = `Choose ${MIN_SEL} to ${MAX_SEL} goals for what you want to achieve.`;
    }
    if (report(nextErrors)) return;
    go('choice', 'next');
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(REFERRAL_CODE);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // The browser keeps the clipboard to itself: mark the code, so it can be copied by hand.
      if (code.current) getSelection()?.selectAllChildren(code.current);
    }
  }

  async function handleExclusiveSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === 'submitting') return;
    setServerError(null);

    const formData = new FormData(e.currentTarget);
    formData.set('fullName', fullName);
    reasons.forEach((r) => formData.append('reasons', r));
    goals.forEach((g) => formData.append('goals', g));

    const nextErrors: Record<string, string> = {};
    const typed = uid.trim();
    const proof = formData.get('proof') as File | null;

    if (!typed) {
      nextErrors.bingxUid = 'BingX UID is required.';
    } else if (!/^[0-9]+$/.test(typed)) {
      nextErrors.bingxUid = 'BingX UID must contain numbers only.';
    }
    if (!proof || proof.size === 0) {
      nextErrors.proof = 'Proof of your $50 deposit is required.';
    } else {
      if (!ALLOWED_TYPES.includes(proof.type)) {
        nextErrors.proof = 'Only JPG or PNG images are accepted.';
      } else if (proof.size > MAX_FILE_BYTES) {
        nextErrors.proof = 'File must be 10MB or smaller.';
      }
    }

    if (report(nextErrors)) return;

    setStatus('submitting');
    try {
      const res = await fetch('/api/join-signup', { method: 'POST', body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Request failed');
      }
      setStatus('idle');
      go('exclusive-success', 'next');
    } catch {
      setServerError('Something went wrong sending that. Please try again.');
      setStatus('error');
    }
  }

  return (
    <div className={`jpanel${step === 'choice' ? ' jpanel-wide' : ''}`}>
      {step !== 'exclusive-success' && (
        <div className="jprogress" aria-hidden="true">
          <span className={stepIndex >= 0 ? 'jdone' : ''} />
          <span className={stepIndex >= 1 ? 'jdone' : ''} />
          <span className={stepIndex >= 2 ? 'jdone' : ''} />
        </div>
      )}

      {step === 'details' && (
        <StepShell from={from}>
          <div className="jhead">
            <p className="eyebrow">Join Mazal</p>
            <h1 tabIndex={-1}>Let&rsquo;s get to know you</h1>
            <p>Two quick questions, then choose the path that fits you.</p>
          </div>

          <form className="form" ref={form} onSubmit={handleDetails} noValidate>
            <div className="field">
              <label className="flabel" htmlFor="fullName">Full name</label>
              <input
                id="fullName"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => {
                  clear('fullName');
                  setFullName(e.target.value);
                }}
                placeholder="Your full name"
                {...field('fullName')}
              />
              <FieldError name="fullName" text={errors.fullName} />
            </div>

            <Chips
              id="reasons"
              label="Why do you want to learn trading?"
              options={REASONS}
              selected={reasons}
              onToggle={(v) => toggle('reasons', reasons, setReasons, v)}
              error={errors.reasons}
            />
            <Chips
              id="goals"
              label="What do you want to achieve in trading?"
              options={GOALS}
              selected={goals}
              onToggle={(v) => toggle('goals', goals, setGoals, v)}
              error={errors.goals}
            />

            <button type="submit" className="btn">
              Continue
            </button>
          </form>
        </StepShell>
      )}

      {step === 'choice' && (
        <StepShell from={from}>
          <button type="button" className="jback" onClick={() => go('details', 'back')}>
            ← Back
          </button>
          <div className="jhead">
            <h1 tabIndex={-1}>Choose your path</h1>
            <p>Join free, or unlock Mazal Exclusive.</p>
          </div>

          <div className="jcards">
            <div className="jcard">
              <h2>Stay Free</h2>
              <ul className="ticks">
                {FREE_PERKS.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              <a className="btn ghost" href={DISCORD_URL} target="_blank" rel="noopener">
                Join for Free
              </a>
            </div>

            <div className="jcard jpremium paper">
              <p className="jbadge">Mazal Exclusive</p>
              <h2>Go Exclusive</h2>
              <p>Unlock by depositing at least $50 USD on BingX using our referral code.</p>
              <div className="jcode">
                <span ref={code}>{REFERRAL_CODE}</span>
                <button type="button" onClick={handleCopy} aria-live="polite">{copied ? 'Copied!' : 'Copy code'}</button>
              </div>
              <ul className="ticks">
                {EXCLUSIVE_PERKS.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              <div className="jreassure">
                <p>
                  <strong>Your funds stay yours.</strong> The $50 deposit stays in your own BingX account. It&rsquo;s never sent to Mazal or GN Club.
                </p>
                <p>
                  The referral code simply lets us track your trading volume on the exchange, which is what determines your rewards and perks tier as an Exclusive member.
                </p>
                <p>
                  That same volume-based referral relationship is what funds free perks for Exclusive members: things like community food, coffee, and events.
                </p>
              </div>
              <button type="button" className="btn" onClick={() => go('exclusive', 'next')}>
                Continue
              </button>
            </div>
          </div>
        </StepShell>
      )}

      {step === 'exclusive' && (
        <StepShell from={from}>
          <button type="button" className="jback" onClick={() => go('choice', 'back')}>
            ← Back
          </button>
          <div className="jhead">
            <h1 tabIndex={-1}>Verify your deposit</h1>
            <p>Upload your proof and confirm your account to finish unlocking Mazal Exclusive.</p>
          </div>

          <form className="paper form" ref={form} onSubmit={handleExclusiveSubmit} onInput={(e) => clear((e.target as HTMLInputElement).name)} noValidate>
            <div className="jcallout">
              <span className="jcallout-icon" aria-hidden="true">i</span>
              <p>
                Confirm your <strong>$50 USD</strong> deposit on BingX under referral code <strong>{REFERRAL_CODE}</strong>.
              </p>
            </div>

            <div className="honeypot" aria-hidden="true">
              <label htmlFor="mz-trap">Leave this empty</label>
              <input type="text" id="mz-trap" name="mz_trap" tabIndex={-1} autoComplete="off" />
            </div>

            <div className="field">
              <label htmlFor="proof">Proof of $50 USD deposit <span className="req">*</span></label>
              <input type="file" id="proof" name="proof" accept="image/jpeg,image/png" required {...field('proof', 'proof-hint')} />
              <span className="hint" id="proof-hint">JPG or PNG, max 10MB. Screenshot of your BingX deposit confirmation under {REFERRAL_CODE}.</span>
              <FieldError name="proof" text={errors.proof} />
            </div>

            <div className="field">
              <label htmlFor="bingxUid">BingX UID <span className="req">*</span></label>
              <span className="hint" id="uid-hint">Your BingX account&rsquo;s unique ID number, found in your BingX profile / account settings.</span>
              <input
                type="text"
                id="bingxUid"
                name="bingxUid"
                required
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                placeholder="Numbers only"
                value={uid}
                onChange={(e) => setUid(e.target.value)}
                {...field('bingxUid', 'uid-hint')}
              />
              <FieldError name="bingxUid" text={errors.bingxUid} />
            </div>

            <button type="submit" className="btn" aria-busy={status === 'submitting'}>
              {status === 'submitting' ? 'Submitting…' : 'Submit for review'}
            </button>

            {status === 'error' && serverError && <p className="err" role="alert">{serverError}</p>}

            <p className="jsubmitnote">Your submission will be reviewed by our team. Expect a response within 1&ndash;3 business days.</p>

            <div className="jreassure">
              <p><strong>Your funds stay yours.</strong> The $50 deposit stays in your own BingX account. It&rsquo;s never sent to Mazal or GN Club.</p>
              <ul>
                <li>The referral code simply lets us track your trading volume on the exchange, which is what determines your rewards and perks tier as an Exclusive member.</li>
                <li>That same volume-based referral relationship is what funds free perks for Exclusive members: things like community food, coffee, and events.</li>
              </ul>
            </div>
          </form>
        </StepShell>
      )}

      {step === 'exclusive-success' && (
        <div className="paper">
          <Sent title="You&rsquo;re in review">
            <p>
              Thanks, {fullName || 'trader'}. Our team will verify your deposit and reach out with your Mazal
              Exclusive access soon. In the meantime, join the community so you don&rsquo;t miss anything.
            </p>
            <a className="btn" href={DISCORD_URL} target="_blank" rel="noopener">Join our Discord</a>
          </Sent>
        </div>
      )}
    </div>
  );
}
