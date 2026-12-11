// Live viewer for the v3 podium mock: boots from plain index.html, starts in History, History/Prophecy switch, year scrubbing, drum turns, camera orbit.
const V = '20261210pm2';
const waitFor = (fn, ms = 240000) => new Promise((res, rej) => { const t0 = performance.now(); const k = () => { if (fn()) res(); else if (performance.now() - t0 > ms) rej(new Error('timeout')); else setTimeout(k, 200); }; k(); });
await waitFor(() => window.__ready && window.__beastsLoaded && window.director && window.__bsh && window.__bsh.items);
await import('./podium-ab.js?v=' + V);
const ab = window.__ab, D = window.director, world = D.world, hist = window.history3d;
const app = document.querySelector('#app');
[...app.children].forEach(c => { if (c.tagName !== 'CANVAS') c.style.display = 'none'; });
const hideChrome = () => [...document.body.children].forEach(c => { if (c !== app && c.id !== 'pm-ui' && c.tagName !== 'SCRIPT' && c.style.display !== 'none') c.style.display = 'none'; });
hideChrome();
document.body.classList.add('pm-live');

const state = { s: 0, target: 0, year: 2026, playing: false };
// year <-> slider fraction (the site's non-linear scale, same as the drum)
const SC = ab.SC;
const fOf = y => { if (y <= SC[0][0]) return 0; for (let i = 1; i < SC.length; i++) if (y <= SC[i][0]) { const [a, fa] = SC[i - 1], [b, fb] = SC[i]; return fa + (y - a) / (b - a) * (fb - fa); } return 1; };
const yOf = f => { for (let i = 1; i < SC.length; i++) if (f <= SC[i][1]) { const [a, fa] = SC[i - 1], [b, fb] = SC[i]; return Math.round(a + (f - fa) / (fb - fa) * (b - a)); } return 2200; };
const Y0 = -605, Y1 = 2200, F0 = fOf(Y0), F1 = fOf(Y1);
const yrTxt = y => y < 0 ? Math.abs(y) + ' BC' : 'AD ' + y;

const css = document.createElement('style'); css.textContent = `
#pm-ui{position:fixed;inset:0;pointer-events:none;font-family:'Cormorant SC','Cormorant Garamond',Georgia,serif;color:#e6cf9a;z-index:50}
#pm-ui .sw{position:absolute;top:18px;left:50%;transform:translateX(-50%);display:flex;gap:0;pointer-events:auto;border:1px solid rgba(214,182,118,.55);border-radius:4px;overflow:hidden;background:rgba(14,10,7,.72)}
#pm-ui .sw button{font:600 17px 'Cormorant SC',serif;letter-spacing:.14em;padding:9px 26px;background:transparent;color:#c9b184;border:0;cursor:pointer}
#pm-ui .sw button.on{background:rgba(214,182,118,.22);color:#f3dfa8}
#pm-ui .bar{position:absolute;left:20px;bottom:20px;width:min(520px,calc(100vw - 40px));display:flex;flex-direction:column-reverse;gap:8px;pointer-events:auto;background:rgba(14,10,7,.72);border:1px solid rgba(214,182,118,.4);border-radius:6px;padding:10px 18px 12px;transition:opacity .4s}
#pm-ui .bar.off{opacity:0;pointer-events:none}
#pm-ui .row{display:flex;align-items:center;gap:10px}
#pm-ui .yr{min-width:104px;font:700 22px 'Cormorant Garamond',serif;color:#f2d48a;text-align:center}
#pm-ui input[type=range]{flex:1;min-width:80px;accent-color:#d6b676}
#pm-ui .bar button{font:600 14px 'Cormorant SC',serif;letter-spacing:.08em;background:rgba(214,182,118,.12);color:#e6cf9a;border:1px solid rgba(214,182,118,.45);border-radius:3px;padding:5px 10px;cursor:pointer}
#pm-ui .chips{display:flex;flex-wrap:wrap;justify-content:flex-start;gap:6px}
#pm-ui .pm-hint{position:absolute;right:20px;bottom:20px;text-align:right;font:500 15px 'Cormorant Garamond',serif;color:rgba(230,207,154,.75);max-width:260px;line-height:1.35}
#pm-ui .pm-ttl{position:absolute;top:20px;left:20px;font:600 15px 'Cormorant SC',serif;letter-spacing:.18em;color:rgba(230,207,154,.8)}
@media (max-width:700px){#pm-ui .pm-hint{display:none}#pm-ui .yr{min-width:90px;font-size:20px}}
`; document.head.appendChild(css);
const ui = document.createElement('div'); ui.id = 'pm-ui';
const CHIPS = [[-605, '605 BC'], [-539, '539 BC'], [-457, '457 BC'], [-331, '331 BC'], [-168, '168 BC'], [31, 'AD 31'], [70, 'AD 70'], [476, 'AD 476'], [538, 'AD 538'], [1798, 'AD 1798'], [1844, 'AD 1844'], [2026, 'AD 2026'], [2120, 'The Stone']];
ui.innerHTML = `<div class="pm-ttl">Podium mock · v4</div>
<div class="sw"><button data-m="h">History</button><button data-m="p">Prophecy</button></div>
<div class="bar off"><div class="row"><button data-a="prev" title="Previous era (←)">◂</button><button data-a="play" title="Play through time (Space)">▶ Play</button><button data-a="next" title="Next era (→)">▸</button>
<div class="yr"></div><input type="range" min="0" max="1000" step="1" aria-label="Year"></div>
<div class="chips">${CHIPS.map(([y, t]) => `<button data-y="${y}">${t}</button>`).join('')}</div></div>
<div class="pm-hint">Drag to orbit · scroll to zoom · ← → step years · Space plays</div>`;
document.body.appendChild(ui);
const $ = s => ui.querySelector(s), range = $('input'), yrEl = $('.yr'), bar = $('.bar'), playBtn = $('[data-a=play]');

function setYear(y, fromSlider) { state.year = Math.max(Y0, Math.min(Y1, y)); if (!fromSlider) range.value = Math.round((fOf(state.year) - F0) / (F1 - F0) * 1000); yrEl.textContent = state.year >= 2050 ? 'The Stone' : yrTxt(state.year); }
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
let fly = null;
function flyTo(pos, tgt, dur = 2.2) { fly = { p0: world.camera.position.clone(), t0: world.controls.target.clone(), p1: pos, t1: tgt, t: 0, dur }; }
function setMode(p) {
  state.target = p ? 1 : 0; bar.classList.toggle('off', !p);
  ui.querySelectorAll('.sw button').forEach(b => b.classList.toggle('on', (b.dataset.m === 'p') === p));
  const y = D.statue.root.position.y;
  if (p) flyTo(new world.camera.position.constructor(0, 60, 214), new world.camera.position.constructor(0, 72, 0));
  else { state.playing = false; playBtn.textContent = '▶ Play'; flyTo(new world.camera.position.constructor(95, 70, 175), new world.camera.position.constructor(0, 30, 0)); }
}
ui.querySelectorAll('.sw button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.m === 'p')));
range.addEventListener('input', () => { state.playing = false; playBtn.textContent = '▶ Play'; setYear(yOf(F0 + range.value / 1000 * (F1 - F0)), true); });
ui.querySelectorAll('[data-y]').forEach(b => b.addEventListener('click', () => { state.playing = false; playBtn.textContent = '▶ Play'; setYear(+b.dataset.y); if (state.target === 0) setMode(true); }));
const step = d => { const ys = CHIPS.map(c => c[0]); const i = d > 0 ? ys.findIndex(y => y > state.year + .5) : ys.length - 1 - ys.slice().reverse().findIndex(y => y < state.year - .5); setYear(ys[Math.max(0, Math.min(ys.length - 1, i < 0 ? (d > 0 ? ys.length - 1 : 0) : i))]); };
$('[data-a=prev]').addEventListener('click', () => step(-1)); $('[data-a=next]').addEventListener('click', () => step(1));
playBtn.addEventListener('click', () => { state.playing = !state.playing; if (state.playing && state.year >= Y1 - 1) setYear(Y0); playBtn.textContent = state.playing ? '❚❚ Pause' : '▶ Play'; });
addEventListener('keydown', e => { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range') return; if (e.key === 'ArrowRight') { step(1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); } else if (e.key === ' ') { if (state.target) playBtn.click(); e.preventDefault(); } else if (e.key.toLowerCase() === 'p') setMode(state.target ? false : true); });
['pointerdown', 'wheel'].forEach(ev => world.renderer.domElement.addEventListener(ev, () => { fly = null; }, { passive: true }));

// start: History, drum flush, statue low
setYear(2026); window.__ab.apply(0, 2026); state.s = 0;
ui.querySelector('[data-m=h]').classList.add('on');
world.camera.position.set(95, 70, 175); world.controls.target.set(0, 30, 0); world.controls.update();

let last = performance.now(), lastKey = '';
function tick(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  hideChrome();
  if (hist && hist.active) { try { hist.pause && hist.pause(); } catch (e) { } }
  if (state.playing) { const f = fOf(state.year) + dt / 45; setYear(f >= F1 ? Y1 : yOf(f)); if (state.year >= Y1) { state.playing = false; playBtn.textContent = '▶ Play'; } }
  const ds = state.target - state.s; if (Math.abs(ds) > 1e-4) state.s += Math.sign(ds) * Math.min(Math.abs(ds), dt / 2.6); else state.s = state.target;
  const key = state.s.toFixed(4) + '|' + state.year; if (key !== lastKey) { lastKey = key; window.__ab.apply(ease(state.s), state.year); }
  if (fly) { fly.t += dt / fly.dur; const k = ease(Math.min(1, fly.t)); world.camera.position.lerpVectors(fly.p0, fly.p1, k); world.controls.target.lerpVectors(fly.t0, fly.t1, k); if (fly.t >= 1) fly = null; }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
window.__pmLive = { state, setYear, setMode, stopFly() { fly = null; } };
