import type { Metadata } from 'next';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import type { Photo } from '@/components/PhotoShow';
import WorkshopHero from '@/components/workshop/WorkshopHero';
import Points from '@/components/workshop/Points';
import HowItWorks from '@/components/workshop/HowItWorks';
import SignupForm from '@/components/workshop/SignupForm';
import WorkshopFAQ from '@/components/workshop/WorkshopFAQ';
import StickyJoinBar from '@/components/workshop/StickyJoinBar';
import RiskDisclaimer from '@/components/workshop/RiskDisclaimer';

export const metadata: Metadata = {
  title: 'Free Beginner Trading Workshop | MAZAL',
  description:
    'Perfect for those who don’t know anything about trading. Join the free Mazal beginner workshop, powered by GN Club.',
};

// Photos of about 7:4, the shape of the stage. The 3:2 event photos have a logo strip over the picture.
const PHOTOS: Photo[] = [
  { src: '/assets/images/asset-089.jpg', alt: 'Two speakers beside a slide that says “You don’t trade alone”, with people seated in front of them' },
  { src: '/assets/images/asset-077.jpg', alt: 'A man in the audience speaks into a microphone while the others listen' },
  { src: '/assets/images/asset-079.jpg', alt: 'Two men sit and talk, one of them explaining with his hands' },
  { src: '/assets/images/asset-064.jpg', alt: 'People in the audience watch, one of them clapping' },
];

export default function WorkshopPage() {
  return (
    <>
      <Nav />
      <main>
        <WorkshopHero
          headline="Free beginner trading workshop."
          fit={[7.69, 5.66]}
          subline="Perfect for those who don’t know anything about trading. By Mazal, powered by GN Club."
          photos={PHOTOS}
        />

        <section className="band" id="more">
          <Points
            title="Who it’s for"
            items={[
              'Never traded before in your life',
              'Curious about crypto but don’t know where to start',
              'Want to learn the right way, with a community behind you',
            ]}
          />
          <Points
            title="What you’ll learn"
            items={[
              'What crypto actually is, in plain language',
              'How to safely set up and use an exchange account',
              'Reading a chart for the first time',
              'The basics of risk management (protecting your capital)',
            ]}
          />
        </section>

        <section className="band trio">
          <HowItWorks />
          <div id="signup">
            <h2>Reserve your workshop slot</h2>
            <p className="wsub">Fill out the form. It takes less than two minutes.</p>
            <SignupForm workshopType="beginner" />
            <p className="wnote">Filling out the sign-up form makes you eligible for our merch giveaway and VIP perks. Exact prizes, eligibility windows, and how winners are chosen are being finalized. Details will be shared with everyone who signs up.</p>
          </div>
          <WorkshopFAQ />
        </section>
      </main>
      <Footer>
        <RiskDisclaimer />
      </Footer>
      <StickyJoinBar />
    </>
  );
}
