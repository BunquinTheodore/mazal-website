/**
 * Welcome flow shown once on the home page: a first name, three taps, a summary.
 * Answers stay in this browser. Nothing is sent anywhere.
 */

export type Choice = { id: string; label: string; short: string };
export type Question = { id: 'intro' | 'why' | 'goal'; field: string; title: string; choices: readonly Choice[] };
export type Answers = Partial<Record<Question['id'], string>>;
export type OnboardingRecord = { name: string; answers: Answers };

export const STORAGE_KEY = 'mazal-onboarding';
export const NAME_MAX = 30;

export const QUESTIONS: readonly Question[] = [
  {
    id: 'intro',
    field: 'Introduced by',
    title: 'How did you first hear about trading?',
    choices: [
      { id: 'people', label: 'From a friend or family', short: 'Friend or family' },
      { id: 'online', label: 'On social media or YouTube', short: 'Online' },
      { id: 'curious', label: 'I am just starting to look into it', short: 'Just curious' },
    ],
  },
  {
    id: 'why',
    field: 'Why trade',
    title: 'Why do you want to trade?',
    choices: [
      { id: 'income', label: 'To earn extra on top of my job', short: 'Extra income' },
      { id: 'grow', label: 'To grow the savings I already have', short: 'Grow savings' },
      { id: 'free', label: 'To have more freedom with my time', short: 'More freedom' },
    ],
  },
  {
    id: 'goal',
    field: 'Goal',
    title: 'What is your goal?',
    choices: [
      { id: 'basics', label: 'Learn the basics properly', short: 'Learn the basics' },
      { id: 'plan', label: 'Build my own plan and risk rules', short: 'Own system' },
      { id: 'steady', label: 'Trade steadily without blowing up', short: 'Steady trading' },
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
