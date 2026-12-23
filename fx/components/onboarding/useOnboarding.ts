'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  DONE_EVENT, QUESTIONS, STORAGE_KEY, cleanName, parseRecord, shouldShow,
  type Answers, type Question,
} from '@/lib/onboarding';

/** Steps: 0 is the name screen, 1 to 3 are the questions, 4 is the summary. */
export const SUMMARY_STEP = QUESTIONS.length + 1;
/** Time the picked choice stays lit before moving on. */
const ADVANCE_MS = 260;
/** Keep in step with .leaving in Onboarding.module.css. */
const LEAVE_MS = 500;

const readSaved = () => {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return 'blocked';
  }
};

/** Moves focus to a section's heading, without raising the phone keyboard. */
function focusHeading(section: Element | null) {
  const heading = section?.querySelector<HTMLElement>('h2');
  heading?.setAttribute('tabindex', '-1');
  heading?.focus({ preventScroll: true });
}

export function useOnboarding() {
  const [phase, setPhase] = useState<'pending' | 'open' | 'leaving' | 'closed'>('pending');
  const [step, setStep] = useState(0);
  // Which way the last step went, so the new one can come in from that side. Unset on the first screen.
  const [direction, setDirection] = useState<'on' | 'back' | undefined>();
  const [name, setName] = useState('');
  const [answers, setAnswers] = useState<Answers>({});
  const timer = useRef<number | undefined>(undefined);
  // Once the screen is on its way out, further taps and keys are ignored so the close timer survives.
  const leaving = useRef(false);

  // A layout effect, so in-app navigation to the home page never paints it before the welcome screen.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const saved = readSaved();
    // The boot script gave up waiting and the visitor is already on the page. Do not cover it again.
    if (root.hasAttribute('data-onb-expired')) return setPhase('closed');
    // The boot script has usually decided already. The second check covers in-app navigation.
    const open = root.hasAttribute('data-onb') || shouldShow(saved, location.hash, location.search);
    if (!open) return setPhase('closed');
    root.setAttribute('data-onb', 'show');
    root.setAttribute('data-onb-ready', '');
    const previous = parseRecord(saved);
    if (previous) setAnswers(previous.answers);
    // A slow phone lets the visitor type before the app starts. Keep what is already in the field.
    const typed = document.querySelector<HTMLInputElement>('#onb-name')?.value;
    setName(typed || previous?.name || '');
    setPhase('open');
    return () => {
      window.clearTimeout(timer.current);
      root.removeAttribute('data-onb');
    };
  }, []);

  const pick = (question: Question, choiceId: string) => {
    if (leaving.current) return;
    window.clearTimeout(timer.current);
    setAnswers((prev) => ({ ...prev, [question.id]: choiceId }));
    timer.current = window.setTimeout(() => {
      setDirection('on');
      setStep((s) => s + 1);
    }, ADVANCE_MS);
  };

  const go = (to: number) => {
    if (leaving.current) return;
    window.clearTimeout(timer.current);
    setDirection(to > step ? 'on' : 'back');
    setStep(to);
  };

  const save = useCallback(() => {
    const record = { name: cleanName(name), answers };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Storage can be refused. The visitor still gets in, and may see this again next time.
    }
    window.dispatchEvent(new CustomEvent(DONE_EVENT, { detail: record }));
  }, [name, answers]);

  /** Saves, wipes the screen away and, when given, opens the page on one of its sections. */
  const finish = useCallback((target?: string) => {
    if (leaving.current) return;
    leaving.current = true;
    window.clearTimeout(timer.current);
    save();
    // The page moves while it is still covered, so the wipe opens on the section that was asked for.
    const section = target ? document.querySelector(target) : null;
    section?.scrollIntoView({ behavior: 'instant' });
    setPhase('leaving');
    timer.current = window.setTimeout(() => {
      document.documentElement.removeAttribute('data-onb');
      setPhase('closed');
      focusHeading(section);
    }, LEAVE_MS);
  }, [save]);

  return { phase, step, direction, name, answers, setName, pick, go, save, finish };
}
