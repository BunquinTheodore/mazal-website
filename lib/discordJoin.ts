/**
 * "join with discord": adds one person to the Mazal server after they press Authorize on Discord.
 * Set-up steps: docs/discord-bot-setup.md
 * Discord's rules: https://docs.discord.com/developers/resources/guild#add-guild-member
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const INVITE_URL = 'https://discord.com/invite/joinmazal';
export const CALLBACK_PATH = '/api/discord/callback';
export const STATE_COOKIE = 'mz_discord_state';
export const STATE_SECONDS = 600;

const API = 'https://discord.com/api/v10';
// identify: which account pressed Authorize. guilds.join: add that account. Nothing else is asked for.
const SCOPES = 'identify guilds.join';
const TIMEOUT_MS = 8000;
// Discord wants every app to name itself and may block calls that do not.
const USER_AGENT = 'DiscordBot (https://www.joinmazal.org, 1.0)';

export const RESULTS = ['joined', 'already', 'cancelled', 'banned', 'full', 'limit', 'expired', 'error'] as const;
export type JoinResult = (typeof RESULTS)[number];

export type JoinConfig = { clientId: string; clientSecret: string; botToken: string; guildId: string };

/** Null until all four values are set. The page then shows the normal invite instead. */
export function joinConfig(env: Record<string, string | undefined> = process.env): JoinConfig | null {
  const clientId = env.DISCORD_CLIENT_ID?.trim();
  const clientSecret = env.DISCORD_CLIENT_SECRET?.trim();
  const botToken = env.DISCORD_BOT_TOKEN?.trim();
  const guildId = env.DISCORD_GUILD_ID?.trim();
  if (!clientId || !clientSecret || !botToken || !guildId) return null;
  return { clientId, clientSecret, botToken, guildId };
}

const sign = (value: string, secret: string) =>
  createHmac('sha256', secret).update(`mz-discord-state:${value}`).digest('base64url');

function same(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function newState(secret: string, now = Date.now()): string {
  const value = `${randomBytes(16).toString('base64url')}.${Math.floor(now / 1000) + STATE_SECONDS}`;
  return `${value}.${sign(value, secret)}`;
}

/**
 * The signature and the ten minute limit must always hold. The cookie is compared only when it comes back,
 * because on a phone the Discord app can return people to a different browser that never had it.
 * That is safe here: nobody is logged in to anything, and only the account that pressed Authorize is added.
 */
export function stateIsValid(state: string | null, cookie: string | undefined, secret: string, now = Date.now()): boolean {
  if (!state) return false;
  const [nonce, expires, signature, ...rest] = state.split('.');
  if (!nonce || !expires || !signature || rest.length > 0) return false;
  if (!same(signature, sign(`${nonce}.${expires}`, secret))) return false;
  if (Number(expires) * 1000 <= now) return false;
  return cookie === undefined || same(cookie, state);
}

export function authorizeUrl(config: JoinConfig, redirectUri: string, state: string): string {
  const query = new URLSearchParams({
    response_type: 'code',
    client_id: config.clientId,
    scope: SCOPES,
    state,
    redirect_uri: redirectUri,
    prompt: 'consent',
  });
  // Discord documents spaces between scopes as %20.
  return `https://discord.com/oauth2/authorize?${query.toString().replace(/\+/g, '%20')}`;
}

async function errorCode(res: Response): Promise<number> {
  const body = (await res.json().catch(() => null)) as { code?: unknown } | null;
  return typeof body?.code === 'number' ? body.code : 0;
}

/** Adds the person behind this one-time code, then hands the access back to Discord. Nothing is stored. */
export async function joinServer(
  config: JoinConfig,
  code: string,
  redirectUri: string,
  fetchFn: typeof fetch = fetch,
): Promise<JoinResult> {
  const call = (path: string, init: RequestInit & { headers: Record<string, string> }) =>
    fetchFn(`${API}${path}`, {
      ...init,
      headers: { 'User-Agent': USER_AGENT, ...init.headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: 'no-store',
    });
  const basic = `Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64')}`;
  const form = (path: string, fields: Record<string, string>) =>
    call(path, {
      method: 'POST',
      headers: { Authorization: basic, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(fields).toString(),
    });

  let accessToken = '';
  try {
    const tokenRes = await form('/oauth2/token', { grant_type: 'authorization_code', code, redirect_uri: redirectUri });
    if (tokenRes.status === 400) return 'expired'; // the code was used before or ran out
    if (!tokenRes.ok) throw new Error(`token request answered ${tokenRes.status}`);
    const token = (await tokenRes.json()) as { access_token?: unknown };
    if (typeof token.access_token !== 'string') throw new Error('token request returned no token');
    accessToken = token.access_token;

    const meRes = await call('/users/@me', { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!meRes.ok) throw new Error(`user request answered ${meRes.status}`);
    const { id } = (await meRes.json()) as { id?: unknown };
    if (typeof id !== 'string' || !/^\d{15,22}$/.test(id)) throw new Error('user request returned no id');

    const addRes = await call(`/guilds/${config.guildId}/members/${id}`, {
      method: 'PUT',
      headers: { Authorization: `Bot ${config.botToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ access_token: accessToken }),
    });
    if (addRes.status === 201) return 'joined';
    if (addRes.status === 204) return 'already';
    const reason = await errorCode(addRes);
    if (reason === 40007) return 'banned';
    if (reason === 30019) return 'full';
    if (reason === 30001) return 'limit';
    throw new Error(`add member answered ${addRes.status}, Discord code ${reason}`);
  } catch (err) {
    // Status numbers only: never the token, the code or the person's id.
    console.error('[discord-join]', err instanceof Error ? err.message : 'failed');
    return 'error';
  } finally {
    if (accessToken) {
      await form('/oauth2/token/revoke', { token: accessToken, token_type_hint: 'access_token' }).catch(() => {
        console.error('[discord-join] token could not be revoked');
      });
    }
  }
}
