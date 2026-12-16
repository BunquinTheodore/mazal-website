'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { checkHref } from '@/components/funnel/links';

const NAV_LINKS = [
  // The homepage is a static page (public/brand), so links into it are full page loads.
  { href: '/#home', label: 'Home', page: true },
  { href: '/#who', label: 'Proof', page: true },
  { href: '/#events', label: 'Events', page: true },
  { href: '/#live', label: 'Live', page: true },
  { href: '/upskill', label: 'Upskill' },
  { href: '/gn-club', label: 'GN Club', gn: true },
];

export default function Nav() {
  const pathname = usePathname();
  const onGN = pathname?.startsWith('/gn-club');
  const [isOpen, setIsOpen] = useState(false);

  // Close the mobile drawer whenever the route changes (link click already
  // closes it too, but this also covers browser back/forward navigation).
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Prevent background scroll while the mobile drawer is open.
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  return (
    <>
    <nav>
      <div className="navin">
        <a className="brand" href="/#home">
          <Image src="/brand/mark.svg" alt="MAZAL logo" width={130} height={120} unoptimized />
          MAZAL
        </a>
        <div className="navlinks">
          {NAV_LINKS.map((l) => l.page ? (
            <a key={l.href} href={l.href}>{l.label}</a>
          ) : (
            <Link
              key={l.href}
              href={l.href}
              className={l.gn ? `gn-tab${onGN ? ' active' : ''}` : undefined}
            >
              {l.label}
            </Link>
          ))}
        </div>
        <a className="navbtn" href={checkHref('nav')}>
          <span className="navbtn-full">Money Check</span>
          <span className="navbtn-short">Check</span>
        </a>
        <button
          type="button"
          className={`navburger${isOpen ? ' open' : ''}`}
          aria-label={isOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={isOpen}
          aria-controls="mobile-nav-drawer"
          onClick={() => setIsOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>
    </nav>
      <div
        id="mobile-nav-drawer"
        className={`navdrawer${isOpen ? ' open' : ''}`}
        aria-hidden={!isOpen}
      >
        <div className="navdrawer-links">
          {NAV_LINKS.map((l) => l.page ? (
            <a key={l.href} href={l.href} onClick={() => setIsOpen(false)} tabIndex={isOpen ? 0 : -1}>
              {l.label}
            </a>
          ) : (
            <Link
              key={l.href}
              href={l.href}
              className={l.gn && onGN ? 'active' : ''}
              onClick={() => setIsOpen(false)}
              tabIndex={isOpen ? 0 : -1}
            >
              {l.label}
            </Link>
          ))}
          <a className="navbtn" href={checkHref('nav')} onClick={() => setIsOpen(false)} tabIndex={isOpen ? 0 : -1}>
            Money Check
          </a>
        </div>
      </div>
    </>
  );
}
