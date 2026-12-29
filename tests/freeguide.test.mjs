import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import config from '../next.config.mjs';

const at = (path) => new URL(`../public${path}`, import.meta.url);

test('the free guide host shows the guide at its root, ahead of the homepage', async () => {
  const { beforeFiles } = await config.rewrites();
  const roots = beforeFiles.filter((r) => r.source === '/');
  assert.deepEqual(roots[0], {
    source: '/',
    has: [{ type: 'host', value: 'freeguide.joinmazal.org' }],
    destination: '/freeguide/index.html',
  });
  assert.equal(roots[1].destination, '/brand/index.html');
});

test('every file the guide uses or links to exists, and no script is inline', () => {
  const html = readFileSync(at('/freeguide/index.html'), 'utf8');
  assert.doesNotMatch(html, /data:[a-z]+\//, 'files are served from the site, not embedded');
  assert.doesNotMatch(html, /<script(?![^>]*\ssrc=)/, 'the homepage policy on / would block an inline script');
  assert.doesNotMatch(html, /noindex/);
  const paths = [...html.matchAll(/(?:src|href)="(?:https:\/\/www\.joinmazal\.org)?(\/(?:brand|freeguide|lessons|kit)\/[^"#]+)"|url\((\/[^)]+)\)/g)]
    .map((m) => m[1] ?? m[2]);
  assert.equal(paths.length, 24, `found ${paths.length}`);
  for (const path of paths) assert.ok(existsSync(at(path)), path);
});
