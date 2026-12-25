import * as THREE from 'three';
import { pickLang, installI18n } from './i18n.js?v=20261225rev24';
import { createScene } from './scene.js?v=20261225rev24';
import { createCameraRig } from './camera.js?v=20261225rev24';
import { createUI } from './ui.js?v=20261225rev24';
import { loadFirstHorseman, loadEraHorsemen, loadPaleHorseman, loadSeal5, marbleMats } from './horseman.js?v=20261225rev24';
import { STATIONS, CHURCHES, RING, ERA_OFFSET } from './content.js?v=20261225rev24';
import { mountBCLeg } from './legs.js?v=20261225rev24';
import { mountExhibits, EXHIBITS } from './exhibits.js?v=20261225rev24';
import { createTravelingScroll } from './scroll-travel.js?v=20261225rev24';

const params = new URLSearchParams(location.search);
// rev8: the bottom-left Language control is enabled. English stays the default: only an explicit ?lang= (set by the
// switcher) or a choice previously made on this site (rev-lang) changes it; Daniel 2's saved language is not inherited.
const LANG = (() => { const l = params.get('lang') || (() => { try { return localStorage.getItem('rev-lang'); } catch (e) { return null; } })() || 'en'; return ['en', 'ru', 'es', 'pt', 'fr'].includes(l) ? l : 'en'; })();
window.__LANG = LANG; void pickLang;
let dict = null;
if (LANG !== 'en') { dict = await fetch(`data/i18n/${LANG}.json?v=20261225rev24`).then(r => r.ok ? r.json() : null).catch(() => null); }
const T = s => (dict && (dict[s] ?? null)) || s;
window.__T = T;

const loader = document.getElementById('loader');
const setLoad = p => { loader.querySelector('.ld-bar i').style.width = p + '%'; loader.querySelector('.ld-pct').textContent = p + '%'; };
setLoad(20);

const canvas = document.createElement('canvas'); document.getElementById('app').appendChild(canvas);

let ui, rig;
const world = createScene({
  canvas, T,
  onHover: (h, x, y) => { if (!ui) return; if (!h) return ui.setHover(null); if (h.pick.type === 'church' && world.churchBays.bays.some(b => b.id === h.pick.id)) return ui.setHover(null); /* 3D bays carry their own gold lettering: no 2D hover label over the tablet */ ui.setHover({ label: labelOf(h.pick) }, x, y); },
});
setLoad(70);

function labelOf(p) {
  if (p.type === 'station') return T(STATIONS.find(s => s.id === p.id)?.name || '');
  if (p.type === 'church') return T(CHURCHES.find(s => s.id === p.id)?.name || '');
  if (p.type === 'ring') return T(RING.find(s => s.id === p.id)?.name || '');
  if (p.type === 'exhibit') return T(EXHIBITS.find(s => s.id === p.id)?.title || '');
  return '';
}
function stationIndexOf(p) {
  if (p.type === 'station') return STATIONS.findIndex(s => s.id === p.id);
  if (p.type === 'church') return STATIONS.findIndex(s => s.church === p.id);
  if (p.type === 'ring') return STATIONS.findIndex(s => s.ring);
  if (p.type === 'exhibit') { if (p.id === 'scroll' && rig) return rig.cur; return EXHIBITS.find(s => s.id === p.id)?.station ?? -1; } // rev23: the scroll travels with the visitor
  return -1;
}
// rev18: click-to-focus on a church bay or trumpet pylon + responsive spotlight boost on that piece
let focusKey = null; // 'church:<id>' | 'exhibit:<id>' while its card is open
function focusPiece(p) {
  const cam = world.camera, mob = innerWidth < innerHeight;
  if (p.type === 'church') {
    const b = world.churchBays.bays.find(b => b.id === p.id); if (!b) return false;
    const i = stationIndexOf(p); const z = STATIONS[i].z, s = b.side;
    // stand in the aisle in front of the bay, a little toward the entrance, looking at the facade; aim shifted so the bay sits
    // left of centre on desktop, clear of the card on the right
    const px = s * (mob ? 1.6 : 2.6), pz = z + (mob ? 8.5 : 7.4);
    const shift = mob ? 0 : -s * 1.9; // desktop: look target offset toward screen-right so the piece moves left
    rig.setCur(i);
    rig.focusPose({ px, py: mob ? 3.8 : 3.4, pz, tx: s * 10.6, ty: mob ? 4.6 : 3.9, tz: z + shift }, s);
    focusKey = 'church:' + p.id;
    return true;
  }
  if (p.type === 'exhibit') {
    const it = window.__exhibits && window.__exhibits.items[p.id]; if (!it || it.ex.kind !== 'trumpet') return false;
    const s = it.ex.side, z = it.z;
    const px = s * (mob ? 1.2 : 2.2), pz = z + (mob ? 8.0 : 6.8);
    const shift = mob ? 0 : -s * 1.6;
    rig.setCur(it.ex.station);
    rig.focusPose({ px, py: 2.9, pz, tx: s * 8.0, ty: 2.3, tz: z + shift }, s);
    focusKey = 'exhibit:' + p.id;
    return true;
  }
  return false;
}
function focusPick(p) {
  focusKey = null;
  if (rig.mode === 'bird') { const i = stationIndexOf(p); if (i >= 0) rig.goStation(i); if ((p.type === 'church') || (p.type === 'exhibit' && p.id !== 'scroll')) focusKey = p.type + ':' + p.id; return; }
  if ((p.type === 'church' || p.type === 'exhibit') && focusPiece(p)) return;
  if (p.type === 'exhibit') { const i = stationIndexOf(p); if (i >= 0 && (i !== rig.cur || rig.elev > .05)) rig.goStation(i); }
  else if (p.type === 'station') { const i = STATIONS.findIndex(s => s.id === p.id); if (i !== rig.cur) rig.goStation(i); }
}
function openPick(p) {
  focusPick(p);
  if (p.type === 'station') ui.openStation(p.id); else if (p.type === 'church') ui.openChurch(p.id); else if (p.type === 'ring') ui.openRing(p.id); else if (p.type === 'exhibit') ui.openExhibit(p.id);
}

let tour = null; // assigned below (guided Play tour)
const userNav = () => { if (tour && tour.playing) tour.pause(); };
ui = createUI({
  LANG,
  onMode: m => { userNav(); focusKey = null; setMode(m); },
  onStation: i => { userNav(); focusKey = null; rig.goStation(i); ui.openStation(STATIONS[i].id); },
  onStep: d => { userNav(); focusKey = null; const i = Math.max(0, Math.min(STATIONS.length - 1, rig.cur + d)); rig.goStation(i); if (ui.openPick && ui.openPick.type !== 'church') ui.openStation(STATIONS[i].id); },
  onChurch: id => openPick({ type: 'church', id }),
  onRing: id => ui.openRing(id),
  onPlay: () => tour && tour.toggle(),
  onNarrator: on => tour && tour.setNarrator(on),
  onMusic: on => bgm.setOn(on),
});
// rev24: the traveling Seven Seals scroll stays clamped to the AD eras I-VII (BC stops hold it at Era I, the New Jerusalem leg at Era VII)
const scrollEra = i => Math.max(0, Math.min(6, i - ERA_OFFSET));
rig = createCameraRig({ world, onStationChange: i => { ui.setStation(i); if (window.__travelScroll) window.__travelScroll.setEra(scrollEra(i)); } });

function setMode(m) {
  if (m !== 'eye' && m !== 'bird') return;
  rig.setMode(m); ui.setMode(m); ui.toast(T(m === 'bird' ? 'Timeline' : 'Gallery'));
  if (m === 'bird') ui.close();
}
ui.setMode('eye');

// click vs drag
let down = null;
canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener('pointerup', e => {
  if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
  if (moved > 7) return;
  const h = world.pickAt(e.clientX, e.clientY);
  if (h) openPick(h.pick); else { focusKey = null; ui.close(); }
});

addEventListener('keydown', e => {
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  if (e.key === 'ArrowRight') { userNav(); rig.step(1); }
  else if (e.key === 'ArrowLeft') { userNav(); rig.step(-1); }
  else if (e.key === ' ') { if (e.target && e.target.closest && e.target.closest('button, a')) return; e.preventDefault(); tour && tour.toggle(); }
  else if (e.key === 'Escape') { focusKey = null; ui.close(); }
  else if (e.shiftKey && e.code === 'KeyA') { e.preventDefault(); setIdle(!idle.on); ui.toast(T(idle.on ? 'Idle animations: ON' : 'Idle animations: OFF'), 1800); }
  else if (e.key.toLowerCase() === 'b') setMode(rig.mode === 'bird' ? 'eye' : 'bird');
});

// swipe left/right on touch steps stations in eye mode
let tx0 = null, ty0 = null;
canvas.addEventListener('touchstart', e => { if (e.touches.length === 1) { tx0 = e.touches[0].clientX; ty0 = e.touches[0].clientY; } }, { passive: true });
canvas.addEventListener('touchend', e => { if (tx0 == null) return; const t = e.changedTouches[0]; const dx = t.clientX - tx0, dy = t.clientY - ty0; tx0 = null;
  if (rig.mode === 'eye' && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) { userNav(); rig.step(dx < 0 ? 1 : -1); } }, { passive: true });

if (dict) installI18n(dict);
world.redrawLabels();

// ---------------------------------------------------------------- rev9: looping background music (Pixabay), toggled from the bottom-left Music control.
// rev12: turns On by default when the visitor clicks Enter on the loading screen (that click is the user gesture browsers need), then the
// Music button is a simple On/Off toggle. Fades in/out smoothly,
// ducks gently under the narrator and restores when the narration ends. play() rejections are swallowed, so no console errors.
const bgm = (() => {
  const VOL = .32, DUCK = .10;
  let a = null, on = false, ducked = false, fade = null, token = 0;
  const target = () => (!on ? 0 : ducked ? DUCK : VOL);
  function el() { if (!a) { a = new Audio('audio/bgm.mp3?v=20261225rev24'); a.loop = true; a.preload = 'auto'; a.volume = 0; } return a; }
  function fadeTo(v, ms, done) {
    const m = el(); if (fade) cancelAnimationFrame(fade); const v0 = m.volume, t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / ms), e = k * k * (3 - 2 * k); m.volume = Math.max(0, Math.min(1, v0 + (v - v0) * e)); if (k < 1) fade = requestAnimationFrame(step); else { fade = null; done && done(); } };
    fade = requestAnimationFrame(step);
  }
  return {
    get on() { return on; }, get audio() { return a; },
    setOn(v) {
      on = !!v; const my = ++token;
      if (on) {
        const m = el(); const p = m.play();
        if (p && p.catch) p.catch(() => { });
        fadeTo(target(), 1800);
      } else if (a) fadeTo(0, 900, () => { if (my === token && !on) a.pause(); });
    },
    duck(d) { d = !!d; if (d === ducked) return; ducked = d; if (on && a) fadeTo(target(), d ? 700 : 1600); },
  };
})();
window.__bgm = bgm;

// ---------------------------------------------------------------- rev8: guided Play tour + narrator
const synth = (() => { try { return window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null; } catch (e) { return null; } })();
const SPEECH_LANG = { en: 'en-US', ru: 'ru-RU', es: 'es-ES', pt: 'pt-BR', fr: 'fr-FR' };
let narrOn = false, speakSeq = 0;
function narrationText(i) {
  const s = STATIONS[i]; if (!s) return '';
  return [s.name, s.date, s.verse, s.note, s.hist].filter(Boolean).map(x => T(x)).join('. ').replace(/\.\./g, '.');
}
function stopSpeech() { speakSeq++; try { synth && synth.cancel(); } catch (e) { } bgm.duck(false); }
function speak(text, done) {
  const seq = ++speakSeq;
  if (!synth || !text) { done && setTimeout(() => seq === speakSeq && done(), 0); return false; }
  try {
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = SPEECH_LANG[LANG] || 'en-US'; u.rate = .96;
    const vs = synth.getVoices ? synth.getVoices() : []; const v = vs.find(v => v.lang === u.lang) || vs.find(v => v.lang && v.lang.startsWith(LANG)); if (v) u.voice = v;
    let finished = false; const fin = () => { if (finished) return; finished = true; if (seq === speakSeq) { bgm.duck(false); if (done) done(); } };
    u.onend = fin; u.onerror = fin;
    synth.speak(u); bgm.duck(true);
    // safety: some browsers never fire onend; estimate from length
    setTimeout(fin, Math.max(6000, text.length * 75));
    return true;
  } catch (e) { done && setTimeout(() => seq === speakSeq && done(), 0); return false; }
}
{
  const DWELL = 6500, GLIDE_WAIT = 1700;
  let playing = false, timer = 0, token = 0;
  const clear = () => { clearTimeout(timer); timer = 0; token++; };
  function schedule(i, my) {
    const advance = () => {
      if (!playing || my !== token) return;
      if (i >= STATIONS.length - 1) { pause(); return; }
      const n = i + 1; rig.goStation(n); ui.openStation(STATIONS[n].id);
      timer = setTimeout(() => visit(n), GLIDE_WAIT);
    };
    if (narrOn && synth) speak(narrationText(i), () => { timer = setTimeout(advance, 900); });
    else timer = setTimeout(advance, DWELL);
  }
  function visit(i) { if (!playing) return; const my = ++token; schedule(i, my); }
  function play() {
    if (playing) return;
    playing = true; ui.setPlaying(true);
    let i = rig.cur;
    if (i >= STATIONS.length - 1) { i = ERA_OFFSET; rig.goStation(ERA_OFFSET); } // rev24: replay starts at Era I
    if (rig.elev > .05) rig.setMode('eye');
    ui.openStation(STATIONS[i].id);
    timer = setTimeout(() => visit(i), rig.elev > .05 ? 1900 : 300);
  }
  function pause() { if (!playing) return; playing = false; clear(); ui.setPlaying(false); if (narrOn) stopSpeech(); }
  tour = {
    get playing() { return playing; },
    play, pause,
    toggle() { playing ? pause() : play(); },
    setNarrator(on) {
      narrOn = !!on;
      if (!narrOn) { stopSpeech(); return; }
      const p = ui.openPick;
      if (playing) { clear(); visit(rig.cur); }
      else if (p && p.type === 'station') speak(narrationText(STATIONS.findIndex(s => s.id === p.id)));
      else speak(narrationText(rig.cur));
    },
  };
  // narrate a card the visitor opens by hand while the narrator is on (and the tour is not running)
  const wrap = (fn, getIdx) => (...a) => { const r = fn(...a); if (narrOn && !playing) { const i = getIdx(...a); if (i >= 0) speak(narrationText(i)); } return r; };
  ui.openStation = wrap(ui.openStation.bind(ui), id => STATIONS.findIndex(s => s.id === id));
  const oc = ui.openChurch.bind(ui); ui.openChurch = id => { const r = oc(id); if (narrOn && !playing) { const c = CHURCHES.find(x => x.id === id); if (c) speak([c.name, c.date, c.verse, c.note].filter(Boolean).map(x => T(x)).join('. ')); } return r; };
  const cl = ui.close.bind(ui); ui.close = () => { focusKey = null; if (narrOn && !playing) stopSpeech(); return cl(); };
  // clicking a church/horseman/era in the scene is manual navigation
  let navDown = null;
  canvas.addEventListener('pointerdown', e => { navDown = { x: e.clientX, y: e.clientY }; }, { capture: true });
  canvas.addEventListener('pointerup', e => { if (navDown && Math.hypot(e.clientX - navDown.x, e.clientY - navDown.y) <= 7) userNav(); navDown = null; }, { capture: true });
  addEventListener('pagehide', stopSpeech);
  window.__tour = tour;
}

// deep links for review: ?view=bird, ?elev=0.5, ?station=era4 (legacy ids: seals -> era1, sanctuary -> era6, jerusalem -> era7), ?card=ephesus
const LEGACY = { churches: 'era1', seals: 'era1', trumpets: 'era3', beasts: 'era4', sanctuary: 'era6', jerusalem: 'era7' };
if (params.get('view') === 'bird') setMode('bird');
if (params.get('elev')) rig.setElev(Math.min(1, Math.max(0, +params.get('elev') || 0)));
if (params.get('station')) { const q = params.get('station'); const id = LEGACY[q] || q; const i = STATIONS.findIndex(s => s.id === id); if (i >= 0) { rig.goStation(i); if (STATIONS[i].id !== 'era1') ui.openStation(STATIONS[i].id); } }
if (params.get('card')) { const c = params.get('card'); if (CHURCHES.some(x => x.id === c)) openPick({ type: 'church', id: c }); }

const horseman = loadFirstHorseman(world);
window.__horsemanState = horseman.state;
const eraHorsemen = loadEraHorsemen(world); // rev10: Red Horseman (Era II) + Black Horseman (Era III)
window.__eraHorsemenState = { red: eraHorsemen.red.state, black: eraHorsemen.black.state };
const paleHorseman = loadPaleHorseman(world); // rev13: Pale Horseman (Era IV, Thyatira)
window.__paleHorsemanState = paleHorseman.state;
const seal5 = loadSeal5(world); // rev14: Seal V (Era V, Sardis)
const exhibits = mountExhibits(world); // rev16/rev23: Seven Trumpets pylons on the side aisles (static entrance scroll retired in rev23)
// rev23: left-lane traveling Seven Seals scroll (x = -6.0) glides to each era stop and opens seals 1..era cumulatively. No lights added.
const bcLeg = mountBCLeg(world, { T }); window.__bcLeg = bcLeg; // rev24: BC monuments
const travelingScroll = createTravelingScroll({ scene: world.scene, pickables: world.pickables, version: '20261225rev24', startEra: scrollEra(rig.cur) });
travelingScroll.ready.catch(() => { });
window.__travelScroll = travelingScroll;
window.__exhibitsState = exhibits;
window.__seal5State = seal5.state;

// rev18: idle animations (horseman idle loops, flickering placeholder flames, drifting dust, slowly drifting sky clouds) are OFF by default.
// Shift+A toggles them on/off. Camera motion and user-triggered transitions are unaffected.
const idle = { on: false, t: 0 };
function setIdle(v) {
  idle.on = !!v;
  for (const k of ['__horseman', '__horsemanRed', '__horsemanBlack', '__horsemanPale']) { const m = window[k] && window[k].mixer; if (m) m.timeScale = idle.on ? 1 : 0; }
}
window.__idle = idle;
const clock = new THREE.Clock(); let t = 0;
world.renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), .05); t += dt;
  rig.update();
  // mixers are created asynchronously when each GLB arrives: keep their timeScale in sync with the idle toggle
  for (const k of ['__horseman', '__horsemanRed', '__horsemanBlack', '__horsemanPale']) { const m = window[k] && window[k].mixer; if (m && m.timeScale !== (idle.on ? 1 : 0)) m.timeScale = idle.on ? 1 : 0; }
  horseman.update(dt);
  eraHorsemen.red.update(dt); eraHorsemen.black.update(dt);
  paleHorseman.update(dt);
  if (idle.on) idle.t += dt;
  world.dust.material.uniforms.uTime.value = idle.t;
  world.skyMat.uniforms.uTime.value = idle.t; // rev12: drives the occasional shooting stars
  world.animated.forEach(a => { const s = 1 + Math.sin(idle.t * 7 + a.ph) * .08 + Math.sin(idle.t * 13.3 + a.ph * 2) * .04; a.fl.scale.set(.9 * s, 1.2 * s, 1); });
  updateStopLights(dt);
  world.renderer.render(world.scene, world.camera);
});

// rev18: progressive top-centre spotlights — current stop 100%, adjacent stops 75%, further out 50%; the focused church/trumpet gets a gentle +35% lift.
// rev22: further stops keep dipping: +/-2 at 50%, +/-3 at 40%, +/-4 and beyond at 32%, applied to the light AND to the visible cones.
function stopLevel(d) { return d <= 0 ? 1 : d === 1 ? .75 : d === 2 ? .5 : d === 3 ? .4 : .32; }
// rev22 GPU: only the current stop and its neighbours keep lights switched on (visible). On the +/-1 neighbours only the primary
// lights stay (station overhead spot, centrepiece key, church overhead, exhibit key); their rim/fill/side lights are switched off.
// On the +/-2 stops only the station overhead spot stays on (at 50%), so the centrepieces there still sit in their dimmed cone.
// Shadow casting is limited to the current stop's station spot and church overhead (max 2).
const lightStats = { active: 0, shadows: 0 };
const stationSpot = i => world.stations[i] && world.stations[i].spot;
function updateStopLights(dt) {
  const L = world.stopLights; if (!L) return;
  if (focusKey && !document.querySelector('.card.on')) focusKey = null; // card closed by its own X button
  const k = 1 - Math.exp(-dt * 3.2);
  const active = rig.cur;
  for (const e of L) {
    const d = Math.abs(e.station - active);
    let m = stopLevel(d);
    if (focusKey && e.key === focusKey) m *= 1.35;
    e.mul += (m - e.mul) * k;
    e.light.intensity = e.base * e.mul;
    const role = e.role || e.light.userData.stopRole || 'primary';
    const on = d === 0 || (d === 1 && role !== 'secondary') || (d === 2 && role === 'shadow' && e.light === stationSpot(e.station));
    if (e.light.visible !== on) e.light.visible = on;
    if (role === 'shadow') { const cs = d === 0; if (e.light.castShadow !== cs) e.light.castShadow = cs; }
  }
  // visible light shafts over the centrepieces follow their spot
  world.stations.forEach((s, i) => { if (s.shaft) s.shaft.material.uniforms.uOpacity.value = .16 * stopLevel(Math.abs(i - active)); });
  // horseman wrap fill follows its own stop level
  for (const mm of marbleMats) { const si = world.stations.findIndex(q => Math.abs(q.st.z - mm.station) < 1e-3); mm.U.uFillScale.value = stopLevel(Math.abs(Math.max(0, si) - active)); }
}
window.__stopLights = () => (world.stopLights || []).map(e => ({ key: e.key, station: e.station, mul: +e.mul.toFixed(3), intensity: +e.light.intensity.toFixed(1), base: e.base }));

setLoad(100);
// rev12: like Daniel 2 (merged/src/loader.js gate), when loading finishes an "Enter" button waits for the visitor's click;
// that click starts the looping background music (On by default) synchronously inside the user gesture, then reveals the corridor.
{
  const b = document.createElement('button'); b.type = 'button'; b.className = 'ld-enter'; b.textContent = T('Enter');
  loader.querySelector('.ld-pct').after(b);
  setTimeout(() => { b.classList.add('show'); try { b.focus({ preventScroll: true }); } catch (e) { } }, 400);
  let entered = false;
  const enter = () => {
    if (entered) return; entered = true;
    try { bgm.setOn(true); ui.setMusic(true); } catch (e) { }
    window.__entered = true;
    loader.classList.add('done'); window.__ready = true;
  };
  b.addEventListener('click', enter, { once: true });
}
window.__rev = { world, rig, ui, setMode };
