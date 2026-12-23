/** The official MAZAL "M". Takes the text colour, which is always white on black here. */
export default function Mark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 626 577" aria-hidden="true" fill="currentColor">
      <polygon points="0,0 183,0 313,380 441,0 626,0 626,214 581,214 581,330 626,330 626,577 0,577 0,330 44,330 44,214 0,214" />
    </svg>
  );
}
