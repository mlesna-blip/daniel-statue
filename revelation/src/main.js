import * as THREE from 'three';
import { pickLang, installI18n } from './i18n.js?v=20261224rev7';
import { createScene } from './scene.js?v=20261224rev7';
import { createCameraRig } from './camera.js?v=20261224rev7';
import { createUI } from './ui.js?v=20261224rev7';
import { loadFirstHorseman } from './horseman.js?v=20261224rev7';
import { STATIONS, CHURCHES, RING } from './content.js?v=20261224rev7';

const params = new URLSearchParams(location.search);
// English-only for now (language files stay in data/i18n for later): ignore ?lang and any saved choice.
const ENGLISH_ONLY = true;
const LANG = ENGLISH_ONLY ? 'en' : pickLang(params); window.__LANG = LANG; try { if (params.has('lang')) localStorage.setItem('dan2-lang', LANG); } catch (e) { }
let dict = null;
if (LANG !== 'en') { dict = await fetch(`data/i18n/${LANG}.json?v=20261224rev7`).then(r => r.ok ? r.json() : null).catch(() => null); }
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
  return '';
}
function stationIndexOf(p) {
  if (p.type === 'station') return STATIONS.findIndex(s => s.id === p.id);
  if (p.type === 'church') return STATIONS.findIndex(s => s.church === p.id);
  if (p.type === 'ring') return STATIONS.findIndex(s => s.ring);
  return -1;
}
function focusPick(p) {
  if (rig.mode === 'bird') { const i = stationIndexOf(p); if (i >= 0) rig.goStation(i); }
  else if (p.type === 'church') { const i = stationIndexOf(p); if (i >= 0 && (i !== rig.cur || rig.elev > .05)) rig.goStation(i); }
  else if (p.type === 'station') { const i = STATIONS.findIndex(s => s.id === p.id); if (i !== rig.cur) rig.goStation(i); }
}
function openPick(p) {
  focusPick(p);
  if (p.type === 'station') ui.openStation(p.id); else if (p.type === 'church') ui.openChurch(p.id); else if (p.type === 'ring') ui.openRing(p.id);
}

ui = createUI({
  LANG,
  onMode: m => setMode(m),
  onStation: i => { rig.goStation(i); ui.openStation(STATIONS[i].id); },
  onStep: d => { const i = Math.max(0, Math.min(STATIONS.length - 1, rig.cur + d)); rig.goStation(i); if (ui.openPick && ui.openPick.type !== 'church') ui.openStation(STATIONS[i].id); },
  onChurch: id => openPick({ type: 'church', id }),
  onRing: id => ui.openRing(id),
});
rig = createCameraRig({ world, onStationChange: i => ui.setStation(i) });

function setMode(m) {
  if (m !== 'eye' && m !== 'bird') return;
  rig.setMode(m); ui.setMode(m); ui.toast(T(m === 'bird' ? 'Bird’s-Eye Timeline' : 'Eye-Level Explore'));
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
  if (e.key === 'ArrowRight') rig.step(1);
  else if (e.key === 'ArrowLeft') rig.step(-1);
  else if (e.key === 'Escape') ui.close();
  else if (e.key.toLowerCase() === 'b') setMode(rig.mode === 'bird' ? 'eye' : 'bird');
});

// swipe left/right on touch steps stations in eye mode
let tx0 = null, ty0 = null;
canvas.addEventListener('touchstart', e => { if (e.touches.length === 1) { tx0 = e.touches[0].clientX; ty0 = e.touches[0].clientY; } }, { passive: true });
canvas.addEventListener('touchend', e => { if (tx0 == null) return; const t = e.changedTouches[0]; const dx = t.clientX - tx0, dy = t.clientY - ty0; tx0 = null;
  if (rig.mode === 'eye' && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) rig.step(dx < 0 ? 1 : -1); }, { passive: true });

if (dict) installI18n(dict);
world.redrawLabels();

// deep links for review: ?view=bird, ?elev=0.5, ?station=era4 (legacy ids: seals -> era1, sanctuary -> era6, jerusalem -> era7), ?card=ephesus
const LEGACY = { churches: 'era1', seals: 'era1', trumpets: 'era3', beasts: 'era4', sanctuary: 'era6', jerusalem: 'era7' };
if (params.get('view') === 'bird') setMode('bird');
if (params.get('elev')) rig.setElev(Math.min(1, Math.max(0, +params.get('elev') || 0)));
if (params.get('station')) { const q = params.get('station'); const id = LEGACY[q] || q; const i = STATIONS.findIndex(s => s.id === id); if (i >= 0) { rig.goStation(i); if (i !== 0) ui.openStation(STATIONS[i].id); } }
if (params.get('card')) { const c = params.get('card'); if (CHURCHES.some(x => x.id === c)) openPick({ type: 'church', id: c }); }

const horseman = loadFirstHorseman(world);
window.__horsemanState = horseman.state;

const clock = new THREE.Clock(); let t = 0;
world.renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), .05); t += dt;
  rig.update();
  horseman.update(dt);
  world.dust.material.uniforms.uTime.value = t;
  world.animated.forEach(a => { const s = 1 + Math.sin(t * 7 + a.ph) * .08 + Math.sin(t * 13.3 + a.ph * 2) * .04; a.fl.scale.set(.9 * s, 1.2 * s, 1); });
  world.renderer.render(world.scene, world.camera);
});

setLoad(100);
setTimeout(() => { loader.classList.add('done'); window.__ready = true; }, 400);
window.__rev = { world, rig, ui, setMode };
