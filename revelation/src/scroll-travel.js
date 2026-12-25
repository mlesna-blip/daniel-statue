import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { gsap } from 'gsap';

// ---------------------------------------------------------------------------------------------
// Left-lane traveling Seven Seals scroll (Revelation 5:1, 6:1-8:1).
//
// The sealed scroll rides on its own stone cradle on ONE lane: the inner-left side-aisle strip,
// between the raised central runner's curb and the left-flank trumpet pylons. It never changes sides.
// As the visitor moves Era I -> Era VII it glides along Z to that era's stop and opens the seals
// cumulatively: Era I opens Seal 1, Era II opens Seals 1-2, ... Era VII opens all seven.
// Going back up the corridor re-seals them in reverse order.
//
// Model: models/seal-scroll-7seals.glb (meshopt + quantization, same as the other exhibit GLBs).
//   nodes: SealScroll7 (root) > Scroll_Body, Seal_1 .. Seal_7
//   Each Seal_n has its origin at its own centre, so lift/tilt animations pivot on the seal.
//   The sealed face looks along local +Z. Seal_1 is at local -X, Seal_7 at local +X.
//   With rotation.y = +PI/2 the sealed face turns to world +X (toward the central aisle) and
//   local -X maps to world +Z, so Seal_1 is the end nearest the entrance.
//   Scroll_Body already contains the carved stone cradle, plus a parchment patch behind each seal
//   that shows once the seal lifts away.
//
// Low GPU cost: no lights are added. The glint is a short emissive pulse on a per-seal material clone.
// ---------------------------------------------------------------------------------------------

export const AISLE_Y = 0.004;          // side-aisle plate height (exhibits.js AISLE_Y)
export const RUNNER_EDGE_X = -4.8;     // central runner spans |x| <= 4.8; its curb reaches about x = -5.10
export const LANE_X = -6.0;            // consistent left inner-aisle lane (scroll centre)
export const LANE_YAW = Math.PI / 2;   // long axis along Z, sealed face toward the central aisle (+X)

// Current entrance scroll is shown 5.2 wide (exhibits.js width: 5.2). 27.5% smaller -> 3.77 long.
export const CURRENT_SCROLL_WIDTH = 5.2;
export const SIZE_FACTOR = 0.725;      // 1 - 0.275
export const TARGET_LENGTH = +(CURRENT_SCROLL_WIDTH * SIZE_FACTOR).toFixed(3); // 3.77
// GLB units -> world units. The GLB is 6.8954 long on X, so 3.77 / 6.8954 = 0.5467.
export const MODEL_SCALE = 0.5467;
// Resulting footprint on the lane: about 0.885 wide in X (x -6.442 .. -5.558), 3.77 long in Z, 1.20 tall.

// Era centres from content.js (STATIONS[i].z). Index 0 = Era I.
export const ERA_STOPS = [
  { era: 0, n: 'I', z: -11.0 },
  { era: 1, n: 'II', z: -35.5 },
  { era: 2, n: 'III', z: -62.5 },
  { era: 3, n: 'IV', z: -100.0 },
  { era: 4, n: 'V', z: -138.0 },
  { era: 5, n: 'VI', z: -162.0 },
  { era: 6, n: 'VII', z: -184.0 },
];

// Left-flank trumpets in exhibits.js sit at x = side * TRUMPET_X = -8.0.
// Move each one toward the left arcade wall (more negative X) so the scroll lane stays clear.
// trumpet2 gets a smaller nudge: it stands in front of the Pergamum bay (Era III, z about -62.5),
// whose front face reaches about x = -8.2.
export const LEFT_TRUMPET_NUDGES = [
  { id: 'trumpet1', z: -59.5, fromX: -8.0, dx: -0.45, toX: -8.45 },
  { id: 'trumpet2', z: -63.0, fromX: -8.0, dx: -0.30, toX: -8.30 },
  { id: 'trumpet3', z: -66.5, fromX: -8.0, dx: -0.45, toX: -8.45 },
  { id: 'trumpet4', z: -70.0, fromX: -8.0, dx: -0.50, toX: -8.50 },
  { id: 'trumpet7', z: -186.5, fromX: -8.0, dx: -0.45, toX: -8.45 },
];
// How to apply in exhibits.js: give each left trumpet an optional x override, e.g.
//   { id: 'trumpet1', ..., side: -1, x: -8.45, ... }
// and in mountExhibits use   x = ex.x ?? ex.side * TRUMPET_X;
// The trumpet key/rim spots and bird labels are positioned from the same x, so they follow.
// Also retire the old entrance scroll: skip the EXHIBITS entry with id 'scroll' (and its title stand
// at z = -0.5), otherwise two Seven Seals scrolls are on show.

const SEAL_NAMES = ['Seal_1', 'Seal_2', 'Seal_3', 'Seal_4', 'Seal_5', 'Seal_6', 'Seal_7'];

/**
 * @param {object} opts
 * @param {THREE.Scene} opts.scene
 * @param {THREE.Object3D[]} [opts.pickables]  meshes are added here with pick { type:'exhibit', id:'scroll' }
 * @param {string} [opts.url]                 default 'models/seal-scroll-7seals.glb'
 * @param {string} [opts.version]             cache-busting query, e.g. '20261225rev23'
 * @param {number} [opts.laneX]               default LANE_X
 * @param {number} [opts.scale]               default MODEL_SCALE
 * @param {number} [opts.startEra]            default 0
 * @param {(info:object)=>void} [opts.onSealOpened]
 */
export function createTravelingScroll(opts = {}) {
  const {
    scene, pickables = null, url = 'models/seal-scroll-7seals.glb', version = '',
    laneX = LANE_X, scale = MODEL_SCALE, startEra = 0, onSealOpened = null,
  } = opts;
  if (!scene) throw new Error('createTravelingScroll: scene is required');

  // lane: fixed X, glides in Z
  const lane = new THREE.Group();
  lane.name = 'TravelingScrollLane';
  lane.position.set(laneX, AISLE_Y, ERA_STOPS[startEra].z);
  scene.add(lane);

  // orient: sealed face toward the aisle
  const orient = new THREE.Group();
  orient.rotation.y = LANE_YAW;
  lane.add(orient);

  const state = {
    loaded: false, error: null, era: startEra, z: lane.position.z, targetZ: lane.position.z,
    opened: 0, laneX, scale, seals: [], lane, model: null,
  };

  const pick = { type: 'exhibit', id: 'scroll' };
  let seals = [];          // [{ mesh, rest:{pos,quat}, open:boolean, tl }]
  let travelTween = null;
  let sealQueue = null;    // timeline sequencing seal animations

  function prepSeal(mesh, index) {
    // own material so opacity/emissive can animate without touching the scroll body
    const src = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const mat = src.clone();
    mat.transparent = true; mat.opacity = 1; mat.depthWrite = true;
    if (!mat.emissive) mat.emissive = new THREE.Color(0x000000);
    mat.emissive = mat.emissive.clone();
    mesh.material = mat;
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.userData.pick = pick; mesh.userData.sealIndex = index;
    return {
      mesh, mat, index, open: false,
      restPos: mesh.position.clone(), restQuat: mesh.quaternion.clone(), restScale: mesh.scale.clone(),
      baseEmissive: mat.emissive.clone(), baseEmissiveIntensity: mat.emissiveIntensity ?? 1,
    };
  }

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const ready = new Promise((resolve, reject) => {
    loader.load(url + (version ? '?v=' + version : ''), gltf => {
      const root = gltf.scene;
      root.scale.setScalar(scale);
      orient.add(root);
      root.updateMatrixWorld(true);
      state.model = root;
      root.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true; o.userData.pick = pick;
        if (pickables) pickables.push(o);
      });
      seals = SEAL_NAMES.map((n, i) => {
        const m = root.getObjectByName(n);
        if (!m) { console.warn('Traveling scroll: missing', n); return null; }
        return prepSeal(m, i);
      });
      state.seals = seals;
      state.loaded = true;
      applyEraInstant(state.era);
      resolve(api);
    }, undefined, err => { state.error = err; console.error('Traveling scroll GLB failed', err); reject(err); });
  });

  // ---- seal animation -----------------------------------------------------------------------
  // Open: the wax lifts off the seam toward the aisle (+Z local), tilts, drifts up a little,
  // and fades out, with a brief warm gold glint at the moment it breaks.
  const LIFT = 0.34;     // GLB units toward the sealed face (~0.19 world units)
  const RISE = 0.22;     // GLB units upward
  const TILT = -0.55;    // rad about local X

  function setSealInstant(s, open) {
    if (!s) return;
    gsap.killTweensOf(s.mesh.position); gsap.killTweensOf(s.mesh.rotation); gsap.killTweensOf(s.mat);
    s.open = open;
    s.mesh.position.copy(s.restPos);
    s.mesh.quaternion.copy(s.restQuat);
    s.mesh.scale.copy(s.restScale);
    s.mat.opacity = open ? 0 : 1;
    s.mat.emissive.copy(s.baseEmissive); s.mat.emissiveIntensity = s.baseEmissiveIntensity;
    s.mat.depthWrite = !open;
    s.mesh.visible = !open;
  }

  function openSeal(s, tl, at) {
    if (!s || s.open) return;
    s.open = true;
    s.mesh.visible = true;
    const m = s.mesh, mat = s.mat;
    tl.to(m.position, { z: s.restPos.z + LIFT, y: s.restPos.y + RISE, duration: 0.9, ease: 'power2.out' }, at);
    tl.to(m.rotation, { x: TILT, z: 0.18, duration: 0.9, ease: 'power2.out' }, at);
    tl.to(m.scale, { x: s.restScale.x * 0.92, y: s.restScale.y * 0.92, z: s.restScale.z * 0.92, duration: 0.9, ease: 'power1.in' }, at + 0.25);
    // warm gold glint, emissive only (no light)
    tl.call(() => { mat.emissive.setHex(0xffc46a); }, null, at);
    tl.fromTo(mat, { emissiveIntensity: 0.0 }, { emissiveIntensity: 1.6, duration: 0.22, ease: 'power1.out' }, at);
    tl.to(mat, { emissiveIntensity: 0.0, duration: 0.7, ease: 'power1.in' }, at + 0.22);
    tl.call(() => { mat.depthWrite = false; }, null, at + 0.3);
    tl.to(mat, { opacity: 0, duration: 0.6, ease: 'power1.in' }, at + 0.35);
    tl.call(() => { m.visible = false; if (onSealOpened) onSealOpened({ seal: s.index + 1, era: state.era }); }, null, at + 0.96);
  }

  function closeSeal(s, tl, at) {
    if (!s || !s.open) return;
    s.open = false;
    tl.call(() => { s.mesh.visible = true; }, null, at);
    tl.to(s.mat, { opacity: 1, duration: 0.45, ease: 'power1.out' }, at);
    tl.to(s.mesh.position, { x: s.restPos.x, y: s.restPos.y, z: s.restPos.z, duration: 0.7, ease: 'power2.inOut' }, at + 0.1);
    tl.to(s.mesh.rotation, { x: 0, y: 0, z: 0, duration: 0.7, ease: 'power2.inOut' }, at + 0.1);
    tl.to(s.mesh.scale, { x: s.restScale.x, y: s.restScale.y, z: s.restScale.z, duration: 0.5 }, at + 0.1);
    tl.call(() => { s.mat.depthWrite = true; s.mesh.quaternion.copy(s.restQuat); }, null, at + 0.82);
  }

  // Era i (0-based) => seals 1..i+1 open.
  function animateSealsTo(count) {
    if (sealQueue) sealQueue.kill();
    const tl = gsap.timeline();
    sealQueue = tl;
    let t = 0.15;
    if (count > state.opened) {
      for (let i = state.opened; i < count; i++) { openSeal(seals[i], tl, t); t += 0.28; }
    } else if (count < state.opened) {
      for (let i = state.opened - 1; i >= count; i--) { closeSeal(seals[i], tl, t); t += 0.18; }
    }
    state.opened = count;
  }

  function applyEraInstant(i) {
    const count = i + 1;
    seals.forEach((s, k) => setSealInstant(s, k < count));
    state.opened = count;
  }

  // ---- travel -------------------------------------------------------------------------------
  function glideTo(z, immediate) {
    state.targetZ = z;
    if (travelTween) travelTween.kill();
    if (immediate) { lane.position.z = z; state.z = z; return; }
    const dist = Math.abs(z - lane.position.z);
    const dur = THREE.MathUtils.clamp(0.9 + dist * 0.035, 1.0, 2.6);
    travelTween = gsap.to(lane.position, {
      z, duration: dur, ease: 'power2.inOut',
      onUpdate: () => { state.z = lane.position.z; },
    });
  }

  /** Move the scroll to era index (0 = Era I ... 6 = Era VII) and open seals 1..index+1. */
  function setEra(eraIndex, { immediate = false } = {}) {
    const i = Math.max(0, Math.min(ERA_STOPS.length - 1, eraIndex | 0));
    state.era = i;
    glideTo(ERA_STOPS[i].z, immediate);
    if (!state.loaded) return i;
    if (immediate) applyEraInstant(i); else animateSealsTo(i + 1);
    return i;
  }

  /**
   * Optional continuous mode: pass the camera anchor Z each frame and the scroll follows
   * proportionally between era stops (frame-rate independent damping). Call setEra instead
   * when navigation is station-based.
   */
  function followZ(anchorZ, dt = 1 / 60) {
    const S = ERA_STOPS;
    let z;
    if (anchorZ >= S[0].z) z = S[0].z;
    else if (anchorZ <= S[S.length - 1].z) z = S[S.length - 1].z;
    else {
      z = S[S.length - 1].z;
      for (let i = 0; i < S.length - 1; i++) {
        if (anchorZ <= S[i].z && anchorZ >= S[i + 1].z) {
          const t = (S[i].z - anchorZ) / (S[i].z - S[i + 1].z);
          z = S[i].z + (S[i + 1].z - S[i].z) * t;
          break;
        }
      }
    }
    if (travelTween) { travelTween.kill(); travelTween = null; }
    const k = 1 - Math.exp(-dt * 4.0);
    lane.position.z += (z - lane.position.z) * k;
    state.z = lane.position.z;
    state.targetZ = z;
  }

  /** Nearest era index for a corridor Z (useful if the caller tracks camera Z). */
  function eraForZ(z) {
    let best = 0, bd = Infinity;
    ERA_STOPS.forEach((s, i) => { const d = Math.abs(s.z - z); if (d < bd) { bd = d; best = i; } });
    return best;
  }

  function dispose() {
    if (travelTween) travelTween.kill();
    if (sealQueue) sealQueue.kill();
    scene.remove(lane);
    lane.traverse(o => {
      if (o.isMesh) {
        if (pickables) { const k = pickables.indexOf(o); if (k >= 0) pickables.splice(k, 1); }
        o.geometry?.dispose();
      }
    });
    seals.forEach(s => s && s.mat.dispose());
  }

  const api = {
    ready, state, lane, setEra, followZ, eraForZ, dispose,
    get era() { return state.era; },
    get seals() { return seals.map(s => s && s.mesh); },
    stops: ERA_STOPS, trumpetNudges: LEFT_TRUMPET_NUDGES,
  };
  return api;
}
