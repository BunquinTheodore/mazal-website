'use client';

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';

type InnerProps = { href: string; className: string; paused: boolean; children: ReactNode };

/**
 * A primary call to action with a liquid metal ring. Server render and first
 * paint are a plain link with the same size and face, so nothing shifts. The
 * WebGL effect loads only when the link nears the viewport, pauses off screen,
 * and never loads under reduced motion or without WebGL.
 */
export default function MetalLink({
  href,
  className = 'btn metal',
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  const slot = useRef<HTMLSpanElement | null>(null);
  const [Inner, setInner] = useState<ComponentType<InnerProps> | null>(null);
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    const el = slot.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cancelled = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        setOnScreen(entry.isIntersecting);
        if (!entry.isIntersecting) return;
        import('metal-fx')
          .then((m) => (m.isMetalFxSupported() ? import('./MetalInner') : null))
          .then((mod) => {
            if (!cancelled && mod) setInner(() => mod.default);
          })
          .catch(() => {
            /* the plain link stays; the effect is decoration only */
          });
      },
      { rootMargin: '200px 0px' }
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
    };
  }, []);

  return (
    <span ref={slot} className="metal-slot">
      {Inner ? (
        <Inner href={href} className={className} paused={!onScreen}>
          {children}
        </Inner>
      ) : (
        <a className={className} href={href}>
          {children}
        </a>
      )}
    </span>
  );
}
