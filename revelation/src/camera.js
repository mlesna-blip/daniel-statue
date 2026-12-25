import * as THREE from 'three';
import { gsap } from 'gsap';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STATIONS, Z_START, Z_END, ERA_I_INDEX, Z_BACK, Z_FAR_END } from './content.js?v=20261225rev24';

// Continuous elevation rig: one parameter elev (0 = eye level in the hallway, 1 = bird's-eye all-up timeline).
// The camera pose is a pure function of (elev, anchorZ), so rising and lowering never cuts, snaps or jumps.
export function createCameraRig({ world, onStationChange, onElevChange }) {
  const { camera, renderer } = world;
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = .07; controls.enablePan = false; controls.enableZoom = false;
  controls.enableRotate = true; controls.rotateSpeed = .55;
  controls.maxPolarAngle = Math.PI * .58; // rev20: allow gently looking UP at tall church bays (focus targets sit above the camera); camera y stays >= 1.2 via floorGuard
  controls.minPolarAngle = .05;

  const E = { elev: 0, anchor: STATIONS[ERA_I_INDEX].z };
  let cur = ERA_I_INDEX, tween = null, glide = null, lastPose = null; // rev24: visitors still land at Era I (AD 31-100); the BC extension lies behind it
  let flight = null, focusLock = false, lastPath = []; // rev18
  const isMob = () => innerWidth < innerHeight;
  const LEN_NOW = Z_BACK - Z_FAR_END; // rev24: full corridor incl. BC extension and New Jerusalem leg // corridor length, same definition as scene.js (Z_NEAR 30, Z_FAR Z_END - 26)
  const smooth = t => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;

  function eyePose(z) {
    const m = isMob();
    // rev24: BC stops lie behind AD 31; visitors reach them by walking back from Era I, so their viewing pose stands on the Era I side
    // (-Z) of the stop and looks back toward +Z, seeing the monument fronts and their title markers.
    const bs = STATIONS.find(s => s.bc && Math.abs(s.z - z) < 1e-3)
    if (bs) {
      const big = bs.model === 'statue';
      if (bs.x) { // side-aisle beasts: stand in the central aisle on the Era I side, looking across at the beast
        return { px: -Math.sign(bs.x) * 1.2, py: m ? 3.8 : 3.3, pz: z - (m ? 8.5 : 7.5), tx: bs.x, ty: 3.4, tz: z };
      }
      const d = big ? (m ? 50 : 42) : (m ? 19 : 16);
      return { px: 0, py: big ? (m ? 9 : 7.5) : (m ? 3.6 : 3.1), pz: z - d, tx: 0, ty: big ? 13 : (m ? 2.9 : 2.7), tz: z };
    }
    return { px: 0, py: m ? 3.6 : 3.1, pz: z + (m ? 17.5 : 14.5), tx: 0, ty: m ? 2.9 : 2.7, tz: z };
  }
  function birdPose() {
    const m = isMob();
    const mid = (Z_BACK - 10 + Z_FAR_END + 14) / 2;
    // rev11: original angled bird's-eye from the first Revelation landing (3f5277d): camera high above the entrance side,
    // looking down the corridor toward its middle (~42.5 deg below horizontal on desktop, ~47 deg on portrait), no top-down roll.
    // rev1 corridor ran z +30..-140 (length 170) with pose (0, 66, 16) -> (0, 0, -56) desktop / (0, 88, 26) -> (0, 0, -56) portrait;
    // offsets from the corridor middle are scaled by this corridor's length (252 / 170) so the whole timeline is framed the same way.
    const k = LEN_NOW / 170;
    return m
      ? { px: 0, py: 88 * k, pz: mid + 82 * k, tx: 0, ty: 0, tz: mid }
      : { px: 0, py: 66 * k, pz: mid + 72 * k, tx: 0, ty: 0, tz: mid };
  }
  // continuous arc: height rises with a slight ease, pull-back follows, look target slides from the hero to the corridor middle
  function poseAt(elev, anchor) {
    const a = eyePose(anchor), b = birdPose();
    const t = smooth(Math.min(1, Math.max(0, elev)));
    const th = Math.pow(t, 1.15);
    return {
      px: lerp(a.px, b.px, t), py: lerp(a.py, b.py, th), pz: lerp(a.pz, b.pz, t),
      tx: lerp(a.tx, b.tx, t), ty: lerp(a.ty, b.ty, t), tz: lerp(a.tz, b.tz, t),
    };
  }
  function apply() {
    const p = poseAt(E.elev, E.anchor);
    camera.position.set(p.px, p.py, p.pz); controls.target.set(p.tx, p.ty, p.tz);
    camera.lookAt(controls.target);
    // rev11: no roll — the original bird's-eye looks down the corridor with the timeline running away from the camera
    camera.up.set(0, 1, 0);
    controls.update();
    lastPose = p;
    world.setElevation(E.elev);
    onElevChange && onElevChange(E.elev);
  }
  function nearestEra(z) {
    let best = 0, bd = Infinity;
    STATIONS.forEach((s, i) => { const d = Math.abs(s.z - z); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function syncCur() { const i = nearestEra(E.anchor); if (i !== cur) { cur = i; onStationChange && onStationChange(cur); } }

  // rev11: eye-level <-> bird's-eye glides are slower and gentler (was 1.6-1.7 s power2/power3) so rising and lowering feel calm
  const EASE_DUR = 3.0, EASE = 'sine.inOut';
  // rev12: wheel / trackpad scrolling feeds a target elevation that the camera follows with frame-rate independent
  // exponential damping, so scroll steps glide with silky inertia instead of jumping
  let elevGoal = null, lastT = performance.now();
  function tweenElev(to, dur = EASE_DUR) {
    if (tween) tween.kill();
    elevGoal = null;
    // anchor glides run independently of elevation tweens (both animate E, on different properties)
    tween = gsap.to(E, { elev: to, duration: dur, ease: EASE, onUpdate: apply, onComplete: () => { tween = null; } });
  }
  function glideAnchor(z, dur = 2.0) {
    if (glide) glide.kill();
    // rev12: station-to-station glides eased with a gentle sine and a little more time (was 1.35 s power3)
    glide = gsap.to(E, { anchor: z, duration: dur, ease: 'sine.inOut', onUpdate: () => { apply(); syncCur(); }, onComplete: () => { glide = null; syncCur(); } });
  }

  function setMode(m, opts = {}) {
    if (opts.station != null) { cur = Math.max(0, Math.min(STATIONS.length - 1, opts.station)); E.anchor = STATIONS[cur].z; onStationChange && onStationChange(cur); }
    killFlight(); focusLock = false; controls.enabled = true; // rev18
    const to = m === 'bird' ? 1 : 0;
    if (opts.instant) { if (tween) tween.kill(); E.elev = to; apply(); } else tweenElev(to, EASE_DUR);
  }

  // rev8: eye-level orbit stays inside the hallway. The camera is clamped to the corridor interior (inside the side walls,
  // above the floor, below the wall tops) so dragging can never swing
  // the view outside the walls or through the floor. As the view rises toward bird's-eye the clamp fades out smoothly,
  // and a leftover eye-level orbit offset is eased back so the continuous rise/lower path stays unbroken.
  const WALL_X = 12.5, WALL_H = 8.2, MX = 1.3, Y_MIN = .7, Y_MAX = WALL_H - .6;
  const Z_NEAR_LIM = Z_BACK - 3, Z_FAR_LIM = Z_FAR_END + 4; // rev24
  const EYE_FULL = .04, EYE_NONE = .34; // clamp fully applied below EYE_FULL, gone above EYE_NONE
  const baseTarget = new THREE.Vector3(), off = new THREE.Vector3(), sph = new THREE.Spherical();
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let dragging = false;
  renderer.domElement.addEventListener('pointerdown', () => { dragging = true; });
  addEventListener('pointerup', () => { dragging = false; });
  // rev20: with maxPolarAngle relaxed past horizontal, keep the eye above the floor even if the visitor drags far upward
  function floorGuard() {
    if (flight || camera.position.y >= 1.2) return;
    camera.position.y = 1.2; camera.lookAt(controls.target);
  }
  function boundEye() {
    if (flight || focusLock) return; // rev18: curved flights and side-piece focus poses are not pulled back to the corridor axis
    const e = E.elev;
    if (e >= EYE_NONE) return;
    const w = 1 - smooth(clamp((e - EYE_FULL) / (EYE_NONE - EYE_FULL), 0, 1));
    const p = poseAt(e, E.anchor);
    baseTarget.set(p.tx, p.ty, p.tz);
    off.copy(camera.position).sub(controls.target);
    sph.setFromVector3(off);
    const moved = off.lengthSq() > 1e-8 && (camera.position.distanceTo(new THREE.Vector3(p.px, p.py, p.pz)) > 1e-4 || controls.target.distanceTo(baseTarget) > 1e-4);
    if (!moved) return;
    // keep the orbit pivot on the corridor axis at the current era
    controls.target.lerp(baseTarget, w);
    // rev11: yaw is free — the camera can orbit a full 360 deg around the corridor and horsemen; only its position is kept inside the walls.
    const polMin = .62, polMax = 1.62;
    sph.phi = lerp(sph.phi, clamp(sph.phi, polMin, polMax), w);
    off.setFromSpherical(sph);
    const np = controls.target.clone().add(off);
    // position bounds: inside the walls, above the floor, under the wall tops, between the corridor ends
    np.x = lerp(np.x, clamp(np.x, -WALL_X + MX, WALL_X - MX), w);
    np.y = lerp(np.y, clamp(np.y, Y_MIN, Y_MAX), w);
    np.z = lerp(np.z, clamp(np.z, Z_FAR_LIM, Z_NEAR_LIM), w);
    camera.position.copy(np);
    camera.lookAt(controls.target);
  }

  // scroll wheel / trackpad: scroll up (away) rises, scroll down lowers — continuous
  renderer.domElement.addEventListener('wheel', e => {
    e.preventDefault();
    if (tween) { tween.kill(); tween = null; }
    const d = e.deltaMode === 1 ? e.deltaY * 24 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (elevGoal == null) elevGoal = E.elev;
    elevGoal = Math.min(1, Math.max(0, elevGoal - d * 0.0011));
  }, { passive: false });

  // touch: two-finger vertical drag changes elevation; two-finger pinch also raises/lowers
  let tch = null;
  renderer.domElement.addEventListener('touchstart', e => {
    if (e.touches.length === 2) { const [a, b] = e.touches; tch = { y: (a.clientY + b.clientY) / 2, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) }; if (tween) { tween.kill(); tween = null; } elevGoal = null; }
  }, { passive: true });
  renderer.domElement.addEventListener('touchmove', e => {
    if (e.touches.length === 2 && tch) {
      const [a, b] = e.touches; const y = (a.clientY + b.clientY) / 2, d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      E.elev = Math.min(1, Math.max(0, E.elev + (y - tch.y) * 0.0025 + (d - tch.d) * 0.0015));
      tch = { y, d }; apply();
    }
  }, { passive: true });
  renderer.domElement.addEventListener('touchend', () => { tch = null; }, { passive: true });

  function focusPoint(x, y, z, dist = 9.5) {
    // side walls: glide along the corridor to that z and drop to eye level
    if (glide) glide.kill();
    if (tween) tween.kill();
    elevGoal = null;
    glide = gsap.to(E, { anchor: z, elev: 0, duration: E.elev > .05 ? EASE_DUR : 1.8, ease: 'sine.inOut', onUpdate: () => { apply(); syncCur(); }, onComplete: () => { glide = null; } });
  }


  // ---------------------------------------------------------------- rev18: natural gallery-walk flights
  // Station-to-station (Next / Prev / jump) and click-to-focus flights start from the camera's LIVE position and look target
  // (never snapping back to the preset pose, even if the visitor orbited away) and follow a cubic Bezier that swings out into the
  // open side aisle (|x| ~ 3.6, opposite the nearby church bay when starting on the axis) so the camera walks around the centre
  // horsemen instead of passing through them, then curves back into the destination pose. easeInOutCubic timing.
  const easeInOutCubic = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const AISLE_X = 3.6;
  function bez(p0, p1, p2, p3, t) { const u = 1 - t; return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3; }
  function killFlight() { if (flight) { cancelAnimationFrame(flight.raf); flight = null; } }
  function flyTo(dest, { lock = false, side = null, dur = null, onDone = null } = {}) {
    if (glide) { glide.kill(); glide = null; }
    killFlight();
    const p0 = camera.position.clone(), t0 = controls.target.clone();
    const p3 = new THREE.Vector3(dest.px, dest.py, dest.pz), t3 = new THREE.Vector3(dest.tx, dest.ty, dest.tz);
    const travel = Math.hypot(p3.x - p0.x, p3.z - p0.z);
    // which side aisle to walk: keep the side the visitor is already on; otherwise the side opposite the destination era's church
    let sd = side;
    if (sd == null) sd = Math.abs(p0.x) > 1.0 ? Math.sign(p0.x) : -(cur % 2 === 0 ? 1 : -1);
    const ax = sd * AISLE_X;
    const dz = p3.z - p0.z;
    const arc = Math.abs(dz) > 3.0; // short hops (e.g. focusing a piece at the current stop) just glide directly
    const c1 = new THREE.Vector3(arc ? lerp(p0.x, ax, .9) : lerp(p0.x, p3.x, .33), lerp(p0.y, p3.y, .33), p0.z + dz * .33);
    const c2 = new THREE.Vector3(arc ? lerp(p3.x, ax, .9) : lerp(p0.x, p3.x, .67), lerp(p0.y, p3.y, .67), p0.z + dz * .67);
    // keep the walk inside the hallway
    for (const c of [c1, c2]) c.x = clamp(c.x, -WALL_X + MX, WALL_X - MX);
    const D = dur ?? clamp(2.0 + travel * .028, 2.2, 3.8);
    const tStart = performance.now();
    controls.enabled = false;
    const f = { raf: 0, path: [] };
    flight = f;
    const step = now => {
      if (flight !== f) return;
      const k = Math.min(1, (now - tStart) / (D * 1000)), e = easeInOutCubic(k);
      camera.position.set(bez(p0.x, c1.x, c2.x, p3.x, e), bez(p0.y, c1.y, c2.y, p3.y, e), bez(p0.z, c1.z, c2.z, p3.z, e));
      controls.target.lerpVectors(t0, t3, e);
      camera.up.set(0, 1, 0);
      camera.lookAt(controls.target);
      f.path.push(camera.position.toArray().map(v => +v.toFixed(2)));
      if (k < 1) { f.raf = requestAnimationFrame(step); return; }
      camera.position.copy(p3); controls.target.copy(t3); camera.lookAt(controls.target);
      flight = null; lastPath = f.path; focusLock = lock; controls.enabled = true;
      onDone && onDone();
    };
    f.raf = requestAnimationFrame(step);
  }
  // a drag by the visitor takes over: stop the flight where it is
  renderer.domElement.addEventListener('pointerdown', () => {
    if (flight) { killFlight(); controls.enabled = true; E.anchor = STATIONS[nearestEra(controls.target.z)].z; }
    else if (focusLock) { focusLock = false; E.anchor = STATIONS[cur].z; }
  });

  apply();
  onStationChange && onStationChange(cur);
  return {
    controls, setMode, focusPoint,
    get mode() { return E.elev > .5 ? 'bird' : 'eye'; }, get cur() { return cur; }, get elev() { return E.elev; }, get anchor() { return E.anchor; },
    goStation(i) {
      i = Math.max(0, Math.min(STATIONS.length - 1, i));
      cur = i; onStationChange && onStationChange(cur);
      focusLock = false;
      if (E.elev > .05) {
        // rising/lowering or Timeline view: keep the existing continuous elevation path
        killFlight();
        glideAnchor(STATIONS[i].z);
        if (E.elev > .5) tweenElev(0, EASE_DUR);
      } else {
        // rev18: eye-level Gallery walk from the live camera pose, curving around the centre pieces
        E.anchor = STATIONS[i].z;
        flyTo(eyePose(STATIONS[i].z), { lock: false });
      }
    },
    // rev18: glide from the live camera pose to a viewing pose in front of a clicked church bay / trumpet pylon
    focusPose(dest, side = null) {
      if (E.elev > .05) { tweenElev(0, EASE_DUR); }
      flyTo(dest, { lock: true, side });
    },
    releaseFocus() { focusLock = false; },
    setCur(i) { i = Math.max(0, Math.min(STATIONS.length - 1, i)); if (i !== cur) { cur = i; onStationChange && onStationChange(cur); } },
    get flying() { return !!flight; },
    get lastPath() { return lastPath; },
    get focused() { return focusLock; },
    step(d) { this.goStation(cur + d); },
    setElev(v) { elevGoal = null; E.elev = v; apply(); },
    update() {
      const now = performance.now(), dt = Math.min(.1, (now - lastT) / 1000); lastT = now;
      if (elevGoal != null && !tween) {
        const k = 1 - Math.exp(-dt * 4.2); // smooth follow (~0.6 s settle), independent of frame rate
        E.elev += (elevGoal - E.elev) * k;
        if (Math.abs(elevGoal - E.elev) < 1e-4) { E.elev = elevGoal; elevGoal = null; }
        apply();
      }
      // keep orbit disabled from drifting the continuous pose: re-apply if controls changed the camera while settled
      controls.update();
      floorGuard(); // rev20
      boundEye();
    },
    poseAt,
  };
}
