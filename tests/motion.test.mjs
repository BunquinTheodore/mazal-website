import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(path, 'utf8');
const homepage = read('public/brand/index.html');
const layout = read('app/layout.tsx');
const css = read('public/brand/motion.css');
const js = read('public/brand/motion.js');

test('every page gets the same loading screen and the same motion files', () => {
  assert.match(homepage, /<link rel="stylesheet" href="\/brand\/motion\.css">/);
  assert.match(homepage, /<script src="\/brand\/motion\.js" defer><\/script>/);
  assert.match(homepage, /<div class="ld" aria-hidden="true"><div class="ld-mark"><svg/);
  assert.match(layout, /import '\.\.\/public\/brand\/motion\.css'/);
  assert.match(layout, /<div className="ld" aria-hidden="true">/);
  assert.match(layout, /<Motion \/>/);
  assert.match(read('components/Motion.tsx'), /'\/brand\/motion\.js'/);
});

test('the loading screen goes away without the script, and is not there without JavaScript or with motion turned off', () => {
  assert.match(css, /\.ld\{[^}]*display:none/);
  assert.match(css, /\.js:not\(\.ld-done\) \.ld\{display:grid;animation:ld-away \.3s 3\.5s both\}/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{[\s\S]*\.ld\{display:none!important\}/);
  // The homepage hides it in its own styles too, in case motion.css does not arrive.
  assert.match(homepage, /\n\.ld\{display:none\}/);
});

test('the names the script writes are the names the styles wait for', () => {
  for (const name of ['ld-open', 'ld-done', 'ld-again', 'm-l', 'roll']) assert.ok(css.includes(`.${name}`), `${name} in motion.css`);
  for (const name of ['ld-open', 'ld-done', 'ld-again', 'm-l', 'roll']) assert.ok(js.includes(name), `${name} in motion.js`);
  for (const page of [homepage, layout]) assert.ok(page.includes('ld-again') && page.includes('sessionStorage.mazal'));
  for (const kind of ['wait', 'up', 'row', 'open', 'rail', 'fill']) assert.ok(css.includes(`[data-m=${kind}]`), `[data-m=${kind}] in motion.css`);
});

test('nothing is blurred, and no mouse position moves anything', () => {
  for (const file of [css, js, homepage, read('app/globals.css')]) assert.doesNotMatch(file, /blur\(|mousemove|pointermove/);
});

test('the copy of Lenis on the homepage is the installed one', () => {
  const [version] = read('node_modules/lenis/dist/lenis.min.js').match(/`\d+\.\d+\.\d+`/);
  const copy = read('public/brand/lenis.min.js');
  assert.ok(copy.includes(version), `public/brand/lenis.min.js is not ${version}: copy node_modules/lenis/dist/lenis.min.js again and keep the licence on top`);
  assert.ok(copy.includes('Copyright (c) 2024 darkroom.engineering') && copy.includes('Permission is hereby granted'));
  assert.ok(existsSync('components/SmoothScroll.tsx'));
});
