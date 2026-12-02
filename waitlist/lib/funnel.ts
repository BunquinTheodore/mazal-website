/**
 * Anonymous funnel counts: one counter per UTC date, source tag and event, in the "Funnel" sheet.
 * Nothing about a person goes in: no income, no address, no IP. Counting must never break or slow the
 * quiz, so every failure is swallowed here and logged with the event name only.
 */
import { callSheet } from '@/lib/sheet';

export const FUNNEL_EVENTS = ['start', 'gate', 'result', 'confirmed'] as const;
export type FunnelEvent = (typeof FUNNEL_EVENTS)[number];
/** Events the browser may report itself. result and confirmed are counted by the server only. */
export const BROWSER_EVENTS: readonly FunnelEvent[] = ['start', 'gate'];

/** A slow sheet must not hold up an answer: after this long the count is left to finish on its own. */
const WAIT_MS = 3000;

/**
 * Starts a count without making the caller wait for it. The catch means it can never become an unhandled
 * rejection, and it never changes the answer. Next 14.2 has no after() to keep the function alive, so on
 * serverless the count may be cut off when the response is sent. That is accepted: counts are best effort.
 */
export function countFunnelInBackground(event: FunnelEvent, source: string): void {
  void countFunnel(event, source).catch(() => undefined);
}

export async function countFunnel(event: FunnelEvent, source: string): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const counting = callSheet({ action: 'funnel', event, source });
    // If the timeout wins, a later failure of the count still has to be handled.
    counting.catch(() => undefined);
    const timeout = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, WAIT_MS);
    });
    await Promise.race([counting, timeout]);
  } catch {
    console.error('[funnel] count failed for event', event);
  } finally {
    clearTimeout(timer);
  }
}
