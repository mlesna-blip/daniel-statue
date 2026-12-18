// v11o: loading screen. Full: a dark Babylonian screen (glazed-brick wall, frieze bands) with a clay tablet whose
// incised wedges bake to a fired colour as the statue loads; it fades away and the statue fades in.
// Mini: after a statue swap (or while one is starting) only a small tablet sits over the black swap fade.
const WEDGES = (() => { let s = ''; for (let r = 0; r < 3; r++) for (let i = 0; i < 15; i++) { const x = 9 + i * 12.4 + (r % 2) * 5, y = 13 + r * 15, k = (i * 7 + r * 3) % 4;
  s += k === 0 ? `<path d="M${x} ${y}l6 -3v6z"/>` : k === 1 ? `<path d="M${x} ${y - 3}h6l-3 7z"/>` : k === 2 ? `<path d="M${x} ${y}l6 -3v6z"/><path d="M${x + 6} ${y - 1}h3v2h-3z"/>` : `<path d="M${x + 1} ${y - 4}l4 2l-4 2z"/><path d="M${x + 4} ${y}h4v1.5h-4z"/>`; } return s; })();
const TABLET = `<svg class="lt-svg" viewBox="0 0 200 58" preserveAspectRatio="none"><defs><clipPath id="ltc"><rect class="lt-clip" x="0" y="0" width="0" height="58"/></clipPath></defs>
<rect x="1" y="1" width="198" height="56" rx="9" class="lt-body"/><g class="lt-w">${WEDGES}</g><g clip-path="url(#ltc)"><rect x="1" y="1" width="198" height="56" rx="9" class="lt-fired"/><g class="lt-wf">${WEDGES}</g></g>
<rect x="1" y="1" width="198" height="56" rx="9" class="lt-edge"/></svg>`;
// v24: the progress is a Babylonian wall relief (lions and guards) that scrolls past inside a feathered window;
// --p (0..1) slides it by one full tile, so the wall's walk is the loading progress.
const STRIP = `<div class="ls-strip" aria-hidden="true"><i style="--p:0"></i></div>`;
export function createLoader() {
  const T = s => (window.__tr ? window.__tr(s) : s);
  let mini = false; try { mini = !!sessionStorage.getItem('dan2-resume'); } catch (e) { }
  const el = document.createElement('div'); el.id = 'loadscr'; if (mini) el.className = 'mini';
  el.innerHTML = `  <div class="ls-in"><div class="ls-t">${T('Raising the image')}</div>${STRIP}<div class="ls-p">0%</div><div class="ls-s">${T('Daniel 2 · The Great Image')}</div></div><div class="ls-by"><div class="ls-by-a">${T('Daniel foretold it. History confirmed it.')}</div><div class="ls-by-b">${T('Crafted by')}</div><img src="img/daystar-logo.png?v=20261218light3" alt="DayStar Media Labs" draggable="false"></div>`;
  document.body.appendChild(el);
  const strip = el.querySelector('.ls-strip i'), pct = el.querySelector('.ls-p'); let shown = 0, goal = 0, raf = 0;
  // v25: the wall walks at one steady speed on the clock (about 18 s end to end), not with the jumpy load progress; it rests at its end if loading takes longer.
  const T0 = performance.now(), WALK = 18000; let walkRaf = 0; const walk = () => { if (!el.isConnected) return; const w = Math.min(1, (performance.now() - T0) / WALK); strip.style.setProperty('--p', w.toFixed(4)); strip.style.setProperty('--b', (.9 + .14 * Math.sin(Math.PI * w)).toFixed(3)); if (w < 1) walkRaf = requestAnimationFrame(walk); }; if (!new URLSearchParams(location.search).get('holdload')) walk();
  const tick = () => { shown += (goal - shown) * .18; if (Math.abs(goal - shown) < .002) shown = goal; pct.textContent = Math.round(shown * 100) + '%'; raf = shown < goal ? requestAnimationFrame(tick) : 0; };
  const set = f => { goal = Math.max(goal, Math.min(1, f)); if (!raf) raf = requestAnimationFrame(tick); };
  const hold = new URLSearchParams(location.search).get('holdload'); // test hook: ?holdload=0.6 freezes the screen at 60%
  if (hold) { const h = +hold; return { set: () => {}, done: () => { goal = h; shown = h * .999; tick(); strip.style.setProperty('--p', h); return new Promise(() => {}); }, mini }; }
  // v17c: as the screen is about to go, clouds flow in over it (~1.3 s), then a short fade through black into the scene.
  // The black veil is a sibling of the loading screen so it can stay while the loading screen is removed underneath it.
  // eve12: when loading finishes, an "Enter the dream" button waits for the visitor's click; that click is the user gesture browsers need before music may play (sound is on by default)
  const gate = () => new Promise(res => { const q = new URLSearchParams(location.search); if (mini || q.has('static') || q.has('noenter') || q.has('presenter')) return res();
    const st = document.createElement('style'); st.textContent = '#loadscr .ls-enter{margin:18px auto 0;display:block;font:400 13px Cinzel,"Cormorant SC",serif;letter-spacing:.24em;text-transform:uppercase;color:#f3e6cc;background:rgba(12,8,6,.45);border:1px solid rgba(232,194,122,.6);padding:13px 30px;cursor:pointer;opacity:0;animation:lsEnter .7s ease .1s forwards;transition:background .2s,border-color .2s,color .2s}#loadscr .ls-enter:hover,#loadscr .ls-enter:focus-visible{background:rgba(232,194,122,.18);border-color:#e8c27a;color:#fff;outline:none}@keyframes lsEnter{to{opacity:1}}'; document.head.appendChild(st);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ls-enter'; b.textContent = T('Enter'); /* eve17: CTA is just 'Enter' */ pct.style.display = 'none'; pct.after(b); window.__enterBtn = b; setTimeout(() => b.focus({ preventScroll: true }), 150);
    b.addEventListener('click', () => { try { window.__v9unlock && window.__v9unlock({ type: 'pointerdown' }); } catch (e) { } b.disabled = true; window.__entered = true; res(); }, { once: true }); });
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
  el.innerHTML = `<div class="ls-in"><div class="ls-t">${T(name || 'Raising the image')}</div>${STRIP}<div class="ls-p"></div></div>`;
  document.body.appendChild(el); const strip = el.querySelector('.ls-strip i'); let w = 0; const go = () => { w = Math.min(.6, w + .006); strip.style.setProperty('--p', w); if (el.isConnected) requestAnimationFrame(go); }; go();
};
