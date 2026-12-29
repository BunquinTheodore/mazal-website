import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import config from '../next.config.mjs';

test('unfinished pages redirect home for now', async () => {
  const redirects = await config.redirects();
  for (const source of ['/workshop', '/live']) {
    assert.deepEqual(redirects.find((r) => r.source === source), { source, destination: '/', permanent: false });
  }
});

test('the homepage footer links can wrap on a phone', () => {
  const html = readFileSync(new URL('../public/brand/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /\.foot nav\{[^}]*flex-wrap:nowrap/);
});
