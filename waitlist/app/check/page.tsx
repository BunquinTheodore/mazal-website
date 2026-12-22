import type { Metadata } from 'next';
import Mark from '@/components/Mark';
import CheckFlow from '@/components/moneyCheck/CheckFlow';
import './check.css';

const TITLE = 'Money Check | MAZAL';
const DESCRIPTION = 'Enter your monthly income and answer 15 questions. You get your numbers and one first step.';
// Visitors reach this page on the main site, which hosts the shared preview image.
const SHARE_IMAGE = 'https://www.joinmazal.org/opengraph-image.jpg';

// Set here so link previews do not inherit the waitlist's wording.
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: 'https://www.joinmazal.org/check',
    images: [{ url: SHARE_IMAGE, width: 1200, height: 630, alt: 'mazal: learn how to trade in a few days' }],
    siteName: 'MAZAL',
    locale: 'en_PH',
    type: 'website',
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: [SHARE_IMAGE] },
};

export default function CheckPage() {
  return (
    <main className="page mc-page">
      <div className="aurora" aria-hidden="true"><i /></div>
      <header className="top">
        <Mark className="top-mark" title="MAZAL" />
      </header>
      <div className="mc">
        <CheckFlow />
      </div>
    </main>
  );
}
