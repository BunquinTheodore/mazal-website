'use client';

import { useRef } from 'react';
import { MetalFx, setCursorLightConfig, useMetalBend } from 'metal-fx';

if (typeof window !== 'undefined') {
  setCursorLightConfig({ cursor: false });
}

/** The WebGL liquid metal ring around one real link. Loaded only on the client, near the viewport. */
export default function MetalInner({
  href,
  className,
  paused,
  children,
}: {
  href: string;
  className: string;
  paused: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLAnchorElement | null>(null);
  useMetalBend(ref);
  return (
    <MetalFx
      variant="button"
      preset="silver"
      theme="dark"
      innerShadow
      ringCssPx={3}
      glowGain={1}
      strength={1}
      paused={paused}
      className="metal-wrap"
    >
      <a ref={ref} className={className} href={href}>
        {children}
      </a>
    </MetalFx>
  );
}
