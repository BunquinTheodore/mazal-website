import { checkHref } from './links';
import './funnel.css';

/** One quiet text link under a section, pointing at the Money Check. The tag tells the funnel counts which section it came from. */
export default function SectionCta({ label, src }: { label: string; src: string }) {
  return (
    <p className="fn-cta">
      <a className="fn-link" href={checkHref(src)}>{label}</a>
    </p>
  );
}
