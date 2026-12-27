import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import config from '../next.config.mjs';

const homepage = readFileSync('public/brand/index.html', 'utf8');

test('a lazy picture says so before it names its file, or a copy of it starts the download at once', () => {
  const lazy = homepage.match(/<img\b[^>]*\sloading=[^>]*>/g) ?? [];
  assert.ok(lazy.length > 100);
  for (const tag of lazy) assert.ok(tag.indexOf(' loading=') < tag.indexOf(' src='), tag);
});

test('every file the homepage names is there', () => {
  const named = new Set(homepage.match(/\/brand\/(?:img|fonts)\/[\w.-]+\.(?:webp|woff2)/g));
  assert.ok(named.size > 100);
  for (const path of named) assert.ok(existsSync(`public${path}`), path);
});

test('the metal bundle is fetched on demand, from the list of buttons in the page', () => {
  assert.doesNotMatch(homepage, /<script[^>]+src="\/brand\/metal-home\.js"/);
  assert.match(homepage, /window\.METAL=\[/);
  assert.match(readFileSync('scripts/metal-home.jsx', 'utf8'), /window\.METAL/);
});

test('pictures and fonts are cached for a while, not for good: their names do not change with them', async () => {
  const rules = await config.headers();
  const cached = rules.flatMap(({ source, headers }) => headers.filter((h) => h.key === 'Cache-Control').map((h) => [source, h.value]));
  assert.deepEqual(cached.map(([source]) => source), ['/brand/img/:file*', '/brand/fonts/:file*']);
  for (const [, value] of cached) assert.doesNotMatch(value, /immutable/);
});
