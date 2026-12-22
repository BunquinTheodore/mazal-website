import { test } from 'node:test';
import assert from 'node:assert/strict';
import { authorizeUrl, joinConfig, joinServer, newState, stateIsValid, STATE_SECONDS } from '../lib/discordJoin.ts';

const env = { DISCORD_CLIENT_ID: '111', DISCORD_CLIENT_SECRET: 'shh', DISCORD_BOT_TOKEN: 'bot-token', DISCORD_GUILD_ID: '999' };
const config = joinConfig(env);
const BACK = 'https://www.joinmazal.org/api/discord/callback';
const json = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status });

/** A stand-in for Discord. `add` is what it answers when asked to add the member. */
function discord(add, { token = () => json(200, { access_token: 'user-token' }) } = {}) {
  const calls = [];
  const fetchFn = async (url, init) => {
    const path = url.replace('https://discord.com/api/v10', '');
    calls.push({ path, method: init.method ?? 'GET', headers: init.headers, body: init.body });
    if (path === '/oauth2/token') return token();
    if (path === '/users/@me') return json(200, { id: '123456789012345678' });
    if (path === '/oauth2/token/revoke') return json(200, {});
    return add();
  };
  return { calls, fetchFn };
}

async function quietly(run) {
  const logged = [];
  const original = console.error;
  console.error = (...parts) => logged.push(parts.join(' '));
  try {
    return [await run(), logged.join('\n')];
  } finally {
    console.error = original;
  }
}

test('stays off until all four settings are there', () => {
  assert.equal(joinConfig({}), null);
  for (const key of Object.keys(env)) assert.equal(joinConfig({ ...env, [key]: ' ' }), null);
  assert.equal(joinConfig({ ...env, DISCORD_GUILD_ID: ' 999\n' }).guildId, '999');
});

test('asks Discord for identify and guilds.join only', () => {
  const url = authorizeUrl(config, BACK, 'abc');
  assert.match(url, /scope=identify%20guilds\.join(&|$)/);
  const q = new URL(url).searchParams;
  assert.equal(q.get('redirect_uri'), BACK);
  assert.equal(q.get('state'), 'abc');
  assert.equal(q.get('prompt'), 'consent');
});

test('state must be ours, unchanged and under ten minutes old', () => {
  const now = 1_800_000_000_000;
  const state = newState('shh', now);
  assert.equal(stateIsValid(state, state, 'shh', now), true);
  assert.equal(stateIsValid(state, undefined, 'shh', now), true, 'a phone can come back in another browser');
  assert.equal(stateIsValid(state, newState('shh', now), 'shh', now), false, 'another cookie');
  assert.equal(stateIsValid(state, state, 'other', now), false, 'another secret');
  assert.equal(stateIsValid(state, state, 'shh', now + STATE_SECONDS * 1000), false, 'too old');
  const [nonce, expires, signature] = state.split('.');
  assert.equal(stateIsValid(`${nonce}.${Number(expires) + 60}.${signature}`, undefined, 'shh', now), false, 'edited');
  for (const bad of [null, '', 'x', 'a.b', 'a.b.c', `${state}.x`]) assert.equal(stateIsValid(bad, undefined, 'shh', now), false);
});

test('gives each Discord answer its own result', async () => {
  const cases = [
    ['joined', 201, { user: {} }],
    ['already', 204, undefined],
    ['banned', 403, { code: 40007 }],
    ['full', 400, { code: 30019 }],
    ['limit', 400, { code: 30001 }],
    ['error', 403, { code: 50013 }],
    ['error', 503, undefined],
  ];
  for (const [expected, status, body] of cases) {
    const d = discord(() => json(status, body));
    const [result] = await quietly(() => joinServer(config, 'code', BACK, d.fetchFn));
    assert.equal(result, expected, `${status} ${JSON.stringify(body)}`);
    assert.equal(d.calls.at(-1).path, '/oauth2/token/revoke', 'access is always handed back');
  }
});

test('adds the person to one server with no roles, and keeps the bot token to that call', async () => {
  const d = discord(() => json(201, {}));
  await joinServer(config, 'code', BACK, d.fetchFn);
  const add = d.calls.find((c) => c.method === 'PUT');
  assert.equal(add.path, '/guilds/999/members/123456789012345678');
  assert.deepEqual(JSON.parse(add.body), { access_token: 'user-token' });
  assert.deepEqual(d.calls.filter((c) => c.headers.Authorization === 'Bot bot-token'), [add]);
});

test('a used code, a timeout or an outage never throws and never logs a secret', async () => {
  const used = discord(() => json(201, {}), { token: () => json(400, { error: 'invalid_grant' }) });
  assert.equal(await joinServer(config, 'code', BACK, used.fetchFn), 'expired');
  assert.equal(used.calls.length, 1, 'stops at the first refusal');

  const down = async () => { throw new TypeError('fetch failed'); };
  const [result, log] = await quietly(() => joinServer(config, 'secret-code', BACK, down));
  assert.equal(result, 'error');

  const broken = discord(() => { throw new Error('socket closed'); });
  const [second, log2] = await quietly(() => joinServer(config, 'secret-code', BACK, broken.fetchFn));
  assert.equal(second, 'error');
  assert.doesNotMatch(log + log2, /secret-code|user-token|bot-token|shh|123456789012345678/);
});
