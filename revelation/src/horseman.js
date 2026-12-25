import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// First Horseman (white horse, Revelation 6:2) dead centre of Era I (Ephesus, AD 31–100), standing directly on the corridor floor.
// Two seamless idle clips alternate: Idle_Poise x2 -> Idle_Survey x1 -> Idle_Poise x2 ... with 0.6 s cross-fades.

// rev22: classical-marble shading for the four Horsemen. The Tripo albedo has lighting baked in (bright ridges, dark crevices), and the
// overhead museum spots plus hard shadow maps doubled that contrast into clipped whites and pitch-black holes.
//  - albedo contrast is compressed (dark texels lifted, bright texels eased) so baked crevices no longer read as black holes
//  - the surface is kept rough/non-metal so there are no sharp specular hits
//  - a soft warm wrap fill from the front lifts the shadow side, scaled by the stop dimming so distant horsemen dim with their light
//  - Daniel 2 style vertical falloff: head / wreath / upper torso fully lit, gently fading toward the legs and hooves
//  - soft highlight shoulder keeps the brightest marble below clipping
const marbleFill = { value: 1 };
export const horsemanFill = marbleFill;
const marbleMats = []; // { mat, station }
export { marbleMats };
function marbleShading(mat, fillScale, station) {
  mat.roughness = 1.0; mat.metalness = 0.0;
  if (mat.normalScale) mat.normalScale.multiplyScalar(0.8);
  const U = { uFill: marbleFill, uFillScale: { value: fillScale } };
  marbleMats.push({ mat, U, station });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMarWP; varying vec3 vMarN;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvMarWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vMarN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMarWP; varying vec3 vMarN; uniform float uFill; uniform float uFillScale;')
      .replace('#include <map_fragment>', `#include <map_fragment>
  {
    float ml = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
    float mc = 0.40 + (ml - 0.40) * 0.62;          // compress baked contrast around mid grey
    diffuseColor.rgb *= clamp(mc / max(ml, 1e-3), 0.6, 2.2);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(mc), 0.08);
  }`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
  {
    vec3 N = normalize(vMarN);
    float front = 0.5 + 0.5 * N.z;                  // faces toward the visitor (+Z)
    float up = 0.5 + 0.5 * N.y;
    float vert = mix(0.70, 1.0, smoothstep(0.3, 5.6, vMarWP.y));
    vec3 fill = vec3(1.0, 0.93, 0.82) * (0.055 + 0.075 * front + 0.035 * up) * uFill * uFillScale * vert;
    gl_FragColor.rgb += fill * diffuseColor.rgb * 2.2;
    gl_FragColor.rgb *= vert;
    float m = max(max(gl_FragColor.r, gl_FragColor.g), gl_FragColor.b);
    const float knee = 0.74;
    if (m > knee) gl_FragColor.rgb *= (knee + (1.0 - knee) * (1.0 - exp(-(m - knee) / (1.0 - knee)))) / m;
  }`);
  };
  mat.customProgramCacheKey = () => 'horseman-marble-rev22';
  mat.needsUpdate = true;
}

export function loadFirstHorseman(world, { url = 'models/horseman-1-white.glb?v=20261225rev22', height = 7.691, fade = 0.6, anchor = null, label = 'First Horseman', debugKey = '__horseman' } = {}) {
  const a = anchor || world.horsemanAnchor;
  const state = { loaded: false, clip: null, error: null };
  if (!a) { state.error = 'no anchor'; return { state, update() {} }; }

  const holder = new THREE.Group(); holder.position.set(a.x, a.top, a.z); a.grp.add(holder);

  // museum lighting for the horseman: warm key from above-front, soft warm rim from behind, gentle front fill
  const sx = a.x, sz = a.stationZ + a.z;
  const key = new THREE.SpotLight(0xffe0b4, 260, 16, .38, .7, 1.6); key.position.set(sx, 9.6, sz); key.target = holder; world.scene.add(key); // rev18: top-centre overhead
  const rim = new THREE.SpotLight(0xffa060, 150, 16, .5, .8, 1.6); rim.position.set(sx + 2.4, 6.0, sz - 3.6); rim.target = holder; world.scene.add(rim);
  const fill = new THREE.PointLight(0xd8dcf0, 6, 9, 1.8); fill.position.set(sx + .4, 3.6, sz + 4.2); world.scene.add(fill);
  if (world.regLight) { const si = Math.max(0, (world.stations || []).findIndex(q => Math.abs(q.st.z - a.stationZ) < 1e-3)); world.regLight(key, si, 'station:' + (world.stations?.[si]?.st.id ?? ''), 'primary'); [rim, fill].forEach(l => world.regLight(l, si, 'station:' + (world.stations?.[si]?.st.id ?? ''), 'secondary')); }

  let mixer = null, poise = null, survey = null, cur = null, loops = 0;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.load(url, gltf => {
    const root = gltf.scene;
    // fit: scale to target height, ground the hooves exactly on the corridor floor, centre it on the era axis
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root); const size = box.getSize(new THREE.Vector3()); const c = box.getCenter(new THREE.Vector3());
    const s = height / size.y; root.scale.setScalar(s);
    root.position.set(-c.x * s, -box.min.y * s, -c.z * s);
    // exported facing +Z (toward the visitor); slight turn toward the central aisle
    root.rotation.y = 0.22;
    root.traverse(o => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.pick = a.pick; o.frustumCulled = false; if (world.pickables && !world.pickables.includes(o)) world.pickables.push(o); } // the horseman itself is clickable now that its plinth is gone
      if (o.isMesh && o.material && !/seal/i.test(label)) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => marbleShading(m, 1, a.stationZ)); } // rev22
    });
    holder.add(root);

    mixer = new THREE.AnimationMixer(root);
    const cp = THREE.AnimationClip.findByName(gltf.animations, 'Idle_Poise');
    const cs = THREE.AnimationClip.findByName(gltf.animations, 'Idle_Survey');
    if (cp) { poise = mixer.clipAction(cp); poise.setLoop(THREE.LoopRepeat, Infinity); }
    if (cs) { survey = mixer.clipAction(cs); survey.setLoop(THREE.LoopRepeat, Infinity); }
    cur = poise || survey; if (cur) { cur.reset().play(); state.clip = cur === poise ? 'Idle_Poise' : 'Idle_Survey'; }
    mixer.addEventListener('loop', e => {
      if (e.action !== cur || !poise || !survey) return;
      loops++;
      let next = null;
      if (cur === poise && loops >= 2) next = survey;
      else if (cur === survey && loops >= 1) next = poise;
      if (next) {
        next.reset().play();
        cur.crossFadeTo(next, fade, false);
        cur = next; loops = 0;
        state.clip = cur === poise ? 'Idle_Poise' : 'Idle_Survey';
      }
    });
    state.loaded = true; state.clips = gltf.animations.map(c => `${c.name} ${c.duration.toFixed(2)}s`);
    window[debugKey] = { state, holder, root, mixer };
  }, undefined, err => { state.error = String(err && err.message || err); console.error(label + ' GLB failed to load', err); });

  return { state, holder, update(dt) { if (mixer) mixer.update(dt); } };
}

// rev10: Second (red, Era II Smyrna) and Third (black, Era III Pergamum) Horsemen, mounted exactly like the First Horseman.
export function loadEraHorsemen(world, opts = {}) {
  const A = world.horsemanAnchors || {};
  return {
    red: loadFirstHorseman(world, { ...opts, url: 'models/horseman-2-red.glb?v=20261225rev22', anchor: A.red || null, label: 'Red Horseman', debugKey: '__horsemanRed' }),
    black: loadFirstHorseman(world, { ...opts, url: 'models/horseman-3-black.glb?v=20261225rev22', anchor: A.black || null, label: 'Black Horseman', debugKey: '__horsemanBlack' }),
  };
}

// rev13: Fourth (pale, Era IV Thyatira) Horseman, mounted exactly like the White, Red and Black Horsemen, with the same Idle_Poise / Idle_Survey playback.
export function loadPaleHorseman(world, opts = {}) {
  const A = world.horsemanAnchors || {};
  return loadFirstHorseman(world, { ...opts, url: 'models/horseman-4-pale.glb?v=20261225rev22', anchor: A.pale || null, label: 'Pale Horseman', debugKey: '__horsemanPale' });
}

// rev14: Seal V — Souls Under the Altar (Revelation 6:9–11), mounted dead centre on the raised central runner at Era V (Sardis).
// seal-5.glb: Y-up, centred at x=0/z=0, flat plinth bottom on y=0, altar and praying figures facing +Z (toward the visitor).
export function loadSeal5(world, { url = 'models/seal-5.glb?v=20261225rev22', height = 6.4 } = {}) {
  const a = (world.horsemanAnchors || {}).seal5;
  const state = { loaded: false, error: null };
  if (!a) { state.error = 'no anchor'; return { state }; }
  const holder = new THREE.Group(); holder.position.set(a.x, a.top, a.z); a.grp.add(holder);

  // museum lighting like the Horsemen: warm overhead key from above-front, soft warm rim from behind, gentle front fill
  const sx = a.x, sz = a.stationZ + a.z;
  const key = new THREE.SpotLight(0xffe0b4, 260, 16, .40, .7, 1.6); key.position.set(sx, 9.8, sz); key.target = holder; world.scene.add(key); // rev18: top-centre overhead
  const rim = new THREE.SpotLight(0xffa060, 150, 16, .5, .8, 1.6); rim.position.set(sx + 2.4, 6.0, sz - 3.6); rim.target = holder; world.scene.add(rim);
  const fill = new THREE.PointLight(0xd8dcf0, 6, 9, 1.8); fill.position.set(sx + .4, 3.6, sz + 4.2); world.scene.add(fill);
  if (world.regLight) { const si = Math.max(0, (world.stations || []).findIndex(q => Math.abs(q.st.z - a.stationZ) < 1e-3)); world.regLight(key, si, 'station:' + (world.stations?.[si]?.st.id ?? ''), 'primary'); [rim, fill].forEach(l => world.regLight(l, si, 'station:' + (world.stations?.[si]?.st.id ?? ''), 'secondary')); }

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.load(url, gltf => {
    const root = gltf.scene;
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root); const size = box.getSize(new THREE.Vector3()); const c = box.getCenter(new THREE.Vector3());
    const s = height / size.y; root.scale.setScalar(s);
    root.position.set(-c.x * s, -box.min.y * s, -c.z * s); // plinth bottom flush on the runner top, centred on the era axis
    root.rotation.y = 0; // facing +Z toward the approaching visitor
    root.traverse(o => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.pick = a.pick; o.frustumCulled = false; if (world.pickables && !world.pickables.includes(o)) world.pickables.push(o); }
    });
    holder.add(root);
    state.loaded = true; state.size = size.toArray().map(v => +(v * s).toFixed(3));
    window.__seal5 = { state, holder, root };
  }, undefined, err => { state.error = String(err && err.message || err); console.error('Seal V GLB failed to load', err); });
  return { state, holder };
}
