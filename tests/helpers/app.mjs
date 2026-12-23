/** Lets plain `node --test` import the site's route files: "@/" is this folder, and Next's own file name is spelled out. */
import { registerHooks } from 'node:module';

const ROOT = new URL('../../', import.meta.url);

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'next/server') return next('next/server.js', context);
    if (specifier.startsWith('@/')) return next(new URL(`${specifier.slice(2)}.ts`, ROOT).href, context);
    return next(specifier, context);
  },
});
