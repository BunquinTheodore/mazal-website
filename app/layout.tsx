import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { ClickSoundProvider } from '@/components/ClickSoundProvider';
import SmoothScroll from '@/components/SmoothScroll';

// Inter for headings and body, matching the homepage in public/brand.
// Self-hosted so builds never depend on Google Fonts being reachable.
const inter = localFont({
  src: [
    { path: './fonts/inter-latin-300-normal.woff2', weight: '300', style: 'normal' },
    { path: './fonts/inter-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/inter-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/inter-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/inter-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-inter',
  adjustFontFallback: 'Arial',
});

const SITE_TITLE = 'MAZAL: Build a System for Your Money and Trades';
const SITE_DESCRIPTION =
  'Signals give you trades. MAZAL helps you build a system. Take the free Money Check, then join the community. Powered by GN Club.';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.joinmazal.org'),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  // No title or description here, so each page's own are used. './' resolves to the page's own URL.
  openGraph: {
    url: './',
    siteName: 'MAZAL',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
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
