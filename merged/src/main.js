import { installEve35 } from './eve35.js?v=20261224launch1';
import { installEve36 } from './eve36.js?v=20261224launch1';
import { installEve37 } from './eve37.js?v=20261224launch1';
import { createPresenter } from './presenter.js?v=20261224launch1';
import * as THREE from 'three';
import { createWorld } from './scene.js?v=20261224launch1';
import { makeMaterials } from './statue.js?v=20261224launch1';
import { loadStatue } from './statueGLB.js?v=20261224launch1';
import { createStone, createMountain, createShards, createDebrisFX } from './effects.js?v=20261224launch1';
import { createCallouts } from './callouts.js?v=20261224launch1';
import { createGlyphs } from './glyphs.js?v=20261224launch1';
import { createV7 } from './v7.js?v=20261224launch1';
import { createBeasts } from './beasts.js?v=20261224launch1';
import { createV8 } from './v8.js?v=20261224launch1';
import { createV9 } from './v9.js?v=20261224launch1';
import { createV10 } from './v10.js?v=20261224launch1';
import { createV11, resumeAfterSwap } from './v11.js?v=20261224launch1';
import { pickLang, installI18n } from './i18n.js?v=20261224launch1';
import { createLoader } from './loader.js?v=20261224launch1';
let beasts = null;
let v7 = null;
import { Director } from './transitions.js?v=20261224launch1';
import { createUI } from './ui.js?v=20261224launch1';
import { STATUE_FX } from './statueGLB.js?v=20261224launch1'; window.STATUE_FX = STATUE_FX;
import { createHistory } from './history/history.js?v=20261224launch1';
import { createV16 } from './v16.js?v=20261224launch1';
import { createV17 } from './v17.js?v=20261224launch1';
import { createV18 } from './v18.js?v=20261224launch1';
import { createV24 } from './v24.js?v=20261224launch1';

const params = new URLSearchParams(location.search);
// v10: language first (UI strings, narration text and recordings all follow it)
const LANG = pickLang(params); window.__LANG = LANG; try { if (params.has('lang')) localStorage.setItem('dan2-lang', LANG); } catch (e) { }
window.__NARR = await fetch(`data/narr/${LANG}.json?v=20261224launch1`).then(r => r.json()).catch(() => null);
if (LANG !== 'en') { const dict = await fetch(`data/i18n/${LANG}.json?v=20261224launch1`).then(r => r.ok ? r.json() : null).catch(() => null); if (dict) installI18n(dict); }
window.__V16 = await fetch('data/v16.json?v=20261224launch1').then(r => r.json()).catch(() => ({}));
const world = createWorld(document.getElementById('app'));
const mats = makeMaterials(world.envMap);
const loader = createLoader(); // v11o: clay-tablet loading screen (mini after a statue swap)
const statue = await loadStatue(world.envMap, mats, f => loader.set(f * .9)); statue.root.position.y = world.PLAT_TOP + 1.02; /* eve20: measured - the surface under the toes is ~1.0 above PLAT_TOP (toes were sunk ~1 unit on every page); History follows this base */ /* eve10: raised .8 so the toes no longer sink into the inner podium */ /* eve18: the lowest toe vertices were still .4 below the top terrace - now just on it */ world.scene.add(statue.root);
const stone = createStone(world.envMap), mountain = createMountain(world.envMap); world.scene.add(stone, mountain);
const shards = createShards(statue, world.scene);
const ui = createUI();
// launch2: Landing / The Statue bottom guide (same quiet serif as Prophecy's hint), shown only on the landing Statue view
{ const g = document.createElement('div'); g.id = 'statue-guide'; const touch = matchMedia('(pointer: coarse)').matches;
  /* launch3: two lines - 'Explore History & Prophecy' on its own second line; the block keeps its bottom baseline aligned with the bottom controls */
  const mk = t => { const e = document.createElement('span'); e.textContent = t; return e; };
  g.append(mk(touch ? 'Drag to rotate · Pinch to zoom · Click any metal' : 'Drag to rotate · Scroll to zoom · Click any metal'), mk('Explore History & Prophecy'));
  document.body.appendChild(g); setTimeout(() => g.classList.add('on'), 400); }

const debris = createDebrisFX(world.scene), callouts = createCallouts((b) => v7 && v7.openBeast(b)), glyphs = createGlyphs(world.scene, params.has('glyphs')); window.glyphs = glyphs;
const director = new Director({ debris, camera: world.camera, controls: world.controls, statue, mats, shards, stone, mountain, world, ui });
director.static = params.has('static');
window.director = director; // handy in devtools

ui.on('assembled', () => director.assemble());
ui.on('exploded', () => director.explode());
ui.on('stone', () => director.playStone());
const history = await createHistory({ world, statue, director, params }); window.history3d = history;
v7 = await createV7({ world, director, history, callouts, glyphs, statue, params }); window.v7 = v7;
createV8({ world, director, history, v7, params });
const v9 = createV9({ director, history, v7, params }); window.v9 = v9;
const v10 = await createV10({ world, director, history, v7, statue, params }); window.v10 = v10;
const v11 = createV11({ statue, director, history }); window.v11 = v11;
const presenter = createPresenter({ director, history, statue, v7 }); window.presenter = presenter;
const v16 = createV16({ director, history, v7, params }); window.v16 = v16;
const v17 = createV17({ world, director, history, params }); window.v17 = v17;
createV18({ history });
createV24({ director, history });
if (params.has('present')) presenter.open(), params.get('present') && presenter.go(+params.get('present') - 1, params.has('static'));
ui.on('history', () => { director.reset(true); director.ui.setScrub(0, false); history.enter(); });
ui.on('prophecy', () => { if (window.__prophecy) window.__prophecy.enter(); else { window.__prophecyWant = true; ui.setMode('prophecy'); try { director.camTo({ pos: [0, 60, 214], target: [0, 72, 0] }, false, 2.2); } catch (e) { } loadProphecy(); } }); // eve7c: if the podium module is not in yet, the click is remembered and the rise starts the moment it is
const loadProphecy = () => (window.__prophecyP = window.__prophecyP || import('./podium-live.js?v=20261224launch1').catch(e => console.error('prophecy', e)));
// eve7c: the round podium is built right after first paint (idle), so entering Prophecy has nothing left to build
{ const go = () => (window.requestIdleCallback ? requestIdleCallback(loadProphecy, { timeout: 3000 }) : setTimeout(loadProphecy, 1500)); const w = setInterval(() => { if (window.__beastsReady) { clearInterval(w); setTimeout(go, 1200); } }, 300); }
ui.on('back', () => director.unfocus());
ui.on('toes', () => director.toggleToes());
// v24: a highlighted kingdom (from the timeline) can be cleared again: tap the same mark, tap empty space, or the small "Show all" chip.
let hlIdx = -1; const showAll = document.createElement('button'); showAll.id = 'show-all'; showAll.type = 'button'; showAll.innerHTML = '<span>◎</span> <b></b>'; document.body.appendChild(showAll);
const syncShowAll = () => { showAll.querySelector('b').textContent = window.__tr ? window.__tr('Show all') : 'Show all'; showAll.classList.toggle('on', hlIdx >= 0 && !history.active && director.state !== 'stone' && !window.__presenter); };
function clearHL() { if (hlIdx < 0) return; hlIdx = -1; director.clearHighlight(false); director.syncLighting(false); director.ui.setScrub(0, true); if (director.state !== "focus") ui.hidePanel(); syncShowAll(); }
window.__clearHL = clearHL;
window.__onClearHL = () => { if (hlIdx >= 0) { hlIdx = -1; syncShowAll(); } };
showAll.addEventListener('click', e => { e.stopPropagation(); clearHL(); });
ui.on('mark', i => { if (i === hlIdx && i < 5 && director.state !== 'stone') { clearHL(); return false; } });
ui.on('scrub', i => { if (director.state !== 'stone') { director.highlight(i); hlIdx = i < 5 ? i : -1; syncShowAll(); } });
setInterval(() => { if (hlIdx >= 0 && (history.active || director.state === 'stone')) hlIdx = -1; syncShowAll(); }, 500);
addEventListener('keydown', e => { if (e.key === 'Escape' && !history.active) { if (director.state === 'focus') director.unfocus(); else if (director.state === 'stone') director.reset(); else ui.hidePanel(); } });

// picking
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let hovered = null, downAt = null;
function pickHit(e) {
  ndc.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); ray.setFromCamera(ndc, world.camera);
  for (const h of ray.intersectObject(statue.root, true)) { if (h.object.userData.noPick || !h.object.visible) continue; let o = h.object; while (o && !o.userData.pivot) o = o.parent; if (!o) continue; if (!o.visible) continue; if (director.focused && o !== director.focused) return null; return { sec: o, d: h.distance }; }
  return null;
}
const pick = e => { const h = pickHit(e); return h ? h.sec : null; };
const canvas = world.renderer.domElement;
// launch: raycast against the statue at most once per animation frame (latest pointer position wins)
let pmPend = null, pmRAF = 0;
canvas.addEventListener('pointermove', e => { pmPend = { clientX: e.clientX, clientY: e.clientY }; if (!pmRAF) pmRAF = requestAnimationFrame(() => { pmRAF = 0; const p = pmPend; pmPend = null; if (p) onHoverMove(p); }); });
canvas.addEventListener('pointerleave', () => { pmPend = null; });
function onHoverMove(e) {
  if (history.active) return;
  if (director.state === 'stone') return ui.hover(null);
  const s = document.body.classList.contains('prophecy') ? null : pick(e); if (hovered && hovered !== s) hovered.userData.hover = 0; hovered = s;
  const bh = !s && beasts ? beasts.pick(e) : null; window.__hoverBeast = bh; // (statue first, matching the click order)
  if (s) { s.userData.hover = 1; canvas.style.cursor = 'pointer'; } else { canvas.style.cursor = bh ? 'pointer' : ''; }
}
canvas.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; director.userActive = true; });
addEventListener('pointerup', e => {
  setTimeout(() => (director.userActive = false), 2500);
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5 || e.target !== canvas) return; downAt = null;
  // v17: depth-ordered picking. A statue piece in front of a beast (or of a tale prop far behind) takes the click;
  // before, any beast or tale anywhere along the ray won, so in Exploded most slices opened a beast tablet or nothing.
  const onProphecy = document.body.classList.contains('prophecy'); // eve23: on Prophecy the statue's metal slices can't be picked (no fly-out / rotate); other pages unchanged
  const sh = (!history.active && !onProphecy && director.state !== 'stone') ? pickHit(e) : null;
  if (v7 && v7.click(e, sh ? sh.d : Infinity)) return; // codex numerals / wedge-signs, unless they sit behind the piece
  const bh = beasts ? beasts.pickHit(e) : null; window.__lastPick = { sec: sh && sh.sec.name, d: sh && +sh.d.toFixed(1), beast: bh, state: director.state }; // (debug/test aid)
  if (bh && (!sh || bh.d < sh.d)) { v7.openBeast(bh.id); v10.focusBeast(bh.id); return; }
  if (!sh && v10.click(e)) return;
  if (history.active || onProphecy) return;
  if (director.state === 'stone') return; const s = sh ? sh.sec : null;
  if (s && s !== director.focused) director.focus(s); else if (!s && director.focused) director.unfocus(); else if (!s && hlIdx >= 0) clearHL();
});
canvas.addEventListener('wheel', () => { director.userActive = true; clearTimeout(director._wt); director._wt = setTimeout(() => (director.userActive = false), 2500); });

// URL test states: ?state=assembled|exploded|focus|toes|stone &section=head &t=6 &static
const st = params.get('state') || params.get('view');
if (st === 'exploded') director.explode(true);
if (st === 'focus' || st === 'toes') { const sec = statue.sections[params.get('section') || (st === 'toes' ? 'feet' : 'head')]; director.focus(sec, true); if (st === 'toes') director.toggleToes(true, true); }
if (st === 'stone') director.playStone(params.has('t') ? +params.get('t') : null);

if (params.get('mode') === 'history') history.enter(params.has('static'));
resumeAfterSwap({ director, history });
// v11o: statue fades in as the loading screen lifts
{ const fadeMats = new Set(); Object.values(statue.sections).forEach(sec => sec.userData.mats.forEach(m => fadeMats.add(m))); if (statue.backer) statue.backer.userData.mats.forEach(m => fadeMats.add(m));
  if (!params.has('static')) fadeMats.forEach(m => { m.userData.op0 = m.opacity; m.transparent = true; m.opacity = 0; m.needsUpdate = true; });
  loader.done(); if (!params.has('static')) { const t0 = performance.now() + 250, D = 1300;
    const step = () => { const k = Math.min(1, Math.max(0, (performance.now() - t0) / D)), e = k * k * (3 - 2 * k); fadeMats.forEach(m => (m.opacity = (m.userData.op0 ?? 1) * e)); if (k < 1) requestAnimationFrame(step); else fadeMats.forEach(m => { m.transparent = false; m.needsUpdate = true; }); }; requestAnimationFrame(step); } }
const clock = new THREE.Clock(); let t = 0;
world.renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), .05); t += dt;
  world.controls.update(); director.update(t, dt); history.update(t, dt); world.update(t, dt); v7 && v7.update(t); v9.update(t, dt); v10.update(t, dt); v16.update(t, dt); v17.update(t, dt);
  glyphs.update(t, dt, world.camera, true); /* launch4: drifting glyph particles stay on during The Stone */
  const show = {}, opts = {}; let active = null;
  if (!history.active && director.state === 'exploded') { director.list.forEach(sec => (show[sec.name] = { sec, desc: true })); opts.succ = statue.sections; active = hovered && hovered.name; if (innerWidth <= 600) { opts.mobileX = true; opts.succ = null; } }
  else if (!history.active && director.state === 'assembled') { if (hovered) { show[hovered.name] = { sec: hovered, desc: true }; active = hovered.name; } }
  else if (history.active) { active = history.metal; opts.center = false; /* eve7c: the raised name ring replaces the floating empire lockup */ /* eve7c: no floating statue-part tag either; the raised ring names the empire */ }
  else if (director.state === 'focus' && director.focused) active = director.focused.name;
  if (window.__hoverBeast && !history.active) active = beasts.secOf(window.__hoverBeast);
  if (v7 && v7.beastOpenSec) active = v7.beastOpenSec;
  if (opts.center && beasts) opts.centerBottom = beasts.screenTop(world.camera);
  callouts.update(world.camera, show, dt, opts);
  beasts && beasts.update(t, dt, active);
  director.preRender(); world.composer.render(); director.postRender();
  if (params.has('debug')) world.renderer.info.reset();
  if (!window.__ready && t > .3) { window.__ready = true; setTimeout(async () => { beasts = await createBeasts({ world, statue, history }); window.beasts = beasts; window.__beastsReady = true; }, params.has('static') ? 0 : 600); }
});

// eve18: outside History/Prophecy the relief map in front of the terrace stood up to ~3.3 and hid the statue's toes; it is lowered there only (History and Prophecy keep 1.3)
{ const MAP_DROP = 1.0; let lastM = performance.now(); const mapTick = () => { requestAnimationFrame(mapTick); const mp = world.scene.getObjectByName('historyMap'); if (!mp) return; const now = performance.now(), dt = Math.min(.1, (now - lastM) / 1000); lastM = now; const histOn = !!(window.history3d && window.history3d.active), pmOn = !!(window.__prophecy && window.__prophecy.active); const want = histOn || pmOn ? 1.3 : 1.3 - MAP_DROP; mp.position.y += (want - mp.position.y) * Math.min(1, dt * 3); }; requestAnimationFrame(mapTick); }
// eve22: click sounds across ALL UI (replaces the eve21 close-only handler). Primary = click.mp3 (mode buttons, actions, Back, Play...),
// secondary = click-soft.mp3 (close X, menu/list items, dropdown openers, tabs, toggles, links, timeline marks, small icon buttons).
// Prophecy's own bar (#pm-ui) already plays its clicks in podium-live.js, so only its close buttons are handled here. Real clicks only
// (scripted .click() replays stay silent), one sound per click, and the site sound toggle is respected.
{ const V22 = '20261224launch1', SOFT = new Audio('audio/sfx/click-soft.mp3?v=' + V22), MAIN = new Audio('audio/sfx/click.mp3?v=' + V22); SOFT.preload = MAIN.preload = 'auto';
  const isClose = b => b && b.tagName === 'BUTTON' && (b.getAttribute('aria-label') === 'Close' || [...b.classList].some(c => /(^|-)x(24)?$/.test(c)) || /^\s*(✕|×)/.test(b.textContent || ''));
  const SEL = 'button, a[href], [role=button], [role=tab], [role=menuitem], [role=option], [role=switch], summary, select, input[type=checkbox], input[type=radio], label, li[data-k], .dd-m li, .mark, [data-tale], [data-act]';
  const clickable = t => { let el = t.closest && t.closest(SEL); if (el) return el; for (let n = t, d = 0; n && n !== document.body && d < 4; n = n.parentElement, d++) { if (n.tagName === 'CANVAS') return null; if (getComputedStyle(n).cursor === 'pointer') return n; } return null; };
  const soft = el => isClose(el) || el.matches('a, li, [role=tab], [role=menuitem], [role=option], [role=switch], [aria-pressed], [aria-haspopup], .dd-b, .mark, summary, select, label, input, .clayc') || !!el.closest('[role=menu], [role=listbox], .dd-m, .chips, .tl, .timeline, nav.tabs');
  let last = 0;
  document.addEventListener('click', e => { if (!e.isTrusted || (window.__v9 && !window.__v9.on)) return; const el = clickable(e.target); if (!el || el.disabled || el.closest('.pl-skip')) return;
    if (el.closest('#pm-ui') && !isClose(el)) return; const now = performance.now(); if (now - last < 60) return; last = now;
    const s2 = soft(el); try { const a = (s2 ? SOFT : MAIN).cloneNode(); a.volume = s2 ? .26 : .5; a.play().catch(() => { }); } catch (er) { } }, true); }
installEve35({ director, ui }); /* eve35 */
installEve36(); /* eve36 */
installEve37(); /* eve37 */
