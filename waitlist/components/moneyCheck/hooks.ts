'use client';

import { useEffect, useRef, useState } from 'react';
import { readSourceTag } from './funnelEvents';

/** Moves focus to the new heading on every screen change, but not on first load. */
export function useStepFocus(key: string) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownKey = useRef(key);

  useEffect(() => {
    if (shownKey.current === key) return;
    shownKey.current = key;
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [key]);

  return headingRef;
}

/** Which way the last step went, so the new one can come in from that side. Unset on first load. */
export function useStepDirection(position: number): 'on' | 'back' | undefined {
  const [seen, setSeen] = useState<{ position: number; direction?: 'on' | 'back' }>({ position });
  if (seen.position !== position) {
    setSeen({ position, direction: position > seen.position ? 'on' : 'back' });
  }
  return seen.direction;
}

/** Asks the browser to confirm before the page is closed or reloaded. */
export function useLeaveWarning(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [active]);
}

/** The page's ?src= tag, read on the client after load and held in memory only. */
export function useSourceTag() {
  const tag = useRef<string | null>(null);
  useEffect(() => {
    tag.current = readSourceTag(window.location.search);
  }, []);
  return tag;
}
