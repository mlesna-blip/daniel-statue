import * as THREE from 'three';
import { pickLang, installI18n } from './i18n.js?v=20261224rev17';
import { createScene } from './scene.js?v=20261224rev17';
import { createCameraRig } from './camera.js?v=20261224rev17';
import { createUI } from './ui.js?v=20261224rev17';
import { loadFirstHorseman, loadEraHorsemen, loadPaleHorseman, loadSeal5 } from './horseman.js?v=20261224rev17';
import { STATIONS, CHURCHES, RING } from './content.js?v=20261224rev17';
import { mountExhibits, EXHIBITS } from './exhibits.js?v=20261224rev17';

const params = new URLSearchParams(location.search);
// rev8: the bottom-left Language control is enabled. English stays the default: only an explicit ?lang= (set by the
// switcher) or a choice previously made on this site (rev-lang) changes it; Daniel 2's saved language is not inherited.
const LANG = (() => { const l = params.get('lang') || (() => { try { return localStorage.getItem('rev-lang'); } catch (e) { return null; } })() || 'en'; return ['en', 'ru', 'es', 'pt', 'fr'].includes(l) ? l : 'en'; })();
window.__LANG = LANG; void pickLang;
let dict = null;
if (LANG !== 'en') { dict = await fetch(`data/i18n/${LANG}.json?v=20261224rev17`).then(r => r.ok ? r.json() : null).catch(() => null); }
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
  if (p.type === 'exhibit') return EXHIBITS.find(s => s.id === p.id)?.station ?? -1;
  return -1;
}
function focusPick(p) {
  if (rig.mode === 'bird') { const i = stationIndexOf(p); if (i >= 0) rig.goStation(i); }
  else if (p.type === 'church') { const i = stationIndexOf(p); if (i >= 0 && (i !== rig.cur || rig.elev > .05)) rig.goStation(i); }
  else if (p.type === 'exhibit') { const i = stationIndexOf(p); if (i >= 0 && (i !== rig.cur || rig.elev > .05)) rig.goStation(i); }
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
  onMode: m => { userNav(); setMode(m); },
  onStation: i => { userNav(); rig.goStation(i); ui.openStation(STATIONS[i].id); },
  onStep: d => { userNav(); const i = Math.max(0, Math.min(STATIONS.length - 1, rig.cur + d)); rig.goStation(i); if (ui.openPick && ui.openPick.type !== 'church') ui.openStation(STATIONS[i].id); },
  onChurch: id => openPick({ type: 'church', id }),
  onRing: id => ui.openRing(id),
  onPlay: () => tour && tour.toggle(),
  onNarrator: on => tour && tour.setNarrator(on),
  onMusic: on => bgm.setOn(on),
});
rig = createCameraRig({ world, onStationChange: i => ui.setStation(i) });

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
  if (h) openPick(h.pick); else ui.close();
});

addEventListener('keydown', e => {
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  if (e.key === 'ArrowRight') { userNav(); rig.step(1); }
  else if (e.key === 'ArrowLeft') { userNav(); rig.step(-1); }
  else if (e.key === ' ') { if (e.target && e.target.closest && e.target.closest('button, a')) return; e.preventDefault(); tour && tour.toggle(); }
  else if (e.key === 'Escape') ui.close();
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
  function el() { if (!a) { a = new Audio('audio/bgm.mp3?v=20261224rev17'); a.loop = true; a.preload = 'auto'; a.volume = 0; } return a; }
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
    if (i >= STATIONS.length - 1) { i = 0; rig.goStation(0); }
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
  const cl = ui.close.bind(ui); ui.close = () => { if (narrOn && !playing) stopSpeech(); return cl(); };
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
if (params.get('station')) { const q = params.get('station'); const id = LEGACY[q] || q; const i = STATIONS.findIndex(s => s.id === id); if (i >= 0) { rig.goStation(i); if (i !== 0) ui.openStation(STATIONS[i].id); } }
if (params.get('card')) { const c = params.get('card'); if (CHURCHES.some(x => x.id === c)) openPick({ type: 'church', id: c }); }

const horseman = loadFirstHorseman(world);
window.__horsemanState = horseman.state;
const eraHorsemen = loadEraHorsemen(world); // rev10: Red Horseman (Era II) + Black Horseman (Era III)
window.__eraHorsemenState = { red: eraHorsemen.red.state, black: eraHorsemen.black.state };
const paleHorseman = loadPaleHorseman(world); // rev13: Pale Horseman (Era IV, Thyatira)
window.__paleHorsemanState = paleHorseman.state;
const seal5 = loadSeal5(world); // rev14: Seal V (Era V, Sardis)
const exhibits = mountExhibits(world); // rev16: Seven Seals scroll (entrance) + Seven Trumpets pylons on the side aisles
window.__exhibitsState = exhibits;
window.__seal5State = seal5.state;

const clock = new THREE.Clock(); let t = 0;
world.renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), .05); t += dt;
  rig.update();
  horseman.update(dt);
  eraHorsemen.red.update(dt); eraHorsemen.black.update(dt);
  paleHorseman.update(dt);
  world.dust.material.uniforms.uTime.value = t;
  world.skyMat.uniforms.uTime.value = t; // rev12: drives the occasional shooting stars
  world.animated.forEach(a => { const s = 1 + Math.sin(t * 7 + a.ph) * .08 + Math.sin(t * 13.3 + a.ph * 2) * .04; a.fl.scale.set(.9 * s, 1.2 * s, 1); });
  world.renderer.render(world.scene, world.camera);
});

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
