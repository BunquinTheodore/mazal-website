import type { CSSProperties, ReactNode } from 'react';

type Props = {
  /** Headline, one sentence and the buttons. */
  children: ReactNode;
  picture: ReactNode;
  /**
   * How wide the headline is, in its own type size: across the window (one or two lines), then in a column (two or three).
   * The type is made as large as its place allows from these two. After a change of the words, measure them again: a wrong
   * number only gives other line breaks.
   */
  fit: [across: number, column: number];
  /** One small line at the foot of the window. */
  facts: ReactNode;
};

/**
 * The first screen of a landing page, as tall as the window whatever its size. Wide window: words left, picture right. About
 * square: the headline across, words and picture under it. Tall: everything centred. Styles: "First screen" in app/globals.css.
 */
export default function FirstScreen({ children, picture, fit: [across, column], facts }: Props) {
  return (
    <section className="first-screen">
      <div className="wrap first-top" style={{ '--across': across, '--column': column } as CSSProperties}>
        <div className="first-words">{children}</div>
        {picture}
      </div>
      <div className="wrap">
        <p className="facts"><span>{facts}</span></p>
      </div>
    </section>
  );
}

/** Goes beside the buttons. In a wide window it stands at the foot of the first screen, on a phone next to the button. */
export function ScrollDown({ href }: { href: string }) {
  return (
    <a className="down" href={href}>
      Scroll down
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 2v11.2M3.4 8.8 8 13.4l4.6-4.6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </a>
  );
}
