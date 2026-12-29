import type { Metadata } from 'next';
import Nav from '@/components/Nav';
import Reveal from '@/components/Reveal';
import WorkshopHero from '@/components/workshop/WorkshopHero';
import PhotoGallery, { WorkshopPhoto, type Photo } from '@/components/workshop/PhotoGallery';
import Schedule from '@/components/workshop/Schedule';
import SignupForm from '@/components/workshop/SignupForm';
import WorkshopFAQ from '@/components/workshop/WorkshopFAQ';
import StickyJoinBar from '@/components/workshop/StickyJoinBar';
import RiskDisclaimer from '@/components/workshop/RiskDisclaimer';

export const metadata: Metadata = {
  title: 'Live Trading Workshop Every Saturday | MAZAL',
  description: 'Want to join us every Saturday? Free live trading workshop by MAZAL, powered by GN Club.',
};

const GALLERY: Photo[] = [
  { src: '/assets/images/asset-089.jpg', alt: 'A speaker presenting to a seated audience' },
  { src: '/assets/images/asset-010.jpg', alt: 'Attendees listening during a session' },
  { src: '/assets/images/asset-088.jpg', alt: 'A trading screen with a price chart on a laptop' },
  { src: '/assets/images/asset-086.jpg', alt: 'An attendee speaking into a microphone' },
  { src: '/assets/images/asset-061.jpg', alt: 'Group photo of a Mazal community event' },
  { src: '/assets/images/asset-087.jpg', alt: 'A trader thinking over a laptop screen' },
];

export default function LivePage() {
  return (
    <>
      <Nav />
      <div className="wpage">
        <main>
          <WorkshopHero
            eyebrow="Mazal Live Trading Workshop"
            headline={<>Want to Join Us <span className="g">Every Saturday?</span></>}
            subline="A free live trading workshop by MAZAL, powered by GN Club. Real sessions, real charts, real questions answered."
            ctaLabel="Join Now"
          />

          <div className="wrap">
            <div className="wkeymsg">
              There is no fee for the workshop. The $50 deposit is for desk access, and it
              stays in your own BingX account.
            </div>
          </div>

          <section id="what-happens">
            <Reveal as="div" className="wrap center rv">
              <p className="eyebrow">What happens live</p>
              <h2>A Real Trading Session, <span className="g">Every Week</span></h2>
              <p className="sub">
                Watch a live market read-through, see setups called in real time, and ask questions as the
                session unfolds. No recordings, no scripts, just live trading with the community.
              </p>
            </Reveal>
          </section>

          <Schedule />

          <section id="gallery">
            <Reveal as="div" className="wrap center rv">
              <p className="eyebrow">The community</p>
              <h2>See the Community in Action</h2>
            </Reveal>
            <PhotoGallery
              hero={{ src: '/assets/images/asset-067.jpg', alt: 'A room of attendees at a Mazal community event' }}
              grid={GALLERY}
            />
          </section>

          <section id="signup">
            <Reveal as="div" className="wrap center rv">
              <p className="eyebrow">Sign up</p>
              <h2>Reserve Your Saturday Slot</h2>
              <p className="sub">Fill out the form below. It takes less than two minutes.</p>
            </Reveal>
            <Reveal as="div" className="wrap rv">
              <div className="wformwrap">
                <SignupForm workshopType="live" />
                <WorkshopPhoto
                  photo={{ src: '/assets/images/asset-009.jpg', alt: 'Traders working at long tables in a venue' }}
                  className="ph-form"
                  sizes="(max-width: 820px) 100vw, 1000px"
                />
              </div>
            </Reveal>
          </section>

          <WorkshopFAQ />

          <section id="cta-repeat">
            <Reveal as="div" className="wrap center rv">
              <h2>See You This Saturday?</h2>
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
