/** Read at call time, so every local development fallback stays off in a production build. */
export const isProduction = (): boolean => process.env.NODE_ENV === 'production';
