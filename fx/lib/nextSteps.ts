/**
 * Copy and logic for the last step of the register card. It states only what
 * the site already promises, and shows a button only for a link that exists.
 */
import { isExternal } from './site';

export type SignupLinks = { telegram: string | null; atfxSignup: string | null };

export type NextStep = {
  id: string;
  title: string;
  note?: string;
  /** The visitor's own address, shown under the note that promises an email to it. */
  email?: string;
  action?: { label: string; href: string; variant: 'primary' | 'secondary' };
};

export type NextStepsView = { heading: string; steps: NextStep[] };

const waitingSteps = (email: string): NextStepsView => ({
  heading: "You're in. Here's what happens next.",
  steps: [
    {
      id: 'email',
      title: 'We email your links',
      note: 'Our team will send your ATFX account link and the MAZAL FX Telegram invite to this email:',
      email,
    },
    {
      id: 'day-one',
      title: 'Day 1 needs only your seat',
      note: 'It is saved. No account and no deposit needed to join Day 1.',
    },
    {
      id: 'account',
      title: 'From Day 2, practise on a real platform',
      note: 'You will need your free ATFX account, opened under MAZAL FX.',
    },
  ],
});

function accountStep(email: string, href: string | null): NextStep {
  const base = { id: 'account', title: 'Open your free ATFX account under MAZAL FX' };
  if (href) return { ...base, action: { label: 'Open free account', href, variant: 'secondary' } };
  return { ...base, note: 'Our team will send your account link to this email:', email };
}

function telegramStep(email: string, href: string | null): NextStep {
  const base = { id: 'telegram', title: 'Join the MAZAL FX Telegram' };
  if (href) return { ...base, action: { label: 'Join the Telegram now', href, variant: 'primary' } };
  return { ...base, note: 'Our team will send the Telegram invite to this email:', email };
}

export function nextSteps(email: string, links: SignupLinks): NextStepsView {
  const telegram = links.telegram && isExternal(links.telegram) ? links.telegram : null;
  const atfx = links.atfxSignup || null;
  if (!telegram && !atfx) return waitingSteps(email);
  return {
    heading: "You're in. One more step.",
    steps: [accountStep(email, atfx), telegramStep(email, telegram)],
  };
}
