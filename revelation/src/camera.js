import * as THREE from 'three';
import { gsap } from 'gsap';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STATIONS } from './content.js?v=20261223rev2';

export function createCameraRig({ world, onStationChange }) {
  const { camera, renderer } = world;
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = .07; controls.enablePan = true; controls.screenSpacePanning = false;
  controls.maxPolarAngle = Math.PI * .49; controls.minPolarAngle = .15; controls.minDistance = 4; controls.maxDistance = 120;

  let mode = 'eye', cur = 0, tween = null;
  const rig = { px: 0, py: 3.1, pz: 15, tx: 0, ty: 2.2, tz: -6 };

  function applyEye(i, instant = false) {
    cur = Math.max(0, Math.min(STATIONS.length - 1, i));
    const z = STATIONS[cur].z;
    const isMob = innerWidth < innerHeight;
    let dst = { px: 0, py: isMob ? 3.5 : 3.0, pz: z + (isMob ? 15.5 : 13.5), tx: 0, ty: 2.2, tz: z };
    // Station II: frame the First Horseman (white horse, leftmost plinth at x -3.6) for close inspection
    if (STATIONS[cur].id === 'seals') dst = isMob
      ? { px: -3.6, py: 3.0, pz: z + 6.6, tx: -3.6, ty: 3.0, tz: z + .3 }
      : { px: -4.3, py: 2.9, pz: z + 7.4, tx: -4.3, ty: 2.65, tz: z + .3 };
    flyTo(dst, instant ? 0 : 1.35, () => { controls.minDistance = 5; controls.maxDistance = 26; controls.maxPolarAngle = Math.PI * .49; });
    onStationChange && onStationChange(cur);
  }
  function applyBird(instant = false) {
    const isMob = innerWidth < innerHeight;
    const dst = { px: 0, py: isMob ? 88 : 66, pz: isMob ? 26 : 16, tx: 0, ty: 0, tz: -56 };
    flyTo(dst, instant ? 0 : 1.55, () => { controls.minDistance = 24; controls.maxDistance = 150; controls.maxPolarAngle = Math.PI * .44; });
  }
  function focusPoint(x, y, z, dist = 9.5) {
    const side = x < -2 ? -1 : x > 2 ? 1 : 0;
    const dst = side
      ? { px: side * (Math.abs(x) - dist), py: 3.2, pz: z + 2.8, tx: x, ty: y, tz: z }
      : { px: x, py: 3.2, pz: z + dist, tx: x, ty: y, tz: z };
    flyTo(dst, 1.15);
  }
  function flyTo(dst, dur = 1.3, onDone) {
    if (tween) tween.kill();
    rig.px = camera.position.x; rig.py = camera.position.y; rig.pz = camera.position.z;
    rig.tx = controls.target.x; rig.ty = controls.target.y; rig.tz = controls.target.z;
    if (!dur) { camera.position.set(dst.px, dst.py, dst.pz); controls.target.set(dst.tx, dst.ty, dst.tz); controls.update(); onDone && onDone(); return; }
    tween = gsap.to(rig, { ...dst, duration: dur, ease: 'power3.inOut', onUpdate: () => { camera.position.set(rig.px, rig.py, rig.pz); controls.target.set(rig.tx, rig.ty, rig.tz); }, onComplete: () => { tween = null; onDone && onDone(); } });
  }
  // user drag cancels an in-flight camera glide
  controls.addEventListener('start', () => { if (tween) { tween.kill(); tween = null; } });

  function setMode(m, opts = {}) {
    if (mode === m && !opts.force) return;
    mode = m; world.state.bird = m === 'bird'; document.body.classList.toggle('bird', world.state.bird);
    if (m === 'bird') { applyBird(opts.instant); fadeBirdLabels(1); }
    else { applyEye(opts.station != null ? opts.station : cur, opts.instant); fadeBirdLabels(0); }
  }
  function fadeBirdLabels(v) {
    const mats = [...world.stations.map(s => s.airLab.material), ...world.danielMarks.map(l => l.material), ...world.trackTitles.map(l => l.material)];
    gsap.to(mats, { opacity: v, duration: .9, ease: 'power2.out' });
    gsap.to(world.scene.fog, { density: v ? 0.0028 : 0.0115, duration: 1.2, ease: 'power2.inOut' });
  }

  // initial landing: look down the corridor toward the first station
  applyEye(0, true);
  return {
    controls, setMode, focusPoint,
    get mode() { return mode; }, get cur() { return cur; },
    goStation(i) { if (mode === 'bird') { setMode('eye', { station: i }); } else applyEye(i); },
    step(d) { this.goStation(cur + d); },
    update() { controls.update(); },
  };
}
