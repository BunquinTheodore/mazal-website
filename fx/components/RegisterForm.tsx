'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { EXPERIENCE_LEVELS, HEARD_FROM } from '@/lib/content';
import { validateRegistration, type Registration } from '@/lib/validation';
import { DONE_EVENT, STORAGE_KEY, parseRecord, type OnboardingRecord } from '@/lib/onboarding';
import StepTwo from './StepTwo';
import styles from './RegisterForm.module.css';

type Values = Record<keyof Registration | 'company', string>;
type Errors = Partial<Record<keyof Registration, string>>;
type ApiResponse = { ok: boolean; error?: string; errors?: Errors };

const EMPTY: Values = { fullName: '', email: '', mobile: '', experience: '', heardFrom: '', company: '' };
const FALLBACK_ERROR = 'Something went wrong. Please try again in a moment.';

const errId = (name: string) => `reg-${name}-error`;

function messageFor(status: number, body: ApiResponse | null): string {
  if (status === 429) return body?.error ?? 'Too many attempts. Please wait a few minutes and try again.';
  return body?.error ?? FALLBACK_ERROR;
}

async function submitRegistration(values: Values): Promise<{ ok: true } | { ok: false; error: string; errors?: Errors }> {
  try {
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    const body = (await res.json().catch(() => null)) as ApiResponse | null;
    if (res.ok && body?.ok) return { ok: true };
    return { ok: false, error: messageFor(res.status, body), errors: body?.errors };
  } catch {
    return { ok: false, error: 'Network error. Check your connection and try again.' };
  }
}

function Field(props: { name: keyof Registration; label: string; error?: string; optional?: boolean; children: ReactNode }) {
  return (
    <div className={styles.field}>
      <label htmlFor={`reg-${props.name}`} className={styles.label}>
        {props.label} {props.optional && <span className={styles.optional}>(optional)</span>}
      </label>
      {props.children}
      {/* Always there, so a problem does not push the rest of the form down. */}
      <p id={errId(props.name)} className={styles.error}>{props.error}</p>
    </div>
  );
}

const a11y = (name: keyof Registration, errors: Errors) => ({
  id: `reg-${name}`,
  name,
  'aria-invalid': Boolean(errors[name]),
  'aria-describedby': errors[name] ? errId(name) : undefined,
});

/** Puts the cursor in the first field that needs another look. */
function focusFirst(errors: Errors) {
  const first = Object.keys(errors)[0];
  if (first) document.getElementById(first === 'experience' ? 'reg-experience-new' : `reg-${first}`)?.focus();
}

export default function RegisterForm() {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // The address that was submitted. Set only once the server has accepted the seat.
  const [savedEmail, setSavedEmail] = useState<string | null>(null);
  const step = savedEmail === null ? 1 : 2;
  const progress = submitting ? 'saving' : step === 1 ? 'first' : 'done';

  // True once the visitor picks a level in the form itself.
  const pickedHere = useRef(false);

  // Carries the level picked on the welcome screen into the form, without overriding a choice made here.
  useEffect(() => {
    const prefill = (record: OnboardingRecord | null) => {
      const level = record?.answers.level;
      if (level && !pickedHere.current) setValues((prev) => ({ ...prev, experience: level }));
    };
    try {
      prefill(parseRecord(window.localStorage.getItem(STORAGE_KEY)));
    } catch {
      // Storage can be refused. The form simply starts empty.
    }
    const onDone = (e: Event) => prefill((e as CustomEvent<OnboardingRecord>).detail);
    window.addEventListener(DONE_EVENT, onDone);
    return () => window.removeEventListener(DONE_EVENT, onDone);
  }, []);

  const set = (name: keyof Values) => (e: { target: { value: string } }) => {
    const value = e.target.value;
    if (name === 'experience') pickedHere.current = true;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (name !== 'company' && errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setServerError(null);
    const check = validateRegistration(values);
    if (!check.ok) {
      setErrors(check.errors);
      focusFirst(check.errors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    const result = await submitRegistration(values);
    setSubmitting(false);
    if (result.ok) return setSavedEmail(values.email.trim());
    setErrors(result.errors ?? {});
    setServerError(result.error);
    focusFirst(result.errors ?? {});
  };

  return (
    <section className={styles.card} aria-labelledby={step === 1 ? 'reg-title' : undefined} aria-label={step === 2 ? 'Registration complete' : undefined}>
      <div className={styles.head}>
        {step === 1 ? <h2 id="reg-title" className={styles.title}>Save your free seat</h2> : <span className={styles.title}>Seat saved</span>}
        <span className={styles.stepCount}>Step {step} of 2</span>
      </div>
      <div className={styles.progress} role="progressbar" aria-label="Registration progress" aria-valuemin={1} aria-valuemax={2} aria-valuenow={step}>
        <span className={styles.bar} data-state={progress} />
      </div>

      {savedEmail !== null ? (
        <StepTwo email={savedEmail} />
      ) : (
        <form className={styles.form} onSubmit={onSubmit} noValidate>
          <div className={styles.row}>
            <Field name="fullName" label="Full name" error={errors.fullName}>
              <input {...a11y('fullName', errors)} className={styles.input} autoComplete="name" value={values.fullName} onChange={set('fullName')} maxLength={80} required />
            </Field>
            <Field name="email" label="Email" error={errors.email}>
              <input {...a11y('email', errors)} type="email" className={styles.input} autoComplete="email" inputMode="email" value={values.email} onChange={set('email')} maxLength={120} required />
            </Field>
          </div>
          <div className={styles.row}>
            <Field name="mobile" label="Mobile number (PH)" error={errors.mobile}>
              <input {...a11y('mobile', errors)} type="tel" className={styles.input} autoComplete="tel" inputMode="tel" placeholder="0917 123 4567" value={values.mobile} onChange={set('mobile')} maxLength={20} required />
            </Field>
            <Field name="heardFrom" label="Where did you hear about us?" error={errors.heardFrom} optional>
              <span className={styles.select}>
                <select {...a11y('heardFrom', errors)} className={styles.input} value={values.heardFrom} onChange={set('heardFrom')}>
                  <option value="">Choose one</option>
                  {HEARD_FROM.map((h) => <option key={h} value={h}>{h}</option>)}
                </select>
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 6 8 10.5 12.5 6" /></svg>
              </span>
            </Field>
          </div>

          <fieldset className={styles.fieldset}>
            <legend className={styles.label}>Your trading experience</legend>
            <div className={styles.pills}>
              {EXPERIENCE_LEVELS.map((lvl) => (
                <label key={lvl.value} className={styles.pill}>
                  <input id={`reg-experience-${lvl.value}`} type="radio" name="experience" value={lvl.value} checked={values.experience === lvl.value} onChange={set('experience')} className={styles.radio} aria-invalid={Boolean(errors.experience)} aria-describedby={errors.experience ? errId('experience') : undefined} />
                  <span>{lvl.label}</span>
                </label>
              ))}
            </div>
            <p id={errId('experience')} className={styles.error}>{errors.experience}</p>
          </fieldset>

          <div className={styles.honeypot} aria-hidden="true">
            <label htmlFor="reg-trap">Leave this empty</label>
            <input id="reg-trap" name="mz_trap" type="text" tabIndex={-1} autoComplete="off" value={values.company} onChange={set('company')} />
          </div>

          {/* aria-disabled keeps the focus on the button while the seat is being saved. */}
          <button type="submit" className="btn btn-primary btn-block shine" aria-disabled={submitting} aria-busy={submitting}>
            {submitting && <span className={styles.busy} aria-hidden="true"><i /><i /><i /></span>}
            {submitting ? 'Saving your seat...' : 'Save my free seat'}
          </button>
          <p className="sr-only" role="status">{submitting ? 'Saving your seat...' : ''}</p>
          {/* Under the button, so the button does not move away from the finger that pressed it. */}
          {serverError && <p className={styles.serverError} role="alert">{serverError}</p>}
          <p className={styles.fine}>Free. No deposit to join Day 1.</p>
        </form>
      )}
    </section>
  );
}
