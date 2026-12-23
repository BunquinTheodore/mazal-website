'use client';

import { useEffect, useRef, ReactNode, ElementType } from 'react';

/**
 * Brings a block up as it is scrolled to, once. Only blocks that start below the first screen take part, and they are
 * hidden here, not in the page's HTML: without JavaScript or with reduced motion everything is simply there.
 */
export default function Reveal({
  as: Tag = 'div',
  className = '',
  children,
  ...rest
}: {
  as?: ElementType;
  className?: string;
  children: ReactNode;
  [key: string]: any;
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add('wait');
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.classList.add('in');
        el.classList.remove('wait');
        io.disconnect();
      },
      { rootMargin: '0px 0px -8% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag ref={ref} className={className} {...rest}>
      {children}
    </Tag>
  );
}
