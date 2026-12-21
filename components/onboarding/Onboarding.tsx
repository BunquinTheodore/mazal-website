'use client';

import { useEffect, useRef, type FormEvent, type MouseEvent } from 'react';
import Image from 'next/image';
import { checkHref } from '@/components/funnel/links';
import { BOOT_SCRIPT, NAME_MAX, QUESTIONS, cleanName, type Answers } from '@/lib/onboarding';
import { SUMMARY_STEP, useOnboarding } from './useOnboarding';
import styles from './Onboarding.module.css';

const answerFor = (answers: Answers, i: number) => {
  const q = QUESTIONS[i];
  return q.choices.find((c) => c.id === answers[q.id])?.short;
};

/** The seat card that fills in as the visitor answers. */
function Card({ name, answers, done }: { name: string; answers: Answers; done: boolean }) {
  return (
    <div className={`${styles.card} ${done ? styles.cardDone : ''}`} aria-hidden={!done}>
      <p className={styles.cardKicker}>Your MAZAL card</p>
      <p className={styles.cardName}>{cleanName(name) || 'Member'}</p>
      <dl className={styles.rows}>
        {QUESTIONS.map((q, i) => {
          const value = answerFor(answers, i);
          return (
            <div key={q.id} className={`${styles.row} ${value ? styles.filled : ''}`}>
              <dt>{q.field}</dt>
              <dd key={value ?? 'empty'}>{value ?? ''}</dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

/** Makes the page behind the welcome screen unreachable while it is open. */
function useInertBackground(root: React.RefObject<HTMLDivElement | null>, active: boolean) {
  useEffect(() => {
    const el = root.current;
    if (!active || !el?.parentElement) return;
    const others = Array.from(el.parentElement.children).filter(
      (n): n is HTMLElement => n instanceof HTMLElement && n !== el && n.tagName !== 'SCRIPT' && !n.inert,
    );
    others.forEach((n) => { n.inert = true; });
    return () => others.forEach((n) => { n.inert = false; });
  }, [root, active]);
}

export default function Onboarding() {
  const { phase, step, name, answers, setName, pick, go, save, finish } = useOnboarding();
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useInertBackground(root, phase === 'open');

  // Move focus to each new step's heading so keyboard and screen reader users follow along.
  useEffect(() => {
    // Never pull focus out of the name field, which would close the phone keyboard mid word.
    if (phase === 'open' && document.activeElement?.id !== 'onb-name') heading.current?.focus({ preventScroll: true });
  }, [phase, step]);

  useEffect(() => {
    if (phase !== 'open') return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.isComposing && !e.defaultPrevented) finish(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, finish]);

  if (phase === 'closed') return null;

  const question = step > 0 && step < SUMMARY_STEP ? QUESTIONS[step - 1] : null;
  const done = step === SUMMARY_STEP;
  const first = cleanName(name);
  const start = (e: FormEvent) => { e.preventDefault(); go(1); };
  // The Money Check is a full page load, so keep the screen up until the browser leaves. Coming back lifts it.
  const toCheck = (e: MouseEvent) => {
    save();
    // Opened in a new tab: this one stays where it is.
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    window.addEventListener('pageshow', (event) => { if (event.persisted) finish(); }, { once: true });
  };

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      <div ref={root} className={`${styles.root} onb-root ${phase === 'leaving' ? styles.leaving : ''}`} role="dialog" aria-modal="true" aria-label="Welcome to MAZAL">
        <aside className={`${styles.side} ${done ? styles.sideDone : ''}`}>
          <div className={styles.brand}>
            <Image src="/assets/images/asset-006.png" alt="" width={130} height={120} priority />
            MAZAL
          </div>
          <Card name={name} answers={answers} done={done} />
          <p className={styles.privacy}>Your answers stay on this device.</p>
        </aside>

        <div className={styles.stage}>
          <div className={styles.top}>
            <button type="button" className={styles.text} onClick={finish}>Skip</button>
          </div>

          <div className={styles.step} key={step}>
            {step === 0 && (
              <form onSubmit={start} className={`${styles.body} ${styles.intro}`}>
                <h2 ref={heading} tabIndex={-1} className={styles.title}>Welcome. <span className="g">What should we call you?</span></h2>
                <p className={styles.lead}>Three quick taps, then the site is yours.</p>
                <label htmlFor="onb-name" className={styles.srOnly}>Your first name</label>
                <input id="onb-name" className={styles.input} value={name} onChange={(e) => setName(e.target.value)} placeholder="First name (optional)" autoComplete="given-name" maxLength={NAME_MAX} enterKeyHint="go" />
                <button type="submit" disabled={phase !== 'open' && phase !== 'leaving'} className={`${styles.cta} btn`}>Start</button>
              </form>
            )}

            {question && (
              <div className={styles.body}>
                <h2 ref={heading} tabIndex={-1} className={styles.title}>{question.title}</h2>
                <div className={styles.choices} role="group" aria-label={question.title}>
                  {question.choices.map((c) => (
                    <button key={c.id} type="button" className={styles.choice} aria-pressed={answers[question.id] === c.id} onClick={() => pick(question, c.id)}>
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {done && (
              <div className={styles.body}>
                <h2 ref={heading} tabIndex={-1} className={styles.title}>You are set{first ? <>, <span className="g">{first}</span></> : null}.</h2>
                <p className={styles.lead}>Your next step is the free Money Check. Fifteen questions, about three minutes, and you get your own numbers and one first step.</p>
                <div className={styles.actions}>
                  <a className="btn" href={checkHref('onboarding')} onClick={toCheck} onAuxClick={save}>Take the Money Check</a>
                  <button type="button" className="btn ghost" onClick={finish}>Enter the site</button>
                </div>
              </div>
            )}
          </div>

          <div className={styles.foot}>
            {step > 0 && <button type="button" className={styles.text} onClick={() => go(step - 1)}>Back</button>}
            {question && (
              <div className={styles.progress} role="progressbar" aria-label="Question" aria-valuemin={1} aria-valuemax={QUESTIONS.length} aria-valuenow={step}>
                {QUESTIONS.map((q, i) => <span key={q.id} className={i < step ? styles.on : undefined} />)}
              </div>
            )}
            {question && <span className={styles.count}>{step} of {QUESTIONS.length}</span>}
          </div>
        </div>
      </div>
    </>
  );
}
