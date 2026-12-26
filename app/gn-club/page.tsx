import type { Metadata } from 'next';
import Nav from '@/components/Nav';
import GNHero from '@/components/gn/GNHero';
import GNPortfolio from '@/components/gn/GNPortfolio';
import GNPartner from '@/components/gn/GNPartner';
import Footer from '@/components/Footer';
import './gn-club.css';

export const metadata: Metadata = {
  title: 'GN Club: The Network. The Experience. The Execution.',
  description:
    "GN Club is one of the most connected and established community networks in the Philippine Web3 scene, delivering the country's first live trading events, nationwide education programs, large scale activations, and flagship level experiences.",
};

export default function GNClubPage() {
  return (
    <>
      <Nav />
      <main id="gnclub-page" className="gc">
        <GNHero />
        <GNPortfolio />
        <GNPartner />
      </main>
      <Footer>
        <p><strong>GN Club</strong>, @gnclubofficial. Powered by the Philippine Web3 Community.</p>
      </Footer>
    </>
  );
}
