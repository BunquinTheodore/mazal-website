import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import config from '../next.config.mjs';

const { pathToRegexp } = createRequire(import.meta.url)('next/dist/compiled/path-to-regexp');
const rules = await config.headers();

/** The headers of one address, worked out like Next does: for the same name the last rule that fits counts. */
function headersOf(path) {
  const found = {};
  for (const { source, headers } of rules) {
    if (pathToRegexp(source).test(path)) for (const { key, value } of headers) found[key] = value;
  }
  return found;
}
const policyOf = (path) =>
  Object.fromEntries(headersOf(path)['Content-Security-Policy'].split('; ').map((line) => [line.split(' ')[0], line.split(' ').slice(1)]));

const homepage = readFileSync('public/brand/index.html', 'utf8').replace(/\r\n?/g, '\n');

test('every address gets the full set', () => {
  for (const path of ['/', '/brand/index.html', '/join', '/live', '/stop', '/check', '/api/mazal-signup', '/lessons', '/lessons/1.1-futures-vs-spot.pdf']) {
    const headers = headersOf(path);
    assert.equal(headers['X-Content-Type-Options'], 'nosniff', path);
    assert.equal(headers['X-Frame-Options'], 'SAMEORIGIN', path);
    assert.equal(headers['Referrer-Policy'], 'strict-origin-when-cross-origin', path);
    assert.match(headers['Strict-Transport-Security'], /^max-age=\d{8}$/, path);
    assert.equal(headers['Cross-Origin-Opener-Policy'], 'same-origin', path);
    assert.match(headers['Permissions-Policy'], /camera=\(\), microphone=\(\), geolocation=\(\)/, path);
    const policy = policyOf(path);
    assert.deepEqual([policy['frame-ancestors'], policy['object-src'], policy['base-uri'], policy['form-action']], [["'self'"], ["'none'"], ["'self'"], ["'self'"]], path);
  }
  assert.equal(config.poweredByHeader, false);
});

test('pages load and send only to this site', () => {
  for (const path of ['/join', '/discord', '/check', '/api/stop']) {
    const allowed = Object.values(policyOf(path)).flat();
    assert.deepEqual(allowed.filter((s) => !["'self'", "'none'", "'unsafe-inline'", 'data:'].includes(s)), [], path);
    // Next writes inline scripts into its pages. A hash or a nonce here would make browsers ignore 'unsafe-inline'.
    assert.deepEqual(policyOf(path)['script-src'], ["'self'", "'unsafe-inline'"], path);
    assert.deepEqual(policyOf(path)['default-src'], ["'self'"], path);
  }
});

test('no page asks for something from another host that the policy would block', () => {
  const files = ['app', 'components'].flatMap((dir) => readdirSync(dir, { recursive: true }).filter((f) => /\.(tsx?|css)$/.test(f)).map((f) => `${dir}/${f}`));
  assert.ok(files.length > 50);
  for (const file of files) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /\b(?:src|srcSet|poster|action)=["'{`]+(?:https?:)?\/\/|url\(["']?(?:https?:)?\/\/|fetch\(["'`]https?:|<iframe|createObjectURL/, file);
  }
});

test('the homepage runs its own inline scripts and no other', () => {
  const inline = [...homepage.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter(([, attributes]) => !attributes.includes('src='));
  assert.ok(inline.length > 0);
  const hashes = inline.map(([, , code]) => `'sha256-${createHash('sha256').update(code, 'utf8').digest('base64')}'`);
  for (const path of ['/', '/brand/index.html']) {
    const scripts = policyOf(path)['script-src'];
    for (const [i, hash] of hashes.entries()) assert.ok(scripts.includes(hash), `${path} would block inline script ${i + 1}`);
    assert.ok(!scripts.includes("'unsafe-inline'"));
    assert.equal(scripts.filter((s) => s.startsWith("'sha256-")).length, hashes.length);
  }
  // A hash does not cover these two, so they would be blocked.
  assert.doesNotMatch(homepage, /<[^>]+\son[a-z]+\s*=/i, 'an event handler written into a tag');
  assert.doesNotMatch(homepage, /javascript:/i);
});

test('the homepage may load from exactly the hosts it uses', () => {
  // The script turns some buttons into Discord invite links: a link is somewhere to go, not something the page loads.
  const loaded = homepage.replace(/<(?:a|meta)\b[^>]*>|<link rel="canonical"[^>]*>|xmlns="[^"]*"|'http:\/\/www\.w3\.org[^']*'|\ba\.href\s*=\s*'https:\/\/discord\.gg\/[^']*'/g, '');
  const used = new Set([...loaded.matchAll(/https?:\/\/[\w.-]+/g)].map(([host]) => host));
  const allowed = new Set(Object.values(policyOf('/')).flat().filter((s) => s.startsWith('http')));
  assert.deepEqual([...allowed].sort(), [...used].sort());
  assert.deepEqual(policyOf('/')['frame-src'], ['https://challenges.cloudflare.com', 'https://www.facebook.com']);
  assert.ok(policyOf('/')['script-src'].includes('https://challenges.cloudflare.com'));
  assert.deepEqual(policyOf('/')['connect-src'], ["'self'"]);
  // The homepage's fonts and styles are its own.
  assert.deepEqual(policyOf('/')['font-src'], ["'self'"]);
  assert.deepEqual(policyOf('/')['style-src'], ["'self'", "'unsafe-inline'"]);
});

test('the quiz is served from a clean address, also when the setting ends with a line break', async (t) => {
  const before = process.env.CHECK_ORIGIN;
  t.after(() => (before === undefined ? delete process.env.CHECK_ORIGIN : (process.env.CHECK_ORIGIN = before)));
  for (const value of ['https://early.joinmazal.org\n', ' https://early.joinmazal.org/ ', 'https://early.joinmazal.org/some/page', '']) {
    process.env.CHECK_ORIGIN = value;
    const { afterFiles } = await config.rewrites();
    for (const { source, destination } of afterFiles) assert.equal(destination, `https://early.joinmazal.org${source}`);
  }
  for (const value of ['early.joinmazal.org', 'javascript:alert(1)', 'file:///etc']) {
    process.env.CHECK_ORIGIN = value;
    await assert.rejects(config.rewrites(), /CHECK_ORIGIN/);
  }
});
