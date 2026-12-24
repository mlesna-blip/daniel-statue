// Live viewer for the v3 podium mock: boots from plain index.html, starts in History, History/Prophecy switch, year scrubbing, drum turns, camera orbit.
const V = '20261224launch1';
const waitFor = (fn, ms = 240000) => new Promise((res, rej) => { const t0 = performance.now(); const k = () => { if (fn()) res(); else if (performance.now() - t0 > ms) rej(new Error('timeout')); else setTimeout(k, 200); }; k(); });
await waitFor(() => window.__ready && window.__beastsLoaded && window.director && window.__bsh && window.__bsh.items);
await import('./podium-ab.js?v=' + V); const CARDS = await import('./podium-cards.js?v=' + V);
const ab = window.__ab, D = window.director, world = D.world, hist = window.history3d;
const app = document.querySelector('#app');
// merged: Prophecy is a site mode. While it is active the main header + mode buttons and the sound/narrator/language controls stay; all other chrome is hidden and restored on exit.
const KEEP = new Set(['app', 'ui', 'vctrl', 'pm-ui', 'pm-intro', 'presenter', 'presenter-btn']); /* eve29: Presenter stays visible over Prophecy */ const hiddenEls = new Map();
const hideChrome = () => { [...document.body.children].forEach(c => { if (KEEP.has(c.id) || c.tagName === 'SCRIPT' || c.tagName === 'STYLE' || hiddenEls.has(c)) return; hiddenEls.set(c, c.style.display); c.style.display = 'none'; });
  [...app.children].forEach(c => { if (c.tagName !== 'CANVAS' && !hiddenEls.has(c)) { hiddenEls.set(c, c.style.display); c.style.display = 'none'; } }); };
const showChrome = () => { hiddenEls.forEach((d, c) => (c.style.display = d)); hiddenEls.clear(); };
const PM = { active: false, leaving: null };

let hRise = 0, hMid = 0; const HMAP = {};
const NOW = window.__pmNow || Math.max(new Date().getFullYear(), 2027); /* eve21: present-day stop */
const state = { s: 0, target: 0, year: NOW, playing: false };
// year <-> slider fraction (the site's non-linear scale, same as the drum)
const SC = ab.SC;
const fOf = y => { if (y <= SC[0][0]) return SC[0][1]; for (let i = 1; i < SC.length; i++) if (y <= SC[i][0]) { const [a, fa] = SC[i - 1], [b, fb] = SC[i]; return fa + (y - a) / (b - a) * (fb - fa); } return 1; };
const yOf = f => { for (let i = 1; i < SC.length; i++) if (f <= SC[i][1]) { const [a, fa] = SC[i - 1], [b, fb] = SC[i]; return Math.round(a + (f - fa) / (fb - fa) * (b - a)); } return 2200; };
const Y0 = -625, Y1 = 2200, F0 = fOf(Y0), F1 = fOf(Y1);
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
#pm-ui .pm-snd{position:absolute;top:18px;right:20px;pointer-events:auto;font:600 14px 'Cormorant SC',serif;letter-spacing:.1em;background:rgba(14,10,7,.72);color:#e6cf9a;border:1px solid rgba(214,182,118,.45);border-radius:4px;padding:7px 12px;cursor:pointer}
#pm-card{position:fixed;top:72px;right:22px;width:min(390px,calc(100vw - 44px));max-height:calc(100vh - 110px);max-height:calc(100dvh - 110px);overflow:auto;z-index:60;padding:20px 22px 18px;color:#f3e6cc;font-family:'Cormorant Garamond',Georgia,serif;
 background-image:var(--clay-noise),linear-gradient(180deg,rgba(52,34,22,.93),rgba(22,14,9,.92));background-size:160px 160px,100% 100%;border:1px solid rgba(232,194,122,.28);border-radius:6px 9px 5px 8px/8px 5px 9px 6px;
 box-shadow:inset 0 0 0 1px rgba(232,194,122,.16),inset 0 0 26px rgba(0,0,0,.55),0 18px 40px rgba(0,0,0,.6);opacity:0;transform:translateY(10px);transition:opacity .35s,transform .45s cubic-bezier(.2,.7,.2,1);pointer-events:none}
#pm-card.on{opacity:1;transform:none;pointer-events:auto}
#pm-card .x{position:absolute;top:8px;right:10px;background:none;border:0;color:#d6b676;font:400 26px Georgia,serif;cursor:pointer;line-height:1}
#pm-card .c-era{font-family:Cinzel,'Cormorant SC',serif;font-size:12.5px;letter-spacing:.24em;text-transform:uppercase;color:#e8c27a}
#pm-card .c-title{font-family:Cinzel,'Cormorant SC',serif;font-weight:700;font-size:24px;letter-spacing:.04em;margin:6px 0 0;line-height:1.15}
#pm-card .c-date{font-family:Cinzel,'Cormorant SC',serif;font-size:12.5px;letter-spacing:.18em;margin-top:6px;color:rgba(243,230,204,.6)}
#pm-card .rule{margin:12px 0} /* launch6: thin dim divider with end dots, as on History cards */
#pm-card.on .c-rel{animation:pmRelIn 1.1s cubic-bezier(.2,.7,.2,1) both} @keyframes pmRelIn{from{opacity:0;transform:scale(1.06);filter:sepia(.25) brightness(1.8)}to{opacity:1;transform:none}} /* eve34: History's relief build-in */
#pm-card .c-rel{display:block;width:100%;height:auto;aspect-ratio:760/428;object-fit:contain; /* eve33c: whole relief, no crop */filter:sepia(.25) contrast(1.05) brightness(.9);margin:0 0 10px;border-radius:3px;box-shadow:0 0 0 1px rgba(232,194,122,.22),0 6px 16px rgba(0,0,0,.45)}
#pm-card .refs{font-style:italic;font-size:15.5px;color:#e8c27a;margin-bottom:8px}
#pm-card p{font-size:16.5px;line-height:1.42;margin:0 0 9px;color:rgba(243,230,204,.88)}
#pm-card p.note{font-size:15px;color:rgba(232,210,160,.85);border-left:2px solid rgba(232,194,122,.45);padding-left:9px}
#pm-card p.hist{font-size:14.5px;color:rgba(243,230,204,.7)}
/* eve36: History card template — full-bleed relief, era → date → title rhythm, History's round dark ✕ at the top-left on the relief */
#pm-card .x{top:10px;left:10px;right:auto;width:34px;height:34px;display:flex;align-items:center;justify-content:center;padding:0;border-radius:50%;border:1px solid rgba(232,194,122,.45);background:rgba(12,8,5,.72);color:#f0d6a4;font:400 15px/1 system-ui,sans-serif;z-index:6;box-shadow:0 2px 8px rgba(0,0,0,.5)}
#pm-card .x:hover{border-color:#e8c27a;color:#fff;background:rgba(40,24,12,.9)}
@media (pointer:coarse){#pm-card .x{width:40px;height:40px;font-size:17px}}
#pm-card .c-relw{overflow:hidden;margin:-20px -22px 16px;border-radius:5px 8px 0 0;border-bottom:1px solid rgba(232,194,122,.25)} /* eve37: the relief's build-in scale is clipped here, so it never grows the card's scroll height (no flash scrollbar on open) */
#pm-card .c-rel{width:100%;max-width:none;margin:0;border-radius:0;box-shadow:none}
#pm-card.norel{padding-top:54px}
#pm-card .rev-cta{margin:14px 0 0;text-align:center}
#pm-card .rev-cta-div{height:1px;margin:0 0 12px;background:linear-gradient(90deg,rgba(196,48,24,0) 0%,rgba(196,48,24,.55) 28%,rgba(240,110,60,.95) 50%,rgba(196,48,24,.55) 72%,rgba(196,48,24,0) 100%);box-shadow:0 0 8px rgba(217,62,30,.45)}
#pm-card p.rev-cta-t{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:16.5px;line-height:1.35;margin:0 0 11px;color:rgba(246,214,190,.9)}
#pm-card .rev-cta-b{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:9px;max-width:100%;padding:10px 22px 11px;border-radius:4px;cursor:pointer;font-family:Cinzel,'Cormorant SC',serif;font-weight:600;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#fbe3cf;background:linear-gradient(180deg,#8e2214 0%,#6a170d 48%,#47100a 100%);border:1px solid rgba(232,120,78,.75);box-shadow:inset 0 1px 0 rgba(255,190,150,.28),inset 0 -2px 6px rgba(30,4,2,.6),0 0 10px rgba(196,48,24,.45),0 0 26px rgba(160,30,16,.28),0 3px 10px rgba(0,0,0,.55);text-shadow:0 1px 2px rgba(20,2,0,.8);transition:box-shadow .35s ease,border-color .35s ease,background .35s ease,transform .12s ease,color .35s ease}
#pm-card .rev-cta-b i{font-style:normal;font-family:'Cormorant Garamond',Georgia,serif;font-size:17px;line-height:1;color:#ffb28a;transition:transform .3s ease}
#pm-card .rev-cta-b:hover,#pm-card .rev-cta-b:focus-visible{color:#fff3e8;border-color:#ff9a6a;background:linear-gradient(180deg,#a82a18 0%,#7c1b0f 48%,#52130b 100%);box-shadow:inset 0 1px 0 rgba(255,205,170,.38),inset 0 -2px 6px rgba(30,4,2,.6),0 0 16px rgba(230,70,36,.75),0 0 40px rgba(196,48,24,.5),0 3px 12px rgba(0,0,0,.55);outline:none}
#pm-card .rev-cta-b:hover i{transform:translateX(3px)}
#pm-card .rev-cta-b:active{transform:translateY(1px) scale(.985);box-shadow:inset 0 2px 6px rgba(20,2,0,.7),0 0 12px rgba(217,62,30,.6)}

#pm-card .c-era{font-size:12px}
#pm-card .c-date{font-size:13px;letter-spacing:.2em;margin-top:10px}
#pm-card .c-title{font-size:23px;letter-spacing:.05em;margin:4px 0 0}
#pm-card p.hist b,#pm-card p.note b{font-family:Cinzel,'Cormorant SC',serif;font-size:12.5px;letter-spacing:.16em;font-weight:600;color:#e8c27a}
@media (max-width:700px){#pm-ui .pm-hint{display:none}#pm-ui .yr{min-width:90px;font-size:20px}}
`; document.head.appendChild(css);
const ui = document.createElement('div'); ui.id = 'pm-ui';
const CHIPS = [[-625, 'The Dream'], [-605, '605 BC'], [-586, '586 BC'], [-539, '539 BC'], [-480, '480 BC'], [-457, '457 BC'], [-331, '331 BC'], [-323, '323 BC'], [-301, '301 BC'], [-168, '168 BC'], [27, 'AD 27'], [31, 'AD 31'], [34, 'AD 34'], [70, 'AD 70'], [476, 'AD 476'], [508, 'AD 508'], [538, 'AD 538'], [1496, 'AD 1496'], [1798, 'AD 1798'], [1844, 'AD 1844'], [NOW, 'AD ' + NOW], [2120, 'The Stone']]; window.__pmStops = CHIPS.map(([y]) => y === NOW ? 'now' : y); /* fix1: the unlock pool counts exactly the stops shown here */
ui.innerHTML = `<div class="bar off"><div class="row"><div class="yr" hidden></div><input type="range" min="0" max="1000" step="1" aria-label="Year"></div></div>
<div class="chips off" role="group" aria-label="Prophecy stops"><button data-a="intro" class="pm-replay" type="button" title="Replay intro" aria-label="Replay intro"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4.5v4.6h4.6"/></svg><span>Replay intro</span></button>${CHIPS.map(([y, t]) => `<button data-y="${y}">${t}</button>`).join('')}</div>
<div class="pm-hint">Click a ring for details · drag a ring to turn it · drag elsewhere to orbit · ← → step · Space plays</div><button class="pm-snd" title="Music on/off" hidden>♪ Sound on</button>`;
ui.style.display = 'none';
document.body.appendChild(ui);
const $ = s => ui.querySelector(s), range = $('input'), yrEl = $('.yr'), bar = $('.bar'), chipsEl = $('.chips');
// eve9: Prophecy reuses History's play/pause button (same markup + clay look, see style.css rules for `.pm-pp`); it sits in the bottom-left control cluster (#vctrl) exactly where History puts it
const playBtn = document.createElement('button'); playBtn.className = 'pp pm-pp'; playBtn.dataset.a = 'play'; playBtn.setAttribute('aria-label', 'Play'); playBtn.title = 'Play (Space)';
playBtn.innerHTML = '<svg viewBox="0 0 40 40"><circle class="ring" cx="20" cy="20" r="18.5"/><path class="i-play" d="M16 12.5 L28 20 L16 27.5Z"/><g class="i-pause"><rect x="14" y="12.5" width="4" height="15" rx="1"/><rect x="22" y="12.5" width="4" height="15" rx="1"/></g></svg>';
const ppState = document.createElement('div'); ppState.className = 'pp-state pm-state'; ppState.textContent = 'Paused';
const setPlay = on => { playBtn.classList.toggle('on', !!on); playBtn.title = on ? 'Pause (Space)' : 'Play (Space)'; playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play'); ppState.textContent = on ? 'Playing' : 'Paused'; };
// eve10: ◂ ▸ sit either side of the play button (smaller clay buttons, same style); the "Paused/Playing" label stays under the play button
const ppWrap = document.createElement('span'); ppWrap.className = 'pm-ppw'; ppWrap.append(playBtn, ppState);
const mkPv = (dir) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pv pm-pv'; b.dataset.a = dir; b.title = dir === 'prev' ? 'Previous stop (←)' : 'Next stop (→)'; b.setAttribute('aria-label', b.title);
  b.innerHTML = dir === 'prev' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6.5 9 12l5.5 5.5"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6.5 15 12l-5.5 5.5"/></svg>'; return b; };
const prevBtn = mkPv('prev'), nextBtn = mkPv('next');
const mountPP = () => { const vc = document.getElementById('vctrl'); if (vc) { vc.insertBefore(nextBtn, vc.firstChild); vc.insertBefore(ppWrap, nextBtn); vc.insertBefore(prevBtn, ppWrap); } };
const unmountPP = () => { ppWrap.remove(); prevBtn.remove(); nextBtn.remove(); };
// eve9: the stop list is a vertical stack on the left; the current stop wears the site's selected look (.on)
let stopIdx = -2;
function markStop() { const ys = CHIPS.map(c => c[0]); prevBtn.disabled = state.year <= ys[0] + .5; nextBtn.disabled = state.year >= ys[ys.length - 1] - .5; let i = -1; for (let k = 0; k < ys.length; k++) if (ys[k] <= state.year + .5) i = k; if (i === stopIdx) return; stopIdx = i;
  [...chipsEl.querySelectorAll('[data-y]')].forEach((b, k) => { b.classList.toggle('on', k === i); if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  const cur = chipsEl.querySelectorAll('[data-y]')[i]; if (cur && chipsEl.scrollHeight > chipsEl.clientHeight + 2) { const a = cur.offsetTop - chipsEl.offsetTop, h = chipsEl.clientHeight; if (a < chipsEl.scrollTop || a + cur.offsetHeight > chipsEl.scrollTop + h) chipsEl.scrollTop = Math.max(0, a - h / 2 + cur.offsetHeight / 2); } }

// ---------- weighted rotation: jumps tween with ease-in-out (duration grows with angle, avg <= ~90 deg/s); slider/play follow a damped spring
const rot = { shown: ab.phiOf(NOW), tw: null }, offs = {}, offTw = {};
const easeIO = t => -(Math.cos(Math.PI * t) - 1) / 2; // sine ease-in-out: peak speed only ~1.6x the average, so it feels heavy but never snaps
const durFor = d => (state.playing ? 1.6 : 1) * Math.min(3.2, Math.max(1.4, Math.abs(d) / 55)); /* eve19: slower moves during the Play tour */
const RING_ORDER = ['y1290', 'y1260', 'd2300', 'w70', 'L', 'd7', 'd8', 'd11', 'rev']; // bottom -> top; the stagger runs from the ring that moves first
function rotTo(phi, stagger) { const d = phi - rot.shown; if (Math.abs(d) < .05) { rot.tw = null; return; } const now = performance.now();
  const base = {}; RING_ORDER.forEach(id => (base[id] = rotAt(id, now)));
  const order = d > 0 ? RING_ORDER.slice().reverse() : RING_ORDER; const delay = {}; let acc = 0; order.forEach((id, i) => { delay[id] = acc; acc += 40 + Math.random() * 40; });
  rot.tw = { a: rot.shown, b: phi, t0: now, dur: durFor(d), stagger: !!stagger, delay, base }; if (stagger) grindStart(2.6); else grindStart(1); }
let follow = false;
function setYear(y, fromSlider, jump = !fromSlider) { pendingRoar = null; const prevYear = state.year; state.year = Math.max(Y0, Math.min(Y1, y)); if (!fromSlider) range.value = Math.round((fOf(state.year) - F0) / (F1 - F0) * 1000); range.style.setProperty('--p', (range.value / 10) + '%'); yrEl.textContent = state.year >= 2050 ? 'The Stone' : state.year > NOW ? 'Time not revealed' : yrTxt(state.year);
  if (jump) { follow = false; rotTo(ab.phiOf(state.year), wantStagger); } else { follow = true; rot.tw = null; } wantStagger = false; markStop(); }
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
let fly = null;
const RISE_VOL = .166; // eve22: podium-rise.mp3 re-cut 4 dB quieter (it clipped on the last hit) with its echo tail completed and faded to silence; same loudness as the old .105
const RISE = { total: 5.2, main: 4.6, delay: { d2300: .3, y1260: .3, y1290: .6 }, maxD: .6, simple: false }; // ring ids: see RING_ORDER; groups: [w70 L d7 d8 d11] + [d2300 y1260] 0.3 s late + [y1290] 0.6 s late
function flyTo(pos, tgt, dur = 2.2) { fly = { p0: world.camera.position.clone(), t0: world.controls.target.clone(), p1: pos, t1: tgt, t: 0, dur }; }
// ---------- music: the Prophecy track layered over the site ambience
let duckMul = 1, crossDuck = 1; /* eve12: the AD 31 darkness ducks the music to near silence */
const music = new Audio('audio/prophecy-track.mp3?v=' + V); music.loop = true; music.preload = 'none'; music.volume = 0; const MVOL = .7; let mTarget = 0, muted = false;
const sndBtn = $('.pm-snd'); let fade = { v0: 0, v1: 0, t0: 0 };
function fadeTo(v) { if (fade.v1 === v) return; fade = { v0: music.volume, v1: v, t0: performance.now() }; }
setInterval(() => { const siteOn = !!(window.__v9 && window.__v9.on); if (muted === siteOn) { muted = !siteOn; if (muted) [...active].forEach(a => a.pause()); else if (mTarget > 0 && music.paused) music.play().catch(() => { }); } const mv = muted ? 0 : mTarget; fadeTo(mv); const k = Math.min(1, (performance.now() - fade.t0) / 2000); // ~2 s fades on the wall clock
  music.volume = Math.max(0, Math.min(1, fade.v0 + (fade.v1 - fade.v0) * k)) * duckMul * crossDuck; if (k >= 1 && fade.v1 === 0 && !music.paused) music.pause(); }, 50);
function syncSnd() { sndBtn.textContent = muted ? '♪ Sound off' : '♪ Sound on'; sndBtn.classList.toggle('off', muted); }
sndBtn.addEventListener('click', () => { muted = !muted; if (muted) [...active].forEach(a => a.pause()); syncSnd(); const site = document.querySelector('.snd, #snd-g'); if (window.__v9 && site && window.__v9.on === muted) site.click(); if (!muted && mTarget > 0 && music.paused) music.play().catch(() => { }); });
let lastRoarAt = -1e9, roarNow = null, armed = false; ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => (armed = true), { capture: true, once: true }));
function roar(id, why) { const r = ROARS[id]; if (!r || muted) return false; const t = performance.now(); if (t - lastRoarAt < ROAR_DEBOUNCE) return false; lastRoarAt = t;
  if (roarNow) fadeOutSfx(roarNow, 250); roarNow = playSfx(r.a, r.vol); window.__roarPend = t; window.__roarNow = roarNow; if (roarNow) { const ra = roarNow; ra.addEventListener('playing', () => { if (window.__roarNow === ra) { window.__roarAt = performance.now(); window.__roarPend = 0; } }, { once: true }); } else window.__roarPend = 0; /* eve17: the head start is timed from when the roar is actually audible ('playing'), not from play() - roars load on first use and could start 1-3 s late */ /* eve16: History narration waits for the roar */ (window.__roarLog = window.__roarLog || []).push([Math.round(t), id, why]); return true; }
window.__roar = roar;
window.__histRoarWill = m => !!(armed && !muted && hist && hist.active && !PM.active && HIST_BEAST[m] && ROARS[HIST_BEAST[m]]); window.__roarFade = ms => { if (roarNow) fadeOutSfx(roarNow, ms || 700); };
addEventListener('beast:rise', e => { if (!(hist && hist.active && !PM.active)) return; const id = e.detail.id;
  if (window.__prologue) { /* eve30: the lion no longer roars over the opening crawl; it roars when the Babylon section actually starts */ const wait = () => { if (!(hist && hist.active) || PM.active) return; if (window.__prologue) return setTimeout(wait, 150); setTimeout(() => { if (armed && hist.active && !PM.active && HIST_BEAST[hist.metal] === id) roar(id, 'history'); }, 400); }; return wait(); }
  if (armed) roar(id, 'history'); }); // eve9: History: each beast roars as it rises for its empire
let stoneAt = -1e9; window.__stoneSfx = () => { const t = performance.now(); if (PM.active && t - stoneAt < 30000) return null; stoneAt = t; return (window.__stoneA = playSfx(SFX.stone, PM.active ? .34 : .8)); }; /* eve16: one stone strike per pass in Prophecy */ /* eve11: Prophecy only, -40% */ // the stone strike: see wrapper below
{ const orig = D.playStone; if (orig) D.playStone = function (seek = null) { const tl = orig.call(this, seek); if (tl && seek === null) tl.call(() => window.__stoneSfx(), [], Math.max(0, 3 - STONE_HIT)); return tl; }; } // impact is at timeline t=3.0 in transitions.js playStone
// era-start roars (Prophecy): armed by the arrow keys / buttons / chips; fires once the drum has stopped on the start year of Babylon, Medo-Persia, Greece or Rome
const ROAR_ERAS = { babylon: -605, persia: -539, greece: -331, rome: -168 }; let pendingRoar = null;
function armEraRoar() { pendingRoar = null; if (state.target !== 1) return; const k = ab.kingAt(state.year); if (k && k.beast && ROAR_ERAS[k.id] === state.year) pendingRoar = { id: k.beast, year: state.year }; }
function setMode(p) {
  if ((p ? 1 : 0) !== state.target) { RISE.simple = state.s > .001 && state.s < .999; playSfx(SFX.rise, RISE_VOL); } // v9: podium rise/lower sound
  state.target = p ? 1 : 0; bar.classList.toggle('off', !p); chipsEl.classList.toggle('off', !p);
  ui.querySelectorAll('.sw button').forEach(b => b.classList.toggle('on', (b.dataset.m === 'p') === p));
  mTarget = p ? MVOL : 0; if (p && music.paused) music.play().catch(e => console.warn('music', e.message));
  const V3 = world.camera.position.constructor, PR = !!window.__presenter; /* eve29: Presenter frames the drum higher and further back so its text panel does not cover it */
  if (p) flyTo(PR ? new V3(0, 30, 132) : new V3(0, 6, 116), PR ? new V3(0, 27, 0) : new V3(0, 69.6, 0)); /* eve34: landing closer and lower, looking up at the drum (Victor's reference shot; was 0,62.5,223 -> 0,74.5,0) */ /* eve32: Presenter closer still (was 0,36,168 -> 0,30,0) */ /* eve31: Presenter zooms in on the drum; the statue is cropped by the top edge */ /* eve26: framing for the taller stack (Revelation ring on top): +2.5 up, a little further back (was 0,60,214 -> 0,72,0) */
  else { state.playing = false; setPlay(false); closeCard(); fly = null; }
}
ui.querySelectorAll('.sw button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.m === 'p')));
range.addEventListener('input', () => { range.style.setProperty('--p', (range.value / 10) + '%'); state.playing = false; setPlay(false); setYear(yOf(F0 + range.value / 1000 * (F1 - F0)), true); });
ui.querySelectorAll('[data-y]').forEach(b => b.addEventListener('click', () => { state.playing = false; setPlay(false); setYear(+b.dataset.y); if (state.target === 0) setMode(true); armEraRoar(); }));
const tourSkip = () => { if (state.playing) { TOUR.phase = 'hold'; TOUR.settledAt = 0; TOUR.voSeen = false; TOUR.doneAt = 0; } }; let wantStagger = false; const TOUR = { phase: 'idle' }; const step = d => { const ys = CHIPS.map(c => c[0]); if ((d < 0 && state.year <= ys[0] + .5) || (d > 0 && state.year >= ys[ys.length - 1] - .5)) return; /* eve11: no wrap at either end */ wantStagger = true; setTimeout(armEraRoar, 0); const i = d > 0 ? ys.findIndex(y => y > state.year + .5) : ys.length - 1 - ys.slice().reverse().findIndex(y => y < state.year - .5); setYear(ys[Math.max(0, Math.min(ys.length - 1, i < 0 ? (d > 0 ? ys.length - 1 : 0) : i))]); };
prevBtn.addEventListener('click', () => { arrivedHow = 'step'; playSfx(SFX.click, .55); step(-1); if (state.playing) { TOUR.phase = 'hold'; TOUR.settledAt = 0; TOUR.voSeen = false; TOUR.doneAt = 0; } }); nextBtn.addEventListener('click', () => { arrivedHow = 'step'; playSfx(SFX.click, .55); step(1); if (state.playing) { TOUR.phase = 'hold'; TOUR.settledAt = 0; TOUR.voSeen = false; TOUR.doneAt = 0; } });
playBtn.addEventListener('click', () => { state.playing = !state.playing; wantStagger = state.playing; if (state.playing && state.year >= Y1 - 1) setYear(Y0); setPlay(state.playing); playSfx(SFX.click, .55); });
addEventListener('keydown', e => { if (!PM.active) return; if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return;
  if (e.key === 'Escape') { if (intro.on) introClose(); else closeCard(); e.stopImmediatePropagation(); return; }
  if (e.key === 'p' || e.key === 'P') { e.stopImmediatePropagation(); return; } // merged: P (presenter) is off inside Prophecy
  if (intro.on) return;
  if (e.key === 'ArrowRight') { step(1); tourSkip(); e.preventDefault(); e.stopImmediatePropagation(); } else if (e.key === 'ArrowLeft') { step(-1); tourSkip(); e.preventDefault(); e.stopImmediatePropagation(); } else if (e.key === ' ') { playBtn.click(); e.preventDefault(); e.stopImmediatePropagation(); } }, true);
['pointerdown', 'wheel'].forEach(ev => world.renderer.domElement.addEventListener(ev, () => { fly = null; }, { passive: true }));

// ---------- event cards
const card = document.createElement('div'); card.id = 'pm-card'; ui.appendChild(card);
/* eve29: History-page reliefs reused on Prophecy cards where the event is the same (stop year or Daniel 2 kingdom) */
const RELIEF_STOP = { '-605': 0, '-586': 1, '-539': 'p539' /* eve32: own relief - Belshazzar's feast, the writing on the wall, Persians at the gate */, '-331': 5, '-323': 6, '-301': 7, 70: 11 }, RELIEF_ERA = { babylon: 0, persia: 2, greece: 5, rome: 8, divided: 13 };
function reliefOf(info) { if (info.stopY != null) return RELIEF_STOP[info.stopY]; for (const k in RELIEF_ERA) if (CARDS.ERA && CARDS.ERA[k] === info.card) return RELIEF_ERA[k]; return null; }
function closeCard() { card.classList.remove('on'); ab.setHL && ab.built && ab.setHL(null); pinned = null; window.__pmSel = null; }
let pinned = null;
const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
/* eve29: Kids guide -> kids card text (en/ru/es) */
const KIDS = {}; const kidsData = () => { const l = window.__LANG || 'en'; if (!['en', 'ru', 'es', 'pt', 'fr'].includes(l)) return null; if (!(l in KIDS)) { KIDS[l] = null; fetch(`data/kids/${l}.json?v=${V}`).then(r => r.json()).then(d => { KIDS[l] = d; if (pinned) openCard(pinned); }).catch(() => {}); } return KIDS[l]; };
function kidsOf(info) { const n = window.v7 && window.v7.narr; if (!n || n.choice !== 'kids') return null; const d = kidsData(); if (!d) return null;
  if (info.stopY != null) return d.stops[info.stopY === NOW ? 'now' : String(info.stopY)] || null;
  if (CARDS.ERA) for (const k in CARDS.ERA) if (CARDS.ERA[k] === info.card) return (d.era && d.era[k]) || null;
  const rk = ringKey(info); if (rk) return (d.rings && d.rings[rk]) || null; return null; }
/* eve32: kids text + voice for the ring cards (whole ring and each cell) */
function ringKey(info) { if (CARDS.RINGS) for (const k in CARDS.RINGS) if (CARDS.RINGS[k] && CARDS.RINGS[k] === info.card) return k; return null; }
function ringVO(info) { const n = window.v7 && window.v7.narr; const rk = ringKey(info); if (!rk || !n || !n.on || muted) return; if (n.choice === 'interp') return n.speak('', 'pr-' + rk, 'interp'); /* eve34 */ if (n.choice !== 'kids' || !kidsOf(info)) return; n.speak('', 'pr-' + rk, 'kids'); }
{ let hooked = false; const hk = () => { if (hooked) return; const n = window.v7 && window.v7.narr; if (n && n.onChange) { hooked = true; n.onChange(() => { if (pinned && card.classList.contains('on')) openCard(pinned); }); } else setTimeout(hk, 500); }; hk(); }
/* SPGT-20: dedicated dive-deeper section on every Revelation ring card (ring title and each Revelation cell). Placeholder button: no navigation yet. */
const REV_CTA = { en: ['Go deeper into the seven churches, seals, and trumpets.', 'Explore the Revelation Timeline'], ru: ['Углубитесь в историю семи церквей, печатей и труб.', 'Открыть хронологию Откровения'], es: ['Profundiza en las siete iglesias, los sellos y las trompetas.', 'Explorar la cronología de Apocalipsis'], pt: ['Aprofunde-se nas sete igrejas, nos selos e nas trombetas.', 'Explorar a cronologia do Apocalipse'], fr: ['Allez plus loin : les sept Églises, les sceaux et les trompettes.', 'Explorer la chronologie de l’Apocalypse'] };
function revCTA(info) { if (!info || !info.rg || !info.rg.userData || info.rg.userData.rid !== 'rev') return ''; const [line, btn] = REV_CTA[window.__LANG] || REV_CTA.en;
  return `<div class="rev-cta"><div class="rev-cta-div" aria-hidden="true"></div><p class="rev-cta-t">${esc(line)}</p><button type="button" class="rev-cta-b"><span>${esc(btn)}</span><i aria-hidden="true">→</i></button></div>`; }
card.addEventListener('click', e => { const b = e.target.closest('.rev-cta-b'); if (b) { e.preventDefault(); e.stopPropagation(); } });
function openCard(info) { let c = info.card; if (!c) return; pinned = info; const kd = kidsOf(info); if (kd) c = { ...c, title: kd.title, text: kd.text, note: null, hist: null };
  /* eve36: same template as History's event card: relief on top (full width), then era, date, title; History's round ✕ on the relief */
  const rel = reliefOf(info); card.classList.toggle('norel', rel == null);
  card.innerHTML = `<button class="x" type="button" title="Close" aria-label="Close">✕</button>${rel != null ? `<div class="c-relw"><img class="c-rel" alt="" loading="lazy" src="data/reliefs/relief_${String(rel).padStart(2, '0')}.jpg?v=${V}"></div>` : ''}<div class="c-era">${esc(info.eyebrow || c.era || '')}</div>${c.date && !String(info.eyebrow || c.era || '').startsWith(c.date) ? `<div class="c-date">${esc(c.date)}</div>` : ''}<div class="c-title">${esc(c.title)}</div><div class="rule"></div>
  ${c.refs ? `<div class="refs">${esc(c.refs)}${window.__LANG === 'ru' && /[“«]/.test(c.text || '') ? ' · Синодальный перевод' : ''}</div>` : ''}<p>${esc(c.text)}</p>${c.note ? `<p class="note">${esc(c.note)}</p>` : ''}${c.hist ? `<p class="hist"><b>HISTORIANS</b> · ${esc(c.hist)}</p>` : ''}${revCTA(info)}`;
  card.querySelector('.x').addEventListener('click', closeCard); card.classList.add('on'); ab.setHL(info.rg, info.a0, info.a1); window.__pmSel = selSpan(info); }
/* eve29: a selected ring cell / kingdom shows its span as a thin colour-coded line above the bottom timeline (window.__pmSel = { y0, y1, col }) */
const ERA_TONE = { babylon: '#a08245', persia: '#857f72', greece: '#7c6248', rome: '#5e5a52', divided: '#6e5a48', stone: '#9a937f' };
const liftTone = hex => { const n = parseInt(String(hex).slice(1), 16); let r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, sa = 0, l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; sa = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
  sa = Math.min(1, sa * 1.6 + .08); l = .64; return `hsl(${Math.round(h * 360)},${Math.round(sa * 100)}%,${Math.round(l * 100)}%)`; };
function selSpan(info) { if (!info || info.stopY != null || !info.rg || info.a0 == null || info.a0 < 0) return null; const rid = info.rg.userData.rid;
  const y0 = Math.max(Y0, yOfPhi(info.a0 / D2R)), y1 = Math.min(Y1, yOfPhi(Math.min(info.a1, ab.END0 * D2R) / D2R)); if (!(y1 > y0)) return null;
  let tone = '#a08245'; if (rid === 'L') { const k = ab.kingAt((y0 + y1) / 2); tone = ERA_TONE[k && k.id] || tone; } else { const c = (ab.SPANS[rid] || { cells: [] }).cells.find(c => (y0 + y1) / 2 >= c[0] && (y0 + y1) / 2 < c[1]); if (c && c[3]) tone = c[3]; }
  return { y0, y1, col: liftTone(tone), rid }; }
const D2R = Math.PI / 180, SLOT1 = ab.SLOT1, END0 = ab.END0;
const yOfPhi = deg => yOf(deg / 330);
const RN = { w70: 'Seventy weeks', d2300: '2,300 days', y1260: '1,260 years', y1290: '1,290 / 1,335', d7: 'Daniel 7', d8: 'Daniel 8', d11: 'Daniel 11–12', rev: 'Revelation' };
function pickInfo(hit) { let o = hit.object; while (o && !(o.userData && o.userData.rid)) o = o.parent; if (!o) return null; const rg = o, rid = rg.userData.rid;
  const lp = rg.worldToLocal(hit.point.clone()); let deg = Math.atan2(lp.x, lp.z) / D2R; deg = (deg + 360) % 360; const isCap = hit.object.userData.cap || deg >= SLOT1 - .2;
  const CA = [(SLOT1 - 360) * D2R, 0];
  if (rid === 'L') {
    if (isCap) return { rg, card: CARDS.ERA.start, a0: CA[0], a1: CA[1] };
    if (deg >= END0 - .5) return { rg, card: CARDS.ERA.end, a0: END0 * D2R, a1: ab.END1 * D2R };
    const y = yOfPhi(deg), k = ab.kingAt(y); return { rg, card: CARDS.ERA[k.id], a0: ab.phiOf(k.y0) * D2R, a1: Math.min(END0, ab.phiOf(k.y1)) * D2R };
  }
  const ring = CARDS.RINGS[rid], eyebrow = RN[rid] || '';
  if (isCap) return { rg, card: ring, eyebrow: 'Ring · ' + eyebrow, a0: CA[0], a1: CA[1] };
  if (deg >= END0 - .5) return { rg, card: CARDS.ERA.end, a0: END0 * D2R, a1: ab.END1 * D2R };
  const y = yOfPhi(deg), cells = ab.SPANS[rid].cells; const i = cells.findIndex(c => y >= c[0] && y < c[1]);
  if (i < 0) return null; // v8: recessed blank stretches are not clickable
  const cc = CARDS.RINGS[rid + ':' + i] || ring; return { rg, card: cc, eyebrow: cc === ring ? 'Ring · ' + eyebrow : ring.title, a0: ab.phiOf(cells[i][0]) * D2R, a1: ab.phiOf(cells[i][1]) * D2R };
}
const THREE = await import('three'); const ray = new THREE.Raycaster(), ndc = { x: 0, y: 0 };
function hitAt(cx, cy) { const b = ab.built; if (!b || state.s < .9) return null; const r = world.renderer.domElement.getBoundingClientRect(); ndc.x = (cx - r.left) / r.width * 2 - 1; ndc.y = -(cy - r.top) / r.height * 2 + 1; ray.setFromCamera(ndc, world.camera);
  const h = ray.intersectObjects(b.rings, true).find(q => q.object.visible && q.object !== b.hl); return h || null; }
const cvs = world.renderer.domElement; let drag = null, hoverT = 0, hovering = null;
addEventListener('pointerdown', e => { if (!PM.active || e.target !== cvs || e.button !== 0) return; const h = hitAt(e.clientX, e.clientY);
  if (!h) return; /* eve34: rotating / dragging the camera no longer closes the card - only X, Esc or Back do */
  let rg = h.object; while (rg && !(rg.userData && rg.userData.rid)) rg = rg.parent; e.stopPropagation(); e.preventDefault(); fly = null;
  drag = { rg, rid: rg.userData.rid, x0: e.clientX, y0: e.clientY, off0: offs[rg.userData.rid] || 0, moved: false, hit: h }; delete offTw[drag.rid]; }, { capture: true });
addEventListener('pointermove', e => {
  if (drag) { const dx = e.clientX - drag.x0; if (!drag.moved && Math.hypot(dx, e.clientY - drag.y0) > 5) { drag.moved = true; grindStart(1); drag.grind = playSfx(SFX.grind[Math.floor(Math.random() * 5)], .4); if (!pinned) ab.setHL(null); } if (drag.moved) { offs[drag.rid] = drag.off0 + dx * .0045; cvs.style.cursor = 'grabbing'; } return; }
  if (!PM.active || e.target !== cvs) return; const t = performance.now(); if (t - hoverT < 50) return; hoverT = t; const h = hitAt(e.clientX, e.clientY);
  cvs.style.cursor = h ? 'pointer' : ''; if (pinned) return; const info = h && pickInfo(h); if (info) ab.setHL(info.rg, info.a0, info.a1); else ab.setHL(null); }, { capture: true });
addEventListener('pointerup', e => { if (!drag) return; const d = drag; drag = null; cvs.style.cursor = '';
  if (d.moved) { fadeOutSfx(d.grind); } if (!d.moved) { const info = pickInfo(d.hit); if (info) { openCard(info); ringVO(info); } return; }
  const o = offs[d.rid] || 0; if (Math.abs(o) > 1e-3) { grindStart(1); offTw[d.rid] = { a: o, t0: performance.now(), dur: durFor(o / D2R) }; } }, { capture: true });

// ---------- v6 sfx: grinding while rings turn, click on UI buttons (all respect the ♪ Sound toggle)
const SFX = { grind: [1, 2, 3, 4, 5].map(i => { const a = new Audio(`audio/sfx/grind-${i}.mp3?v=${V}`); a.preload = 'auto'; return a; }), click: new Audio(`audio/sfx/click.mp3?v=${V}`), rise: new Audio(`audio/sfx/podium-rise.mp3?v=${V}`), soft: new Audio(`audio/sfx/click-soft.mp3?v=${V}`), stone: new Audio(`audio/sfx/stone-hit.mp3?v=${V}`) };
// v11: beast roars. EDIT THE MAPPING HERE: beast id -> file (audio/sfx/<file>.mp3) and volume. Beast ids: lion, bear, leopard, fourth.
const ROARS = { lion: { file: 'roar-lion', vol: .37 }, bear: { file: 'roar-bear', vol: .37 }, leopard: { file: 'roar-leopard', vol: .37 }, fourth: { file: 'roar-fourth', vol: .37 } }; // merged: -40% from .62
const ROAR_DEBOUNCE = 1500; // ms: no second roar inside this window
const STONE_HIT = 0.62; // eve9: s into the (trimmed, new) stone-hit.mp3 where the first heavy thump lands (rumble builds from ~0.02 s, thump ~0.62 s, biggest ~0.8-0.9 s, crumble tails to ~4 s); playback starts at impactTime - STONE_HIT so that thump meets the statue-base impact (timeline 3.0 s), as before
for (const id in ROARS) { ROARS[id].a = new Audio(`audio/sfx/${ROARS[id].file}.mp3?v=${V}`); ROARS[id].a.preload = 'none'; }
/* eve17: roars (and the stone + crucifixion) are buffered right after the first click/key, so a roar is audible the moment it is triggered - before, the file was fetched on first play and could start seconds late, landing on top of the voiceover */
const CRUX = Object.assign(new Audio(`audio/sfx/crucifixion.mp3?v=${V}`), { preload: 'none' });
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { for (const id in ROARS) { ROARS[id].a.preload = 'auto'; ROARS[id].a.load(); } if (SFX.stone) { SFX.stone.preload = 'auto'; SFX.stone.load(); } CRUX.preload = 'auto'; CRUX.load(); }, { capture: true, once: true })); // eve7c: roars are fetched on idle / first need, not at startup
SFX.soft.preload = 'auto'; SFX.stone.preload = 'auto';
SFX.click.preload = 'auto'; const active = new Set(); const sfxLog = window.__sfxLog = [];
function playSfx(src, vol) { if (muted) return null; const a = src.cloneNode(); a.volume = vol; a.play().then(() => sfxLog.push([Math.round(performance.now()), src.src.split('/').pop().split('?')[0], vol])).catch(e => sfxLog.push(['fail', e.message])); active.add(a); a.onended = () => active.delete(a); return a; }
function fadeOutSfx(a, ms = 350) { if (!a) return; const v0 = a.volume, t0 = performance.now(); const k = setInterval(() => { const q = (performance.now() - t0) / ms; a.volume = Math.max(0, v0 * (1 - q)); if (q >= 1) { clearInterval(k); a.pause(); active.delete(a); } }, 30); }
let grindTimers = [];
// v12: the continuous grind may only run while something is actually turning (a ring tween, Play, a ring being dragged/settling, or the slider follow). Every start path used to leak its own interval (grindStart never cleared the previous loop), so Pause only stopped the newest one.
const grindMoving = () => !!(rot.tw || drag && drag.moved || Object.keys(offTw).length || (follow && Math.abs(ab.phiOf(state.year) - rot.shown) > .01));
function grindStart(n = 1) { grindTimers.forEach(clearTimeout); grindTimers = []; clearInterval(grindStart.loop); grindStart.loop = null; const pick = () => SFX.grind[Math.floor(Math.random() * 5)];
  if (n > 1) grindStart.loop = setInterval(() => { if (!grindMoving()) { grindStop(); return; } if (!muted && ![...active].some(a => /grind/.test(a.src))) playSfx(pick(), .32); }, 1100);
  grindTimers.push(setTimeout(() => playSfx(pick(), n > 1 ? .34 : .5), 0)); if (n > 1) for (let i = 1; i < 3; i++) grindTimers.push(setTimeout(() => playSfx(pick(), .22), 120 + i * (90 + Math.random() * 120))); }
function grindStop() { grindTimers.forEach(clearTimeout); grindTimers = []; clearInterval(grindStart.loop); grindStart.loop = null; [...active].forEach(a => { if (/grind/.test(a.src)) fadeOutSfx(a); }); }
// v11: primary buttons keep click.mp3; secondary UI (card close X, year chips, the sound toggle) gets the short quiet click-soft.mp3
const SOFT_VOL = .26;
ui.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('pm-snd') || b.closest('.chips') || b.closest('#pm-intro')) playSfx(SFX.soft, SOFT_VOL); else if (!b.classList.contains('x')) playSfx(SFX.click, .55); }, true);
// eve21: the card X's click now comes from the site-wide close-button handler (main.js)
// v11: clicking a beast statue roars (ring hits keep priority when the ring is nearer)
{ let dn = null; addEventListener('pointerdown', e => { dn = e.target === cvs && e.button === 0 ? [e.clientX, e.clientY] : null; }, true);
  addEventListener('pointerup', e => { if (!dn || e.target !== cvs) { dn = null; return; } const moved = Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 5; dn = null; if (moved || !window.beasts || !window.beasts.pickHit) return;
    if (!PM.active) return; const bh = window.beasts.pickHit(e); if (!bh) return; const rh = hitAt(e.clientX, e.clientY); if (rh && rh.distance < bh.d) return; roar(bh.id, 'click'); }, true); }

// ---------- v6 stagger helpers
function rotAt(id, now) { const tw = rot.tw; if (!tw) return rot.shown; const el = (now - tw.t0) / 1000; if (!tw.stagger) return rot.shown; const q = (el - tw.delay[id] / 1000) / tw.dur; return q <= 0 ? tw.base[id] : tw.base[id] + (tw.b - tw.base[id]) * easeIO(Math.min(1, q)); }
let playOn = false; const hist2 = [];
function playLag(now, stag) { // Play: continuous motion; each ring follows the stack with a small time lag (40-80 ms steps)
  if (!playOn) { playOn = true; } /* eve20: no grind for Play itself - the tour's ring moves (rot.tw) bring their own, silent at stops */
  hist2.push([now, rot.shown]); while (hist2.length > 2 && hist2[1][0] < now - 1200) hist2.shift();
  let acc = 0; RING_ORDER.forEach((id, i) => { if (i) acc += 40 + ((i * 37) % 40); const t = now - acc; let v = hist2[0][1]; for (let j = 1; j < hist2.length; j++) { if (hist2[j][0] >= t) { const [ta, va] = hist2[j - 1], [tb, vb] = hist2[j]; v = va + (vb - va) * (tb > ta ? (t - ta) / (tb - ta) : 1); break; } v = hist2[j][1]; } stag[id] = v; });
}

// start: History, drum flush, statue low
setYear(Y0, false, false); rot.shown = ab.phiOf(Y0); state.s = 0; syncSnd();

let playF = null; let last = performance.now(), lastKey = '', T = 0; const HIST_BEAST = { head: 'lion', chest: 'bear', belly: 'leopard', legs: 'fourth', feet: 'fourth' }; let histMetal = null;
function tick(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now; T += dt;
  { // eve7c: History raises the empire-name ring (see podium-ab histApply)
    const on = !!(hist && hist.active) && !PM.active, step = dt / 2.4; /* eve8: the History ring lowers in exactly the time it rises (was 1.6 s) */
    hRise = Math.max(0, Math.min(1, hRise + (on ? step : -step)));
    if (PM.wantEnter) { if (hist && hist.active) PM.wantEnter = false; else if (hRise <= 0) { enter(); } }
    if (!on && D.state !== 'assembled') { hRise = 0; ab.histEnd(); }
    if (PM.active) { hRise = 0; ab.histEnd(); } else if (hRise > 0 || ab.hist.on) { const m = hist && hist.metal; if (m) hMid = HMAP[m] || hMid; ab.histApply(ease(hRise), hMid, dt); } }
  if (!PM.active && state.s === 0 && state.target === 0) { if (PM.leaving) { const f = PM.leaving; PM.leaving = null; try { eraHeld = null; litFade = false; const otherOwns = !!(window.history3d && window.history3d.active) || !!window.__presenter; if (!otherOwns) { if (D.clearHighlight) D.clearHighlight(true); (D.list || []).forEach(sec => { sec.userData.hl = 0; sec.userData.dim = 0; }); if (D.assemble && D.state !== 'stone') { try { D.assemble(); } catch (e) { } } } /* launch: back to default landing lighting, no sticky empire highlight */ darkBase = null; darkK = 0; darkT = 0; duckMul = 1; world.mood.level = 1; world.renderer.toneMappingExposure = 1.0; } catch (e) { } ab.suspend(); ab.apply(0, state.year, rot.shown, offs); lastKey = ''; showChrome(); ui.style.display = 'none'; document.body.classList.remove('prophecy'); if (D.syncLighting && !(window.history3d && window.history3d.active)) D.syncLighting(false); RISE.total = 5.2; f(); } requestAnimationFrame(tick); return; }
  if (PM.active) hideChrome();
  // v11 History: the beast of the empire that comes to power rises on the map -> roar (only after the first user input, and only when the shown beast changes)
  if (hist && hist.active) { const m = hist.metal, b = m ? HIST_BEAST[m] : null; if (m !== histMetal) { const pb = histMetal ? HIST_BEAST[histMetal] : null; histMetal = m; } } else histMetal = null; // eve9: the History roar now fires from the 'beast:rise' event (below), exactly when each beast starts to come up
  if (pendingRoar && !rot.tw && state.target === 1 && state.s > .97 && state.year === pendingRoar.year) { const id = pendingRoar.id; pendingRoar = null; roar(id, 'era'); }
  /* eve19: Play = slow guided tour that stops at EVERY stop: arrive, SFX, VO, ~1.5 s beat, then a slow move to the next stop */
  if (!state.playing) { playF = null; TOUR.phase = 'idle'; } else if (TOUR.phase === 'idle') { TOUR.phase = 'go'; TOUR.t = 0; }
  if (state.playing && TOUR.phase === 'hold') { const now = performance.now(), n = window.v7 && window.v7.narr; const settled = !rot.tw && arrived === state.year;
    if (settled && !TOUR.settledAt) TOUR.settledAt = now;
    if (TOUR.settledAt && !TOUR.voSeen && n && n.busy && n.busy()) TOUR.voSeen = true;
    const speaking = !!(n && n.busy && n.busy());
    if (TOUR.settledAt && !speaking && (TOUR.voSeen || now - TOUR.settledAt > 7000)) { if (!TOUR.doneAt) TOUR.doneAt = now; } else if (speaking) TOUR.doneAt = 0;
    if (TOUR.doneAt && now - TOUR.doneAt > 1500) { const ys = CHIPS.map(c => c[0]); if (state.year >= ys[ys.length - 1] - .5) { state.playing = false; setPlay(false); } else { TOUR.phase = 'go'; } } }
  if (state.playing && TOUR.phase === 'go' && !rot.tw) { const ys = CHIPS.map(c => c[0]); const nx = ys.find(y => y > state.year + .5); TOUR.phase = 'hold'; TOUR.settledAt = 0; TOUR.voSeen = false; TOUR.doneAt = 0;
    if (nx === undefined) { state.playing = false; setPlay(false); } else { wantStagger = true; setTimeout(armEraRoar, 0); setYear(nx); playF = fOf(nx); } }
  /* eve19: continuous Play sweep replaced by the guided tour above */
  // drum rotation
  if (state.playing && playF != null && Math.abs(playF - fOf(state.year)) > 1e-6) playF = fOf(state.year); /* eve21: a manual next/prev (or any jump) during Play moves the Play target too - it used to pull the drum back to the stop the tour had last set */
  const tgt = state.playing && playF != null ? Math.min(playF, F1) * ab.phiOf(Y1) / fOf(Y1) : ab.phiOf(state.year); /* eve17: Play follows the float progress, not the whole-year rounded year (AD 27-70 is so stretched that 1 year = ~0.9 deg: the drum stepped ~8x/s and the lagged rings wobbled) */
  const stag = {};
  if (rot.tw) { const tw = rot.tw, el = (now - tw.t0) / 1000; rot.shown = tw.a + (tw.b - tw.a) * easeIO(Math.min(1, el / tw.dur));
    let done = el >= tw.dur;
    if (tw.stagger) { RING_ORDER.forEach(id => { const q = (el - tw.delay[id] / 1000) / tw.dur; stag[id] = q <= 0 ? tw.base[id] : tw.base[id] + (tw.b - tw.base[id]) * easeIO(Math.min(1, q)); if (q < 1) done = false; }); }
    if (done) { rot.shown = tw.b; rot.tw = null; grindStop(); } }
  else if (follow) { const k = 1 - Math.exp(-dt * 5); rot.shown += (tgt - rot.shown) * k; if (Math.abs(tgt - rot.shown) < .01) { rot.shown = tgt; grindStop(); } }
  else if (Math.abs(tgt - rot.shown) > .05) rotTo(tgt);
  if (state.playing) { playLag(now, stag); } else if (playOn) { playOn = false; grindStop(); }
  if (!grindMoving() && (grindStart.loop || grindTimers.length || [...active].some(a => /grind/.test(a.src) && a !== (drag && drag.grind)))) grindStop(); // v12 watchdog: nothing is moving -> no grind
  offs.__stag = stag;
  for (const id in offTw) { if (id === '__stag') continue; const q = offTw[id], k = (now - q.t0) / 1000 / q.dur; offs[id] = q.a * (1 - easeIO(Math.min(1, k))); if (k >= 1) { offs[id] = 0; delete offTw[id]; grindStop(); } }
  // music fade (~2 s)
  const ds = state.target - state.s; if (Math.abs(ds) > 1e-4) state.s += Math.sign(ds) * Math.min(Math.abs(ds), dt / RISE.total); else state.s = state.target;
  // v11: rise/lower takes RISE.total s (2x slower than v10). Most rings move together; three trailing rings start late (rise) and, mirrored, leave first (lower), so every ring is still at the last stop at RISE.total and no ring ever overlaps its neighbour
  const rising = state.target === 1, idle = state.s === state.target, tau = (rising ? state.s : 1 - state.s) * RISE.total; let sCore = ease(state.s); const rr = {};
  if (!RISE.simple) { const prog = id => { const st = rising ? RISE.delay[id] || 0 : RISE.maxD - (RISE.delay[id] || 0); const p = ease(Math.max(0, Math.min(1, (tau - st) / RISE.main))); return rising ? p : 1 - p; }; sCore = prog('L'); RING_ORDER.forEach(id => (rr[id] = prog(id) - sCore)); }
  offs.__rise = rr;
  const key = Object.values(rr).map(v => v.toFixed(4)).join(',') + '#' + sCore.toFixed(4) + '|' + state.s.toFixed(4) + '|' + state.year + '|' + rot.shown.toFixed(3) + '|' + Object.entries(offs).map(([k, v]) => k === '__stag' ? Object.values(v).map(x => x.toFixed(3)).join(',') : (+v).toFixed(4)).join(','); if (key !== lastKey) { lastKey = key; window.__ab.apply(sCore, state.year, rot.shown, offs); }
  
  if (fly) { fly.t += dt / fly.dur; const k = ease(Math.min(1, fly.t)); world.camera.position.lerpVectors(fly.p0, fly.p1, k); world.controls.target.lerpVectors(fly.t0, fly.t1, k); if (fly.t >= 1) fly = null; }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
window.__pmLive = { state, setYear, setMode, stopFly() { fly = null; }, rot, offs, music, sfxLog: window.__sfxLog, openCard, pickInfo, hitAt, closeCard, get muted() { return muted; } };

// ---------- v13 beast highlight in Prophecy: the beast of the era the timeline is stopped in lights up like a hovered/clicked beast, and both highlights are ~30% dimmer
let hlClicked = null, hlClickT = 0;
{ let dn = null; addEventListener('pointerdown', e => { dn = e.target === cvs && e.button === 0 ? [e.clientX, e.clientY] : null; }, true);
  addEventListener('pointerup', e => { if (!dn || e.target !== cvs) { dn = null; return; } const moved = Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 5; dn = null; if (moved || !window.beasts || !window.beasts.pickHit) return;
    const bh = window.beasts.pickHit(e); const rh = hitAt(e.clientX, e.clientY); if (bh && !(rh && rh.distance < bh.d)) { hlClicked = bh.id; hlClickT = performance.now(); } else if (!bh) hlClicked = null; }, true); }
let eraHeld = null; /* eve11: kingdom whose beast + statue section are lit; changes only when the kingdom changes (held while the ring is still turning into the next one) */
const HL = .7; let eraK = 0; // 30% less bright than before
if (window.beasts && window.beasts.update) { const orig = window.beasts.update.bind(window.beasts); window.beasts.update = function (t, dt, activeSec) {
  orig(t, dt, activeSec); const items = window.beasts.items; if (!items) return;
  const era = eraHeld ? (ab.KING.find(q => q.id === eraHeld).beast || null) : null;
  const clickAge = (performance.now() - hlClickT) / 1000; const clicked = PM.active && hlClicked && clickAge < 6 ? hlClicked : null;
  for (const id in items) { const it = items[id]; const lit = it.k > .5 || era === id || clicked === id; if (!lit) continue;
    it.mats.forEach(m => { m.color.copy(m.userData.c0).multiplyScalar(.2 + HL * .8); m.emissiveIntensity = HL * .12; m.envMapIntensity = .3 + HL * .6; });
    if (it.glow && it.glow.visible) it.glow.material.opacity = HL * .07; }
  // merged: the click/hover highlight also has the beasts' soft spotlight (k * 2600); give the era beast the same light so both look equally bright
  const L = window.beasts.light; eraK += ((era ? 1 : 0) - eraK) * Math.min(1, dt * 2.2);
  if (L && eraK > .01 && !Object.values(items).some(q => q.k > .05)) { const p = items[era || L.userData.eraId || 'lion'].holder.position; if (era) L.userData.eraId = era;
    L.position.set(p.x * .7, p.y + 34, p.z + 26); L.target.position.set(p.x, p.y + 5, p.z); L.target.updateMatrixWorld(); L.distance = 70; L.angle = THREE.MathUtils.degToRad(24); L.penumbra = .8; L.intensity = eraK * 2600; } }; }

// ================= merged: Prophecy as a main-site mode =================
// ---- look: main-site fonts/buttons (Cinzel caps, gold hairline borders, as #ui .modes); podium texts on the rings are untouched
{ const st = document.createElement('style'); st.textContent = `
#pm-ui{z-index:30;font-family:'Cormorant Garamond',Georgia,serif}
#pm-ui .bar{left:50%;transform:translateX(-50%);bottom:26px;width:min(760px,calc(100vw - 340px));background:rgba(10,7,5,.55);border:1px solid rgba(232,194,122,.35);border-radius:0;backdrop-filter:blur(6px);padding:10px 16px 12px}
#pm-ui .bar button{font:400 11px Cinzel,'Cormorant SC',serif;letter-spacing:.14em;text-transform:uppercase;color:#f3e6cc;background:transparent;border:1px solid rgba(232,194,122,.35);border-radius:0;padding:8px 12px;cursor:pointer;transition:background .2s,border-color .2s}
#pm-ui .bar button:hover{border-color:#e8c27a;background:rgba(232,194,122,.1)}
#pm-ui .bar button.on,#pm-ui .bar [data-a=play].on{color:#fff;border-color:#e8c27a;background:rgba(232,194,122,.16)}
#pm-ui .chips button{padding:6px 9px;font-size:12px}
#pm-ui .chips .intro-b{margin-left:auto;border-style:dashed}
#pm-ui .yr{font:600 20px Cinzel,'Cormorant SC',serif;letter-spacing:.06em;color:#e8c27a}
#pm-ui .pm-hint{font:italic 400 14px 'Cormorant Garamond',serif;right:24px;bottom:96px}
#pm-card{top:96px}
body.prophecy #ui .panel,body.prophecy #ui .timeline,body.prophecy #ui .hint,body.prophecy #ui .caption,body.prophecy #ui .hover,body.prophecy #ui .flash,body.prophecy #ui .modes #presenter-btn{display:none!important}
body.pm-loading #ui .modes [data-act=prophecy]{opacity:.5;cursor:progress}
body.pm-intro-on #pm-ui .bar,body.pm-intro-on #pm-ui .pm-hint,body.pm-intro-on #pm-card{opacity:0!important;pointer-events:none!important}
@media (max-width:1100px){#pm-ui .pm-hint{display:none}}
@media (max-width:900px){#pm-ui .bar{width:calc(100vw - 24px);bottom:84px}}
/* eve9: stops = vertical stack on the left; the play button is History's clay play button in the bottom-left cluster */
#pm-ui .bar{left:330px;transform:none;width:min(640px,calc(100vw - 354px));bottom:30px}
#pm-ui .bar button,#pm-ui .chips button{font:400 11px Cinzel,'Cormorant SC',serif;letter-spacing:.14em;text-transform:uppercase;color:#f3e6cc;background:transparent;border:1px solid rgba(232,194,122,.35);border-radius:0;padding:8px 12px;cursor:pointer;transition:background .2s,border-color .2s,box-shadow .2s}
#pm-ui .bar button:hover,#pm-ui .chips button:hover{border-color:#e8c27a;background:rgba(232,194,122,.1)}
#pm-ui .row .intro-b{margin-left:6px;border-style:dashed;padding:7px 9px;font-size:12px}
#pm-ui .chips{position:fixed;left:22px;top:150px;bottom:176px;width:104px;box-sizing:border-box;display:flex;flex-direction:column;flex-wrap:nowrap;gap:6px;padding:8px;overflow-y:auto;overflow-x:hidden;pointer-events:auto;background:rgba(10,7,5,.5);border:1px solid rgba(232,194,122,.22);backdrop-filter:blur(6px);scrollbar-width:thin;scrollbar-color:rgba(232,194,122,.35) transparent;transition:opacity .4s;align-content:flex-start}
#pm-ui .chips.off{opacity:0;pointer-events:none}
#pm-ui .chips button{flex:0 0 auto;width:100%;padding:6px 4px;font-size:12px;text-align:center;white-space:nowrap}
#pm-ui .chips button.on{color:#fff;border-color:#f3d48e;background:rgba(232,194,122,.16);box-shadow:inset 0 0 0 1px #e8c27a,0 0 10px rgba(232,194,122,.22)}
body.pm-intro-on #pm-ui .chips,body.pm-intro-on #vctrl .pm-pp,body.pm-intro-on #vctrl .pm-state{opacity:0!important;pointer-events:none!important}
body.prophecy #vctrl{left:34px;bottom:34px;flex-wrap:wrap;width:262px;align-items:center;row-gap:10px;gap:10px}
body.prophecy #vctrl .dd{order:-1}
#vctrl .pm-pp{position:relative;width:58px;height:58px;padding:0;border:0;border-radius:50%;cursor:pointer;color:inherit;background:var(--clay-pits),var(--clay-noise),var(--clay);background-size:90px 90px,160px 160px,100% 100%;
  box-shadow:inset 0 2px 0 rgba(255,226,186,.38),inset 0 -5px 9px rgba(40,18,6,.6),0 5px 16px rgba(0,0,0,.75);transition:background .35s,box-shadow .35s}
#vctrl .pm-pp svg{width:100%;height:100%;overflow:visible} #vctrl .pm-pp .ring{display:none}
#vctrl .pm-pp .i-play,#vctrl .pm-pp .i-pause rect{fill:#22130a;stroke:none} #vctrl .pm-pp .i-pause{display:none}
#vctrl .pm-pp.on .i-play{display:none} #vctrl .pm-pp.on .i-pause{display:block}
#vctrl .pm-pp.on{background:radial-gradient(circle at 35% 30%,#ffe6ad,#e8c27a 55%,#b88a45);box-shadow:0 0 0 2px #ffe2a6,0 0 22px rgba(255,170,70,.75),0 5px 16px rgba(0,0,0,.7)}
#vctrl .pm-pp:not(.on)::after{content:'';position:absolute;inset:0;border-radius:50%;pointer-events:none;inset:-1px;border:2.5px solid rgba(240,206,140,0);animation:ppbreath3 2s ease-out infinite} /* eve12: same pulse ring as History (pseudo-element, so no !important box-shadow can block it) */
#vctrl .pm-state{position:absolute;left:50%;transform:translateX(-50%);bottom:-21px;width:auto;white-space:nowrap;text-align:center;font:400 10.5px Cinzel,'Cormorant SC',serif;letter-spacing:.14em;text-transform:uppercase;color:#e8c27a;pointer-events:none}
@media (max-width:900px){#pm-ui .bar{left:12px;width:calc(100vw - 24px);bottom:172px}}
@media (max-width:600px),(max-height:450px) and (orientation:landscape){
  body.prophecy #vctrl{left:10px;bottom:12px;width:auto;flex-wrap:nowrap;gap:6px} body.prophecy #vctrl .dd{order:0} #vctrl .pm-pp{width:46px;height:46px} #vctrl .pm-state{display:none}
  #pm-ui .bar{bottom:78px}
  #pm-ui .chips{left:8px;right:8px;top:auto;bottom:136px;width:auto;flex-direction:row;overflow-x:auto;overflow-y:hidden;padding:6px} #pm-ui .chips button{width:auto;padding:6px 9px}
}
@media (max-height:720px){#pm-ui .chips{top:140px;gap:4px;padding:6px}#pm-ui .chips button{padding:4px 3px}}

/* eve10: slim scrubber (no year, no frame), filled/unfilled track + diamond playhead, in line with the play button */
#pm-ui .bar{left:330px;right:384px;width:auto;bottom:54px;transform:none;background:none;border:0;backdrop-filter:none;padding:0}
#pm-ui .bar .row{gap:0}
#pm-ui .bar input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:18px;margin:0;background:transparent;cursor:pointer}
#pm-ui .bar input[type=range]::-webkit-slider-runnable-track{height:2px;background:linear-gradient(90deg,#e8c27a 0,#e8c27a var(--p,0%),rgba(232,194,122,.22) var(--p,0%),rgba(232,194,122,.22) 100%);box-shadow:0 1px 3px rgba(0,0,0,.8)}
#pm-ui .bar input[type=range]::-moz-range-track{height:2px;background:rgba(232,194,122,.22)}
#pm-ui .bar input[type=range]::-moz-range-progress{height:2px;background:#e8c27a}
#pm-ui .bar input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:11px;height:11px;margin-top:-4.5px;background:#f3d48e;border:0;border-radius:0;transform:rotate(45deg);box-shadow:0 0 0 1px #22130a,0 0 8px rgba(255,190,90,.6)}
#pm-ui .bar input[type=range]::-moz-range-thumb{width:10px;height:10px;background:#f3d48e;border:0;border-radius:0;transform:rotate(45deg);box-shadow:0 0 0 1px #22130a,0 0 8px rgba(255,190,90,.6)}
#pm-ui .pm-hint{bottom:42px;right:24px;max-width:340px;text-align:right}
/* eve10: stops stack - no outlines, dark backer, no blur; current stop bold in gold, the others a darker gold */
#pm-ui .chips{border:0;backdrop-filter:none;background:rgba(8,5,3,.72)}
#pm-ui .chips button[data-y]{border:0!important;box-shadow:none!important;background:transparent!important;color:#a8894f;font-weight:400}
#pm-ui .chips button[data-y]:hover{color:#c9a565}
#pm-ui .chips button[data-y].on{color:#e8c27a;font-weight:700}
/* eve10: "Replay intro" - one-to-one with History's .h-replay button */
#pm-ui .chips .pm-replay{display:inline-flex;align-items:center;justify-content:center;gap:6px;flex:0 0 auto;width:100%;margin-bottom:4px;font:400 11px Cinzel,'Cormorant SC',serif;letter-spacing:.14em;text-transform:uppercase;color:var(--ink,#f3e6cc);background:rgba(12,8,6,.35);border:1px solid var(--line,rgba(232,194,122,.35));padding:9px 6px;backdrop-filter:blur(6px);border-radius:0;cursor:pointer;white-space:nowrap}
#pm-ui .chips .pm-replay{white-space:normal;line-height:1.15;text-align:center;letter-spacing:.08em;font-size:12.5px} /* eve13: longer translations wrap instead of clipping */
#pm-ui .chips .pm-replay:hover{background:rgba(232,194,122,.16);border-color:var(--gold,#e8c27a);color:#fff}
#pm-ui .chips .pm-replay svg{width:14px;height:14px;flex:0 0 14px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#pm-ui .chips{width:156px}
/* eve10: ◂ ▸ either side of the play button (Prophecy + History), same clay look, smaller */
#vctrl .pm-ppw{position:relative;display:inline-flex}
#vctrl .pm-pv,#hist .h-ctrl.v9 .pv{position:relative;width:36px!important;height:36px!important;padding:0!important;border:0!important;border-radius:50%!important;cursor:pointer;color:#22130a!important;background:var(--clay-pits),var(--clay-noise),var(--clay)!important;background-size:90px 90px,160px 160px,100% 100%!important;box-shadow:inset 0 2px 0 rgba(255,226,186,.38),inset 0 -4px 7px rgba(40,18,6,.6),0 4px 12px rgba(0,0,0,.75)!important;backdrop-filter:none!important;opacity:1!important;display:inline-flex;align-items:center;justify-content:center}
#vctrl .pm-pv:hover,#hist .h-ctrl.v9 .pv:hover{filter:brightness(1.12)}
#vctrl .pm-pv svg,#hist .h-ctrl.v9 .pv svg{width:20px;height:20px;fill:none;stroke:#22130a;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
#vctrl .pm-pv:disabled,#hist .h-ctrl.v9 .pv:disabled{opacity:.3!important;pointer-events:none;filter:none}
body.pm-intro-on #vctrl .pm-pv{opacity:0!important;pointer-events:none!important}
body.prophecy #vctrl{width:300px}
@media (max-width:900px){#pm-ui .bar{left:12px;right:12px;bottom:172px}}
@media (max-width:600px),(max-height:450px) and (orientation:landscape){#pm-ui .bar{bottom:78px} #vctrl .pm-pv{width:30px!important;height:30px!important} #pm-ui .chips{width:auto}}
`; document.head.appendChild(st);
  // the intro reuses the History crawl's own CSS: copy every #prologue rule to #pm-intro
  const copy = (rules, sink) => { for (const r of rules) { try { if (r.cssRules && r.media) { const inner = []; copy(r.cssRules, inner); if (inner.length) sink.push(`@media ${r.media.mediaText}{${inner.join('')}}`); } else if (r.selectorText && /#prologue|body\.prologue/.test(r.selectorText) && !/body\.prophecy/.test(r.selectorText)) sink.push(r.cssText.replace(/#prologue/g, '#pm-intro').replace(/body\.prologue/g, 'body.pm-intro-on')); } catch (e) { } } };
  const out = []; for (const sh of document.styleSheets) { try { copy(sh.cssRules, out); } catch (e) { } } const s2 = document.createElement('style'); s2.textContent = out.join('\n'); document.head.appendChild(s2); }

// ---- intro (History-crawl style, plays once after the podium has risen; "Intro" replays it; Skip / Esc close)
const IN = { eyebrow: 'The Prophetic Timeline · Daniel 2, 7, 8, 9', title: 'Times and Seasons', ref: '“He changeth the times and the seasons: he removeth kings, and setteth up kings.” — Daniel 2:21',
  paras: ['Daniel saw kingdoms rise and fall long before they came, and heard time measured in days, weeks and years. Each ring here is one of those prophecies. Turn them, line them up, and see where they meet.', 'Step with ◂ ▸ or the marks on the timeline, press Play to let time run, and click any ring for its story.'] };
const introEl = document.createElement('div'); introEl.id = 'pm-intro'; introEl.setAttribute('aria-live', 'polite');
introEl.innerHTML = `<div class="pl-view"><div class="pl-roll"><div class="pl-eyebrow"></div><h2 class="pl-title"></h2><div class="pl-ref"></div><div class="pl-paras">${IN.paras.map(() => '<p></p>').join('')}</div></div></div><div class="pl-ui"><div class="pl-bar"><i></i></div><button class="pl-skip" type="button">Skip intro ›</button></div>`;
introEl.querySelector('.pl-eyebrow').textContent = IN.eyebrow; introEl.querySelector('.pl-title').textContent = IN.title; introEl.querySelector('.pl-ref').textContent = IN.ref;
introEl.querySelectorAll('.pl-paras p').forEach((p, i) => { p.textContent = IN.paras[i]; if (i === IN.paras.length - 1) p.classList.add('pl-sec'); }); /* eve16: the controls line is secondary text (not narrated) */ { const st = document.createElement('style'); st.textContent = '#pm-intro .pl-paras p.pl-sec{font-size:.94em;opacity:.92;font-style:italic;letter-spacing:.02em;margin:1.4em auto 0;width:fit-content;max-width:92%;padding:.55em 1.5em;border:1px solid rgba(214,180,120,.6);border-radius:2.4em;background:rgba(20,14,10,.35);line-height:1.35}' /* eve30: the how-to line is bigger and sits in a pill outlined like the UI */ + ''; document.head.appendChild(st); } document.body.appendChild(introEl);
const intro = { on: false, t0: 0, dur: 0, raf: 0 }; const iRoll = introEl.querySelector('.pl-roll'), iBar = introEl.querySelector('.pl-bar i');
function introOpen() { if (intro.on || !PM.active) return; /* eve36 */ stopVO.startDone = true; /* eve37 */ try { localStorage.setItem('dan2-prophecy-intro', '1'); } catch (e) { } intro.on = true; closeCard();
  const words = (IN.title + ' ' + IN.ref + ' ' + IN.paras.join(' ')).split(/\s+/).length; const n = window.v7 && window.v7.narr, voOn = !!(n && n.on && n.guide !== 'kids' && !muted && (window.__LANG || 'en') in INTRO_VO_L), who = n && n.guide === 'interp' ? 'interp' : 'daniel'; /* eve34: Interpretation reads its own intro */ /* eve29: the intro is read in Daniel's voice (English only); Kids has no intro recording */ intro.dur = voOn ? (who === 'interp' ? INTRO_VO_I : INTRO_VO_L)[window.__LANG || 'en'] + 1.2 : words / 2.7 + 1; intro.t0 = performance.now(); /* eve16: bar = text (or voice) length, no empty lead-in / tail */ if (voOn) setTimeout(() => { if (intro.on) n.speak('', who === 'interp' ? 'pi-intro' : 'p-intro-21', who); }, 250);
  introEl.classList.add('on'); document.body.classList.add('pm-intro-on');
  const H = () => introEl.querySelector('.pl-view').clientHeight || innerHeight;
  const fr = () => { if (!intro.on) return; const k = Math.min(1, (performance.now() - intro.t0) / 1000 / intro.dur); const h = H(), rh = iRoll.scrollHeight; iRoll.style.transform = `translateY(${h * .72 - k * (h * .72 + rh - h * .22)}px)`; /* eve16: text is on screen from the first frame and the bar ends as the last line leaves */ iBar.style.width = k * 100 + '%'; if (k >= 1) introClose(); else intro.raf = requestAnimationFrame(fr); }; fr(); }
const INTRO_VO = { bible: 24.2, daniel: 26.1 }; const INTRO_VO_L = { en: 26.1, ru: 35.7, es: 31.1, pt: 27.8, fr: 31.6 }; const INTRO_VO_I = { en: 34.0, ru: 41.8, es: 38.7, pt: 38.7, fr: 38.1 }; /* eve36: PT intro clips */ /* eve34: Interpretation intro lengths */ /* eve32: Daniel's intro also recorded in RU/ES */ // eve16: p-intro.mp3 lengths (s); eve21: Daniel's intro regenerated (pitch had drifted)
function introClose() { if (!intro.on) return; intro.on = false; try { if (window.__vo && /p-intro|interp\/intro/.test(window.__vo.src)) { window.__vo.pause(); window.__vo = null; } } catch (e) { } cancelAnimationFrame(intro.raf); introEl.classList.remove('on'); document.body.classList.remove('pm-intro-on'); }
introEl.querySelector('.pl-skip').addEventListener('click', () => { playSfx(SFX.soft, SOFT_VOL); introClose(); });
$('[data-a=intro]').addEventListener('click', () => { if (state.s > .97) introOpen(); });
const introSeen = () => { try { return localStorage.getItem('dan2-prophecy-intro') === '1'; } catch (e) { return false; } };

// ---- timeline stops (AD 27 baptism, AD 31 cross): card on arrival, AD 27 light lift, AD 31 hook
let arrived = null, lift = 0, liftT = -1e9, wantIntro = false;
const BEAM = { color: new THREE.Color(0xffc37a), intensity: 170, hair: 1 }; // controllable beam (for the cross later): window.__prophecy.beam({ color, intensity, hair })
// eve12: short KJV voiceovers on arrival at the main stops (EN only; Daniel's voice when Daniel narrates, otherwise the scripture reader)
const VO = { '-625': 'p-dream-21', '-605': 'p-y605-21', '-586': 'p-y586-21', '-539': 'p-y539-21', '-480': 'p-ram-21', '-457': 'p-y457-21', '-331': 'p-greece', '-323': 'p-y323-21', '-168': 'p-rome-21', 27: 'p-baptism', 31: 'p-cross', 34: 'p-y34-21', 70: 'p-temple70-21', 476: 'p-y476-21', 538: 'p-y538-21', 1496: 'p-divided-21', 1798: 'p-y1798-21', 1844: 'p-y1844-21', [NOW]: 'p-now-21', 2120: 'p-stone-21' }; // eve21: short summary lines (new 605/586/539/323/34/present day), long ones trimmed, drifted voices regenerated (-21 files)
/* eve29: Prophecy narration = Bible (the passage read in Daniel's voice: KJV / Synodal / Reina-Valera 1909) or Kids, in every language; files pb-<stop> / pk-<stop> */
const VO_STOPS = new Set(['-625', '-605', '-586', '-539', '-480', '-457', '-331', '-323', '-301', '-168', '27', '31', '34', '70', '476', '508', '538', '1496', '1798', '1844', 'now', '2120']);
function stopVO(y) { const n = window.v7 && window.v7.narr; const yk = y === NOW ? 'now' : String(y); if (!VO_STOPS.has(yk) || !n || !n.on || muted) return; const who = n.guide === 'kids' ? 'kids' : n.guide === 'interp' ? 'interp' : 'bible', key = (({ kids: 'pk-', interp: 'pi-' })[who] || 'pb-') + yk; /* eve34: Interpretation narrator */
  if (y === -625 && (intro.on || (wantIntro && !introSeen()))) return; /* eve17: the intro voiceover replaces the Dream line on first entry */
  if (y === -625) { if (stopVO.startDone) return; stopVO.startDone = true; } /* eve37: the opening line is not re-read when the timeline comes back to the very beginning (first visit / Replay intro only) */
  const go = () => { if (PM.active && state.year === y) { (window.__voLog = window.__voLog || []).push([Math.round(performance.now()), key, Math.round(window.__roarAt || 0)]); n.speak('', key, who); } };
  /* eve17: a stop with a sound effect lets the effect be heard first: roar eras wait for the roar (fired once the drum settles) + ROAR_HEAD ms; the stone + STONE_HEAD; AD 31 (crucifixion) + CROSS_HEAD */
  const t0 = performance.now(), isRoar = Object.values(ROAR_ERAS).includes(y);
  if (y === 31 || y === NOW) { const ca = crossA; if (ca && (ca.paused || !ca.currentTime)) { let fired = false; const f = () => { if (!fired) { fired = true; setTimeout(go, CROSS_HEAD); } }; ca.addEventListener('playing', f, { once: true }); setTimeout(f, 3500); return; } return setTimeout(go, CROSS_HEAD); }
  if (y >= 2120) { const sa = window.__stoneA; if (sa && !sa.ended) { const st0 = () => setTimeout(go, STONE_HEAD); if (!sa.paused && sa.currentTime > 0) setTimeout(go, Math.max(0, STONE_HEAD - sa.currentTime * 1000)); else sa.addEventListener('playing', st0, { once: true }); setTimeout(() => {}, 0); return; } return setTimeout(go, STONE_HEAD); }
  if (STOP_SFX[y] && !isRoar) return setTimeout(go, 1400); /* eve21: the stop sound is heard first */
  if (!isRoar) return go();
  const wait = () => { if (!PM.active || state.year !== y) return; const ra = window.__roarAt || -1e9; if (window.__roarPend && performance.now() - window.__roarPend < 3500) return setTimeout(wait, 60); if (ra >= t0 - 1500) return setTimeout(go, Math.max(0, ROAR_HEAD - (performance.now() - ra))); if (!(pendingRoar && pendingRoar.year === y) || performance.now() - t0 > 4000) return go(); setTimeout(wait, 60); }; setTimeout(wait, 0); }
const ROAR_HEAD = 1500, STONE_HEAD = 1700, CROSS_HEAD = 1600; // eve17: ms the effect plays alone before the voiceover // the cross line comes after a beat of silence, inside the darkness
// eve12: sound slots for the AD 31 event - Victor will supply the files; set a path (e.g. 'audio/sfx/cross-rumble.mp3') to enable
const PM_SOUNDS = window.__pmSounds = window.__pmSounds || { crossRumble: null, crossVeil: null };
let darkT = 0, darkK = 0, darkBase = null, shakeOff = null;
// eve16: crucifixion.mp3 at AD 31 (96 kbps, 44 s). Fades out over 3 s once the timeline leaves AD 31; the music ducks to 30% while it plays.
let crossA = null, crossFading = false; setInterval(() => { const on = !!(crossA && !crossA.paused && !crossA.ended); if (on && (!PM.active || state.year !== 31) && !crossFading) { crossFading = true; const a = crossA; fadeOutSfx(a, 3000); setTimeout(() => { if (crossA === a) crossA = null; crossFading = false; }, 3100); } const tgt = on ? .3 : 1; crossDuck += (tgt - crossDuck) * .12; }, 100);
// eve21: stop sound effects (Victor's files, loudness-matched to the crucifixion sfx); 586 BC reuses the History "battle 2" sound, quieter, as History plays it
const STOP_SFX = { '-586': ['data/audio/battle_med2.mp3', .245 /* eve34: 30% quieter */], '-480': ['audio/sfx/stop-480.mp3', .52 /* eve30: 35% quieter (-3.7 dB) */], 70: ['audio/sfx/stop-ad70.mp3', .8], 1844: ['audio/sfx/stop-1844.mp3', .8], '-539': ['audio/sfx/stop-539.mp3', .56 /* eve34: 30% quieter */], 27: ['audio/sfx/stop-baptism.mp3', .8], 538: ['audio/sfx/stop-ad538.mp3', .8] }; /* eve33: Victor's files - writing on the wall (539 BC), Baptism (AD 27), AD 538; loudness-matched to the other stop sfx */
const stopSfxA = {}; let stopSfxLast = null;
function stopSfx(y) { const d = STOP_SFX[y]; if (!d) return; if (stopSfxLast && stopSfxLast !== stopSfxA[y]) { try { stopSfxLast.pause(); } catch (e) { } } const src = stopSfxA[y] = stopSfxA[y] || Object.assign(new Audio(d[0] + '?v=' + V), { preload: 'auto' }); stopSfxLast = playSfx(src, d[1]); }
function arrive(y, how) { if (how !== 'drag') stopVO(y); /* eve29: stopVO checks VO_STOPS itself (the old VO map missed the present-day stop) */ if (how !== 'drag') stopSfx(y); if (stopSfxLast && !STOP_SFX[y] && y !== 31 && y !== NOW) { fadeOutSfx(stopSfxLast, 1200); stopSfxLast = null; } /* eve33: a stop sfx fades out when the timeline settles on a stop that has none */ if (y === 31 || y === NOW) { darkT = performance.now(); if (!crossA || crossA.paused) { crossA = playSfx(CRUX, .8); } ['crossRumble', 'crossVeil'].forEach(k => { if (PM_SOUNDS[k]) playSfx(Object.assign(new Audio(PM_SOUNDS[k]), { preload: 'auto' }), .8); }); } dispatchEvent(new CustomEvent('prophecy:arrive', { detail: { year: y, how } })); if (y === 31) dispatchEvent(new CustomEvent('prophecy:ad31', { detail: { crossSlot: ab.built && ab.built.crossSlot, beam: window.__prophecy.beam } }));
  if (y === 27) liftT = performance.now();
  if (y >= 2120 && !(arrive.prev >= 2120) && window.__stoneSfx) window.__stoneSfx(); arrive.prev = y; /* eve16: only on entering the stone section */ // eve10: the stone strike when the timeline reaches The Stone (step, chip or Play)
  if (CARDS.STOPS && CARDS.STOPS[y] && !window.__presenter) openCard({ card: CARDS.STOPS[y], eyebrow: CARDS.STOPS[y].era, stopY: y });
  else if (pinned && pinned.stopY != null && pinned.stopY !== y) closeCard(); } // eve10: a stop's card no longer lingers at the next stop (AD 31 card was still open at AD 70)
let arrivedHow = 'step'; ui.addEventListener('click', e => { if (e.target.closest('[data-y],[data-a=prev],[data-a=next]')) arrivedHow = 'step'; }, true);
// eve9: the cross of light belongs to the AD 31 stop only: it fades in once the drum has arrived on AD 31, and fades out as soon as the timeline moves on (next stop / Play) or back
function crossWant() { const y = state.year; return state.target === 1 && state.s > .5 && (arrived === 31 && Math.abs(y - 31) < .5) /* eve28: only while the AD 31 stop is held; fades as soon as the timeline moves on (it used to stay through Play into the Stephen stop) */ ? 1 : 0; }
window.__crossWant = crossWant;
function nowWant() { return state.target === 1 && state.s > .5 && arrived === NOW ? 1 : 0; } window.__nowWant = nowWant; /* eve21: the present-day stop gets the cross treatment: a figure of light, the darkness and the same sound */
function stopTick() { const b = ab.built; if (!PM.active || !b) return;
  if (state.s > .97 && !intro.on && wantIntro) { wantIntro = false; if (!introSeen()) introOpen(); }
  const still = !rot.tw && state.s > .97 && Math.abs(ab.phiOf(state.year) - rot.shown) < .05;
  if (still && arrived !== state.year) { arrived = state.year; arrive(state.year, state.playing ? 'play' : arrivedHow); } else if (!still && !state.playing) arrived = rot.tw ? null : arrived;
  /* eve19: the guided Play tour arrives at every stop for real (drum settled), so the old fly-past trigger for AD 27 / 31 / The Stone is gone */
  const el = (performance.now() - liftT) / 1000; lift = el < 0 ? 0 : el < 1.2 ? el / 1.2 : el < 5 ? 1 : Math.max(0, 1 - (el - 5) / 2.5); // gentle rise, hold, fade
  { const lc = b.lightCross; if (lc && lc.userData.k !== undefined) { const want = crossWant(); lc.userData.k += (want - lc.userData.k) * .06; if (!want && lc.userData.k < .3) lc.userData.k = 0; /* eve21b: no dim leftover crosses away from AD 31 */ lc.material.opacity = lc.userData.k; if (lc.userData.under) { lc.userData.under.material.opacity = .55 * lc.userData.k; lc.userData.under.visible = lc.visible = lc.userData.k > .01; } b.crossK = lc.userData.k; } }
  { const ln = b.lightNow; if (ln) { const w = nowWant(); ln.userData.k += (w - ln.userData.k) * .06; ln.material.opacity = Math.min(1, ln.userData.k * 1.25); ln.visible = ln.userData.k > .01; } } /* eve21: present-day figure of light */
  const cw = b.crossK || 0; // AD 31+: the beam warms toward white
  if (b.beamL) { b.beamL.color.copy(BEAM.color).lerp(new THREE.Color(0xfff4e6), .7 * cw); b.beamI = BEAM.intensity * (1 + .8 * lift); b.beamL.intensity = b.beamI * (b.lk ?? 1); }
  if (b.hair) b.hair.children.forEach((m, i) => { m.material.color.copy(BEAM.color).lerp(new THREE.Color(0xfff2d8), Math.min(1, .25 * lift + .7 * cw)); m.userData.op0 = m.userData.op0 ?? m.material.opacity; m.userData.opT = Math.min(1, m.userData.op0 * BEAM.hair * (1 + .5 * lift)); m.material.opacity = m.userData.opT * (b.lk ?? 1); });
  if (b.glow) { b.glowI = 14 * (1 + 1.2 * lift); b.glow.intensity = b.glowI * (b.lk ?? 1); } }
{ const t0 = tick; } // (tick runs stopTick below)
const _raf = () => { stopTick(); requestAnimationFrame(_raf); }; requestAnimationFrame(_raf);
// eve10: the statue section of the kingdom in focus lights up (History's own hl/dim values), the others dim; eased per frame, released on leaving
const SECMAP = { babylon: 'head', persia: 'chest', greece: 'belly', rome: 'legs', divided: 'feet' }; let litFade = false;
const darkTick = () => { /* eve12: AD 31 - darkness falls: braziers, ring/scene light and exposure drop, the light cross (not tone-mapped) stays the brightest thing; gentle shake (Matt 27:51), music ducked; light returns after ~9 s or on leaving the stop */
  const now = performance.now(), w = world, cam = w.camera; 
  const ad31 = PM.active && (state.year === 31 || state.year === NOW) && darkT && now - darkT < 9000, iDim = PM.active && (intro.on || window.__pmSchool === 'pret' || window.__pmSchool === 'fut'); /* eve34: Preterism / Futurism selected -> the AD 31 darkness (this timeline does not apply) */ const want = ad31 || iDim ? 1 : 0; /* eve17: the Prophecy intro dims the scene like AD 31 so the text reads */ const dtD = Math.min(.25, (now - (darkTick.t || now)) / 1000); darkTick.t = now; darkK += (want - darkK) * Math.min(1, dtD * (want ? 2.6 : .45)); /* time-based: ~1 s to fall, ~3 s to return; eve19: return ~2x slower */ if (darkK < .002 && !want) darkK = 0;
  // Always anchor darkness modulation to true full exposure/mood (1.0), never a half-faded value from an interrupted transition
  if (darkK > 0 && !darkBase) darkBase = { mood: 1, exp: 1.0 };
  if (darkBase) { w.mood.level = darkBase.mood * (1 - .97 * darkK); w.renderer.toneMappingExposure = darkBase.exp * (1 - .86 * darkK); duckMul = 1 - (ad31 ? .92 : .45) * darkK; if (darkK === 0) { w.mood.level = darkBase.mood; w.renderer.toneMappingExposure = darkBase.exp; duckMul = 1; darkBase = null; } }
  /* eve14: camera shake removed */ };
const _lit = () => { requestAnimationFrame(_lit); darkTick();
  if (!PM.active) {
    // Only ease out Prophecy's own highlight right after leave(); NEVER fight History, Presenter, or The Statue's timeline highlight!
    if (!litFade) return;
    if ((window.history3d && window.history3d.active) || window.__presenter) { litFade = false; eraHeld = null; return; } // launch: always fade Prophecy's own empire highlight out after leaving
  }
  { const kw = PM.active && state.s > .5 && state.year >= -605 && state.year < 2050 ? ab.kingAt(state.year).id : null; if (!kw) eraHeld = null; else if (!rot.tw || !eraHeld) eraHeld = kw; }
  const want = PM.active && eraHeld ? SECMAP[eraHeld] || null : null; let busy = false;
  (D.list || []).forEach(sec => { const u = sec.userData, th = want && sec.name === want ? 1.4 : 0, td = want ? (sec.name === want ? 0 : 1) : 0; u.hl = (u.hl || 0) + (th - (u.hl || 0)) * .06; u.dim = (u.dim || 0) + (td - (u.dim || 0)) * .06; if (Math.abs(th - u.hl) > .01 || Math.abs(td - u.dim) > .01) busy = true; else { u.hl = th; u.dim = td; } });
  litFade = !PM.active && busy; };
requestAnimationFrame(_lit);

// ---- enter / leave
function enter() { if (PM.active) return; const H3 = window.history3d;
  if (H3 && H3.active) H3.exit();
  if (hRise > .02) { PM.wantEnter = true; return; } // eve8: coming from History: let the raised ring finish lowering (same time as it rose) before Prophecy takes the podium, instead of popping it down
  PM.wantEnter = false; hRise = 0; ab.histEnd(); if (window.beasts) window.beasts._hist(false, 0); // eve8: put the beasts back to their rest pose NOW so the Prophecy snapshot starts from rest, not from the History pose
  setYear(Y0, false, false); rot.shown = ab.phiOf(Y0); rot.tw = null; // eve8: Prophecy always opens at the first stop (605 BC)
  if (D.state !== 'assembled') { try { D.assemble(); } catch (e) { } }
  // Guarantee clean full exposure/mood and Historicism school on Prophecy entry (never inherit stale AD 31 / Preterism / Futurism darkness)
  darkT = 0; darkK = 0; darkBase = null; duckMul = 1; world.mood.level = 1; world.renderer.toneMappingExposure = 1.0;
  try { if (window.__sch && window.__sch.sel !== 'hist') window.__sch.close(); else window.__pmSchool = 'hist'; } catch (e) {}
  try { if (D.clearHighlight) D.clearHighlight(true); } catch (e) { } // launch: Prophecy starts from a clean statue highlight state
  PM.active = true; PM.leaving = null; mountPP(); markStop(); ab.resume(); ui.style.display = ''; document.body.classList.add('prophecy'); hideChrome(); D.ui.setMode('prophecy'); lastKey = '';
  if (D.syncLighting) D.syncLighting(false);
  RISE.total = 5.2; arrived = null; wantIntro = true; setMode(true); }
function leave(next) { PM.wantEnter = false; if (!PM.active) { next && next(); return; } PM.active = false; eraHeld = null; darkT = 0; try { if (window.__sch && window.__sch.sel !== 'hist') window.__sch.close(); } catch (e) {} introClose(); closeCard(); state.playing = false; setPlay(false); unmountPP(); litFade = true;
  setMode(false); /* eve8: lowering uses the same 5.2 s, easing and staggered group delays as raising (was 1.6 s and a flat, un-staggered 'simple' drop) */ PM.leaving = next || (() => { }); }
document.addEventListener('click', e => { if (!PM.active) return; const b = e.target.closest && e.target.closest('#ui .modes button'); if (!b || b.dataset.act === 'prophecy') return;
  e.stopPropagation(); e.preventDefault(); leave(() => b.click()); }, true);
// eve22: Prophecy shows only a Back button (like History's) in the top row; Assembled / Exploded / The Stone / History / Prophecy are hidden there
{ const nav = document.querySelector('#ui .modes'); if (nav && !nav.querySelector('.pm-back')) { const b = document.createElement('button'); b.dataset.act = 'assembled'; b.className = 'ghost pm-back'; b.textContent = 'Back'; b.title = 'Back to the image'; nav.appendChild(b); }
  const st = document.createElement('style'); st.textContent = '#ui .modes .pm-back{display:none}body.prophecy #ui .modes button:not(.pm-back){display:none!important}body.prophecy #ui .modes .pm-back{display:inline-block}'; document.head.appendChild(st); }
window.__prophecy = { enter, leave, get active() { return PM.active; }, intro: { open: introOpen, close: introClose }, beam(o = {}) { if (o.color != null) BEAM.color.set(o.color); if (o.intensity != null) BEAM.intensity = o.intensity; if (o.hair != null) BEAM.hair = o.hair; return BEAM; }, get crossSlot() { return ab.built && ab.built.crossSlot; } };

// ================= eve7c: the round podium is the site's only podium, in every mode =================
{ const O = window.__pmO; const CZ0 = 2, RMAX = 84; // braziers that sat in the old square platform's far corners are pulled in to sit on the round dais
  [...O.bowls, ...O.fires, ...O.lights].forEach(o => { const dx = o.position.x, dz = o.position.z - CZ0, r = Math.hypot(dx, dz); if (r > RMAX) { o.position.x = dx * RMAX / r; o.position.z = CZ0 + dz * RMAX / r; } }); }
ab.rest(true); window.__podiumReady = true; window.dispatchEvent(new Event('podium-ready'));
if (window.__prophecyWant) { window.__prophecyWant = false; enter(); }
// idle warm-up (low priority, cached): Prophecy track + roars
{ const idle = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 6000 }) : setTimeout(f, 3000));
  idle(() => ['audio/prophecy-track.mp3', ...Object.values(ROARS).map(r => `audio/sfx/${r.file}.mp3`)].forEach((u, i) => setTimeout(() => fetch(u + '?v=' + V, { priority: 'low' }).then(r => r.blob()).catch(() => { }), 1200 * i))); }

// eve7c: History empire -> phi of the empire's centre on the ring
{ const mk = { head: 'babylon', chest: 'persia', belly: 'greece', legs: 'rome', feet: 'divided' }; for (const m in mk) { const k = ab.KING.find(q => q.id === mk[m]); HMAP[m] = (ab.phiOf(k.y0) + ab.phiOf(Math.min(k.y1, 2050))) / 2; } hMid = HMAP.head; }

// eve19: connectors (Symbols to Kingdoms)
import('./podium-conn.js?v=' + V).then(C => C.initConnectors(ab, ui)).catch(e => console.warn('connectors', e));
// eve19: the stacked years column (and the Connections panel) sit BEHIND the narrator and language pop-ups
{ const s = document.createElement('style'); s.textContent = `body.prophecy #vctrl{z-index:40}`; document.head.appendChild(s); }
// eve20: the top-left title lockup speaks for the Prophecy page while it is active (History / main keep theirs)
{ const PT = { eyebrow: 'The Book of Daniel', h1: 'The Prophetic Timeline', sub: '“There is a God in heaven that revealeth secrets” · Daniel 2:28' };
  const tr = s => { try { const t = window.__tr && window.__tr(s); return t || s; } catch (e) { return s; } };
  let orig = null, was = null;
  setInterval(() => { const tl = document.querySelector('#ui .title'); if (!tl) return; const on = document.body.classList.contains('prophecy'); if (on === was) return; was = on;
    const els = { eyebrow: tl.querySelector('.eyebrow'), h1: tl.querySelector('h1'), sub: tl.querySelector('.sub') };
    if (!orig) { orig = {}; for (const k in els) if (els[k]) orig[k] = els[k].textContent; }
    for (const k in els) if (els[k]) els[k].textContent = on ? tr(PT[k]) : orig[k]; }, 200); }
// eve20/eve21: the stacked years column is gone. The timeline under the stage is drawn as segments between stops (filled up to the playhead,
// unfilled after it) with a small gap at every stop; the diamond playhead is the slider thumb. Hover is detected on the slider itself (nearest
// stop within a few px), so nothing sits on top of the input: hovering a gap shows an outlined diamond + the year above it, clicking it jumps there.
// Arrows/space unchanged. Top-left keeps Replay intro with Connections right under it.
{ const st = document.createElement('style'); st.textContent = `
#pm-ui .chips{bottom:auto!important;width:150px;overflow:visible;padding:8px}
#pm-ui .chips button[data-y]{display:none!important}
#pm-ui .bar .row{position:relative}
#pm-ui .bar input[type=range]{position:relative;z-index:1}
#pm-ui .bar input[type=range]::-webkit-slider-runnable-track{background:transparent!important;box-shadow:none!important}
#pm-ui .bar input[type=range]::-moz-range-track{background:transparent!important}
#pm-ui .bar input[type=range]::-moz-range-progress{background:transparent!important}
#pm-ui .bar input[type=range]::-webkit-slider-thumb{width:13px;height:13px;margin-top:-5.5px}
#pm-ui .pm-dur{position:absolute;top:2px;height:2px;border-radius:1px;pointer-events:none;z-index:1;opacity:0;transition:opacity .25s;box-shadow:0 0 5px currentColor}
#pm-ui .pm-dur.on{opacity:.95}
#pm-ui .pm-tl{position:absolute;left:0;right:0;top:0;bottom:0;pointer-events:none;z-index:0}
#pm-ui .pm-tl .sg{position:absolute;top:8px;height:2px;background:rgba(232,194,122,.24);box-shadow:0 1px 3px rgba(0,0,0,.8);overflow:hidden}
#pm-ui .pm-tl .sg b{position:absolute;left:0;top:0;bottom:0;width:0;background:#e8c27a}
#pm-ui .pm-hov{position:absolute;top:0;bottom:0;width:0;pointer-events:none;z-index:3;opacity:0;transition:opacity .09s ease-out}
#pm-ui .pm-hov.on{opacity:1}
#pm-ui .pm-hov::before{content:'';position:absolute;left:-6.5px;top:2.5px;width:11px;height:11px;border:1px solid #f3d48e;transform:rotate(45deg)}
#pm-ui .pm-hov span,#pm-ui .pm-cur{position:absolute;bottom:calc(100% + 6px);left:0;transform:translateX(-50%);white-space:nowrap;font:400 11px Cinzel,'Cormorant SC',serif;letter-spacing:.12em;text-transform:uppercase;color:#f3e6cc;background:rgba(8,5,3,.82);padding:4px 7px;pointer-events:none}
#pm-ui .pm-cur{color:#e8c27a;opacity:.9;z-index:2}
#pm-ui .pm-cur.hide{opacity:0}
#pm-ui .bar input[type=range].near{cursor:pointer}
@media (max-width:600px){#pm-ui .chips{width:auto}}
#pm-conn{background:none!important;padding:4px 8px!important;gap:2px!important}
#pm-conn h4{text-align:left!important;font:400 12px 'Cormorant SC',Cinzel,'Cormorant SC',serif!important;letter-spacing:.22em!important;color:#8a7350!important;margin:0 0 2px!important;padding:0 0 4px;border-bottom:1px solid rgba(232,194,122,.18)}
#pm-conn h4{margin-bottom:12px!important}
#pm-conn button{display:flex!important;align-items:center;gap:10px;text-align:left!important;padding:6px 0!important;font-weight:400!important;color:#c9a565!important}
#pm-conn button:hover{color:#e8c27a!important}
#pm-conn button.on{font-weight:400!important;color:#e8c27a!important}
#pm-conn button::before{content:'';flex:0 0 12px;width:12px;height:12px;box-sizing:border-box;border-radius:50%;border:1.5px solid #c9a565;background:transparent;box-shadow:inset 0 0 0 2.5px rgba(8,5,3,.001);transition:background .18s,box-shadow .18s,border-color .18s}
#pm-conn button.on::before{background:#e8c27a;border-color:#f3d48e;box-shadow:inset 0 0 0 2.5px #1a1209,0 0 6px rgba(232,194,122,.45)}
/* eve23: the stops list has no dark backer, and neither does the Replay intro button (keeps its gold hairline) */
#pm-ui .chips{background:none!important;backdrop-filter:none!important}
#pm-ui .chips .pm-replay{background:none!important;backdrop-filter:none!important}
#pm-ui .chips .pm-replay:hover{background:rgba(232,194,122,.12)!important}
body.prophecy .dd-narr li[data-k="nebuchadnezzar"]{opacity:.32;pointer-events:none;cursor:default}`; /* eve21: Nebuchadnezzar does not narrate Prophecy: greyed out there */ document.head.appendChild(st);
  const row = bar.querySelector('.row'), tl = document.createElement('div'); tl.className = 'pm-tl';
  const hov = document.createElement('div'); hov.className = 'pm-hov'; hov.innerHTML = '<span></span>'; const cur = document.createElement('div'); cur.className = 'pm-cur';
  const trT = s => { try { return (window.__tr && window.__tr(s)) || s; } catch (e) { return s; } };
  const fr = y => (fOf(y) - F0) / (F1 - F0); const xOf = (y, W) => 6.5 + (W - 13) * fr(y); const GAP = 3.5;
  const segs = []; for (let j = 0; j < CHIPS.length - 1; j++) { const e = document.createElement('i'); e.className = 'sg'; e.innerHTML = '<b></b>'; tl.appendChild(e); segs.push(e); }
  const dur = document.createElement('div'); dur.className = 'pm-dur'; row.append(tl, hov, cur, dur);
  const layout = () => { const W = row.clientWidth; if (!W) return; segs.forEach((e, j) => { const x0 = xOf(CHIPS[j][0], W) + GAP, x1 = xOf(CHIPS[j + 1][0], W) - GAP; e.style.left = x0 + 'px'; e.style.width = Math.max(0, x1 - x0) + 'px'; e.userData = [x0, x1]; }); };
  addEventListener('resize', layout); setTimeout(layout, 300);
  let hovIdx = -1, hovT = 0, lastK = -9, lastP = -1;
  const nearStop = cx => { const r = range.getBoundingClientRect(), W = r.width, x = cx - r.left; let best = -1, bd = 9; CHIPS.forEach(([y], j) => { const d = Math.abs(xOf(y, W) - x); if (d < bd) { bd = d; best = j; } }); return best; };
  const thumbAt = cx => { const r = range.getBoundingClientRect(); return Math.abs(cx - (r.left + 6.5 + (r.width - 13) * range.value / 1000)) < 8; };
  range.addEventListener('pointermove', e => { const j = thumbAt(e.clientX) ? -1 : nearStop(e.clientX); if (j === hovIdx) return; hovIdx = j; range.classList.toggle('near', j >= 0);
    // eve22: the current-year label stays on while hovering; the hover year fades in/out quickly (and cross-fades between stops)
    clearTimeout(hovT); const show = j >= 0 && j !== lastK, was = hov.classList.contains('on'); hov.classList.remove('on');
    if (show) { const put = () => { hov.style.left = xOf(CHIPS[j][0], row.clientWidth) + 'px'; hov.querySelector('span').textContent = trT(CHIPS[j][1]); hov.classList.add('on'); }; if (was) hovT = setTimeout(put, 90); else put(); } });
  range.addEventListener('pointerleave', () => { clearTimeout(hovT); hovIdx = -1; hov.classList.remove('on'); range.classList.remove('near'); cur.classList.remove('hide'); });
  const jump = e => { if (thumbAt(e.clientX)) return; const j = nearStop(e.clientX); if (j < 0) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type !== 'pointerdown') return; const y = CHIPS[j][0]; arrivedHow = 'step'; state.playing = false; setPlay(false); setYear(y); if (state.target === 0) setMode(true); armEraRoar(); };
  range.addEventListener('pointerdown', jump, true); range.addEventListener('mousedown', jump, true); range.addEventListener('touchstart', e => { const t = e.touches[0]; if (t) jump({ clientX: t.clientX, type: 'pointerdown', preventDefault: () => e.preventDefault(), stopImmediatePropagation: () => { } }); }, { capture: true, passive: false });
  // fill follows the playhead; the current stop's label sits above it
  (function fill() { requestAnimationFrame(fill); const W = row.clientWidth; { const sl = window.__pmSel; dur.classList.toggle('on', !!sl); if (sl && W) { const x0 = xOf(sl.y0, W), x1 = xOf(sl.y1, W); dur.style.left = x0 + 'px'; dur.style.width = Math.max(2, x1 - x0) + 'px'; dur.style.background = sl.col; dur.style.color = sl.col; } } if (!W) return; if (!segs[0].userData || segs[0]._w !== W) { layout(); segs[0]._w = W; lastK = -9; lastP = -1; }
    const px = 6.5 + (W - 13) * range.value / 1000; if (Math.abs(px - lastP) > .2) { lastP = px; segs.forEach(e => { const [x0, x1] = e.userData; e.firstChild.style.width = Math.max(0, Math.min(x1, px) - x0) + 'px'; }); }
    let k = -1; for (let j = 0; j < CHIPS.length; j++) if (Math.abs(CHIPS[j][0] - state.year) < .5) k = j; if (k !== lastK) { lastK = k; if (k >= 0) { cur.textContent = trT(CHIPS[k][1]); cur.style.left = xOf(CHIPS[k][0], W) + 'px'; cur.style.display = ''; } else cur.style.display = 'none'; } })();
  // Connections panel sits directly under Replay intro
  setInterval(() => { const c = document.getElementById('pm-conn'); if (!c || window.innerWidth <= 600) return; const r = chipsEl.getBoundingClientRect(); if (!r.height) return; c.style.left = (r.left + 8) + 'px'; c.style.top = Math.round(r.bottom + 10) + 'px'; }, 250);
}

/* eve29: ring labels - each chapter / period ring is named in italic beige at its right silhouette edge (screen space, follows the camera); toggle in the left panel */
{ const st = document.createElement('style'); st.textContent = `
body.presenting #pm-ui .bar,body.presenting #pm-rlbl,body.presenting #pm-ui .chips,body.presenting #pm-ui .pm-hint,body.presenting #pm-card,body.presenting #pm-conn,body.presenting #pm-sch,body.presenting #pm-rl{display:none!important}
#pm-rlbl{position:fixed;inset:0;pointer-events:none;z-index:0;display:block;opacity:0;transition:opacity .4s}
body.prophecy #pm-rlbl.on{opacity:1}
body.pm-intro-on #pm-rlbl{opacity:0!important}
#pm-rlbl span{position:absolute;left:0;top:0;white-space:nowrap;font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:15px;letter-spacing:.04em;color:#9a7a46;text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 8px rgba(0,0,0,.6);transform:translate(0,-50%)}
#pm-rlbl span::before{content:'';display:inline-block;width:calc(14px + var(--rlo,75px));height:1px;margin-right:6px;vertical-align:middle;background:rgba(140,108,60,.55)} /* eve31: darker labels + leaders; eve30: labels sit ~75px (at 1080p) further out, the leader tick spans the gap; text in the left panel's item colour */
#pm-rl{position:fixed;left:190px;top:470px;box-sizing:border-box;pointer-events:auto;padding:4px 8px;opacity:0;transition:opacity .4s;z-index:0}
body.prophecy #pm-rl.on-stage{opacity:1}
body.pm-intro-on #pm-rl{opacity:0!important;pointer-events:none!important}
#pm-rl button{display:flex;align-items:center;gap:10px;text-align:left;padding:6px 0;border:0;background:transparent;cursor:pointer;font:400 12px Cinzel,'Cormorant SC',serif;letter-spacing:.1em;text-transform:uppercase;color:#c9a565;line-height:1.25}
#pm-rl button:hover,#pm-rl button.on{color:#e8c27a}
#pm-rl button::before{content:'';flex:0 0 12px;width:12px;height:12px;box-sizing:border-box;border-radius:50%;border:1.5px solid #c9a565;background:transparent}
#pm-rl button.on::before{background:#e8c27a;border-color:#f3d48e;box-shadow:inset 0 0 0 2.5px #1a1209,0 0 6px rgba(232,194,122,.45)}
@media (max-width:600px),(max-height:450px) and (orientation:landscape){#pm-rl,#pm-rlbl{display:none}}`; document.head.appendChild(st);
  const trT = s => { try { return (window.__tr && window.__tr(s)) || s; } catch (e) { return s; } };
  const NAMES = { d7: 'Daniel 7', d8: 'Daniel 8', d11: 'Daniel 11–12', rev: 'Revelation', w70: '70 weeks', d2300: '2,300 days', y1260: '1,260 years', y1290: '1,290 / 1,335' };
  const lay = document.createElement('div'); lay.id = 'pm-rlbl'; ui.appendChild(lay); /* eve30: off by default */
  const box = document.createElement('div'); box.id = 'pm-rl'; box.innerHTML = '<button type="button" aria-pressed="false">Ring labels</button>'; ui.appendChild(box);
  let on = false; const btn = box.firstChild; btn.addEventListener('click', () => { on = !on; btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', String(on)); lay.classList.toggle('on', on); });
  const spans = {}, V3 = world.camera.position.constructor, v = new V3(), rgt = new V3();
  (function tick() { requestAnimationFrame(tick); const b = ab.built;
    const conn = document.getElementById('pm-conn'), sch = document.getElementById('pm-sch'); box.classList.toggle('on-stage', !!(conn && conn.classList.contains('on-stage')));
    if (sch && innerWidth > 600) { const r = sch.getBoundingClientRect(); if (r.height) { box.style.left = sch.style.left || (r.left + 'px'); box.style.top = Math.round(r.bottom + 30) + 'px'; } }
    if (!on || !b || !PM.active || state.s < .9 || !document.body.classList.contains('prophecy')) { lay.style.visibility = 'hidden'; return; } lay.style.visibility = '';
    const cam = world.camera; cam.updateMatrixWorld(); rgt.setFromMatrixColumn(cam.matrixWorld, 0).normalize(); const W = innerWidth, H = innerHeight;
    for (const rg of b.rings) { const u = rg.userData, id = u.rid; if (!NAMES[id]) continue; let el = spans[id]; if (!el) { el = spans[id] = document.createElement('span'); lay.appendChild(el); }
      const txt = trT(NAMES[id]); if (el.textContent !== txt) el.textContent = txt;
      v.set(0, u.y0 + u.h / 2, 0); rg.localToWorld(v); const ctr = v.clone(); v.addScaledVector(rgt, u.R + 1.6); v.project(cam);
      const vis = rg.visible !== false && v.z < 1 && v.x > -1.2 && v.x < 1.1 && Math.abs(v.y) < 1.05; el.style.display = vis ? '' : 'none';
      lay.style.setProperty('--rlo', Math.round(75 * H / 1080) + 'px');
      if (vis) el.style.transform = `translate(${Math.round((v.x + 1) / 2 * W + 8)}px, ${Math.round((1 - v.y) / 2 * H)}px) translate(0,-50%)`; } })();
  window.__ringLabels = { get on() { return on; }, set(x) { if (!!x !== on) btn.click(); } }; }
import('./rev-glow.js?v=20261224launch1').then(m => m.installRevGlow({ ab, PM, state })).catch(e => console.warn('rev glow', e));
