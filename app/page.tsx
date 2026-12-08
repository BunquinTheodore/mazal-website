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

export default function Home() {
  return (
    <>
      <Onboarding />
      <Nav />
      <Hero />
      <main>
        <SystemMessage />
        <About />
        <Highlights />
        <Benefits />
        <AccessLevels />
        <Performance />
        <Partners />
        <Testimonials />
        <UpskillBanner />
        <FAQ />
        <CTA />
      </main>
      <Footer />
      <PoweredChip />
    </>
  );
}
