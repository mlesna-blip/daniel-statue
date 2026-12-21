// v11o: loading screen. Full: a dark Babylonian screen (glazed-brick wall, frieze bands) with a clay tablet whose
// incised wedges bake to a fired colour as the statue loads; it fades away and the statue fades in.
// Mini: after a statue swap (or while one is starting) only a small tablet sits over the black swap fade.
const WEDGES = (() => { let s = ''; for (let r = 0; r < 3; r++) for (let i = 0; i < 15; i++) { const x = 9 + i * 12.4 + (r % 2) * 5, y = 13 + r * 15, k = (i * 7 + r * 3) % 4;
  s += k === 0 ? `<path d="M${x} ${y}l6 -3v6z"/>` : k === 1 ? `<path d="M${x} ${y - 3}h6l-3 7z"/>` : k === 2 ? `<path d="M${x} ${y}l6 -3v6z"/><path d="M${x + 6} ${y - 1}h3v2h-3z"/>` : `<path d="M${x + 1} ${y - 4}l4 2l-4 2z"/><path d="M${x + 4} ${y}h4v1.5h-4z"/>`; } return s; })();
const TABLET = `<svg class="lt-svg" viewBox="0 0 200 58" preserveAspectRatio="none"><defs><clipPath id="ltc"><rect class="lt-clip" x="0" y="0" width="0" height="58"/></clipPath></defs>
<rect x="1" y="1" width="198" height="56" rx="9" class="lt-body"/><g class="lt-w">${WEDGES}</g><g clip-path="url(#ltc)"><rect x="1" y="1" width="198" height="56" rx="9" class="lt-fired"/><g class="lt-wf">${WEDGES}</g></g>
<rect x="1" y="1" width="198" height="56" rx="9" class="lt-edge"/></svg>`;
// launch2: the progress is a Babylonian (sexagesimal) cuneiform counter, 1 .. 60 (60 = fully loaded), drawn as inline SVG wedges
// (vertical nails for 1s, corner hooks / Winkelhaken for 10s; tens on the left, units on the right) so it never depends on a cuneiform font.
const NAIL = (x, y) => '<path d="M' + x + ' ' + y + 'L' + (x + 7) + ' ' + y + 'L' + (x + 5) + ' ' + (y + 3.2) + 'L' + (x + 3.5) + ' ' + (y + 17) + 'L' + (x + 2) + ' ' + (y + 3.2) + 'Z"/>';
const HOOK = (x, y) => '<path d="M' + x + ' ' + y + 'L' + (x + 15) + ' ' + (y + 4.2) + 'L' + (x + 3.2) + ' ' + (y + 8.4) + 'L' + x + ' ' + (y + 4.2) + 'Z"/>';
// digits grouped like on tablets: rows of up to 3
const ROWS = { 1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [3, 2], 6: [3, 3], 7: [3, 3, 1], 8: [3, 3, 2], 9: [3, 3, 3] };
const grpW = (rows, pitch) => Math.max(...rows) * pitch;
export function cuneiform(n) {
  n = Math.max(1, Math.min(60, Math.round(n)));
  if (n === 60) { const k = 1.45, x = -3.5 * k; return '<g transform="scale(' + k + ')"><path d="M' + x + ' -9L' + (x + 7) + ' -9L' + (x + 5) + ' -5.8L' + (x + 3.5) + ' 8L' + (x + 2) + ' -5.8Z"/></g>'; } /* 60: one large upright wedge in the next (sixties) place */
  const t = Math.floor(n / 10), u = n % 10, parts = [];
  const tRows = t ? ROWS[t] : [], uRows = u ? ROWS[u] : [];
  const tw = t ? grpW(tRows, 8.6) : 0, uw = u ? grpW(uRows, 10) : 0, gap = t && u ? 8 : 0, total = tw + gap + uw;
  let x = -total / 2;
  if (t) { const h = tRows.length * 9.6; tRows.forEach((c, r) => { const ox = (grpW(tRows, 8.6) - c * 8.6) / 2; for (let i = 0; i < c; i++) parts.push(HOOK(x + ox + i * 8.6, -h / 2 + r * 9.6)); }); x += tw + gap; }
  if (u) { const h = uRows.length * 20; uRows.forEach((c, r) => { const ox = (uw - c * 10) / 2; for (let i = 0; i < c; i++) parts.push(NAIL(x + ox + i * 10, -h / 2 + r * 20)); }); }
  return parts.join('');
}
const COUNTER = '<div class="ls-cun" aria-hidden="true"><svg viewBox="-36 -34 72 68" preserveAspectRatio="xMidYMid meet"><g class="ls-cun-g"></g></svg></div>';
export function createLoader() {
  const T = s => (window.__tr ? window.__tr(s) : s);
  let mini = false; try { mini = !!sessionStorage.getItem('dan2-resume'); } catch (e) { }
  const el = document.createElement('div'); el.id = 'loadscr'; if (mini) el.className = 'mini';
  el.innerHTML = `  <div class="ls-in">${mini ? '' : `<div class="ls-by-a ls-tag">${T('Daniel foretold it. History confirmed it.')}</div>`}${COUNTER}<div class="ls-p">0%</div><div class="ls-s">${T('Daniel 2 · The Great Image')}</div></div><div class="ls-by"><div class="ls-by-b">${T('Crafted by')}</div><img src="img/daystar-logo-gold.png?v=20261221launch3" alt="DayStar Media Labs" draggable="false"></div>`;
  document.body.appendChild(el);
  const cun = el.querySelector('.ls-cun-g'), pct = el.querySelector('.ls-p'); let shown = 0, goal = 0, raf = 0, lastN = -1;
  // launch3: the cuneiform count no longer follows load progress (it flickered through numerals too fast on quick loads). It advances calmly,
  // one numeral every 360 ms, 1 -> 60 and gently loops, and keeps cycling after the % reaches 100% and Enter appears. It stops when the visitor
  // clicks Enter (or when the loading screen leaves the page). Only the small % readout below tracks the real load progress.
  let cyc = 1, cycT = 0;
  const drawCun = () => { if (cyc !== lastN) { lastN = cyc; cun.innerHTML = cuneiform(cyc); cun.parentNode.parentNode.dataset.n = cyc; } };
  const stopCyc = () => { if (cycT) { clearInterval(cycT); cycT = 0; } };
  if (!mini) cycT = setInterval(() => { if (!el.isConnected) return stopCyc(); cyc = cyc >= 60 ? 1 : cyc + 1; drawCun(); }, 360);
  const tick = () => { shown += (goal - shown) * .18; if (Math.abs(goal - shown) < .002) shown = goal; pct.textContent = Math.round(shown * 100) + '%'; if (mini) { const n = Math.max(1, Math.min(60, Math.ceil(shown * 60 - 1e-6))); if (n !== lastN) { lastN = n; cun.innerHTML = cuneiform(n); } } raf = shown < goal ? requestAnimationFrame(tick) : 0; };
  drawCun();
  const set = f => { goal = Math.max(goal, Math.min(1, f)); if (!raf) raf = requestAnimationFrame(tick); };
  const hold = new URLSearchParams(location.search).get('holdload'); // test hook: ?holdload=0.6 freezes the screen at 60%
  if (hold) { const h = +hold; return { set: () => {}, done: () => { goal = h; shown = h * .999; tick(); return new Promise(() => {}); }, mini }; }
  // v17c: as the screen is about to go, clouds flow in over it (~1.3 s), then a short fade through black into the scene.
  // The black veil is a sibling of the loading screen so it can stay while the loading screen is removed underneath it.
  // eve12: when loading finishes, an "Enter the dream" button waits for the visitor's click; that click is the user gesture browsers need before music may play (sound is on by default)
  const gate = () => new Promise(res => { const q = new URLSearchParams(location.search); if (mini || q.has('static') || q.has('noenter') || q.has('presenter')) return res();
    const st = document.createElement('style'); st.textContent = '#loadscr .ls-enter{margin:18px auto 0;display:block;font:400 13px Cinzel,"Cormorant SC",serif;letter-spacing:.24em;text-transform:uppercase;color:#f3e6cc;background:rgba(12,8,6,.45);border:1px solid rgba(232,194,122,.6);padding:13px 30px;cursor:pointer;opacity:0;animation:lsEnter .7s ease .1s forwards;transition:background .2s,border-color .2s,color .2s}#loadscr .ls-enter:hover,#loadscr .ls-enter:focus-visible{background:rgba(232,194,122,.18);border-color:#e8c27a;color:#fff;outline:none}@keyframes lsEnter{to{opacity:1}}'; document.head.appendChild(st);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ls-enter'; b.textContent = T('Enter'); /* eve17: CTA is just 'Enter' */ pct.after(b); /* launch2: keep 60 / 100% visible above the centred Enter button */ window.__enterBtn = b; setTimeout(() => b.focus({ preventScroll: true }), 150);
    const enter = () => { /* launch2: unlock Web Audio and start the landing intro voiceover synchronously, inside this click (user gesture) */
      try { window.__v9unlock && window.__v9unlock({ type: 'click' }); } catch (e) { }
      window.__entered = true;
      try { window.__enterIntro && window.__enterIntro(); } catch (e) { }
      stopCyc(); /* launch3 */ b.disabled = true; res(); };
    b.addEventListener('click', enter, { once: true }); });
  function done() { set(1); return new Promise(r => setTimeout(async () => {
    await gate();
    /* eve17: no fog/clouds on the loading screen - straight to the short fade through black */
    setTimeout(() => {
      const veil = document.createElement('div'); veil.id = 'loadblack'; document.body.appendChild(veil);
      requestAnimationFrame(() => requestAnimationFrame(() => veil.classList.add('on')));
      setTimeout(() => { el.remove(); veil.classList.add('lift'); setTimeout(() => veil.remove(), 800); r(); }, 480);
    }, 60);
  }, 350)); }
  return { set, done, mini };
}
// small tablet shown over the swap fade before the page reloads with the chosen statue
window.__loadMini = name => {
  const T = s => (window.__tr ? window.__tr(s) : s);
  const el = document.createElement('div'); el.id = 'loadscr'; el.className = 'mini pre';
  el.innerHTML = `<div class="ls-in">${COUNTER}<div class="ls-p"></div></div>`;
  document.body.appendChild(el); const g = el.querySelector('.ls-cun-g'); let w = 0; const go = () => { w = Math.min(.6, w + .006); g.innerHTML = cuneiform(Math.max(1, Math.ceil(w * 60))); if (el.isConnected) requestAnimationFrame(go); }; go();
};
