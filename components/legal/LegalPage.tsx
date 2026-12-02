import type { ReactNode } from 'react';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import PoweredChip from '@/components/PoweredChip';
import './legal.css';

export type LegalSection = {
  id: string;
  heading: string;
  paragraphs?: readonly ReactNode[];
  items?: readonly ReactNode[];
  /** Paragraphs shown after the list. */
  after?: readonly ReactNode[];
};

type Props = {
  title: string;
  intro: string;
  updated: string;
  sections: readonly LegalSection[];
};

export default function LegalPage({ title, intro, updated, sections }: Props) {
  return (
    <>
      <Nav />
      <main className="lg-page">
        <div className="wrap">
          <header className="lg-head">
            <span className="eyebrow">Legal</span>
            <h1>{title}</h1>
            <p className="lg-intro">{intro}</p>
            <p className="lg-updated">Last updated {updated}</p>
          </header>
          <div className="lg-body">
            {sections.map((section) => (
              <section className="lg-section" id={section.id} key={section.id}>
                <h2>{section.heading}</h2>
                {section.paragraphs?.map((text, i) => <p key={`p${i}`}>{text}</p>)}
                {section.items && (
                  <ul>
                    {section.items.map((item, i) => <li key={`i${i}`}>{item}</li>)}
                  </ul>
                )}
                {section.after?.map((text, i) => <p key={`a${i}`}>{text}</p>)}
              </section>
            ))}
          </div>
        </div>
      </main>
      <Footer />
      <PoweredChip />
    </>
  );
}
