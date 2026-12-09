import type { Metadata } from 'next';
import { Urbanist, Manrope, Poppins } from 'next/font/google';
import './globals.css';
import { ClickSoundProvider } from '@/components/ClickSoundProvider';
import SmoothScroll from '@/components/SmoothScroll';

const urbanist = Urbanist({ subsets: ['latin'], weight: ['300', '400', '500'], display: 'swap', variable: '--font-urbanist' });
const manrope = Manrope({ subsets: ['latin'], display: 'swap', variable: '--font-manrope' });
const poppins = Poppins({ subsets: ['latin'], weight: ['400', '500', '600'], display: 'swap', preload: false, variable: '--font-poppins' });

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
    <html lang="en" suppressHydrationWarning className={`${urbanist.variable} ${manrope.variable} ${poppins.variable}`}>
      <body>
        <ClickSoundProvider />
        <SmoothScroll />
        <div className="gn-splash" aria-hidden="true">
          <svg className="gn-splash-title" viewBox="0 0 572 100" role="img" aria-label="MAZAL" fill="currentColor" fillRule="evenodd">
            <defs>
              <mask id="gn-z-slash" maskUnits="userSpaceOnUse" x="-10" y="0" width="120" height="100">
                <rect x="-10" width="120" height="100" fill="#fff" />
                <rect x="-10" y="44" width="120" height="11" fill="#000" transform="rotate(-8 50 50)" />
              </mask>
            </defs>
            <path d="M0 100V0H22L50 50L78 0H100V100H78V40L50 90L22 40V100Z" />
            <path transform="translate(118 0)" d="M0 100L38 0H62L100 100H78L70 78H30L22 100ZM36 60H64L50 24Z" />
            <path mask="url(#gn-z-slash)" transform="translate(236 0)" d="M0 0H100V20L36 80H100V100H0V80L64 20H0Z" />
            <path transform="translate(354 0)" d="M0 100L38 0H62L100 100H78L70 78H30L22 100ZM36 60H64L50 24Z" />
            <path transform="translate(472 0)" d="M0 0H22V78H100V100H0Z" />
          </svg>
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
