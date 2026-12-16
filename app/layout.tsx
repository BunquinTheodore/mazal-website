import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { ClickSoundProvider } from '@/components/ClickSoundProvider';
import SmoothScroll from '@/components/SmoothScroll';

// Inter for headings and body, matching the homepage in public/brand.
const inter = Inter({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'], display: 'swap', variable: '--font-inter' });

const SITE_TITLE = 'MAZAL: Build a system for your money and trades';
const SITE_DESCRIPTION =
  'Signals give you trades. MAZAL helps you build a system. Take the free Money Check, then join the community. Powered by GN Club.';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.joinmazal.org'),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: 'https://www.joinmazal.org',
    siteName: 'MAZAL',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <body>
        <ClickSoundProvider />
        <SmoothScroll />
        <div className="gn-splash" aria-hidden="true">
          <svg className="gn-splash-title gn-splash-mark" viewBox="0 0 626 577" role="img" aria-label="MAZAL" fill="currentColor"><polygon points="0,0 183,0 313,380 441,0 626,0 626,214 581,214 581,330 626,330 626,577 0,577 0,330 44,330 44,214 0,214" /></svg>
        </div>
        <div className="bg-field" aria-hidden="true">
          <span className="orb orb-a" />
          <span className="orb orb-b" />
          <span className="orb orb-c" />
        </div>
        <div className="mkt-bg" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
