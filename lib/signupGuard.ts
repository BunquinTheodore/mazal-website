/** Server-side checks shared by the form endpoints. */
import { createHash } from 'node:crypto';

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
// The file plus room for the text fields and multipart framing.
export const MAX_BODY_BYTES = MAX_FILE_BYTES + 64 * 1024;

/** Compares with the host the request arrived on, so no setting can lock visitors out. */
export function isSameOrigin(headers: Headers): boolean {
  const site = headers.get('sec-fetch-site');
  if (site) return site === 'same-origin';
  const origin = headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === headers.get('host');
  } catch {
    return false;
  }
}

/** The body, or null when it is larger than allowed. Stops at the cap even when the request declares no length. */
export async function readCapped(req: Request, maxBytes: number): Promise<Buffer<ArrayBuffer> | null> {
  if (Number(req.headers.get('content-length') ?? '0') > maxBytes) return null;
  if (!req.body) return Buffer.alloc(0);
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(chunks);
    bytes += value.byteLength;
    if (bytes > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
}

/** The fields of a form with an upload, or null when it is too large. Throws when it is not a form. */
export async function readForm(req: Request): Promise<FormData | null> {
  const body = await readCapped(req, MAX_BODY_BYTES);
  return body && new Response(body, { headers: { 'content-type': req.headers.get('content-type') ?? '' } }).formData();
}

/** Typed text on one line, without characters that cannot be seen or that turn the text around. A file is no text. */
export function oneLine(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\p{Cf}/gu, '').replace(/[\p{Cc}\p{Z}]+/gu, ' ').trim() : '';
}

/** The same for a longer text, which keeps its line breaks. */
export function manyLines(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\r\n?/g, '\n').split('\n').map(oneLine).join('\n').trim() : '';
}

const WINDOW_MS = 10 * 60 * 1000;
// Generous: a room on venue wifi or a mobile carrier shares one address.
export const PER_IP = 30;
export const MAX_KEYS = 5000;
// In memory, so these limits are per server instance. The one-email-a-day keys are held by Resend and shared by all.
const hits = new Map<string, number[]>();

export function allow(key: string, now = Date.now(), max = PER_IP): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  const allowed = recent.length < max;
  if (allowed) recent.push(now);
  // Put back at the end, so the front of the map is what was used longest ago.
  hits.delete(key);
  hits.set(key, recent);
  for (const oldest of hits.keys()) {
    if (hits.size <= MAX_KEYS) break;
    hits.delete(oldest);
  }
  return allowed;
}

/** File extension from the file's own first bytes. The client's MIME type and name prove nothing. */
export function imageExtension(bytes: Uint8Array): 'png' | 'jpg' | null {
  const starts = (sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
  if (starts([0xff, 0xd8, 0xff])) return 'jpg';
  return null;
}

/** Same content gives the same key, so Resend drops a resend of an identical submission (24 h). */
export function idempotencyKey(route: string, fields: unknown, file?: Uint8Array | null): string {
  const hash = createHash('sha256').update(JSON.stringify([route, fields]));
  if (file) hash.update(file);
  return `${route}/${hash.digest('hex')}`;
}

/** What may go into the logs about a failed call: its name. Messages can hold an address. */
export function errorName(err: unknown): string {
  const name = typeof err === 'object' && err !== null ? (err as { name?: unknown }).name : undefined;
  return typeof name === 'string' && /^\w{1,60}$/.test(name) ? name : 'unknown';
}
