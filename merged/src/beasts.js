import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { radialSprite, pavingMaps } from './textures.js?v=20261216eve34a';
// v8: the four beasts of Daniel 7 as dark metal statues on low plinths flanking the image, mostly in shadow.
// Whichever kingdom is active (hover, exploded selection, beast tablet or the current empire in history)
// wakes its beast with a warm pool of light; the rest stay dim. Loaded lazily after the statue.
export const BEASTS = [
  { id: 'lion', file: 'lion', sec: 'head', pos: [-57, -16] /* eve10: out from the drum (was -48,-13) */, len: 20.4, face: .35, hYaw: 0 },
  { id: 'bear', file: 'bear', sec: 'chest', pos: [57, -16] /* eve10: was 48,-13 */, len: 20.4, face: .87, /* v26: mirrors the lion (it faced straight at the viewer) */ hYaw: -Math.PI / 2 },
  { id: 'leopard', file: 'leopard', sec: 'belly', pos: [-60, -47], len: 20.4, face: .55, hYaw: -Math.PI / 2 },
  { id: 'fourth', file: 'beast4', sec: 'legs', pos: [60, -47], len: 21.6, face: -.55, hYaw: -Math.PI / 2 },
];
export async function createBeasts({ world, statue, history }) {
  const q = new URLSearchParams(location.search); if (q.has('nobeasts')) return null;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const group = new THREE.Group(); group.name = 'beasts'; world.scene.add(group);
  const top = world.PLAT_TOP;
  // v24: the plinths read washed-out/foggy next to the carved steps: a flat, untextured light-brown box that caught the beast spotlight and the
  // sky env. Now the same dressed-stone paving as the ziggurat steps, darker, matte and with almost no env reflection, so they sit in the scene.
  const plinthMat = new THREE.MeshStandardMaterial({ ...pavingMaps(), color: 0x2b2119, roughness: 1, metalness: 0, envMap: world.envMap, envMapIntensity: .02 });
  [plinthMat.map, plinthMat.normalMap, plinthMat.roughnessMap].forEach(t => { if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.2, .6); } });
  const plinthGeo = new THREE.BoxGeometry(1, 1, 1);
  const light = new THREE.SpotLight(0xffb070, 0, 70, THREE.MathUtils.degToRad(24), .8, 1.4); light.position.set(0, 40, 30); group.add(light, light.target);
  const glowMat = new THREE.MeshBasicMaterial({ map: radialSprite('rgba(255,150,70,1)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false });
  // v23: History shadow for the risen beast: a tight dark contact pool plus a longer, softer cast shadow thrown back from the spotlight (the map's own shader takes no shadow maps)
  /* v25: solid-core shadow sprite (radialSprite fades linearly from the centre, so under the feet it was only ~30% dark) */ const shTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.5, 'rgba(0,0,0,.85)'); gr.addColorStop(.8, 'rgba(0,0,0,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(), shGeo = new THREE.PlaneGeometry(1, 1); shGeo.rotateX(-Math.PI / 2);
  const mkSh = op => { const m = new THREE.Mesh(shGeo, new THREE.MeshBasicMaterial({ map: shTex, color: 0x000000, transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false, fog: false })); m.userData.op = op; m.renderOrder = -1; /* v26: the map terrain is a transparent material, so it was drawn AFTER this shadow (and the relief hid it too). Now: transparent list, renderOrder -1 = after the terrain (-2), before the beast (0), no depth test. Was: the terrain relief hid most of the flat shadow (it lay under the bumps). Now it is drawn in the opaque pass right after the map terrain (renderOrder -2) and before the beast, ignoring depth, so the beast and the models in front still cover it. */ m.visible = false; group.add(m); return m; };
  const hContact = mkSh(.9), hCast = mkSh(.55); window.__bsh = { hContact, hCast, items: null };
  const items = {}; const pickables = []; window.__bsh.items = items;
  for (const b of BEASTS) {
    const holder = new THREE.Group(); holder.position.set(b.pos[0], top, b.pos[1]); group.add(holder);
    const pl = new THREE.Mesh(plinthGeo, plinthMat); pl.scale.set(b.len * .78, 1.6, b.len * .5); pl.position.y = .8; pl.castShadow = pl.receiveShadow = true; pl.visible = false; holder.add(pl); // eve8: no plinths in any mode
    const pl2 = new THREE.Mesh(plinthGeo, plinthMat); pl2.scale.set(b.len * .86, .5, b.len * .58); pl2.position.y = .25; pl2.receiveShadow = true; pl2.visible = false; holder.add(pl2); pl.userData.plinth = true; pl2.userData.plinth = true;
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMat.clone()); glow.rotation.x = -Math.PI / 2; glow.position.y = .1; glow.scale.set(b.len * 1.1, b.len * .8, 1); holder.add(glow);
    items[b.id] = { ...b, holder, glow, mats: [], k: 0, model: null, sx: 1, plinths: [pl, pl2] };
  }
  const tmpBox = new THREE.Box3(), V = new THREE.Vector3();
  async function load(b) {
    const g = await loader.loadAsync(`models/beasts/${b.file}.glb?v=20261027c`); const m = g.scene; const it = items[b.id];
    // v26: some generated models carry a thin flat base sheet under the feet (the lion's showed as a plate under one paw on the History map).
    // Drop the triangles that lie entirely in the lowest ~2.2% of the model's height, but only when that band is a broad, dense sheet.
    m.updateMatrixWorld(true); m.traverse(o => { if (!o.isMesh || !o.geometry.index) return; const P = o.geometry.attributes.position, I = o.geometry.index, Vt = new THREE.Vector3(), ys = new Float32Array(P.count);
      let mn = 1e9, mx = -1e9; for (let i = 0; i < P.count; i++) { Vt.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); ys[i] = Vt.y; mn = Math.min(mn, Vt.y); mx = Math.max(mx, Vt.y); }
      const cut = mn + (mx - mn) * .022; let n = 0; for (let i = 0; i < P.count; i++) if (ys[i] < cut) n++; if (n < 800) return;
      const keep = []; for (let k = 0; k < I.count; k += 3) { const a = I.getX(k), b2 = I.getX(k + 1), c2 = I.getX(k + 2); if (ys[a] < cut && ys[b2] < cut && ys[c2] < cut) continue; keep.push(a, b2, c2); }
      o.geometry.setIndex(keep); o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere(); console.log('[v26] base sheet removed from', b.id, n, 'verts'); });
    tmpBox.setFromObject(m); const sz = tmpBox.getSize(V); const s = b.len / Math.max(sz.x, sz.z);
    m.scale.setScalar(s); tmpBox.setFromObject(m); const c = tmpBox.getCenter(new THREE.Vector3());
    const pivot = new THREE.Group(); m.position.set(-c.x, -tmpBox.min.y, -c.z); pivot.add(m); pivot.position.y = 0; pivot.rotation.y = b.face; it.holder.add(pivot);
    m.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; o.userData.beast = b.id; pickables.push(o);
      const mt = o.material; mt.envMap = world.envMap; mt.envMapIntensity = .35; mt.userData.c0 = mt.color.clone(); mt.emissive = new THREE.Color(0xffa860); mt.emissiveMap = mt.map; mt.emissiveIntensity = 0; it.mats.push(mt); });
    it.model = pivot; if (hWas) it.grounded = false;
  }
  // statue first, then the beasts one at a time so they never compete with the first paint
  (async () => { for (const b of BEASTS) { try { await load(b); } catch (e) { console.warn('beast', b.id, e); } } window.__beastsLoaded = true; })();
  const secToBeast = Object.fromEntries(BEASTS.map(b => [b.sec, b.id]));
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let cur = null;
  // v13: History beasts rise from the map (no spin, no plinth), with a simple dust puff; sink/fade out when the era ends.
  const FIXED_YAW = .55; // v19
  const H_REST = new THREE.Vector3(0, 0, 55), HB = { head: 'lion', chest: 'bear', belly: 'leopard', legs: 'fourth', feet: 'fourth' }; // v14: further onto the map so the directed cam sees feet on the relief
  const H_SC = 1.65; let hShown = null, hWas = false;
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  // soft dust puff (canvas sprite)
  const dustTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(180,140,90,.55)'); g.addColorStop(.45, 'rgba(120,90,55,.22)'); g.addColorStop(1, 'rgba(80,55,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  function mkDust(it) {
    if (it.dust) return it.dust;
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, transparent: true, depthWrite: false, opacity: 0 }));
    spr.scale.set(18, 7, 1); spr.position.set(0, 1.2, 0); it.holder.add(spr); it.dust = spr; return spr;
  }
  function groundY(x, z) {
    // Surface between map relief and platform — never below the map/platform shelf.
    let g = top;
    try { if (history && history.map && history.map.groundAt) g = history.map.groundAt(x, z); } catch (e) { }
    // Keep beasts on the shared shelf in front of the colossus (map edge ≈ z 30–70)
    if (z > 20 && z < 80 + (window.__histPush || 0) && Math.abs(x) < 60) g = Math.max(g, top);
    return Math.max(g, top * .85);
  }
  const _bbox = new THREE.Box3();
  /** Snap holder Y so the model's world-space feet sit at surfaceY (remeasure every call — pivots/scale differ per beast). */
  function snapFeetTo(it, surfaceY) {
    if (!it.model) return;
    it.holder.updateMatrixWorld(true);
    _bbox.setFromObject(it.model);
    if (!_bbox.isEmpty()) { it.holder.position.y += surfaceY - _bbox.min.y; it.feetY = surfaceY; it.fx = _bbox.max.x - _bbox.min.x; it.fz = _bbox.max.z - _bbox.min.z; }
    it.grounded = true;
  }
  function slideTo(it, goal, delay = 0, from) {
    if (from !== undefined) it.sx = from; it.sGoal = goal; it.sFrom = it.sx; it.sAt = performance.now() + delay * 1000;
  }
  function histUpdate(on, dt) {
    if (!on) {
      if (hWas) {
        for (const id in items) {
          const it = items[id];
          it.plinths && it.plinths.forEach(p => (p.visible = false));
          it.holder.position.set(it.pos[0], top, it.pos[1]); it.holder.rotation.y = 0; it.holder.scale.setScalar(1);
          it.holder.visible = true; it.sx = 1; it.sGoal = undefined; it.grounded = false;
          if (it.dust) it.dust.material.opacity = 0;
          it.mats.forEach(m => { if (m.userData._histOp != null) { m.opacity = m.userData._histOp; m.transparent = m.userData._histTr; } });
        }
        hShown = null;
      }
      hWas = false; return;
    }
    if (!hWas) {
      H_REST.z = 55 + (window.__histPush || 0) * .5; H_REST.x = 30; /* eve8: closer to the ring than the map push (28), still off to the side */ /* eve7: also off to the right of the name side of the ring, so the beast does not stand in front of the kingdom name */ // eve7: pushed outward with the map
      for (const id in items) {
        const it = items[id]; it.sx = 1; it.holder.visible = false; it.holder.scale.setScalar(H_SC);
        it.plinths && it.plinths.forEach(p => (p.visible = false)); // no platform under History beasts
        it.glow.visible = false;
      }
      hWas = true;
    }
    const want = HB[history.metal] || null;
    if (want !== hShown) {
      if (hShown) slideTo(items[hShown], 1); // sink out
      if (want) {
        const it = items[want];
        it.holder.position.set(H_REST.x, groundY(H_REST.x, H_REST.z) - 14, H_REST.z); // start buried
        it.holder.rotation.y = FIXED_YAW - it.face + (it.hYaw || 0); // v19: fixed yaw, never re-aimed at the camera; v19b: hYaw turns each beast to face the same way as the lion (History only)
        it.holder.visible = true; it.grounded = false;
        slideTo(it, 0, hShown ? .35 : .15, 1); // rise in (sx 1→0)
        { const bid = want; setTimeout(() => { if (hShown === bid) dispatchEvent(new CustomEvent('beast:rise', { detail: { id: bid } })); }, (hShown ? .35 : .15) * 1000); } // eve9: History roar cue = the moment this beast starts to come up
        const d = mkDust(it); d.material.opacity = 0; d.scale.set(10, 4, 1);
      }
      hShown = want;
    }
    const cam = world.camera;
    for (const id in items) {
      const it = items[id];
      if (it.sGoal !== undefined) {
        const k = window.__slideK ?? Math.max(0, Math.min(1, (performance.now() - it.sAt) / 1600));
        it.sx = it.sFrom + (it.sGoal - it.sFrom) * ease(k);
        if (k >= 1) { it.sx = it.sGoal; it.sGoal = undefined; }
      }
      const rising = it.sFrom > it.sGoal; // sFrom=1 goal=0 → rising; sFrom=0 goal=1 → sinking
      it.holder.visible = it.sx < .999 || (it.sGoal !== undefined);
      if (!it.holder.visible) continue;
      // vertical only. Remeasure world bbox after scale/rot and snap feet to surface (or buried).
      const bury = 14 * it.sx;
      const gy = groundY(H_REST.x, H_REST.z);
      it.holder.position.x = H_REST.x; it.holder.position.z = H_REST.z;
      snapFeetTo(it, gy - bury);
      // v19: no turning toward the camera in History: the beast keeps the yaw it spawned with
      // soft fade while sinking
      const fade = 1 - Math.max(0, it.sx - .35) / .65;
      it.mats.forEach(m => {
        if (m.userData._histOp == null) { m.userData._histOp = m.opacity; m.userData._histTr = m.transparent; }
        m.transparent = true; m.opacity = (m.userData._histOp ?? 1) * fade; m.needsUpdate = true;
      });
      // dust puff at the start of a rise
      if (it.dust) {
        const puff = rising ? Math.sin(Math.min(1, (1 - it.sx) * 2.2) * Math.PI) : Math.sin(Math.min(1, it.sx * 2) * Math.PI) * .55;
        it.dust.material.opacity = puff * .55;
        const sc = 12 + (1 - Math.abs(it.sx - .5) * 2) * 16;
        it.dust.scale.set(sc, sc * .4, 1);
      }
    }
  }
  return {
    group, items, light, _hist: histUpdate,
    secOf: id => items[id] && items[id].sec,
    // v23: screen-space y (px) of the top of the shown beast, so the centred empire lockup can sit just above it
    screenTop(cam) { const it = cur && items[cur]; if (!it || !it.holder.visible) return null; const bb = new THREE.Box3().setFromObject(it.holder); if (bb.isEmpty()) return null; let top = 1e9; if (it.sGoal === 0 || it.sGoal === undefined) bb.max.y += 14 * Math.max(0, it.sx || 0); /* v25: where the top will be once a rising beast is fully up */
      for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) { const v = new THREE.Vector3(x, y, z).project(cam); if (v.z < 1) top = Math.min(top, (1 - v.y) / 2 * innerHeight); }
      return top < 1e8 ? top : null; },
    pick(e) { const h = this.pickHit(e); return h ? h.id : null; },
    // v17: nearest visible beast hit with its distance, so a statue piece in front wins the click
    pickHit(e) { if (!pickables.length) return null; ndc.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); ray.setFromCamera(ndc, world.camera);
      const vis = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
      const h = ray.intersectObjects(pickables, false).find(x => vis(x.object)); return h ? { id: h.object.userData.beast, d: h.distance } : null; },
    update(t, dt, activeSec) {
      const hist = history && history.active; this._hist(hist, dt);
      const want = hist ? (hShown && Math.abs(items[hShown].sx) < .999 ? hShown : null) || hShown : activeSec ? secToBeast[activeSec] : null; if (want) cur = want;
      for (const id in items) {
        const it = items[id], goal = want === id ? 1 : 0; it.k += (goal - it.k) * Math.min(1, dt * 2.2);
        const base = .2 + it.k * .8; it.mats.forEach(m => { m.color.copy(m.userData.c0).multiplyScalar(base); m.emissiveIntensity = it.k * (hist ? .38 : .12); m.envMapIntensity = .3 + it.k * .6; });
        it.glow.visible = !hist;
        it.glow.material.opacity = hist ? 0 : it.k * .07; // v24: was .22, the additive pool washed the plinth top out
      }
      const it = cur && items[cur]; const k = it ? it.k : 0;
      if (it) {
        const p = it.holder.position;
        if (hist) {
          // v23: History beasts are 1.65x, so the old 24° / 70-unit cone lit only part of them. Wider, softer cone from a little higher and
          // further back, aimed at the body's middle; intensity scaled for the longer throw (decay 1.4), so the look stays soft.
          const hy = (it.feetY ?? p.y) + 9;
          // eve7: aimed between the beast and the name side of the raised ring (z ~ 50), wider and a little higher/further back so it still lights both softly
          const ringZ = 50, mz = (p.z + ringZ) / 2 + 4;
          light.position.set(p.x * .7, hy + 58, p.z + 52); light.target.position.set(p.x * .45, hy + 5, mz); light.target.updateMatrixWorld();
          light.distance = 190; light.angle = THREE.MathUtils.degToRad(46); light.penumbra = 1;
        } else {
          // Soft spotlight only (pre-v14 levels) — seating kept
          light.position.set(p.x * .7, p.y + 34, p.z + 26);
          light.target.position.set(p.x, p.y + 5, p.z);
          light.target.updateMatrixWorld();
          light.distance = 70;
          light.angle = THREE.MathUtils.degToRad(24); light.penumbra = .8;
        }
      }
      light.intensity = k * (hist ? 5200 : 2600);
      // v23: History shadow under the shown beast
      const sh = hist && it && it.holder.visible && it.feetY != null ? it : null; const shK = sh ? Math.max(0, 1 - sh.sx * 1.4) : 0;
      for (const m of [hContact, hCast]) { m.visible = shK > .01; m.material.opacity = m.userData.op * shK; }
      if (sh && shK > .01) { const p = sh.holder.position, L = Math.max(sh.fx || 20, sh.fz || 20);
        hContact.position.set(p.x, sh.feetY + .35, p.z); hContact.scale.set((sh.fx || 20) * 1.05, 1, (sh.fz || 20) * 1.05);
        hCast.position.set(p.x - .5, sh.feetY + .3, p.z - L * .42); hCast.scale.set((sh.fx || 20) * 1.25, 1, L * 1.35); }
    },
  };
}
