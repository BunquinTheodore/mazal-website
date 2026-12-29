(() => {
  // Large letters carry blank space on their left. Pull each heading back by that much so its ink sits on the page edge.
  const pen = document.createElement('canvas').getContext('2d');
  // Measured at 1000px, because browsers round these numbers to whole pixels. Returned in em.
  const ink = (text) => {
    pen.font = '700 1000px "Inter Display"';
    const m = pen.measureText(text);
    return { left: m.actualBoundingBoxLeft / 1000, right: m.actualBoundingBoxRight / 1000 };
  };
  const fit = document.getElementById('fit');
  const lines = [...fit.querySelectorAll('.line')];
  const TRACK = -0.04;
  const layout = () => {
    document.querySelectorAll('[data-ink]').forEach((el) => {
      el.style.marginLeft = `${ink(el.textContent.trim()[0]).left}em`;
    });
    // "OPEN IT AND LEARN." runs exactly from the left edge to the right edge, each line on its own on a phone.
    const width = fit.parentElement.clientWidth - 2 * parseFloat(getComputedStyle(fit.parentElement).paddingLeft);
    const stacked = getComputedStyle(lines[0]).display === 'block';
    const setSize = (el, text) => {
      const m = ink(text);
      el.style.fontSize = `${width / (m.left + m.right + TRACK * (text.length - 1))}px`;
      el.style.marginLeft = `${m.left}em`;
    };
    [fit, ...lines].forEach((el) => el.removeAttribute('style'));
    if (stacked) lines.forEach((el) => setSize(el, el.textContent.trim()));
    else setSize(fit, fit.textContent.trim());
  };
  // Ask for the font by name: it may not have been requested yet, and its measurements set the sizes.
  document.fonts.load('700 1000px "Inter Display"').finally(layout);
  addEventListener('resize', layout);

  // Remember which files this visitor has opened, on this device only.
  const KEY = 'mazal-guide-opened';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const save = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* private mode: nothing to remember */ } };
  const mark = (a) => {
    a.classList.add('seen');
    a.querySelector('i').textContent = a.hasAttribute('download') ? 'Downloaded' : 'Opened';
  };
  const opened = load();
  document.querySelectorAll('.rows a').forEach((a) => {
    if (opened.includes(a.href)) mark(a);
    const remember = () => { save([...new Set([...load(), a.href])]); mark(a); };
    a.addEventListener('click', remember);
    // A middle click opens a new tab and fires its own event.
    a.addEventListener('auxclick', (event) => { if (event.button === 1) remember(); });
  });
})();
