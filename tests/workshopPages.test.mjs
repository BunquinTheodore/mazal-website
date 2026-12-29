import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import config from '../next.config.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the workshop pages are reachable', async () => {
  const redirects = (await config.redirects?.()) ?? [];
  assert.equal(redirects.some((r) => ['/workshop', '/live'].includes(r.source)), false);
});

test('the workshop pages have no placeholders and every photo exists', () => {
  const files = ['app/workshop/page.tsx', 'app/live/page.tsx', 'components/workshop/WhatYoullLearn.tsx', 'components/workshop/Schedule.tsx'];
  for (const file of files) {
    const source = read(file);
    assert.doesNotMatch(source, /TODO|To be confirmed|Placeholder|photo-placeholder/i, file);
    for (const [, src] of source.matchAll(/src: '(\/assets\/[^']+)'/g)) read(`public${src}`);
  }
});

test('the homepage footer links can wrap on a phone', () => {
  assert.doesNotMatch(read('public/brand/index.html'), /\.foot nav\{[^}]*flex-wrap:nowrap/);
});
