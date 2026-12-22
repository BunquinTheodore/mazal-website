/** Server-side checks shared by the two proof-upload endpoints (/api/join-signup, /api/workshop-signup). */
import { createHash } from 'node:crypto';

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
// The file plus room for the text fields and multipart framing.
export const MAX_BODY_BYTES = MAX_FILE_BYTES + 64 * 1024;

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

const WINDOW_MS = 10 * 60 * 1000;
// Generous: a room on venue wifi or a mobile carrier shares one address.
export const PER_IP = 30;
// shortcut: in memory, so the limit is per server instance; move to a shared store if abuse appears.
const hits = new Map<string, number[]>();

export function allow(ip: string, now = Date.now(), max = PER_IP): boolean {
  hits.forEach((times, key) => {
    if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(key);
  });
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= max) return false;
  hits.set(ip, [...recent, now]);
  return true;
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
