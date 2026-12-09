import Onboarding from '@/components/onboarding/Onboarding';
import Nav from '@/components/Nav';
import Hero from '@/components/Hero';
import About from '@/components/About';
import Highlights from '@/components/Highlights';
import Benefits from '@/components/Benefits';
import Performance from '@/components/Performance';
import Partners from '@/components/Partners';
import Testimonials from '@/components/Testimonials';
import FAQ from '@/components/FAQ';
import CTA from '@/components/CTA';
import Footer from '@/components/Footer';
import PoweredChip from '@/components/PoweredChip';
import UpskillBanner from '@/components/UpskillBanner';
import SystemMessage from '@/components/funnel/SystemMessage';
import AccessLevels from '@/components/funnel/AccessLevels';
import WhyNow from '@/components/funnel/WhyNow';
import Problem from '@/components/funnel/Problem';
import Authority from '@/components/funnel/Authority';
import Transformation from '@/components/funnel/Transformation';
import Offer from '@/components/funnel/Offer';
import Roi from '@/components/funnel/Roi';
import HowItWorks from '@/components/funnel/HowItWorks';

export default function Home() {
  return (
    <>
      <Onboarding />
      <Nav />
      <Hero />
      <main className="home">
        <SystemMessage />
        <WhyNow />
        <Problem />
        <About />
        <Benefits />
        <Testimonials />
        <Performance />
        <Highlights />
        <Authority />
        <Partners />
        <Transformation />
        <AccessLevels />
        <Offer />
        <Roi />
        <HowItWorks />
        <UpskillBanner />
        <FAQ />
        <CTA />
      </main>
      <Footer />
      <PoweredChip />
    </>
  );
}
