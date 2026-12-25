'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';

// Plain links, here and in the footer: every change of page is a full one, because the homepage is one static file
// (public/brand) and every page opens with the same loading screen (public/brand/motion.js).
const NAV_LINKS = [
  { href: '/#how', label: 'How it works' },
  { href: '/#who', label: 'Proof' },
  { href: '/#live', label: 'Live sessions' },
  { href: '/#events', label: 'Events' },
  { href: '/upskill', label: 'Upskill' },
  { href: '/gn-club', label: 'GN Club' },
];

type Props = {
  /** The button at the right. The free kit is the one main action of the whole site, but people on the kit pages have it already. */
  action?: { href: string; label: string };
};

export default function Nav({ action = { href: '/#claim', label: 'Get the free kit' } }: Props) {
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
    const behind = [...document.querySelectorAll('main, footer, .sticky-join-bar')];
    document.body.style.overflow = 'hidden';
    behind.forEach((el) => el.setAttribute('inert', ''));
    return () => {
      document.body.style.overflow = prev;
      behind.forEach((el) => el.removeAttribute('inert'));
    };
  }, [isOpen]);

  // Turning the phone or widening the window past the point where the menu exists closes it.
  useEffect(() => {
    const wide = matchMedia('(min-width: 981px)');
    const close = () => wide.matches && setIsOpen(false);
    wide.addEventListener('change', close);
    return () => wide.removeEventListener('change', close);
  }, []);

  return (
    <>
    <nav className="bar" aria-label="Main">
      <a className="brand" href="/#home">
        <Image src="/brand/mark.svg" alt="" width={130} height={120} unoptimized />
        Mazal
      </a>
      <div className="navlinks">
        {NAV_LINKS.map((l) => (
          <a key={l.href} href={l.href} aria-current={current(l.href)}>{l.label}</a>
        ))}
      </div>
      <a className="navbtn" href={action.href}>{action.label}</a>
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
          {NAV_LINKS.map((l, i) => (
            <a
              key={l.href}
              href={l.href}
              className="gn-sheet-item"
              aria-current={current(l.href)}
              style={{ '--i': i } as React.CSSProperties}
              onClick={() => setIsOpen(false)}
              tabIndex={isOpen ? 0 : -1}
            >
              {l.label}
            </a>
          ))}
        </div>
      </div>
    </>
  );
}
