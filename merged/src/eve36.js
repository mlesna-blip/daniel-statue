// eve36: Tab only cycles through interactive elements that are visible and on screen.
// Right before the browser moves focus (Tab keydown), every focusable element that is hidden (display/visibility/opacity 0,
// pointer-events none, inert view) or outside the viewport gets tabindex=-1; it gets its own tabindex back once it shows again.
// (scrolling panels are keyboard-focusable in Chrome, so the site's flyouts / cards are swept too)
const SEL = 'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"], #cleave, #codex, #srcpan, #tale, #talelist, #dtab, #btab, #quiz, #credits, #pm-card, #pm-schcard, #hist .card, #ui .panel, #statue-menu';
function shown(el) {
  if (el.closest('[inert],[aria-hidden="true"]')) return false;
  if (el.checkVisibility) { if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) return false; }
  else if (!el.getClientRects().length) return false;
  const cs = getComputedStyle(el); if (cs.pointerEvents === 'none' || cs.visibility !== 'visible' || +cs.opacity === 0) return false;
  const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
  if (r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight) return false;
  // inside a scrolling box (cards, panels): skip it if it is scrolled out of that box
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const s = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(s.overflowY + s.overflowX)) { const q = p.getBoundingClientRect(); if (r.bottom <= q.top || r.top >= q.bottom || r.right <= q.left || r.left >= q.right) return false; }
    if (+s.opacity === 0) return false;
  }
  return true;
}
export function sweepTabOrder() {
  for (const el of document.querySelectorAll(SEL)) {
    if (el.id === 'c' || el.tagName === 'CANVAS') continue;
    const managed = el.hasAttribute('data-tab36');
    if (!managed && el.getAttribute('tabindex') === '-1') continue; // already removed from tab order by its own code
    if (shown(el)) { if (managed) { const o = el.getAttribute('data-tab36'); if (o === '') el.removeAttribute('tabindex'); else el.setAttribute('tabindex', o); el.removeAttribute('data-tab36'); } }
    else if (!managed) { el.setAttribute('data-tab36', el.getAttribute('tabindex') ?? ''); el.setAttribute('tabindex', '-1'); }
  }
}
const CSS = `
/* eve36: phones / narrow windows (Prophecy) — Back stays a compact centred button (as on wide screens), Replay intro sits at the top of the
   left-hand column, Connections and Schools stay stacked vertically under it; the stops strip sits just above the timeline */
/* eve36: with the bigger type the left column (Connections, Schools, Ring labels) is a bit wider so labels stay on one line, and tighter on short screens */
@media (min-width:601px){ #pm-conn{width:200px!important} }
@media (min-width:601px) and (max-height:820px){ #pm-conn{width:230px!important} #pm-conn h4,#pm-sch h4{margin-bottom:6px!important} #pm-conn button,#pm-sch button,#pm-rl button{padding:3px 0!important;font-size:11px!important;letter-spacing:.07em!important;white-space:nowrap} }
@media (max-width:600px),(max-height:450px) and (orientation:landscape){
  body.prophecy #ui .modes{left:50%!important;right:auto!important;width:auto!important;max-width:none!important;transform:translateX(-50%);justify-content:center}
  body.prophecy #ui .modes .pm-back{flex:0 0 auto!important;width:auto!important;padding:8px 22px!important}
  #pm-ui .chips{top:auto!important;bottom:122px!important;left:8px!important;right:8px!important;width:auto!important;height:auto!important;max-height:none!important;flex-direction:row!important;overflow-x:auto;overflow-y:hidden}
  #pm-ui .chips .pm-replay{position:fixed!important;left:8px!important;top:var(--e36-top,140px)!important;width:auto!important;max-width:150px;margin:0!important;padding:7px 12px!important;font-size:11px!important;z-index:2}
  #pm-conn{left:8px!important;top:calc(var(--e36-top,140px) + 46px)!important;bottom:auto!important;width:150px!important;flex-direction:column!important;align-items:stretch!important;padding:4px 8px!important}
  #pm-sch{display:flex!important;left:8px!important;top:var(--e36-sch,330px)!important;width:150px!important}
  #pm-conn button,#pm-sch button{padding:4px 0!important}
  body #pm-conn,body #pm-sch{background:rgba(8,5,3,.78)!important;border-radius:4px;box-sizing:border-box;padding:6px 10px!important}
  #pm-ui .chips{pointer-events:none!important;background:none!important} body #pm-ui .chips .pm-replay{pointer-events:auto!important;background:rgba(8,5,3,.78)!important}
}`;
export function installEve36() {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  // Right-edge counters ("0 / 7" etc.) explained in each icon's tooltip / screen-reader label, in plain words, with the live count
  const TIPS = { 'codex-btn': 'Number codex: {n} of {t} numbers found. Catch the glowing numbers that drift around the statue.',
    'dtab-btn': 'Hidden tablet: {n} of {t} hidden signs found. Look for small glowing star signs hidden around the site.',
    'tales-btn': 'Tales of Daniel: {n} of {t} stories read.' };
  const tr = s => { try { return (window.__tr && window.__tr(s)) || s; } catch (e) { return s; } };
  const tips = () => { for (const id in TIPS) { const b = document.getElementById(id); if (!b) continue; const m = (b.querySelector('span') || {}).textContent; const mm = m && m.match(/(\d+)\s*\/\s*(\d+)/); if (!mm) continue;
    const t = tr(TIPS[id]).replace('{n}', mm[1]).replace('{t}', mm[2]); if (b.title !== t) { b.title = t; b.setAttribute('aria-label', t); } } };
  setInterval(tips, 1000); tips();
  // Statue page: the stone-sequence kingdom timeline at the bottom stays hidden (History has its own timeline)
  const st2 = document.createElement('style'); st2.textContent = 'body:not(.history) #ui .timeline{display:none!important}'; document.head.appendChild(st2);
  // phones: the left column starts under the page title block; Schools follows Connections
  const narrow = matchMedia('(max-width:600px),(max-height:450px) and (orientation:landscape)');
  setInterval(() => { if (!narrow.matches || !document.body.classList.contains('prophecy')) return; const root = document.documentElement;
    const tt = document.querySelector('#ui .title'); const tb = tt && getComputedStyle(tt).display !== 'none' && +getComputedStyle(tt).opacity > 0 ? tt.getBoundingClientRect().bottom : 0;
    const modes = document.querySelector('#ui .modes'); const mb = modes ? modes.getBoundingClientRect().bottom : 44;
    root.style.setProperty('--e36-top', Math.round(Math.max(mb + 10, tb + 12)) + 'px');
    const cn = document.getElementById('pm-conn'); if (cn) { const r = cn.getBoundingClientRect(); if (r.height) root.style.setProperty('--e36-sch', Math.round(r.bottom + 12) + 'px'); } }, 300);
  addEventListener('keydown', e => { if (e.key === 'Tab') sweepTabOrder(); }, true);
  window.__eve36 = { sweepTabOrder };
}
