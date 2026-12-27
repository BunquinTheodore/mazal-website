import type { Metadata } from 'next';
import './globals.css';
import { ClickSoundProvider } from '@/components/ClickSoundProvider';
import Loader from '@/components/Loader';
import SmoothScroll from '@/components/SmoothScroll';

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
    <html lang="en" suppressHydrationWarning>
      <body>
        {/* The same files as on the homepage, so a visitor downloads them once. */}
        <link rel="preload" href="/brand/img/ld_m.webp" as="image" fetchPriority="high" />
        <link rel="preload" href="/brand/fonts/inter-display-700.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/brand/fonts/geist.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <Loader />
        <ClickSoundProvider />
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
