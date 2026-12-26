import type { Metadata } from 'next';
import './globals.css';
import '../public/brand/motion.css';
import { ClickSoundProvider } from '@/components/ClickSoundProvider';
import Motion from '@/components/Motion';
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

/** For public/brand/motion.css: scripts run here, and this is not the first page of the visit. The homepage has the same line. */
const HEAD_SCRIPT = `(r=>{r.classList.add('js');try{if(sessionStorage.mazal)r.classList.add('ld-again');sessionStorage.mazal=1}catch(e){}})(document.documentElement)`;

const MARK = (
  <svg viewBox="0 0 626 577">
    <path fill="currentColor" d="M0 0h183l130 380L441 0h185v214h-45v116h45v247H0V330h44V214H0z" />
  </svg>
);

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: HEAD_SCRIPT }} />
      </head>
      <body>
        {/* The loading screen: the M, and over it the M that fills up. */}
        <div className="ld" aria-hidden="true">
          <div className="ld-mark">
            {MARK}
            {MARK}
          </div>
        </div>
        {/* The same files as on the homepage, so a visitor downloads them once. */}
        <link rel="preload" href="/brand/fonts/inter-display-700.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/brand/fonts/geist.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <ClickSoundProvider />
        <SmoothScroll />
        <Motion />
        {children}
      </body>
    </html>
  );
}
