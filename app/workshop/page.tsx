import type { Metadata } from 'next';
import Nav from '@/components/Nav';
import Reveal from '@/components/Reveal';
import WorkshopHero from '@/components/workshop/WorkshopHero';
import WhoItsFor from '@/components/workshop/WhoItsFor';
import WhatYoullLearn from '@/components/workshop/WhatYoullLearn';
import PhotoGallery, { PhotoSlot } from '@/components/workshop/PhotoGallery';
import HowItWorks from '@/components/workshop/HowItWorks';
import Perks from '@/components/workshop/Perks';
import SignupForm from '@/components/workshop/SignupForm';
import WorkshopFAQ from '@/components/workshop/WorkshopFAQ';
import StickyJoinBar from '@/components/workshop/StickyJoinBar';
import RiskDisclaimer from '@/components/workshop/RiskDisclaimer';

export const metadata: Metadata = {
  title: 'Free Beginner Trading Workshop | MAZAL',
  description:
    'Perfect for those who don’t know anything about trading. Join the free MAZAL beginner workshop, powered by GN Club.',
};

const heroGallery: PhotoSlot[] = [
  { filename: 'trading-01.jpg', alt: 'Participants at the MAZAL trading competition focused on their screens', description: 'Wide shot of competitors at their desks during the trading competition' },
  { filename: 'trading-02.jpg', alt: 'A MAZAL member celebrating a winning trade', description: 'Candid reaction shot: excitement after a good trade' },
  { filename: 'trading-03.jpg', alt: 'Close-up of a trading dashboard on a laptop screen', description: 'Close-up of charts/dashboard on a competitor’s laptop' },
  { filename: 'trading-04.jpg', alt: 'MAZAL mentor helping a participant at the competition', description: 'Mentor or organizer helping a participant one-on-one' },
  { filename: 'trading-05.jpg', alt: 'Group photo of the trading competition participants', description: 'Group / team photo of attendees' },
  { filename: 'trading-06.jpg', alt: 'Prize giveaway moment at the trading competition', description: 'Prize or merch giveaway moment on stage' },
];

export default function WorkshopPage() {
  return (
    <>
      <Nav />
      <div className="wpage">
        <main>
          <WorkshopHero
            eyebrow="Mazal Beginner Workshop"
            headline={<>Perfect for those who don&rsquo;t know<br /><span className="g">anything about trading.</span></>}
            subline="A free beginner workshop by MAZAL, powered by GN Club. No experience needed, just show up ready to learn."
            ctaLabel="Join Now"
          />

          <div className="wrap">
            <div className="wkeymsg">
              There is no fee for the workshop. The $50 deposit is for desk access, and it
              stays in your own BingX account.
            </div>
          </div>

          <WhoItsFor
            items={[
              'Never traded before in your life',
              'Curious about crypto but don’t know where to start',
              'Want to learn the right way, with a community behind you',
            ]}
          />

          <WhatYoullLearn />

          <section id="gallery">
            <Reveal as="div" className="wrap center rv">
              <p className="eyebrow">The trading competition</p>
              <h2>See the community in action</h2>
              <p className="sub">Photos from past MAZAL trading competitions and community events.</p>
            </Reveal>
            <PhotoGallery
              hero={{ filename: 'trading-hero.jpg', alt: 'Wide hero shot of the MAZAL trading competition floor', description: 'Wide hero shot: full room/venue of the trading competition' }}
              grid={heroGallery}
              layout="grid"
            />
          </section>

          <HowItWorks
            steps={[
              { title: 'Fill up the form', body: 'Submit the sign-up form below with a few details. The workshop is free.' },
              { title: 'Get your slot', body: 'We confirm your spot and send you everything you need for workshop day.' },
              { title: 'Want desk access?', body: 'Deposit $50 USD to your own BingX account with code JOINMAZAL and add your proof and UID to the form. This money stays yours, always.' },
            ]}
          />

          <Perks />

          <section id="signup">
            <Reveal as="div" className="wrap center rv">
              <p className="eyebrow">Sign up</p>
              <h2>Reserve your workshop slot</h2>
              <p className="sub">Fill out the form below. It takes less than two minutes.</p>
            </Reveal>
            <Reveal as="div" className="wrap rv">
              <div className="wformwrap">
                <SignupForm workshopType="beginner" />
                <div className="photo-placeholder ph-form" role="img" aria-label="Photo of a MAZAL team member helping a workshop participant fill out the sign-up form">
                  <span className="ph-file">trading-form.jpg</span>
                  <span className="ph-desc">Photo beside the form: a participant or mentor mid sign-up, reassuring and approachable</span>
                </div>
              </div>
            </Reveal>
          </section>

          <WorkshopFAQ />

          <section id="cta-repeat">
            <Reveal as="div" className="wrap center rv">
              <h2>Ready to start learning?</h2>
              <div className="wherocta">
                <a className="btn" href="#signup">Join Now</a>
              </div>
            </Reveal>
          </section>
        </main>

        <RiskDisclaimer />
      </div>
      <StickyJoinBar />
    </>
  );
}
