import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { SITE } from '@/lib/site';
import './globals.css';
import { SmoothScroll } from "@/components/SmoothScroll";

// Self-hosted (latin subset) so builds never depend on Google Fonts being reachable.
const display = localFont({
  src: [{ path: './fonts/montserrat-latin-900-italic.woff2', weight: '900', style: 'italic' }],
  variable: '--font-display',
  display: 'swap',
  adjustFontFallback: 'Arial',
});

const body = localFont({
  src: [
    { path: './fonts/montserrat-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/montserrat-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/montserrat-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/montserrat-latin-700-normal.woff2', weight: '700', style: 'normal' },
    { path: './fonts/montserrat-latin-800-normal.woff2', weight: '800', style: 'normal' },
  ],
  variable: '--font-body',
  display: 'swap',
  adjustFontFallback: 'Arial',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: 'MAZAL FX | Learn to trade forex in 7 days', template: '%s | MAZAL FX' },
  description: SITE.description,
  openGraph: {
    title: 'MAZAL FX | Learn to trade forex in 7 days',
    description: SITE.description,
    url: SITE.url,
    siteName: 'MAZAL FX',
    locale: 'en_PH',
    type: 'website',
    images: [{ url: '/images/mazal-fx-og.jpg', width: 1200, height: 630, type: 'image/jpeg', alt: 'MAZAL FX: learn to trade in 7 days. Free 7-day forex workshop.' }],
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#12224f' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable}`}>
      <body>
        <SmoothScroll />
        <a href="#main" className="skip-link">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
