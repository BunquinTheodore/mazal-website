import type { Metadata } from 'next';
import Mark from '@/components/Mark';
import CheckFlow from '@/components/moneyCheck/CheckFlow';
import './check.css';

const TITLE = 'Money Check | MAZAL';
const DESCRIPTION = 'Enter your monthly income and answer 15 questions. You get your numbers and one first step.';

// Set here so link previews do not inherit the waitlist's wording.
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, siteName: 'MAZAL', locale: 'en_PH', type: 'website' },
  twitter: { card: 'summary', title: TITLE, description: DESCRIPTION },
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
