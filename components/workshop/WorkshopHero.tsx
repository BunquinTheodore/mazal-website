import { ReactNode } from 'react';

export default function WorkshopHero({
  eyebrow,
  headline,
  subline,
  ctaLabel = 'Join Now',
}: {
  eyebrow: string;
  headline: ReactNode;
  subline: string;
  ctaLabel?: string;
}) {
  return (
    <header className="whero" id="top">
      <div className="wrap center">
        <p className="eyebrow">
          {eyebrow}
          <span className="freechip">No fee</span>
        </p>
        <h1>{headline}</h1>
        <p className="wsub">{subline}</p>
        <div className="wherocta">
          <a className="btn" href="#signup">{ctaLabel}</a>
        </div>
      </div>
    </header>
  );
}
