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
 * The sheet only takes a few callers at once, and the sign-ups come first. When this many counts are already under
 * way on this server, a count from a browser is skipped.
 */
export const MAX_BROWSER_COUNTS = 5;
const underWay = new Set<Promise<unknown>>();

/** A count that a browser asked for. Skipped without a word when too many are under way. */
export async function countBrowserEvent(event: FunnelEvent, source: string): Promise<void> {
  if (underWay.size < MAX_BROWSER_COUNTS) await countFunnel(event, source);
}

/**
 * Adds one to a counter and waits for it, up to WAIT_MS. On serverless, work that nobody waits for is cut off when
 * the response is sent, so callers await it or hand it to afterResponse. It never throws, so it cannot change the answer.
 */
export async function countFunnel(event: FunnelEvent, source: string): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const counting = callSheet({ action: 'funnel', event, source });
    underWay.add(counting);
    // If the timeout wins, a later failure of the count still has to be handled.
    counting.catch(() => undefined).finally(() => underWay.delete(counting));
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
