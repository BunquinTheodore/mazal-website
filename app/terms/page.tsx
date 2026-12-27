import type { Metadata } from 'next';
import LegalPage, { type LegalSection } from '@/components/legal/LegalPage';
import { CONTACT_EMAIL, LEGAL_UPDATED } from '@/components/legal/contact';

const TITLE = 'Terms of Service | MAZAL';
const DESCRIPTION =
  'The rules for using MAZAL: a trading community and education, not financial advice. Trading carries risk, and your funds stay in your own exchange account.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: 'https://www.joinmazal.org/terms' },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: 'https://www.joinmazal.org/terms',
    siteName: 'MAZAL',
    images: [{ url: '/opengraph-image.jpg', width: 1200, height: 630, alt: 'mazal: learn how to trade in a few days' }],
    type: 'website',
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: ['/opengraph-image.jpg'] },
};

const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

const SECTIONS: readonly LegalSection[] = [
  {
    id: 'what',
    heading: 'What MAZAL is',
    paragraphs: [
      'MAZAL is a trading community and a place to learn, powered by GN Club. We run workshops, discussions, events and a Discord server. We are not a broker, not an exchange and not an adviser. We do not take orders, hold money or manage accounts for anyone.',
      'By using our websites, the Money Check, or the community, you agree to these terms. If you do not agree, please do not use them.',
    ],
  },
  {
    id: 'advice',
    heading: 'No financial advice',
    paragraphs: [
      'Everything we share is for education. That includes market insights, analyst setups, the Money Check result, live sessions, workshop material and chat in the community. None of it is financial, investment, legal or tax advice, and none of it is a personal recommendation. Think for yourself, do your own research, and speak to a licensed adviser before you make decisions about your money.',
    ],
  },
  {
    id: 'risk',
    heading: 'Trading carries risk',
    paragraphs: [
      'Trading cryptocurrencies, gold and other instruments involves substantial risk and may result in the loss of all the money you put in. Trading carries risk, and any setup can lose. Past results do not promise future results. We make no guarantee of profit, income or any outcome, and nothing on our sites should be read as one. Only trade with money you can afford to lose.',
    ],
  },
  {
    id: 'access',
    heading: 'Free access and funded access',
    paragraphs: ['Learning is free. Setups need a funded account.'],
    items: [
      'Free: market insights, the beginner workshop and learning library, community discussions, and events and coffee meetups.',
      'With a funded account: analyst setups with the reward to risk written on each, live trading sessions and take home activities, and mentorship from our analysts.',
    ],
    after: [
      'Funded access needs a BingX account opened with the MAZAL referral code JOINMAZAL, and a deposit of at least $50 that stays in your own account. Your level follows your net deposit (deposits minus withdrawals), which BingX checks every day. 1:1 mentorship has limited spots. Setups depend on analyst availability and the market.',
      'The levels are BingX Verified ($50 to $499 net deposit), BingX+ ($500 to $1,999) and BingX+ VIP ($2,000 and up). We may change what each level includes. We will update this page and our other pages when we do.',
    ],
  },
  {
    id: 'referral',
    heading: 'Referral and fee share',
    paragraphs: [
      'MAZAL earns a share of the trading fees from members who open a BingX account with our referral code. This means we benefit when you trade there. It does not add to the fees you pay. You are free not to use the code and still join the free community.',
    ],
  },
  {
    id: 'funds',
    heading: 'Your funds stay with you',
    paragraphs: [
      'Your money sits in your own exchange account, in your own name. MAZAL never holds, receives, manages or trades your funds, and we will never ask you to send money to us or to a person in the community. Anyone who does is not acting for MAZAL, so please report it to us.',
      'Your relationship with the exchange is between you and the exchange. Its terms apply to your account there.',
    ],
  },
  {
    id: 'eligibility',
    heading: 'Who can join',
    items: [
      'You must be 18 or older.',
      'BingX is not available in some countries and regions. The exchange\'s own rules decide whether you can open an account, and you are responsible for following the laws and the exchange rules where you live.',
      'Do not join or take part if the law where you live does not allow it.',
    ],
  },
  {
    id: 'conduct',
    heading: 'Community conduct',
    paragraphs: ['In our Discord and at our events, please:'],
    items: [
      'Be respectful. No harassment, hate or threats.',
      'Do not spam, advertise your own groups or services, or share referral links of your own.',
      'Do not share scams, fake giveaways, or other people\'s private details.',
      'Do not promise other members guaranteed returns or push them to trade.',
      'Follow the rules of Discord and the channels you are in.',
    ],
    after: ['We may remove messages, and remove or ban anyone who breaks these rules, at our discretion.'],
  },
  {
    id: 'content',
    heading: 'Our content',
    paragraphs: [
      'The MAZAL name, logo, workshop material and site content belong to MAZAL or its partners. You may use them for your own learning. Please do not copy, resell or republish them without asking us first.',
    ],
  },
  {
    id: 'liability',
    heading: 'Limits of our responsibility',
    paragraphs: [
      'We do our best to keep our sites and content accurate and available, but we provide them as they are, without any promise that they are error free or always online. To the extent the law allows, MAZAL and its team are not responsible for any trading loss, lost profit or other loss that comes from using our sites, content or community, or from your decisions with an exchange. Nothing here limits any right you have under the law that cannot be limited.',
    ],
  },
  {
    id: 'privacy',
    heading: 'Your data',
    paragraphs: [<>How we handle your details is explained in our <a href="/privacy">Privacy Policy</a>.</>],
  },
  {
    id: 'changes',
    heading: 'Changes to these terms',
    paragraphs: [
      'We may update these terms from time to time. The date at the top shows when they last changed. If you keep using MAZAL after a change, you accept the new terms.',
    ],
  },
  {
    id: 'contact',
    heading: 'Contact',
    paragraphs: [<>Questions about these terms: {mail}.</>],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      intro="The ground rules for using MAZAL. We are a community and education, not a broker, an exchange or an adviser."
      updated={LEGAL_UPDATED}
      sections={SECTIONS}
    />
  );
}
