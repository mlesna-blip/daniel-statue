import * as THREE from 'three';
import { gsap } from 'gsap';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STATIONS, Z_START, Z_END } from './content.js?v=20261224rev10';

// Continuous elevation rig: one parameter elev (0 = eye level in the hallway, 1 = bird's-eye all-up timeline).
// The camera pose is a pure function of (elev, anchorZ), so rising and lowering never cuts, snaps or jumps.
export function createCameraRig({ world, onStationChange, onElevChange }) {
  const { camera, renderer } = world;
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = .07; controls.enablePan = false; controls.enableZoom = false;
  controls.enableRotate = true; controls.rotateSpeed = .55;
  controls.maxPolarAngle = Math.PI * .49; controls.minPolarAngle = .05;

  const E = { elev: 0, anchor: STATIONS[0].z };
  let cur = 0, tween = null, glide = null, lastPose = null;
  const isMob = () => innerWidth < innerHeight;
  const smooth = t => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;

  function eyePose(z) {
    const m = isMob();
    return { px: 0, py: m ? 3.6 : 3.1, pz: z + (m ? 17.5 : 14.5), tx: 0, ty: m ? 2.9 : 2.7, tz: z };
  }
  function birdPose() {
    const m = isMob();
    const mid = (Z_START + 10 + Z_END - 14) / 2;
    // near top-down all-up view: high above the corridor middle, slightly toward the entrance so the timeline runs down the screen
    return { px: 0, py: m ? 225 : 172, pz: mid + (m ? 12 : 10), tx: 0, ty: 0, tz: mid };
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
    // desktop: roll the view progressively as it rises so the long timeline lies across the wide screen;
    // portrait screens keep the timeline running down the screen. up = (sin r, cos r, 0) stays perpendicular to the view.
    const roll = isMob() ? 0 : -Math.PI / 2 * smooth(Math.min(1, Math.max(0, E.elev)));
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(controls.target);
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

  function tweenElev(to, dur = 1.6) {
    if (tween) tween.kill();
    // anchor glides run independently of elevation tweens (both animate E, on different properties)
    tween = gsap.to(E, { elev: to, duration: dur, ease: 'power2.inOut', onUpdate: apply, onComplete: () => { tween = null; } });
  }
  function glideAnchor(z, dur = 1.35) {
    if (glide) glide.kill();
    glide = gsap.to(E, { anchor: z, duration: dur, ease: 'power3.inOut', onUpdate: () => { apply(); syncCur(); }, onComplete: () => { glide = null; syncCur(); } });
  }

  function setMode(m, opts = {}) {
    if (opts.station != null) { cur = Math.max(0, Math.min(STATIONS.length - 1, opts.station)); E.anchor = STATIONS[cur].z; onStationChange && onStationChange(cur); }
    const to = m === 'bird' ? 1 : 0;
    if (opts.instant) { if (tween) tween.kill(); E.elev = to; apply(); } else tweenElev(to, 1.7);
  }

  // rev8: eye-level orbit stays inside the hallway. The camera is clamped to the corridor interior (inside the side walls,
  // above the floor, below the wall tops) and the look direction is kept down the corridor, so dragging can never swing
  // the view outside the walls or through the floor. As the view rises toward bird's-eye the clamp fades out smoothly,
  // and a leftover eye-level orbit offset is eased back so the continuous rise/lower path stays unbroken.
  const WALL_X = 12.5, WALL_H = 8.2, MX = 1.3, Y_MIN = .7, Y_MAX = WALL_H - .6;
  const Z_NEAR_LIM = 27, Z_FAR_LIM = Z_END - 22;
  const EYE_FULL = .04, EYE_NONE = .34; // clamp fully applied below EYE_FULL, gone above EYE_NONE
  const baseTarget = new THREE.Vector3(), off = new THREE.Vector3(), sph = new THREE.Spherical();
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let dragging = false;
  renderer.domElement.addEventListener('pointerdown', () => { dragging = true; });
  addEventListener('pointerup', () => { dragging = false; });
  function boundEye() {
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
    // yaw: stay within about +-62 deg of looking straight down the hallway (never turn around out through the entrance or into a wall)
    const azMax = 1.08, polMin = .62, polMax = 1.62;
    let az = sph.theta; while (az > Math.PI) az -= 2 * Math.PI; while (az < -Math.PI) az += 2 * Math.PI;
    sph.theta = lerp(az, clamp(az, -azMax, azMax), w);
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
    const d = e.deltaMode === 1 ? e.deltaY * 24 : e.deltaY;
    E.elev = Math.min(1, Math.max(0, E.elev - d * 0.0011));
    apply();
  }, { passive: false });

  // touch: two-finger vertical drag changes elevation; two-finger pinch also raises/lowers
  let tch = null;
  renderer.domElement.addEventListener('touchstart', e => {
    if (e.touches.length === 2) { const [a, b] = e.touches; tch = { y: (a.clientY + b.clientY) / 2, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) }; if (tween) { tween.kill(); tween = null; } }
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
    glide = gsap.to(E, { anchor: z, elev: 0, duration: 1.2, ease: 'power3.inOut', onUpdate: () => { apply(); syncCur(); }, onComplete: () => { glide = null; } });
  }

  apply();
  onStationChange && onStationChange(cur);
  return {
    controls, setMode, focusPoint,
    get mode() { return E.elev > .5 ? 'bird' : 'eye'; }, get cur() { return cur; }, get elev() { return E.elev; }, get anchor() { return E.anchor; },
    goStation(i) {
      i = Math.max(0, Math.min(STATIONS.length - 1, i));
      cur = i; onStationChange && onStationChange(cur);
      glideAnchor(STATIONS[i].z);
      if (E.elev > .5) tweenElev(0, 1.7);
    },
    step(d) { this.goStation(cur + d); },
    setElev(v) { E.elev = v; apply(); },
    update() {
      // keep orbit disabled from drifting the continuous pose: re-apply if controls changed the camera while settled
      controls.update();
      boundEye();
    },
    poseAt,
  };
}
