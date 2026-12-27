/*
 * White liquid metal ring for the "see who we are", "claim your free package" and "Check Our Community Wins" buttons on the static homepage
 * (public/brand/index.html), plus a ring around the buttons that keep their own face: the signup forms' submit buttons
 * and the links marked data-metal, and the header button (which the page script relabels after signup).
 * The output is committed. Rebuild it after any change here, from the project root:
 *
 *   fx/node_modules/.bin/esbuild scripts/metal-home.jsx --bundle --minify --format=iife --target=es2020 --jsx=automatic --define:process.env.NODE_ENV=\"production\" --legal-comments=eof --outfile=public/brand/metal-home.js
 *
 * The plain link in the page stays on screen until the metal has painted, and stays for good if it never does.
 * The page fetches this bundle only when one of the buttons is about to be seen, and lists them in window.METAL.
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { MetalFx, isMetalFxSupported, setCursorLightConfig, useMetalBend } from 'metal-fx';

/** How long the shader gets to paint its first frame before we give up on it. */
const PAINT_TIMEOUT_MS = 4000;

const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const watchMotion = (onChange) => {
  motion.addEventListener('change', onChange);
  return () => motion.removeEventListener('change', onChange);
};
const isReduced = () => motion.matches;

/* The wrapper carries the white face. The page's own hover edge and shadow would fight the metal ring. */
const CSS = `
.metal-orb{display:grid;justify-items:center;max-width:100%}
.metal-orb>*{grid-area:1/1}
.metal-orb .metal-fx-root{border-radius:var(--r2);background:#fff;transition:background .25s}
.metal-orb .metal-fx-root:hover{background:#dcdcdc}
.metal-orb .metal-fx-root a.orb{box-shadow:none!important}
.metal-orb .metal-fx-root a.orb::after{content:none}
.metal-orb .metal-fx-root a.orb:focus-visible{outline:2px solid #fff!important;outline-offset:6px}

.metal-tgo,.metal-stick{display:grid;max-width:100%}
.metal-tgo>*,.metal-stick>*{grid-area:1/1;display:grid}
.metal-tgo{align-self:center;margin-top:var(--s2)}
.metal-tgo a.tgo{margin:0!important}
.metal-tdown{display:inline-grid;align-self:flex-start;justify-self:start;width:max-content;max-width:100%;margin-top:var(--s4)}
.metal-tdown>*{grid-area:1/1;display:grid}
.metal-tdown a.tdown{margin:0!important}
@media(max-width:620px){.metal-stick .metal-fx-root,.metal-stick .metal-fx-content{display:grid!important;grid-template-columns:100%}}
.metal-stick{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:70;transition:opacity .3s cubic-bezier(.2,.7,.2,1),transform .3s cubic-bezier(.2,.7,.2,1)}
.metal-stick.off{opacity:0;pointer-events:none;transform:translate(-50%,16px)}
.view:not(.on) .metal-stick{display:none}
.metal-stick a.tstick,.metal-stick a.tstick.off{position:static;transform:none;opacity:1;justify-content:center}
@media(max-width:620px){.metal-stick{bottom:16px;left:16px;right:16px;transform:none}.metal-stick.off{transform:translateY(16px)}}
:is(.metal-tgo,.metal-stick,.metal-tdown) .metal-fx-root{border-radius:var(--metal-r);background:#fff;transition:background .25s}
:is(.metal-tgo,.metal-stick,.metal-tdown) .metal-fx-root:hover{background:#dcdcdc}
.metal-stick .metal-fx-root{box-shadow:0 12px 32px rgba(0,0,0,.5)}
:is(.metal-tgo,.metal-stick,.metal-tdown) .metal-fx-root a{background:transparent!important;color:#0a0a0a!important;border-color:transparent!important;box-shadow:none!important}
:is(.metal-tgo,.metal-stick,.metal-tdown) .metal-fx-root a::after{content:none!important}
:is(.metal-tgo,.metal-stick,.metal-tdown) .metal-fx-root a:focus-visible{outline:2px solid #fff!important;outline-offset:6px}

.metal-form{display:grid;margin-top:auto}
.metal-form>*{grid-area:1/1}
.metal-form>span{display:grid;z-index:2;width:100%;max-width:none!important}
.metal-form>span .metal-fx-content{display:grid!important;grid-template-columns:100%;width:100%;height:100%}
.metal-form>span,.metal-form>span *{pointer-events:none!important}
.metal-form>span .metal-fx-root{display:grid!important;border-radius:var(--metal-r);background:transparent!important}
.metal-form>span .metal-face{display:block;border-radius:var(--metal-r)}
.metal-form.painted>button::after,.metal-form.painted>a::after{content:none!important}
.metal-form>a{margin:0!important}
.metal-form.painted>a{box-shadow:none!important;transform:none!important}
.metal-form.painted>a.wh:hover{background:#dcdcdc!important;color:#000!important}
.metal-form.painted>a:focus-visible{outline:2px solid #fff!important;outline-offset:6px}
/* The header button is small and white, so its ring sits just outside it, on the black bar, where the shine reads. */
.metal-nav{margin:0 0 0 var(--s3);align-self:center}
.metal-form.metal-nav>span{margin:-3px;width:auto}
.metal-nav>span .metal-fx-root,.metal-nav>span .metal-face{border-radius:calc(var(--metal-r) + 3px)}
/* Phones have no header button (.bar .cta), so no ring either. */
@media(max-width:820px){.metal-form.metal-nav{display:none}}
`;

const useReducedMotion = () => useSyncExternalStore(watchMotion, isReduced);

/** A shader that cannot be seen is paused. */
function useOnScreen(slot) {
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    io.observe(slot);
    return () => io.disconnect();
  }, [slot]);
  return onScreen;
}

/**
 * Waits for the first frame: MetalFx keeps its wrapper hidden until it is drawn. The clock only runs while the button
 * is on screen, since a hidden tab draws no frames. `onPaint` and `onFail` must keep their identity.
 */
function useFirstPaint(inner, slot, onPaint, onFail) {
  const [painted, setPainted] = useState(false);
  useEffect(() => {
    const wrapper = inner.current?.closest('.metal-fx-root');
    if (!wrapper) return onFail();
    let timer = 0;
    let done = false;
    const observer = new MutationObserver(check);
    const io = new IntersectionObserver(([entry]) => {
      clearTimeout(timer);
      if (entry.isIntersecting && !done && !document.hidden) timer = setTimeout(onFail, PAINT_TIMEOUT_MS);
    });
    function check() {
      if (done || wrapper.style.visibility !== 'visible') return;
      done = true;
      observer.disconnect();
      clearTimeout(timer);
      onPaint();
      setPainted(true);
    }
    observer.observe(wrapper, { attributes: true, attributeFilter: ['style'] });
    io.observe(slot);
    check();
    return () => {
      observer.disconnect();
      io.disconnect();
      clearTimeout(timer);
    };
  }, [inner, slot, onPaint, onFail]);
  return painted;
}

/*
 * A form's submit button (or a data-metal link) is never copied into React: the page's scripts and styles all hold it.
 * The metal is a ring drawn over an empty box of the same size, which lets every pointer event through.
 */
function MetalRing({ slot, button, onFail }) {
  const face = useRef(null);
  const reduced = useReducedMotion();
  const onScreen = useOnScreen(slot);
  const painted = useFirstPaint(
    face,
    slot,
    useCallback(() => slot.classList.add('painted'), [slot]),
    onFail,
  );
  const [disabled, setDisabled] = useState(button.disabled);

  useEffect(() => {
    const observer = new MutationObserver(() => setDisabled(button.disabled));
    observer.observe(button, { attributes: true, attributeFilter: ['disabled'] });
    return () => observer.disconnect();
  }, [button]);

  return (
    <MetalFx
      variant="button"
      preset="silver"
      theme="dark"
      innerShadow
      ringCssPx={slot.classList.contains('metal-nav') ? 4 : 3}
      paused={!onScreen || (painted && (reduced || disabled))}
    >
      <span ref={face} className="metal-face" aria-hidden="true" />
    </MetalFx>
  );
}

function MetalButton({ slot, plain, onFail }) {
  const link = useRef(null);
  const reduced = useReducedMotion();
  const onScreen = useOnScreen(slot);
  const [hidden, setHidden] = useState(false);
  useMetalBend(link);

  // The page script shows and hides the sticky button by toggling "off" on the plain link it still holds.
  useEffect(() => {
    const sync = () => {
      const off = plain.classList.contains('off');
      slot.classList.toggle('off', off);
      setHidden(off);
    };
    const observer = new MutationObserver(sync);
    observer.observe(plain, { attributes: true, attributeFilter: ['class'] });
    sync();
    return () => observer.disconnect();
  }, [slot, plain]);

  // Once the metal is up its link takes over from the plain one, focus included.
  const takeOver = useCallback(() => {
    const hadFocus = document.activeElement === plain;
    plain.remove();
    if (hadFocus) link.current.focus({ preventScroll: true });
  }, [plain]);
  const painted = useFirstPaint(link, slot, takeOver, onFail);

  return (
    <MetalFx
      variant="button"
      preset="silver"
      theme="dark"
      innerShadow
      ringCssPx={5}
      // Under reduced motion one frame is drawn and then held still.
      paused={!onScreen || (painted && (reduced || hidden))}
    >
      <a
        ref={link}
        className={[...plain.classList].filter((name) => name !== 'off').join(' ')}
        href={plain.getAttribute('href')}
        // The page script listens for data attributes such as data-down and data-ride.
        {...Object.fromEntries([...plain.attributes].filter((a) => a.name.startsWith('data-')).map((a) => [a.name, a.value]))}
        // The page's own markup, copied from the link this one replaces.
        dangerouslySetInnerHTML={{ __html: plain.innerHTML }}
      />
    </MetalFx>
  );
}

/** Puts `slot` where `original` was and renders into `host`. Any failure puts the original back. */
function render(slot, host, original, element) {
  let failed = false;
  let root = null;
  const restore = () => {
    if (failed) return;
    failed = true;
    // React does not allow a root to be unmounted from inside its own effect.
    setTimeout(() => {
      root.unmount();
      slot.replaceWith(original);
    });
  };
  root = createRoot(host, { onUncaughtError: restore });
  root.render(element(restore));
}

function mountRing(button, extra) {
  const slot = document.createElement('div');
  slot.className = extra ? `metal-form ${extra}` : 'metal-form';
  const look = getComputedStyle(button);
  slot.style.setProperty('--metal-r', look.borderRadius);
  slot.style.alignSelf = look.alignSelf;
  const host = document.createElement('span');
  host.setAttribute('aria-hidden', 'true');
  button.replaceWith(slot);
  slot.append(button, host);
  render(slot, host, button, (onFail) => <MetalRing slot={slot} button={button} onFail={onFail} />);
}

function mount(plain, kind) {
  if (kind === 'form') return mountRing(plain);
  if (kind === 'nav') return mountRing(plain, 'metal-nav');
  const slot = document.createElement('span');
  slot.className = `metal-${kind}`;
  slot.style.setProperty('--metal-r', getComputedStyle(plain).borderRadius);
  const host = document.createElement('span');
  host.style.display = 'grid';
  plain.replaceWith(slot);
  slot.append(plain, host);
  render(slot, host, plain, (onFail) => <MetalButton slot={slot} plain={plain} onFail={onFail} />);
}

/** Mounts once the link is near the viewport and not switched off, so hidden views cost nothing. */
function mountWhenShown(plain, kind) {
  let near = false;
  const check = () => {
    if (!near || plain.classList.contains('off')) return;
    nearby.disconnect();
    toggled.disconnect();
    mount(plain, kind);
  };
  const nearby = new IntersectionObserver(
    ([entry]) => {
      // A hidden view has no box, so it never counts as near.
      near = entry.isIntersecting && entry.boundingClientRect.width > 0;
      check();
    },
    { rootMargin: '200px 0px' },
  );
  const toggled = new MutationObserver(check);
  nearby.observe(plain);
  toggled.observe(plain, { attributes: true, attributeFilter: ['class'] });
}

if ('IntersectionObserver' in window && isMetalFxSupported()) {
  setCursorLightConfig({ cursor: false });
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  for (const [selector, kind] of window.METAL ?? []) {
    for (const button of document.querySelectorAll(selector)) mountWhenShown(button, kind);
  }
}
