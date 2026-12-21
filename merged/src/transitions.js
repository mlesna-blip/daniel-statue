import * as THREE from 'three';
import { gsap } from 'gsap';
import { SECTIONS, STONE, CAPTIONS } from './data.js?v=20261218zig1';
import { STATUE_FX } from './statueGLB.js?v=20261221launch2';

// Camera presets (position, orbit target). Tune the framing here.
export const CAMS = {
  hero: { pos: [0, 4, 80], target: [0, 60, 0] },
  exploded: { pos: [0, 4, 150], target: [0, 80, 0] },
  stone: { pos: [34, 5, 160], target: [0, 54, 0] },
  mountain: { pos: [0, 70, 560], target: [0, 150, 0] }, /* eve31: a little higher (the wider massif's foothills reach the camera) */
};
// How far each section lifts/leans in the exploded view.
const EXPLODE = { feet: [0, 0], legs: [7, 1.5], belly: [17, 3], chest: [29, 4.5], head: [43, 6] };

/** Small state machine: assembled | exploded | focus | stone. Everything animates with GSAP. */
export class Director {
  constructor(ctx) {
    Object.assign(this, ctx); // camera, controls, statue, mats, shards, stone, mountain, world, ui
    this.state = 'assembled'; this.base = 'assembled'; this.focused = null; this.hlIdx = -1; this.toesOpen = false; this.tl = null;
    this.fx = { shatter: 0, mountain: 0, flash: 0, shake: 0, punch: 0 };
    this.list = SECTIONS.map(s => this.statue.sections[s.id]);
  }
  tw(target, vars, instant) { if (instant) { const { ease, duration, delay, ...rest } = vars; gsap.killTweensOf(target); gsap.set(target, rest); return null; } return gsap.to(target, { duration: 1.4, ease: 'power3.inOut', overwrite: 'auto', ...vars }); }
  camTo(p, instant, duration = 1.8) { const [x, y, z] = p.pos, [tx, ty, tz] = p.target; this.tw(this.camera.position, { x, y, z, duration }, instant); this.tw(this.controls.target, { x: tx, y: ty, z: tz, duration }, instant); }
  homeOf(sec, mode = this.base) { const h = sec.userData.home.clone(); if (mode === 'exploded') { const [dy, dz] = EXPLODE[sec.name]; h.y += dy; h.z += dz; } return h; }
  setOpacity(sec, v, instant) {
    sec.userData.mats.forEach(m => {
      if (v < 1 && !m.transparent) { m.transparent = true; m.needsUpdate = true; }
      const done = () => { if (v >= 1 && m.transparent) { m.transparent = false; m.needsUpdate = true; } };
      if (instant) { m.opacity = v; done(); } else gsap.to(m, { opacity: v, duration: .9, overwrite: 'auto', onComplete: done });
    });
  }
  hasActiveHighlight() {
    return this.hlIdx >= 0 && this.hlIdx < 5;
  }
  clearHighlight(instant) {
    this.hlIdx = -1;
    this.list.forEach(sec => {
      gsap.killTweensOf(sec.userData, 'hl,dim');
      if (instant) { sec.userData.hl = 0; sec.userData.dim = 0; }
      else gsap.to(sec.userData, { hl: 0, dim: 0, duration: .65, overwrite: 'auto' });
    });
    if (instant) STATUE_FX.uDim.value = 0;
    try { window.__onClearHL && window.__onClearHL(); } catch (e) {}
  }
  syncLighting(instant) {
    const W = this.world;
    if (!W || !W.key || this.historyMode || this.state === 'stone') return;
    const B = W.lightBase || { hemiHex: 0x3a3440, hemiI: .10, keyHex: 0xffd8aa, keyI: 14.0, keyA: THREE.MathUtils.degToRad(12.0), keyP: .92, keyTY: 96, topKeyI: 3.0, topKeyA: THREE.MathUtils.degToRad(11), topKeyTY: 104, fogHex: 0x040302 };
    const dur = instant ? 0 : 1.4;
    const apply = (obj, vars) => {
      if (!obj) return;
      if (instant) { gsap.killTweensOf(obj); gsap.set(obj, vars); }
      else gsap.to(obj, { duration: dur, ease: 'power2.inOut', overwrite: 'auto', ...vars });
    };
    const hc = new THREE.Color(B.hemiHex), kc = new THREE.Color(B.keyHex), fc = new THREE.Color(B.fogHex);
    apply(W.hemi, { intensity: B.hemiI });
    apply(W.hemi.color, { r: hc.r, g: hc.g, b: hc.b });
    apply(W.key.color, { r: kc.r, g: kc.g, b: kc.b });
    if (W.scene && W.scene.fog) apply(W.scene.fog.color, { r: fc.r, g: fc.g, b: fc.b });
    // Prophecy page: full-statue illumination covering the statue even as it rises on the Prophecy drum
    if (document.body.classList.contains('prophecy')) {
      apply(W.hemi, { intensity: .18 });
      apply(W.key.target.position, { y: 88 });
      apply(W.key, { intensity: 12.0, angle: THREE.MathUtils.degToRad(24), penumbra: .78 });
      if (W.topKey) {
        apply(W.topKey, { intensity: 2.6, angle: THREE.MathUtils.degToRad(15) });
        apply(W.topKey.target.position, { y: 135 });
      }
      return;
    }
    // Inspecting a specific section (focus or timeline scrub): aim & boost spotlight cleanly onto that section so lower metals read clearly
    const activeSec = this.focused || (this.hlIdx >= 0 && this.hlIdx < 5 ? this.list[this.hlIdx] : null);
    if (activeSec) {
      const sc = activeSec.parent ? activeSec.parent.scale.y : 1;
      const py = activeSec.parent ? activeSec.parent.position.y : 0;
      const cy = this.homeOf(activeSec).y * sc + py;
      const lower = activeSec.name === 'legs' || activeSec.name === 'feet';
      apply(W.key.target.position, { y: cy });
      apply(W.key, { intensity: lower ? 12.2 : 11.5, angle: THREE.MathUtils.degToRad(lower ? 12.5 : 11.5), penumbra: .85 });
      if (W.topKey) {
        const upper = activeSec.name === 'head' || activeSec.name === 'chest';
        apply(W.topKey, { intensity: upper ? B.topKeyI : 0, angle: B.topKeyA });
        apply(W.topKey.target.position, { y: upper ? cy + 8 : B.topKeyTY });
      }
      return;
    }
    // Exploded view: head rises ~43 units, widen cone & lift topKey
    if (this.base === 'exploded') {
      apply(W.key.target.position, { y: 82 });
      apply(W.key, { intensity: 11.5, angle: THREE.MathUtils.degToRad(21), penumbra: .72 });
      if (W.topKey) {
        apply(W.topKey, { intensity: 3.4, angle: THREE.MathUtils.degToRad(13) });
        apply(W.topKey.target.position, { y: 150 });
      }
      return;
    }
    // Default Assembled hero view: dramatic top-down spotlight (head & chest bright, legs & feet moodier)
    apply(W.key.target.position, { y: B.keyTY });
    apply(W.key, { intensity: B.keyI, angle: B.keyA, penumbra: B.keyP });
    if (W.topKey) {
      apply(W.topKey, { intensity: B.topKeyI, angle: B.topKeyA });
      apply(W.topKey.target.position, { y: B.topKeyTY });
    }
  }
  arrange(mode, instant) {
    this.base = mode; this.state = mode;
    this.clearHighlight(instant);
    this.list.forEach((sec, i) => { const p = this.homeOf(sec, mode); this.tw(sec.position, { x: p.x, y: p.y, z: p.z, duration: 1.6, delay: instant ? 0 : (mode === 'exploded' ? i * .06 : (4 - i) * .05) }, instant); this.tw(sec.rotation, { y: 0 }, instant); this.setOpacity(sec, 1, instant); });
    this.tw(this.mats.seam, { opacity: 0, duration: 1.2 }, instant);
    this.camTo(mode === 'exploded' ? CAMS.exploded : CAMS.hero, instant);
    const bk = this.statue.backer; if (bk) { bk.visible = true; this.tw(bk.position, { z: mode === 'exploded' ? -6 : 0, duration: 1.6 }, instant); }  // v11o: the ziggurat backer stays put, easing back a touch
    this.syncLighting(instant);
    this.ui.setMode(mode); this.ui.hidePanel();
  }
  assemble(instant) { if (this.state === 'stone') return this.reset(instant); if (this.focused) this.unfocus(true); this.arrange('assembled', instant); }
  explode(instant) { if (this.state === 'stone') this.reset(true); if (this.focused) this.unfocus(true); this.arrange('exploded', instant); }

  focus(sec, instant) {
    if (this.state === 'stone') return;
    if (this.focused && this.focused !== sec) this.unfocus(true);
    this.clearHighlight(instant);
    this.state = 'focus'; this.focused = sec; this.controls.autoRotate = false;
    const cam = this.camera, home = this.homeOf(sec), r = sec.userData.radius;
    if (!this._camBack) this._camBack = { pos: cam.position.toArray(), target: this.controls.target.toArray() };
    // v6: the piece only steps a little forward out of the image, staying inside the key light's cone
    const toCam = cam.position.clone().sub(home).setY(0); if (toCam.lengthSq() < 1) toCam.set(0, 0, 1); toCam.normalize();
    const C = home.clone().addScaledVector(toCam, Math.min(24, r * .8)); C.y = THREE.MathUtils.clamp(home.y + 2, 16, 98);
    this.tw(sec.position, { x: C.x, y: C.y, z: C.z, duration: 1.5 }, instant);
    const dist = r / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2)) * 1.15 + 10;
    const side = new THREE.Vector3(-toCam.z, 0, toCam.x);
    const camP = C.clone().addScaledVector(toCam, dist).addScaledVector(side, -r * .35); camP.y = Math.max(6, C.y - dist * .12);
    this.camTo({ pos: camP.toArray(), target: [C.x - side.x * r * .3, C.y, C.z - side.z * r * .3] }, instant, 1.6);
    this.list.forEach(o => this.setOpacity(o, o === sec ? 1 : .55, instant));
    this.tw(this.mats.seam, { opacity: 0, duration: .6 }, instant);
    this.syncLighting(instant);
    if (location.search.includes('debug')) console.log('FOCUS', sec.name, JSON.stringify(C), sec.userData.radius, JSON.stringify(sec.userData.home));
    this.ui.showPanel(sec.userData, { focus: true, toes: sec.name === 'feet' && sec.userData.toes.length > 0 }); this.ui.setMode('focus');
  }
  unfocus(instant) {
    const sec = this.focused; if (!sec) return; if (this.toesOpen) this.toggleToes(false, instant);
    const p = this.homeOf(sec); const ry = Math.round(sec.rotation.y / (Math.PI * 2)) * Math.PI * 2;
    this.tw(sec.position, { x: p.x, y: p.y, z: p.z, duration: 1.3 }, instant); this.tw(sec.rotation, { y: ry, duration: 1.3 }, instant);
    this.list.forEach(o => this.setOpacity(o, 1, instant));
    this.tw(this.mats.seam, { opacity: 0 }, instant);
    if (this._camBack && !this.historyMode) this.camTo({ pos: this._camBack.pos, target: this._camBack.target }, instant, 1.4); this._camBack = null;
    this.focused = null; this.state = this.base; this.clearHighlight(instant); this.syncLighting(instant); this.ui.hidePanel(); this.ui.setMode(this.base);
  }
  // Ten toes sub-explode: toes fan out, and their iron and clay segments pull apart ("they shall not cleave one to another").
  toggleToes(open = !this.toesOpen, instant) {
    const feet = this.statue.sections.feet; this.toesOpen = open;
    feet.userData.toes.forEach(t => {
      const i = t.userData.index, h = t.userData.home;
      const p = open ? { x: (i - 4.5) * 3.4, y: h.y + 1 + Math.sin(i / 9 * Math.PI) * 2, z: h.z + 4 } : { x: h.x, y: h.y, z: h.z };
      this.tw(t.position, { ...p, duration: 1.2, delay: instant ? 0 : i * .04 }, instant); this.tw(t.rotation, { y: open ? 0 : t.userData.homeRotY, x: open ? -.25 : 0, duration: 1.2 }, instant);
      t.children.forEach(s => this.tw(s.position, { z: s.userData.homeZ + (open ? s.userData.k * .9 : 0), duration: 1, delay: instant ? 0 : .3 }, instant));
    });
    this.ui.setToes(open);
  }
  highlight(idx) {
    this.hlIdx = idx >= 0 && idx < 5 ? idx : -1;
    this.list.forEach((sec, i) => {
      gsap.killTweensOf(sec.userData, 'hl,dim');
      gsap.to(sec.userData, { hl: i === idx ? 1 : 0, dim: idx >= 0 && idx < 5 && i !== idx ? .85 : 0, duration: .6, overwrite: 'auto' });
    });
    this.syncLighting(false);
    if (this.state === 'focus') return;
    if (idx < 6) this.ui.showPanel(idx < 5 ? this.list[idx].userData : STONE, { focus: false, stone: idx === 5 });
  }

  /* launch2: the rising mountain (Kingdom of God) — warm golden-white summit light from above/front, a golden backlight from behind,
     and a soft golden halo sprite behind the peak. All are created once, start at 0, and are driven only by fx.mountain while state === 'stone',
     so Landing / History / Prophecy lighting is untouched. */
  kingdomLight() {
    if (this._kl) return this._kl;
    const sc = this.world.scene;
    const top = new THREE.DirectionalLight(0xffe6b8, 0); top.position.set(-90, 420, 260); top.target.position.set(0, 120, 0); sc.add(top, top.target);
    const back = new THREE.DirectionalLight(0xffc46a, 0); back.position.set(60, 230, -420); back.target.position.set(0, 110, 0); sc.add(back, back.target);
    const fill = new THREE.HemisphereLight(0xffe2b0, 0x2a1a0c, 0); sc.add(fill);
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,232,180,1)'); gr.addColorStop(.28, 'rgba(255,200,120,.55)'); gr.addColorStop(.62, 'rgba(240,160,70,.16)'); gr.addColorStop(1, 'rgba(220,140,50,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }));
    halo.scale.set(900, 640, 1); halo.position.set(0, 150, -160); halo.renderOrder = -1; halo.visible = false; sc.add(halo);
    return (this._kl = { top, back, fill, halo });
  }
  setKingdomLight(k) {
    const L = this.kingdomLight(); L.top.intensity = 3.4 * k; L.back.intensity = 5.2 * k; L.fill.intensity = .55 * k;
    L.halo.material.opacity = .85 * k; L.halo.visible = k > .001;
    const mm = this.mountain && this.mountain.material; if (mm) { if (mm.userData.em0 === undefined) mm.userData.em0 = mm.emissiveIntensity; mm.emissiveIntensity = mm.userData.em0 * (1 - .35 * k) + .25 * k; }
  }

  playStone(seek = null) {
    this.reset(true, true);
    this.kingdomLight(); /* launch2 */
    this.state = 'stone'; this.ui.setMode('stone'); this.ui.hidePanel(); this.controls.enabled = false; this.controls.autoRotate = false;
    const { stone, fx, camera, controls } = this; const sky = this.world.skyMat.uniforms.uStorm;
    stone.visible = true; stone.position.set(-80, 340, 150); stone.rotation.set(0, 0, 0); stone.scale.setScalar(1);
    const tl = gsap.timeline({ paused: seek !== null, onComplete: () => this.ui.setCaption(CAPTIONS[4][1], CAPTIONS[4][2]) }); this.tl = tl;
    const [cx, cy, cz] = CAMS.stone.pos, [mx, my, mz] = CAMS.mountain.pos;
    tl.to(camera.position, { x: cx, y: cy, z: cz, duration: 2.2, ease: 'power2.inOut' }, 0).to(controls.target, { x: 0, y: CAMS.stone.target[1], z: 0, duration: 2.2, ease: 'power2.inOut' }, 0);
    // v6 blow: the stone hangs and gathers light (anticipation), then drops hard, hits, recoils a little
    tl.to(stone.position, { x: -46, y: 190, z: 92, duration: 1.0, ease: 'sine.out' }, .4).to(stone.rotation, { x: 1.2, z: .6, duration: 1.6, ease: 'none' }, .4);
    tl.to(stone.material, { emissiveIntensity: .12, duration: 1.4, ease: 'sine.in' }, .4);
    tl.to(stone.position, { x: 0, y: 7.4, z: 15, duration: 1.6, ease: 'power4.in' }, 1.4).to(stone.rotation, { x: 6, z: 3.4, duration: 1.6, ease: 'power2.in' }, 1.4);
    tl.to(stone.position, { y: 9.5, z: 19, duration: .35, ease: 'power2.out' }, 3).to(stone.position, { y: 7.4, z: 20, duration: .5, ease: 'bounce.out' }, 3.35);
    tl.to(stone.material, { emissiveIntensity: .02, duration: 2 }, 3);
    tl.to(fx, { flash: 1, duration: .05 }, 3).to(fx, { flash: 0, duration: .9, ease: 'power3.out' }, 3.05);
    tl.to(fx, { shake: 1.6, duration: .02 }, 2.99).to(fx, { shake: 0, duration: 1.2, ease: 'expo.out' }, 3.01);
    tl.to(fx, { punch: 1, duration: .06 }, 3).to(fx, { punch: 0, duration: .8, ease: 'power2.out' }, 3.06);
    tl.to(fx, { shatter: 7.6, duration: 7.6, ease: 'none' }, 3);
    tl.to(camera.position, { z: cz + 20, y: cy + 6, duration: 5, ease: 'sine.inOut' }, 3.2);
    tl.to(fx, { mountain: 1, duration: 7.5, ease: 'sine.inOut' }, 8.2);
    tl.to(camera.position, { x: mx, y: my, z: mz, duration: 6.5, ease: 'power2.inOut' }, 8.6).to(controls.target, { x: 0, y: CAMS.mountain.target[1], z: 0, duration: 6.5, ease: 'power2.inOut' }, 8.6);
    tl.to(sky, { value: .3, duration: 6 }, 9);
    if (seek !== null) { tl.seek(seek); this.update(0, 0); }
    return tl;
  }
  reset(instant, keepUI) {
    if (this.tl) { this.tl.kill(); this.tl = null; }
    Object.assign(this.fx, { shatter: 0, mountain: 0, flash: 0, shake: 0, punch: 0 }); this.world.skyMat.uniforms.uStorm.value = 1;
    this.stone.visible = false; this.mountain.visible = false; this.controls.enabled = true;
    if (this.focused) this.unfocus(true); if (this.toesOpen) this.toggleToes(false, true);
    this.clearHighlight(true);
    this.list.forEach(s => { s.visible = true; }); if (this.statue.backer) this.statue.backer.visible = true;
    this.state = 'assembled';
    if (!keepUI) { this.arrange('assembled', instant); this.ui.setCaption(''); this.ui.setScrub(0, false); }
    else { this.base = 'assembled'; this.list.forEach(sec => { sec.position.copy(sec.userData.home); sec.rotation.y = 0; this.setOpacity(sec, 1, true); }); this.mats.seam.opacity = 0; }
  }
  update(t, dt) {
    const { fx } = this;
    if (this.focused) this.focused.rotation.y += dt * .28;
    // idle drift: slow back-and-forth orbit when nobody touches the camera
    this.controls.autoRotate = !this.hold && !this.historyMode && !this.userActive && (this.state === 'assembled' || this.state === 'exploded') && !this.static;
    { const cl = document.body.classList, pm = cl.contains('prophecy'); if (pm && cl.contains('presenting')) this.controls.autoRotate = false; /* eve32: Presenter's Prophecy slides stay centred on the marker */
      this.controls.autoRotateSpeed = .45 * (pm ? .5 : 1) * Math.sin(t * .13); } /* eve32: Prophecy drifts half as far from the centre */
    // highlight + dim: the active kingdom glows, the others sink into shadow
    let act = null, dimMax = 0; this.list.forEach(sec => { const u = sec.userData; dimMax = Math.max(dimMax, u.dim || 0); if (u.hl > .05 && (!act || u.hl > act.userData.hl)) act = sec; });
    if (act && dimMax > .001) { const wp = act.getWorldPosition(new THREE.Vector3()), sc = act.parent.scale.y, hh = act.userData.size.y * .5 * sc; STATUE_FX.uLo.value = wp.y - hh; STATUE_FX.uHi.value = wp.y + hh; const bd = act.userData.band; if (bd) { const by = act.parent.getWorldPosition(new THREE.Vector3()).y; STATUE_FX.uLo.value = by + bd[0] * sc; STATUE_FX.uHi.value = by + bd[1] * sc; } STATUE_FX.uDim.value = dimMax; }
    else STATUE_FX.uDim.value = 0;
    // v10: the silver section's raised hand reaches the crown's height; clamp its band so it lights with the silver
    { const ch = this.statue.sections.chest, bd = ch && ch.userData.band; if (bd) { const by = ch.parent.getWorldPosition(this._v || (this._v = new THREE.Vector3())).y, sc = ch.parent.scale.y, top = by + bd[1] * sc - 9 * sc + (ch.position.y - ch.userData.home.y) * sc; ch.userData.mats.forEach(m => { if (m.userData.fxU) m.userData.fxU.uYMax.value = top; }); } }
    { const hw = document.body.classList.contains('history') ? 1 : 0; this._hs = (this._hs || 0) + (hw - (this._hs || 0)) * Math.min(1, dt * 2); } const hs = this._hs; // v11 fb: softer, broader highlights in history mode
    // Dramatic top-down spotlight falloff on default full-statue Assembled view (cuts smoothly across mid-kilt so lower kilt, legs & feet fall into deep moody shadow; smoothly disables to 0 on Focus/Scrub/Exploded/History/Prophecy/Presenter)
    const heroGradWant = (!this.historyMode && !document.body.classList.contains('prophecy') && !window.__presenter && this.state === 'assembled' && !this.focused && dimMax < .02) ? 1 : 0;
    this._hg = (this._hg === undefined ? heroGradWant : this._hg) + (heroGradWant - (this._hg === undefined ? heroGradWant : this._hg)) * Math.min(1, dt * 4);
    const hg = this._hg;
    STATUE_FX.uHeroSpot.value = hg;
    { const bl = this.statue && this.statue.sections && this.statue.sections.belly;
      if (bl && bl.parent) {
        const sc = bl.parent.scale.y || 1, py = bl.parent.getWorldPosition(this._v || (this._v = new THREE.Vector3())).y;
        const kMin = py + (bl.userData.home.y - bl.userData.size.y * .5) * sc;
        const kMax = py + (bl.userData.home.y + bl.userData.size.y * .5) * sc;
        STATUE_FX.uHeroLo.value = kMin + (kMax - kMin) * .28;
        STATUE_FX.uHeroHi.value = kMax + 5 * sc;
      } }
    // launch: landing hover spotlight - on the assembled Statue page, hovering a metal section steers the key spotlight onto it
    // (and eases the hero shadow off the lower sections) so the hovered section reads clearly; eases back to the default on mouse-out.
    {
      const W = this.world, cl = document.body.classList;
      const landingOK = W && W.key && !this.historyMode && !cl.contains('prophecy') && !cl.contains('presenting') && !window.__presenter && this.state === 'assembled' && this.base === 'assembled' && !this.focused && this.hlIdx < 0 && dimMax < .02;
      const hovSec = landingOK ? this.list.find(sec => sec && (sec.userData.hover || 0) > 0) : null;
      const k = Math.min(1, dt * 3.5);
      if (hovSec) {
        const B = W.lightBase || { keyI: 14.0, keyA: THREE.MathUtils.degToRad(12.0), keyP: .92, keyTY: 96 };
        if (!this._hovSpot) { this._hovSpot = { ty: W.key.target.position.y, I: W.key.intensity, A: W.key.angle, P: W.key.penumbra }; gsap.killTweensOf(W.key.target.position); gsap.killTweensOf(W.key); }
        const H = this._hovSpot; H.sec = hovSec;
        const sc = hovSec.parent ? hovSec.parent.scale.y : 1, py = hovSec.parent ? hovSec.parent.getWorldPosition(this._hv || (this._hv = new THREE.Vector3())).y : 0;
        const cy = py + this.homeOf(hovSec, 'assembled').y * sc;
        const lower = hovSec.name === 'legs' || hovSec.name === 'feet' || hovSec.name === 'belly';
        H.ty += (cy - H.ty) * k; H.I += ((lower ? B.keyI * 1.02 : B.keyI * .92) - H.I) * k;
        H.A += (THREE.MathUtils.degToRad(lower ? 10.5 : 10) - H.A) * k; H.P += (.8 - H.P) * k;
        W.key.target.position.y = H.ty; W.key.intensity = H.I; W.key.angle = H.A; W.key.penumbra = H.P; W.key.target.updateMatrixWorld();
        this._hovLower = (this._hovLower || 0) + (((hovSec.name === 'legs' || hovSec.name === 'feet') ? 1 : hovSec.name === 'belly' ? .45 : 0) - (this._hovLower || 0)) * k;
      } else if (this._hovSpot) {
        const H = this._hovSpot; this._hovSpot = null;
        if (landingOK) this.syncLighting(false); else { W.key.target.position.y = H.ty; }
        this._hovLower = 0;
      }
      if (this._hovLower) STATUE_FX.uHeroSpot.value = hg * (1 - .8 * this._hovLower);
    }
    const HERO_ENV = { head: 1.12, chest: 1.04, belly: .82, legs: .38, feet: .32 };
    this.list.forEach(sec => { const u = sec.userData; u.hv = (u.hv || 0) + ((u.hover || 0) - (u.hv || 0)) * Math.min(1, dt * 6); const e = (u.hl * .32 + u.hv * .3) * (1 - .4 * hs), dm = 1;
      const gMul = 1 + ((HERO_ENV[sec.name] ?? 1) - 1) * hg;
      u.mats.forEach(m => {
      if (!m.userData.c0) { m.userData.c0 = m.color.clone(); m.userData.e0 = m.envMapIntensity; m.userData.r0 = m.roughness; }
      if ('emissiveIntensity' in m) m.emissiveIntensity = e; m.color.copy(m.userData.c0).multiplyScalar(dm); m.envMapIntensity = m.userData.e0 * (.25 + .75 * dm) * (1 - .45 * hs) * gMul; if (m.userData.r0 !== undefined) m.roughness = m.userData.r0 + .2 * hs; }); });
    if (this.state === 'stone') {
      this.shards.update(fx.shatter);
      this.list.forEach(sec => { sec.visible = !(fx.shatter > this.shards.delays[sec.name] + .03); });
      if (this.statue.backer) this.statue.backer.visible = !(fx.shatter > this.shards.delays.legs + .03);
      const m = fx.mountain; this.mountain.visible = m > 0; this.mountain.scale.set(460 * m + .001, 260 * m + .001, 460 * m + .001); this.mountain.position.set(0, -2, 13);
      if (this.mountain.userData.grow) { this.mountain.userData.grow.value = m; const w = 760 * (.62 + .38 * THREE.MathUtils.smoothstep(m, 0, .7)); this.mountain.scale.set(w, 250, w); } /* eve31: wider (760) so its outer edge stays out of frame */ /* eve30: the rock massif rises out of the ground (shader uGrow); footprint widens a little as it grows */
      else this.mountain.scale.set(460 * m + .001, 260 * THREE.MathUtils.smoothstep(m, 0, .85) + .001, 460 * m + .001);
      { const k = THREE.MathUtils.smoothstep(m, 0, .32); this.stone.visible = m < .32; if (m > 0) { this.stone.scale.setScalar(1 + k * 5); this.stone.position.y = 7.4 - k * 46; } } /* eve31: the stone swells and sinks into the rising peak instead of vanishing */
      { const key = this.world.key; if (key) { const i0 = (this.world.lightBase && this.world.lightBase.keyI) || 12.5; key.intensity = i0 * (1 - THREE.MathUtils.smoothstep(m, 0, .25)); } }
      this.setKingdomLight(THREE.MathUtils.smoothstep(m, .04, .8)); /* launch2: summit light + golden backlight rise with the mountain */ /* eve31: the statue's key spot would paint a round pool on the mountain - it fades out as the mountain rises */ this.debris && this.debris.update(fx.shatter);
      this.world.impact.intensity = fx.flash * 900; this.world.bloom.strength = .55 + fx.flash * 1.6 + m * .2;
      this.ui.setFlash(fx.flash);
      const time = this.tl ? this.tl.time() : 0; let cap = null; for (const c of CAPTIONS) if (time >= c[0]) cap = c;
      this.ui.setCaption(cap ? cap[1] : '', cap ? cap[2] : ''); this.ui.setScrub(5, true);
    } else { if (this._kl && (this._kl.top.intensity || this._kl.halo.visible)) this.setKingdomLight(0); /* launch2 */ this.shards.update(0); this.debris && this.debris.update(0); this.world.bloom.strength = .55; this.ui.setFlash(0); }
  }
  preRender() { this._shake = null; if (this.fx.shake > 0) { this._shake = new THREE.Vector3((Math.random() - .5), (Math.random() - .5) * 1.4, (Math.random() - .5) * .5).multiplyScalar(this.fx.shake * 2.2); this.camera.position.add(this._shake); } if (this.fx.punch > 0) { this._fov = this.camera.fov; this.camera.fov -= this.fx.punch * 4; this.camera.updateProjectionMatrix(); } }
  postRender() { if (this._shake) this.camera.position.sub(this._shake); if (this._fov) { this.camera.fov = this._fov; this._fov = null; this.camera.updateProjectionMatrix(); } }
}
