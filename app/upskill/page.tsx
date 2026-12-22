import type { Metadata } from 'next';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import PoweredChip from '@/components/PoweredChip';
import UpskillHero from '@/components/upskill/UpskillHero';
import ThreeWays from '@/components/upskill/ThreeWays';
import RealityCheck from '@/components/upskill/RealityCheck';
import HandsOn from '@/components/upskill/HandsOn';
import ImagineStory from '@/components/upskill/ImagineStory';
import ThreeOptions from '@/components/upskill/ThreeOptions';
import './upskill.css';

const TITLE = 'Upskill in Crypto Trading | MAZAL';
const DESCRIPTION =
  'Join a community of crypto traders. Learning, workshops and community are free. Analyst setups and mentorship need a funded account.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: 'https://www.joinmazal.org/upskill',
    siteName: 'MAZAL',
    images: [{ url: '/opengraph-image.jpg', width: 1200, height: 630, alt: 'mazal: learn how to trade in a few days' }],
    type: 'website',
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: ['/opengraph-image.jpg'] },
};

export default function UpskillPage() {
  return (
    <>
      <Nav />
      <main className="up-page">
        <UpskillHero />
        <ThreeWays />
        <RealityCheck />
        <HandsOn />
        <ImagineStory />
        <ThreeOptions />
      </main>
      <Footer />
      <PoweredChip />
    </>
  );
}
