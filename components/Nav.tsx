'use client';

import { useEffect, useRef, useState } from 'react';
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
  { href: '/gn-club', label: 'GN Club' },
];

export default function Nav() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const burger = useRef<HTMLButtonElement | null>(null);
  const current = (href: string) => (pathname === href ? 'page' : undefined);

  // Close the mobile drawer whenever the route changes (link click already
  // closes it too, but this also covers browser back/forward navigation).
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Escape closes the drawer, the same as every GN site menu.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setIsOpen(false);
      burger.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen]);

  // While the mobile drawer is open the page behind it does not scroll and cannot be reached with the keyboard.
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    const behind = [...document.querySelectorAll('main, footer, .wpage, .sticky-join-bar, #gnclub-page')];
    document.body.style.overflow = 'hidden';
    behind.forEach((el) => el.setAttribute('inert', ''));
    return () => {
      document.body.style.overflow = prev;
      behind.forEach((el) => el.removeAttribute('inert'));
    };
  }, [isOpen]);

  // Turning the phone or widening the window past the point where the menu exists closes it.
  useEffect(() => {
    const wide = matchMedia('(min-width: 821px)');
    const close = () => wide.matches && setIsOpen(false);
    wide.addEventListener('change', close);
    return () => wide.removeEventListener('change', close);
  }, []);

  return (
    <>
    <nav className="bar" aria-label="Main">
      <a className="brand" href="/#home" aria-label="Mazal home">
        <Image src="/brand/mark.svg" alt="" width={130} height={120} unoptimized />
        azal
      </a>
      <div className="navlinks">
        {NAV_LINKS.map((l) => l.page ? (
          <a key={l.href} href={l.href}>{l.label}</a>
        ) : (
          <Link key={l.href} href={l.href} aria-current={current(l.href)}>{l.label}</Link>
        ))}
      </div>
      <a className="navbtn" href={checkHref('nav')}>
        <span className="navbtn-full">Money Check</span>
        <span className="navbtn-short">Check</span>
      </a>
      <button
        ref={burger}
        type="button"
        className="navburger gn-burger-btn"
        aria-label={isOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={isOpen}
        aria-controls="mobile-nav-drawer"
        onClick={() => setIsOpen((v) => !v)}
      >
        <span className="gn-burger" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      </button>
    </nav>
      <div
        id="mobile-nav-drawer"
        className={`navdrawer${isOpen ? ' open' : ''}`}
        aria-hidden={!isOpen}
        data-lenis-prevent
      >
        <div className="navdrawer-links">
          {NAV_LINKS.map((l, i) => l.page ? (
            <a key={l.href} href={l.href} onClick={() => setIsOpen(false)} tabIndex={isOpen ? 0 : -1} className="gn-sheet-item" style={{ '--i': i } as React.CSSProperties}>
              {l.label}
            </a>
          ) : (
            <Link
              key={l.href}
              href={l.href}
              className="gn-sheet-item"
              aria-current={current(l.href)}
              style={{ '--i': i } as React.CSSProperties}
              onClick={() => setIsOpen(false)}
              tabIndex={isOpen ? 0 : -1}
            >
              {l.label}
            </Link>
          ))}
          <a className="navbtn gn-sheet-item" style={{ '--i': NAV_LINKS.length } as React.CSSProperties} href={checkHref('nav')} onClick={() => setIsOpen(false)} tabIndex={isOpen ? 0 : -1}>
            Money Check
          </a>
        </div>
      </div>
    </>
  );
}
