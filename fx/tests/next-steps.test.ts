import { describe, expect, it } from 'vitest';
import { nextSteps } from '@/lib/nextSteps';
import { LINKS } from '@/lib/site';

const EMAIL = 'juan@example.com';
const TELEGRAM = 'https://t.me/example';
const ATFX = 'https://broker.example/signup';

const allText = (view: ReturnType<typeof nextSteps>) =>
  [view.heading, ...view.steps.flatMap((s) => [s.title, s.note ?? '', s.email ?? ''])].join(' ');

describe('nextSteps with no links yet', () => {
  const view = nextSteps(EMAIL, { telegram: null, atfxSignup: null });

  it('is the state the site ships with today', () => {
    expect(nextSteps(EMAIL, LINKS)).toEqual(view);
  });

  it('explains what happens next in three plain steps with no buttons', () => {
    expect(view.heading).toBe("You're in. Here's what happens next.");
    expect(view.steps.map((s) => s.id)).toEqual(['email', 'day-one', 'account']);
    expect(view.steps.every((s) => s.action === undefined)).toBe(true);
  });

  it('names the typed email once, on the step that promises both links', () => {
    const named = view.steps.filter((s) => s.email === EMAIL);
    expect(named).toHaveLength(1);
    expect(named[0].note).toContain('account link');
    expect(named[0].note).toContain('Telegram invite');
  });

  it('says Day 1 needs only the seat', () => {
    expect(view.steps[1].title).toBe('Day 1 needs only your seat');
  });

  it('invents no links or dates', () => {
    expect(allText(view).replace(EMAIL, '')).not.toMatch(/https?:|t\.me|today|tomorrow|within|hours|minutes/i);
  });
});

describe('nextSteps with links', () => {
  it('shows both buttons when both links exist', () => {
    const view = nextSteps(EMAIL, { telegram: TELEGRAM, atfxSignup: ATFX });
    expect(view.heading).toBe("You're in. One more step.");
    expect(view.steps.map((s) => s.action)).toEqual([
      { label: 'Open free account', href: ATFX, variant: 'secondary' },
      { label: 'Join the Telegram now', href: TELEGRAM, variant: 'primary' },
    ]);
    expect(view.steps.every((s) => s.note === undefined && s.email === undefined)).toBe(true);
  });

  it('keeps the account button and promises the Telegram invite by email', () => {
    const [account, telegram] = nextSteps(EMAIL, { telegram: null, atfxSignup: ATFX }).steps;
    expect(account.action?.href).toBe(ATFX);
    expect(telegram.action).toBeUndefined();
    expect(telegram.note).toContain('Telegram invite');
    expect(telegram.email).toBe(EMAIL);
  });

  it('keeps the Telegram button and promises the account link by email', () => {
    const [account, telegram] = nextSteps(EMAIL, { telegram: TELEGRAM, atfxSignup: null }).steps;
    expect(telegram.action?.href).toBe(TELEGRAM);
    expect(account.action).toBeUndefined();
    expect(account.note).toContain('account link');
    expect(account.email).toBe(EMAIL);
  });

  it('does not turn an in-page anchor into a Telegram button', () => {
    const view = nextSteps(EMAIL, { telegram: '#register', atfxSignup: null });
    expect(view.steps.every((s) => s.action === undefined)).toBe(true);
  });
});
