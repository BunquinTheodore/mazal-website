/**
 * The local sign-up log is for `next dev` only. Every other NODE_ENV value
 * (production, staging, test, empty or unset) behaves like production.
 */
export const isDevFallbackEnabled = (): boolean => process.env.NODE_ENV === 'development';
