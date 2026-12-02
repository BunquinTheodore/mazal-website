/**
 * Anonymous funnel beacons. Fire and forget: no await, failures ignored, nothing logged, and nothing
 * but the event name and the page's ?src= tag is sent. Never any income, answer or address.
 */
import { EVENT_API_PATH } from '@/lib/moneyCheck/api';

export type BrowserEvent = 'start' | 'gate';

/** Longer than the server accepts as a tag, so a junk value is still cut short before it travels. */
const MAX_SRC_LENGTH = 64;

/** The ?src= tag of the page, or null. Read once per page load and kept in memory only. */
export function readSourceTag(search: string): string | null {
  const value = new URLSearchParams(search).get('src');
  return value ? value.slice(0, MAX_SRC_LENGTH) : null;
}

export function sendFunnelEvent(event: BrowserEvent, src: string | null, send: typeof fetch = fetch): void {
  try {
    const body = JSON.stringify(src ? { event, src } : { event });
    send(EVENT_API_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Counting is optional. The quiz carries on.
  }
}
