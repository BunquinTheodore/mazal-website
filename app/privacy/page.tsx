import type { Metadata } from 'next';
import LegalPage, { type LegalSection } from '@/components/legal/LegalPage';
import { CONTACT_EMAIL } from '@/components/legal/contact';

const TITLE = 'Privacy Policy | MAZAL';
const DESCRIPTION =
  'What MAZAL collects when you take the Money Check, join the waitlist or sign up, who handles it, and how to ask us to show, fix or delete your data.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: 'https://www.joinmazal.org/privacy' },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: 'https://www.joinmazal.org/privacy',
    siteName: 'MAZAL',
    images: [{ url: '/opengraph-image.jpg', width: 1200, height: 630, alt: 'mazal: learn how to trade in a few days' }],
    type: 'website',
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: ['/opengraph-image.jpg'] },
};

const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

const SECTIONS: readonly LegalSection[] = [
  {
    id: 'who',
    heading: 'Who We Are',
    paragraphs: [
      'MAZAL is a trading community powered by GN Club. This page covers the MAZAL websites: joinmazal.org, the Money Check and waitlist at early.joinmazal.org, and fx.joinmazal.org. In this policy, "we" and "us" mean the MAZAL team.',
      'We collect only what we need to run the Money Check, the waitlist, the workshops and the community. We write it plainly so you can see exactly what happens to your details.',
    ],
  },
  {
    id: 'collect',
    heading: 'What We Collect',
    paragraphs: ['It depends on what you use.'],
    items: [
      'Money Check: your first name, your email, your currency, your answers to the quiz, your result type, the date you took it, and where you came from, as a short tag on the link you clicked.',
      'Waitlist: your email, the date you signed up and which page you signed up from.',
      'Workshop and join forms: your name, your email on the workshop forms, your BingX UID, your message or your reasons and goals, and the deposit screenshot you upload.',
      'Starter package and live session forms: your email, the session you picked if you booked one, and your answers to the three questions on the homepage if you answered them. These are emailed to the team through Resend. If you ask for the package, your email is also kept on our mailing list at Resend, so we can send you the kit and the free lessons.',
      'MAZAL FX registration: your name, email, Philippine mobile number, trading experience, and where you heard about us (optional).',
      'Messages you send us by email or on social media, if you contact us.',
    ],
    after: [
      'We do not ask for your passwords, your exchange login or your card details, and you should never send them to us.',
    ],
  },
  {
    id: 'income',
    heading: 'Your Monthly Income in the Money Check',
    paragraphs: [
      'The monthly income you type into the Money Check is used once, to work out the result shown on your screen. We do not save it and we do not write it to our logs. It has no column in our records.',
    ],
  },
  {
    id: 'counts',
    heading: 'Anonymous Quiz Counts',
    paragraphs: [
      'We keep simple counts of how many people reach each step of the Money Check, grouped by the link tag they arrived with. These counts hold no name, no email and no other personal detail. We use them to see which links work and where people drop off.',
    ],
  },
  {
    id: 'use',
    heading: 'How We Use It',
    items: [
      'To show your Money Check result and send it to you.',
      'To email you about the waitlist, the community and workshops, if you asked to hear from us.',
      'To check deposit screenshots and BingX UIDs when you ask for funded access, and to place you in the right level.',
      'To reply when you contact us, and to keep the sites safe from spam and abuse.',
      'To count quiz steps per link, without any personal detail attached.',
    ],
  },
  {
    id: 'email',
    heading: 'Emails and Confirmation',
    paragraphs: [
      'When you take the Money Check, we show your result on screen right away. We then send one short email to the address you typed, with a link to confirm it is yours. We send at most one such email per address every 30 minutes. Only after you press the confirm button do we send the full result email, once.',
      'We do this so nobody can have a result mailed to an address that is not theirs. Opening the link alone does not confirm anything.',
    ],
  },
  {
    id: 'processors',
    heading: 'Who Handles Your Data for Us',
    paragraphs: ['We use these services to run the sites. Each one handles your data under its own terms and privacy policy.'],
    items: [
      'Google Sheets, through Google Apps Script, holds the Money Check and waitlist records.',
      'Resend sends our emails and holds the mailing list for the free kit. For the workshop, join and FX forms, Resend also delivers each submission, including any screenshot you attach, to the team inbox.',
      'Vercel hosts the websites and keeps the usual server logs.',
      'Google Fonts serves the typeface on our homepage, so your browser contacts Google when the page loads.',
      'Discord, when you choose to join our server. Discord has its own policy for your account and messages.',
      'BingX, only when you choose to open an account with our referral code. We do not send your details to BingX. You deal with the exchange directly, and the exchange\'s own policy applies to everything you give it.',
    ],
    after: [
      'We do not sell your personal details.',
      'Some of these services run servers outside the Philippines, so your details may be handled in other countries.',
    ],
  },
  {
    id: 'cookies',
    heading: 'Cookies and Tracking',
    paragraphs: [
      'We do not use advertising cookies, and we do not run analytics scripts or tracking pixels on our sites. Our pages do not store tracking data in your browser.',
      'Links to Discord, Facebook, Instagram, X and BingX lead to other companies, which may set their own cookies once you are on their sites.',
      'To limit spam, our servers briefly look at the network address a request comes from. This is held in temporary memory to count attempts, and it is not added to our records.',
    ],
  },
  {
    id: 'keep',
    heading: 'How Long We Keep It',
    paragraphs: [
      'We keep your details while you are on the list or in the community, and for as long as we need them to run the program. You can ask us to delete them at any time.',
      'If you unsubscribe, we mark your address as unsubscribed instead of erasing the row, so we remember not to email you again. Ask us if you want the row deleted completely.',
    ],
  },
  {
    id: 'unsubscribe',
    heading: 'Unsubscribe',
    paragraphs: [
      'Every email we send has an unsubscribe link. Use it and we stop emailing that address. You can also write to us at the address below and we will do it for you.',
    ],
  },
  {
    id: 'rights',
    heading: 'See, Fix or Delete Your Data',
    paragraphs: [
      <>Wherever you live, including the Philippines, you can ask us to show you what we hold about you, correct it, or delete it. Email {mail} from the address you used, tell us what you want, and we will reply. We may need to confirm it is really you before we act.</>,
      'Deleting your record from our sheet will not remove copies held by other services, such as your own Discord account or your BingX account. Contact those services for that.',
    ],
  },
  {
    id: 'referral',
    heading: 'Our Referral Relationship with BingX',
    paragraphs: [
      'MAZAL earns a share of the trading fees when members open a BingX account with our referral code and trade there. This does not change the price you pay. We tell you so you know we have an interest in the code being used. See our Terms for more.',
    ],
  },
  {
    id: 'age',
    heading: 'Age',
    paragraphs: ['Our sites are for people aged 18 or older. If you think a child has sent us details, tell us and we will delete them.'],
  },
  {
    id: 'changes',
    heading: 'Changes to This Policy',
    paragraphs: ['If we change what we collect or how we use it, we will update this page and the date at the top.'],
  },
  {
    id: 'contact',
    heading: 'Contact',
    paragraphs: [<>Questions about your data: {mail}.</>],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="What we collect, why, who handles it, and how to take it back. Plain English, no tricks."
      updated="23 December 2026"
      sections={SECTIONS}
    />
  );
}
