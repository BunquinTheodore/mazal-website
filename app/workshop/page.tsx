import type { Metadata } from 'next';
import Nav from '@/components/Nav';
import Reveal from '@/components/Reveal';
import WorkshopHero from '@/components/workshop/WorkshopHero';
import WhoItsFor from '@/components/workshop/WhoItsFor';
import WhatYoullLearn from '@/components/workshop/WhatYoullLearn';
import PhotoGallery, { WorkshopPhoto, type Photo } from '@/components/workshop/PhotoGallery';
import HowItWorks from '@/components/workshop/HowItWorks';
import Schedule from '@/components/workshop/Schedule';
import SignupForm from '@/components/workshop/SignupForm';
import WorkshopFAQ from '@/components/workshop/WorkshopFAQ';
import StickyJoinBar from '@/components/workshop/StickyJoinBar';
import RiskDisclaimer from '@/components/workshop/RiskDisclaimer';

export const metadata: Metadata = {
  title: 'Free Beginner Trading Workshop | MAZAL',
  description:
    'Perfect for those who don’t know anything about trading. Join the free MAZAL beginner workshop, powered by GN Club.',
};

const GALLERY: Photo[] = [
  { src: '/assets/images/asset-013.jpg', alt: 'A trader working on a laptop at a Mazal trading competition' },
  { src: '/assets/images/asset-016.jpg', alt: 'A price chart open on a laptop at a trading competition' },
  { src: '/assets/images/asset-071.jpg', alt: 'Competitors trading on laptops in front of a live chart' },
  { src: '/assets/images/asset-079.jpg', alt: 'Two attendees talking during a session' },
  { src: '/assets/images/asset-078.jpg', alt: 'Attendees raising their hands at a community event' },
  { src: '/assets/images/asset-065.jpg', alt: 'A small group talking around a table' },
];

export default function WorkshopPage() {
  return (
    <>
      <Nav />
      <div className="wpage">
        <main>
          <WorkshopHero
            eyebrow="Mazal Beginner Workshop"
            headline={<>Perfect for Those Who Don&rsquo;t Know<br /><span className="g">Anything About Trading</span></>}
            subline="A free beginner workshop by MAZAL, powered by GN Club. No experience needed, just show up ready to learn."
            ctaLabel="Join Now"
          />

          <div className="wrap">
            <div className="wkeymsg">
              There is no fee for the workshop. The $50 deposit is for desk access, and it
              stays in your own BingX account.
            </div>
          </div>

          <Schedule />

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
              <h2>See the Community in Action</h2>
              <p className="sub">Photos from past MAZAL trading competitions and community events.</p>
            </Reveal>
            <PhotoGallery
              hero={{ src: '/assets/images/asset-011.jpg', alt: 'A full room at a Mazal trading competition' }}
              grid={GALLERY}
            />
          </section>

          <HowItWorks
            steps={[
              { title: 'Fill Up the Form', body: 'Submit the sign-up form below with a few details. The workshop is free.' },
              { title: 'Get Your Slot', body: 'We confirm your spot and send you everything you need for workshop day.' },
              { title: 'Want Desk Access?', body: 'Deposit $50 USD to your own BingX account with code JOINMAZAL and add your proof and UID to the form. This money stays yours, always.' },
            ]}
          />

          <section id="signup">
            <Reveal as="div" className="wrap center rv">
              <p className="eyebrow">Sign up</p>
              <h2>Reserve Your Workshop Slot</h2>
              <p className="sub">Fill out the form below. It takes less than two minutes.</p>
            </Reveal>
            <Reveal as="div" className="wrap rv">
              <div className="wformwrap">
                <SignupForm workshopType="beginner" />
                <WorkshopPhoto
                  photo={{ src: '/assets/images/asset-019.jpg', alt: 'Two members chatting at a community event' }}
                  className="ph-form"
                  sizes="(max-width: 820px) 100vw, 1000px"
                />
              </div>
            </Reveal>
          </section>

          <WorkshopFAQ />

          <section id="cta-repeat">
            <Reveal as="div" className="wrap center rv">
              <h2>Ready to Start Learning?</h2>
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
