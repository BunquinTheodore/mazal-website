/** The tag that says which link brought a visitor to the Money Check. Never anything about the visitor. */
export const DIRECT_SOURCE = 'direct';

const SOURCE_RE = /^[a-z0-9][a-z0-9_-]{0,29}$/;

/** Lowercase letters, digits, hyphen or underscore, 30 characters at most. Anything else, or nothing, is 'direct'. */
export function sanitizeSource(value: unknown): string {
  if (typeof value !== 'string') return DIRECT_SOURCE;
  const lowered = value.toLowerCase();
  return SOURCE_RE.test(lowered) ? lowered : DIRECT_SOURCE;
}
