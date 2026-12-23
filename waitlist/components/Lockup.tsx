import Mark from './Mark';

/** The logo at the top left of every page: the white M and the word. */
export default function Lockup() {
  return (
    <header className="top">
      <span className="lockup" role="img" aria-label="MAZAL">
        <Mark className="lockup-mark" />
        <span className="lockup-word">mazal</span>
      </span>
    </header>
  );
}
