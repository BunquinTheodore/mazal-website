import Onboarding from '@/components/onboarding/Onboarding';
import Nav from '@/components/Nav';
import Hero from '@/components/Hero';
import About from '@/components/About';
import Benefits from '@/components/Benefits';
import FAQ from '@/components/FAQ';
import CTA from '@/components/CTA';
import Footer from '@/components/Footer';
import PoweredChip from '@/components/PoweredChip';
import UpskillBanner from '@/components/UpskillBanner';
import SystemMessage from '@/components/funnel/SystemMessage';
import Shift from '@/components/home/Shift';
import Proof from '@/components/home/Proof';
import Join from '@/components/home/Join';
import '@/components/home/old-home.css';

/*
 * Seven chapters instead of eighteen stacked sections. Each chapter has its own
 * composition: ruled index, sticky split, photo wall with logo marquee, card
 * marquee, numbers with a media bento, sticky offer with tables, split FAQ.
 */
export default function Home() {
  return (
    <>
      <Onboarding />
      <Nav />
      <Hero />
      <main className="home">
        <SystemMessage />
        <Shift />
        <About />
        <Benefits />
        <Proof />
        <Join />
        <UpskillBanner />
        <FAQ />
        <CTA />
      </main>
      <Footer />
      <PoweredChip />
    </>
  );
}
