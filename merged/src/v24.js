// v24: small cross-cutting UI rules.
// 1) One close control everywhere: every panel's close button becomes a single ✕ at the panel's top-LEFT corner (the right edge is
//    where the stacked tool icons sit on phones), with no "Esc" hint. Presenter's exit loses its "Esc" text too.
// 2) Touch wording for the landing hint.
// 3) "The Great Image" title block shows only in Assembled view (fades out quickly elsewhere).
const CLOSERS = ['#hist .card .c-x', '#hist .ev-x', '#srcpan .sp-x', '#tale .tl-x', '#quiz .qz-x', '#cleave .cl-x', '#btab .bt-x', '#codex .cx-x', '#dtab .dt-x', '#credits .cr-x', '#ui .panel .back'];
export function createV24({ director, history }) {
  const T = s => (window.__tr ? window.__tr(s) : s);
  const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  function closers() {
    for (const sel of CLOSERS) for (const b of document.querySelectorAll(sel)) {
      if (b.dataset.x24) continue; b.dataset.x24 = '1'; b.classList.add('x24'); b.textContent = '✕'; b.setAttribute('aria-label', T(sel.includes('.back') ? 'Return' : 'Close')); b.title = b.getAttribute('aria-label');
    }
    const px = document.querySelector('#presenter .pr-x'); if (px && !px.dataset.x24) { px.dataset.x24 = '1'; px.textContent = '✕ ' + T('Exit'); }
    const ph = document.querySelector('#presenter .pr-hint'); if (ph && !ph.dataset.x24) { ph.dataset.x24 = '1'; ph.textContent = touch ? '' : T('← → to step'); }
    const hint = document.querySelector('#ui .hint'); if (hint && touch && !hint.dataset.x24) { hint.dataset.x24 = '1'; hint.textContent = T('Drag to orbit · Pinch to zoom · Tap a section'); }
  }
  closers(); setInterval(closers, 1000);
  // Esc keeps working on desktop; it is simply no longer advertised.
  const title = document.querySelector('#ui .title');
  const sync = () => { const assembled = !history.active && !window.__presenter && (director.state === 'assembled' || (director.state === 'focus' && director.base !== 'exploded')) && director.base !== 'exploded';
    document.body.classList.toggle('no-title', !assembled); };
  setInterval(sync, 150); sync();
  return { closers };
}
