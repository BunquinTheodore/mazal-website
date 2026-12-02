'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { checkHref } from '@/components/funnel/links';

const NAV_LINKS = [
  { href: '/#about', label: 'About' },
  { href: '/#highlights', label: 'Highlights' },
  { href: '/#benefits', label: 'Benefits' },
  { href: '/#access', label: 'How it works' },
  { href: '/#performance', label: 'Performance' },
  { href: '/upskill', label: 'Upskill' },
  { href: '/gn-club', label: 'Events', gn: true },
  { href: '/#partners', label: 'Partners' },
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
        <Link className="brand" href="/">
          <Image src="/assets/images/asset-006.png" alt="MAZAL logo" width={130} height={120} />
          MAZAL
        </Link>
        <div className="navlinks">
          {NAV_LINKS.map((l) => (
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
          {NAV_LINKS.map((l) => (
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
