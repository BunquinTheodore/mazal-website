type Props = { id: string; className?: string; message?: string | null };

/**
 * What went wrong, in white with a mark in front. Red is kept for market data in this brand.
 * It is always on the page and empty until needed, so screen readers announce the change.
 */
export default function Problem({ id, className = '', message }: Props) {
  return (
    <p id={id} className={`problem ${className}`} role="alert">
      {message && (
        <>
          <svg className="problem-icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6.8v6.4M12 17v.1" />
          </svg>
          {message}
        </>
      )}
    </p>
  );
}
