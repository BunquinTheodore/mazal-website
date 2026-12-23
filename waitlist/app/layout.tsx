import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import localFont from 'next/font/local';
import { SITE } from '@/lib/site';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const interDisplay = localFont({ src: './fonts/inter-display-700-latin.woff2', weight: '700', variable: '--font-display', display: 'swap' });

const TITLE = "You're Early";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: TITLE,
  description: SITE.description,
  robots: { index: false, follow: false },
  openGraph: {
    title: TITLE,
    description: SITE.description,
    url: SITE.url,
    siteName: 'MAZAL',
    locale: 'en_PH',
    type: 'website',
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: SITE.description },
};

export const viewport: Viewport = { themeColor: '#000000' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${interDisplay.variable}`}>
      <body>{children}</body>
    </html>
  );
}
