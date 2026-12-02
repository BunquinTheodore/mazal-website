/**
 * True only when NODE_ENV is exactly 'development'. Every local fallback (file storage,
 * the email outbox, the development unsubscribe secret, localhost defaults) is gated on
 * this, so an unset, empty, 'staging' or 'test' value behaves like production: fail closed.
 * Read at call time.
 */
export const isDevelopment = (): boolean => process.env.NODE_ENV === 'development';
