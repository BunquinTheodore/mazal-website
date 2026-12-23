'use client';

import { useEffect, useRef, useState } from 'react';
import Logo from './Logo';
import { SITE, externalProps, telegramHref } from '@/lib/site';
import styles from './Header.module.css';

const NAV = [
  { href: '#path', label: 'The 7 days' },
  { href: '#perks', label: 'Perks' },
  { href: '#coaches', label: 'Coaches' },
  { href: '#faq', label: 'FAQ' },
] as const;

const SCROLL_THRESHOLD = 12;

/** The nav link whose section sits under the middle of the screen, if any. */
function useCurrentSection() {
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach(({ target, isIntersecting }) => {
        const href = `#${target.id}`;
        setCurrent((now) => (isIntersecting ? href : now === href ? null : now));
      }),
      { rootMargin: '-45% 0px -55% 0px' },
    );
    NAV.forEach(({ href }) => {
      const section = document.querySelector(href);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, []);
  return current;
}

function NextClass({ className }: { className?: string }) {
  return (
    <p className={`${styles.nextClass} ${className ?? ''}`}>
      <span className={styles.nextLabel}>Next class:</span> {SITE.nextClass ?? 'announced on Telegram'}
    </p>
  );
}

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const tg = telegramHref();
  const root = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const current = useCurrentSection();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLL_THRESHOLD);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      menuButton.current?.focus();
    };
    // A tap outside the header closes the menu too, the same as every GN site.
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header ref={root} className={`${styles.header} ${scrolled || open ? styles.scrolled : ''}`}>
      <div className={`wrap ${styles.bar}`}>
        <a href="#top" className={styles.brand} aria-label="MAZAL FX home" onClick={close}>
          <Logo size="sm" priority />
        </a>

        <nav className={styles.nav} aria-label="Primary">
          <ul className={styles.links}>
            {NAV.map((item) => (
              <li key={item.href}>
                <a href={item.href} className={styles.link} aria-current={current === item.href ? 'location' : undefined}>{item.label}</a>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.actions}>
          <NextClass className={styles.nextDesktop} />
          <a href={tg} className={`btn btn-primary shine ${styles.cta}`} {...externalProps(tg)}>
            <span><span className={styles.ctaLead}>Join </span>Telegram</span>
          </a>
          <button
            ref={menuButton}
            type="button"
            className={`gn-burger-btn ${styles.menuBtn}`}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="gn-burger" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>
        </div>
      </div>

      {/* Always mounted so it can fold shut; inert keeps closed links out of tab order. */}
      <div
        id="mobile-menu"
        className={`gn-sheet ${styles.panel}`}
        data-open={open}
        inert={!open}
      >
        <div>
          <nav className={`wrap ${styles.panelInner}`} aria-label="Mobile">
            <ul className={styles.panelLinks}>
              {NAV.map((item, i) => (
                <li key={item.href} className="gn-sheet-item" style={{ '--i': i } as React.CSSProperties}>
                  <a href={item.href} className={styles.panelLink} aria-current={current === item.href ? 'location' : undefined} onClick={close}>{item.label}</a>
                </li>
              ))}
            </ul>
            <div className="gn-sheet-item" style={{ '--i': NAV.length } as React.CSSProperties}>
              <NextClass className={styles.nextMobile} />
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
}
