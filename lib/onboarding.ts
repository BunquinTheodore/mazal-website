/**
 * Welcome flow shown once on the home page: a first name, three taps, a summary.
 * Answers stay in this browser. Nothing is sent anywhere.
 */

export type Choice = { id: string; label: string; short: string };
export type Question = { id: 'goal' | 'level' | 'worry'; field: string; title: string; choices: readonly Choice[] };
export type Answers = Partial<Record<Question['id'], string>>;
export type OnboardingRecord = { name: string; answers: Answers };

export const STORAGE_KEY = 'mazal-onboarding';
export const NAME_MAX = 30;

export const QUESTIONS: readonly Question[] = [
  {
    id: 'goal',
    field: 'First fix',
    title: 'What do you want to fix first?',
    choices: [
      { id: 'money', label: 'Where my money goes', short: 'Money flow' },
      { id: 'learn', label: 'Learning to trade properly', short: 'Trading skill' },
      { id: 'keep', label: 'Keeping what I make from trades', short: 'Keeping gains' },
    ],
  },
  {
    id: 'level',
    field: 'Level',
    title: 'Where are you today?',
    choices: [
      { id: 'new', label: 'I have never traded', short: 'Brand new' },
      { id: 'some', label: 'I have tried it a little', short: 'Tried it a little' },
      { id: 'active', label: 'I trade already', short: 'Trading already' },
    ],
  },
  {
    id: 'worry',
    field: 'Watch out',
    title: 'What worries you most?',
    choices: [
      { id: 'loss', label: 'Losing my money', short: 'Losing money' },
      { id: 'scams', label: 'Getting scammed', short: 'Scams' },
      { id: 'start', label: 'Not knowing where to start', short: 'Where to start' },
    ],
  },
];

export const cleanName = (value: string) => value.trim().slice(0, NAME_MAX);

/** Reads a saved record, keeping only answers that still match a real choice. */
export function parseRecord(raw: string | null): OnboardingRecord | null {
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!value || typeof value !== 'object') return null;
  const saved = value as { name?: unknown; answers?: Record<string, unknown> };
  const answers: Answers = {};
  for (const q of QUESTIONS) {
    const id = saved.answers?.[q.id];
    if (typeof id === 'string' && q.choices.some((c) => c.id === id)) answers[q.id] = id;
  }
  return { name: typeof saved.name === 'string' ? cleanName(saved.name) : '', answers };
}

/** `?welcome` replays the flow. A link to a #section goes straight to that section. */
export function shouldShow(saved: string | null, hash: string, search: string): boolean {
  if (new URLSearchParams(search).has('welcome')) return true;
  return !saved && !hash;
}

/**
 * Runs before the first paint so the site never flashes ahead of the welcome screen.
 * Mirrors shouldShow. If the app never starts, the screen is lifted after 8 seconds.
 */
export const BOOT_SCRIPT = `(function(){try{var d=document.documentElement;if(new URLSearchParams(location.search).has('welcome')||(!localStorage.getItem('${STORAGE_KEY}')&&!location.hash)){d.setAttribute('data-onb','show');setTimeout(function(){if(!d.hasAttribute('data-onb-ready')){d.removeAttribute('data-onb');d.setAttribute('data-onb-expired','')}},8000)}}catch(e){}})()`;
