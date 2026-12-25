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
  title: 'Live Trading Workshop Every Saturday | MAZAL',
  description: 'Want to join us every Saturday? Free live trading workshop by Mazal, powered by GN Club.',
};

// Photos of about 7:4, the shape of the stage. The 3:2 event photos have a logo strip over the picture.
const PHOTOS: Photo[] = [
  { src: '/assets/images/asset-087.jpg', alt: 'A man looks at prices on his laptop' },
  { src: '/assets/images/asset-065.jpg', alt: 'Six people around a wooden table with a laptop' },
  { src: '/assets/images/asset-086.jpg', alt: 'Two men at a table with a laptop, one speaking into a microphone, a third man standing behind them' },
  { src: '/assets/images/asset-078.jpg', alt: 'Five people around a wooden table, most of them waving' },
];

export default function LivePage() {
  return (
    <>
      <Nav />
      <main>
        <WorkshopHero
          headline="Live trading workshop, every Saturday."
          fit={[9.29, 6.45]}
          subline="Real sessions, real charts, real questions answered. Free, by Mazal, powered by GN Club."
          photos={PHOTOS}
        />

        <section className="band" id="more">
          <Points
            title="When and where"
            items={[
              'Every Saturday',
              'Sign up and we send you the day, time and link',
              'No recordings, no scripts, just live trading with the community',
            ]}
          />
          <Points
            title="What happens live"
            items={[
              'Watch a live market read-through',
              'See setups called in real time',
              'Ask questions as the session unfolds',
            ]}
          />
        </section>

        <section className="band trio">
          <HowItWorks />
          <div id="signup">
            <h2>Reserve your Saturday slot</h2>
            <p className="wsub">Fill out the form. It takes less than two minutes.</p>
            <SignupForm workshopType="live" />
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
