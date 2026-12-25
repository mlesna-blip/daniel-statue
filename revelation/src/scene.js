import * as THREE from 'three';
import { STATIONS, CHURCHES, RING, DANIEL_STOPS, ERAS, YEAR_MARKS, yearToZ, Z_START, Z_END, Z_BACK, Z_FAR_END } from './content.js?v=20261225rev24';
import { mountChurchBays } from './churchbays.js?v=20261225rev24';
import { mountArcadeWalls } from './arcade.js?v=20261225rev24';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { roughStoneMaps, paverMaps, polishedMaps, sidePlateMaps, skyVert, skyFrag, SUN_DIR, BABYLON_DIR } from './surfaces.js?v=20261225rev24';

// ---------------------------------------------------------------- helpers
const GOLD = 0xe8c27a, DANIEL_COL = 0x9fb4d8;
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function stoneTexture(base = '#1a1511', fleck = '#2a221b', seed = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); const R = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { const v = R(); g.fillStyle = v > .5 ? fleck : '#0d0a08'; g.globalAlpha = .08 + R() * .22; const s = 1 + R() * 3; g.fillRect(R() * 512, R() * 512, s, s); }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64); grd.addColorStop(0, 'rgba(255,236,200,1)'); grd.addColorStop(.25, 'rgba(255,214,150,.45)'); grd.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}

function textPlane(w, h, draw, px = 110) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.userData.redraw = () => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height); tex.needsUpdate = true; };
  mesh.userData.redraw(); return mesh;
}
const F_CINZEL = (s, w = 600) => w + ' ' + s + "px Cinzel, 'Cormorant SC', serif";
const F_BODY = (s, it = false) => (it ? 'italic ' : '') + s + "px 'Cormorant Garamond', Georgia, serif";
function fitText(g, text, maxW, size, font) { let s = size; g.font = font(s); while (g.measureText(text).width > maxW && s > 8) { s -= 1; g.font = font(s); } return s; }

export function createScene({ canvas, T, onPick, onHover }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 820 ? 1.75 : 2)); renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02; // rev22: a touch softer exposure for the warm matte look
  // rev22: warm, slightly washed-out matte grade. Every built-in / lit material (and the runner Reflector) ends with <colorspace_fragment>;
  // after the sRGB conversion, crushed near-black pixels are lifted toward a velvety warm charcoal (#120e0b) and the deepest shadows get a
  // faint warm atmospheric lift, fading out by the mid-tones so spotlit stone, the Horsemen and the gold stay crisp.
  // The starry skybox, the volumetric cones and dust are custom ShaderMaterials without this chunk, so they are untouched.
  THREE.ShaderChunk.colorspace_fragment += `
  {
    float rvL = dot( gl_FragColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
    float rvSh = 1.0 - smoothstep( 0.0, 0.24, rvL );
    vec3 rvWarm = vec3( 0.0706, 0.0549, 0.0431 );
    gl_FragColor.rgb = max( gl_FragColor.rgb, rvWarm * rvSh * gl_FragColor.a );
    gl_FragColor.rgb += vec3( 0.020, 0.014, 0.009 ) * rvSh * gl_FragColor.a;
  }`;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x120e0b); scene.fog = new THREE.FogExp2(0x130f0b, 0.0115); // rev22: warm-charcoal matte instead of crushed black
  // rev15: Daniel 2 skybox 1:1 (merged/src/scene.js): same shader, uniforms (uTime, uSun = SUN_DIR, uStorm 1, uGlowDir = BABYLON_DIR, uGlow 1), BackSide, depthWrite false, no fog, renderOrder -10.
  // Sphere radius stays 820 (Daniel 2 uses 3000, but this corridor camera's far plane is 900, so a 3000 sphere would be clipped away); the shader samples by direction only, so radius does not change the look.
  const skyMat = new THREE.ShaderMaterial({ vertexShader: skyVert, fragmentShader: skyFrag, side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTime: { value: 0 }, uSun: { value: SUN_DIR }, uStorm: { value: 1 }, uGlowDir: { value: BABYLON_DIR }, uGlow: { value: 1 } } });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(820, 128, 96), skyMat); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 900);

  // rev12: emerging-from-darkness lighting like Daniel 2 (merged/src/scene.js lightBase: hemi .10, sun .10) — low ambient/fill so the
  // surroundings drop into deep shadow while the horsemen and church facades emerge under their sculpted overhead spotlights
  scene.add(new THREE.HemisphereLight(0x3a3440, 0x0a0706, 0.20));
  const sun = new THREE.DirectionalLight(0x8070a0, 0.12); sun.position.set(-40, 80, 60); scene.add(sun);
  const rim = new THREE.DirectionalLight(0xff8a40, 0.30); rim.position.set(60, 30, -200); scene.add(rim);

  const stone = stoneTexture('#1b1612', '#2e261e', 5); stone.repeat.set(10, 50);
  const wallStone = stoneTexture('#1d1712', '#332920', 9);
  const matFloor = new THREE.MeshStandardMaterial({ map: stone, color: 0x8a7c6c, roughness: .62, metalness: .12 });
  const matWall = new THREE.MeshStandardMaterial({ map: wallStone, color: 0x9a8a78, roughness: .85, metalness: .05 });
  const matObsidian = new THREE.MeshStandardMaterial({ color: 0x0e0c0b, roughness: .28, metalness: .55 });
  const matPlinth = new THREE.MeshStandardMaterial({ color: 0x26201b, roughness: .7, metalness: .1 });
  const matBronze = new THREE.MeshStandardMaterial({ color: 0x8a6432, roughness: .38, metalness: .85 });
  const matPilasterCap = new THREE.MeshStandardMaterial({ map: wallStone, color: 0x6a5e50, roughness: 1.0, metalness: 0.0 }); // rev19: dark weathered stone for the pilaster capitals
  const matMarble = new THREE.MeshStandardMaterial({ color: 0xcfc2aa, roughness: .45, metalness: .05 });

  // chronological corridor: z = 0 at AD 31, decreasing toward the End
  const Z_NEAR = Z_BACK, Z_FAR = Z_FAR_END; // rev24: floor/runner extended back into the BC corridor (Z_BACK) and forward past the New Jerusalem leg
  const LEN = Z_NEAR - Z_FAR, ZMID = (Z_NEAR + Z_FAR) / 2;
  const WALL_X = 12.5;
  const ARCH_Z = Z_END - 12;

  // ---------------------------------------------------------------- floor: Daniel 2 surfaces on the linear corridor layout
  // Surface 1 (rough cracked stone): outer ground / apron beyond the corridor walls
  const s1 = roughStoneMaps(); [s1.map, s1.normalMap, s1.roughnessMap].forEach(t => t.repeat.set(90 / 7, (LEN + 40) / 7));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, LEN + 40), new THREE.MeshStandardMaterial({ map: s1.map, normalMap: s1.normalMap, roughnessMap: s1.roughnessMap, color: 0x6e6258, roughness: 1, metalness: .05 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, ZMID - 10); floor.receiveShadow = true; scene.add(floor);
  // rev8: side aisles are tight rough Surface 1 stone plates with deep dark gaps (was Surface 2 beveled pavers)
  const s2 = sidePlateMaps();
  const aisleW = WALL_X - 4.8, aisleL = LEN + 30;
  for (const sd of [-1, 1]) {
    const m2 = s2.map.clone(), n2 = s2.normalMap.clone(), r2 = s2.roughnessMap.clone();
    [m2, n2, r2].forEach(t => { t.repeat.set(aisleW / 8, aisleL / 8); t.needsUpdate = true; });
    const aisle = new THREE.Mesh(new THREE.PlaneGeometry(aisleW, aisleL), new THREE.MeshStandardMaterial({ map: m2, normalMap: n2, normalScale: new THREE.Vector2(1.35, 1.35), roughnessMap: r2, color: 0x9c9084, roughness: 1, metalness: .02 }));
    aisle.rotation.x = -Math.PI / 2; aisle.position.set(sd * (4.8 + aisleW / 2), 0.004, ZMID - 8); aisle.receiveShadow = true; scene.add(aisle);
  }
  // Surface 3 (dark polished speckled stone): the central hero runner under the horsemen and hero stations,
  // laid semi-transparent over a real-time planar reflection (half-res on desktop, quarter-res on mobile)
  const isMobile = innerWidth < 820;
  const reflW = isMobile ? 256 : 512, reflH = isMobile ? 512 : 1024;
  const runnerW = 9.6, runnerL = LEN + 30;
  // rev11: the central runner (and everything standing or inlaid on it) is raised by about one brick height
  const RUNNER_Y = 0.20;
  const reflector = new Reflector(new THREE.PlaneGeometry(runnerW, runnerL), { textureWidth: reflW, textureHeight: reflH, color: 0x9a8c80, clipBias: .003, multisample: isMobile ? 0 : 4 });
  reflector.rotation.x = -Math.PI / 2; reflector.position.set(0, 0.005 + RUNNER_Y, ZMID - 8); scene.add(reflector);
  const s3 = polishedMaps();
  [s3.map, s3.normalMap, s3.roughnessMap].forEach(t => t.repeat.set(runnerW / 8, runnerL / 8));
  // rev12: centre the slab grid on the corridor axis so the runner plates are cleanly symmetrical left-to-right
  // (a seam runs down the centre line, mirrored seams at +/-2 and +/-4 units) and the cross joints line up across the runner.
  // PlaneGeometry u runs left->right across the width, v runs along the length.
  [s3.map, s3.normalMap, s3.roughnessMap].forEach(t => { t.offset.x = 0.5 - 0.5 * (runnerW / 8); t.needsUpdate = true; });
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(runnerW, runnerL), new THREE.MeshPhysicalMaterial({ map: s3.map, normalMap: s3.normalMap, normalScale: new THREE.Vector2(.5, .5), roughnessMap: s3.roughnessMap, color: 0x8a7a6c, roughness: 1, metalness: .25, clearcoat: .6, clearcoatRoughness: .25, transparent: true, opacity: .76, depthWrite: false }));
  walk.rotation.x = -Math.PI / 2; walk.position.set(0, 0.008 + RUNNER_Y, ZMID - 8); walk.receiveShadow = true; walk.renderOrder = 2; scene.add(walk);
  // polished bronze edge strips framing the runner
  for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(.14, .02, runnerL), matBronze); e.position.set(sd * (runnerW / 2 + .07), .01 + RUNNER_Y, ZMID - 8); scene.add(e); }
  // rev11: weathered stone curb along both long sides and the two ends of the raised runner, stepping down onto the rough side-aisle plates.
  // The curb body runs from just under the aisle surface up to the runner top; a slightly bevelled lighter cap sits flush with the runner edge.
  {
    const cb = roughStoneMaps(); const curbTex = [cb.map, cb.normalMap, cb.roughnessMap];
    const curbMat = () => { const ts = curbTex.map(t => { const c = t.clone(); c.needsUpdate = true; return c; }); ts.forEach(t => t.repeat.set(runnerL / 7, 1)); 
      return new THREE.MeshStandardMaterial({ map: ts[0], normalMap: ts[1], roughnessMap: ts[2], color: 0x8a7c6e, roughness: 1, metalness: .03 }); };
    const capMaps = [cb.map, cb.normalMap, cb.roughnessMap].map(t => { const c = t.clone(); c.needsUpdate = true; return c; }); capMaps.forEach(t => t.repeat.set(runnerL / 7, .05));
    const capMat = new THREE.MeshStandardMaterial({ map: capMaps[0], normalMap: capMaps[1], roughnessMap: capMaps[2], color: 0x9a8b7b, roughness: .95, metalness: .03 });
    const curbW = .30, yBot = -0.03, top = RUNNER_Y + 0.004, cx = runnerW / 2 - .02 + curbW / 2; // inner face tucked 0.02 under the runner edge: no gap beside the raised runner
    for (const sd of [-1, 1]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(curbW, top - yBot, runnerL), curbMat());
      side.position.set(sd * cx, (top + yBot) / 2 + .002, ZMID - 8); side.castShadow = true; side.receiveShadow = true; scene.add(side);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(curbW + .04, .025, runnerL), capMat);
      cap.position.set(sd * cx, top + .002 + .0125, ZMID - 8); cap.receiveShadow = true; scene.add(cap);
    }
    for (const [zz, dir] of [[ZMID - 8 + runnerL / 2, 1], [ZMID - 8 - runnerL / 2, -1]]) {
      const end = new THREE.Mesh(new THREE.BoxGeometry(2 * (cx + curbW / 2) - .01, top - yBot, curbW), curbMat());
      end.position.set(0, (top + yBot) / 2 + .002, zz + dir * (curbW / 2 - .02)); end.castShadow = true; end.receiveShadow = true; scene.add(end);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2 * (cx + curbW / 2) + .03, .025, curbW + .04), capMat);
      cap.position.set(0, top + .002 + .0125, zz + dir * (curbW / 2 - .02)); cap.receiveShadow = true; scene.add(cap);
    }
  }

  // ---------------------------------------------------------------- timeline tracks inlaid in the floor
  function track(x, color, z0, z1, width = 0.16) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(width, z0 - z1), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02 + RUNNER_Y, (z0 + z1) / 2); scene.add(m);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(width * 7, z0 - z1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .09, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    glow.rotation.x = -Math.PI / 2; glow.position.set(x, 0.018 + RUNNER_Y, (z0 + z1) / 2); scene.add(glow);
    return m;
  }
  const NJ_TRACK_END = -232;
  track(-3.9, GOLD, Z_BACK - 10, NJ_TRACK_END, .18);           // Revelation track (rev24: runs from the BC extension to the New Jerusalem)
  track(3.9, DANIEL_COL, Z_BACK - 10, NJ_TRACK_END, .14);      // Daniel track

  // ---------------------------------------------------------------- side walls
  const wallGroup = new THREE.Group(); scene.add(wallGroup);
  const WALL_H = 8.2;
  const plainWalls = [];
  for (const s of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.6, WALL_H, LEN + 20), matWall); plainWalls.push(wall); wall.position.set(s * (WALL_X + 0.8), WALL_H / 2, ZMID - 5); wall.receiveShadow = true; wall.castShadow = true; wallGroup.add(wall);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(2.3, .5, LEN + 20), matPlinth); cornice.position.set(s * (WALL_X + 0.65), WALL_H + .25, ZMID - 5); wallGroup.add(cornice);
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, .7, LEN + 20), matPlinth); base.position.set(s * (WALL_X + 0.6), .35, ZMID - 5); wallGroup.add(base);
  }
  // pilasters at every era boundary (they frame each church bay)
  const pilasterZ = [Z_START + 8, ...ERAS.map(e => e.z1), Z_END - 8];
  for (const s of [-1, 1]) for (const z of pilasterZ) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(.9, WALL_H - .4, 1.3), matPlinth); p.position.set(s * (WALL_X - 0.3), (WALL_H - .4) / 2 + .3, z); p.castShadow = true; p.receiveShadow = true; wallGroup.add(p);
    // rev19: pilaster capitals were polished bronze (metalness .85) and read as bright flat orange blocks high on both sidewalls;
    // now rough, dark weathered stone matching the pilaster shafts / arcade stone. Bronze elsewhere unchanged.
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.2, .45, 1.7), matPilasterCap); cap.position.set(s * (WALL_X - 0.3), WALL_H - .2, z); wallGroup.add(cap);
    const pb = new THREE.Mesh(new THREE.BoxGeometry(1.25, .5, 1.75), matPlinth); pb.position.set(s * (WALL_X - 0.3), .95, z); wallGroup.add(pb);
    const inlay = new THREE.Mesh(new THREE.PlaneGeometry(.06, WALL_H - 2.2), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: .35, toneMapped: false }));
    inlay.position.set(s * (WALL_X - 0.76), WALL_H / 2 + .2, z); inlay.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2; wallGroup.add(inlay);
  }
  for (const s of [-1, 1]) {
    const py = new THREE.Mesh(new THREE.BoxGeometry(2.6, 11, 2.6), matWall); py.position.set(s * (WALL_X - .2), 5.5, 20); py.castShadow = true; scene.add(py);
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.2, .6, 3.2), matBronze); top.position.set(s * (WALL_X - .2), 11.3, 20); scene.add(top);
  }
  {
    const archL = new THREE.Mesh(new THREE.BoxGeometry(2.2, 13, 2.2), matWall), archR = archL.clone();
    archL.position.set(-6, 6.5, ARCH_Z); archR.position.set(6, 6.5, ARCH_Z); scene.add(archL, archR);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(15, 1.6, 2.4), matPlinth); lintel.position.set(0, 13.6, ARCH_Z); scene.add(lintel);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), new THREE.MeshBasicMaterial({ color: 0x040302 })); back.position.set(0, 18, Z_FAR - 18); back.visible = false; scene.add(back); // rev14: the flat near-black end cap read as a hard dark rectangle against the brighter rebuilt night sky from Era IV onward; hidden so the open-air corridor ends in the starry sky (and the far arch)
  }

  const labels = [];
  const addLabel = m => { labels.push(m); return m; };
  const pickables = [];
  const glowTex = glowTexture();

  // ---------------------------------------------------------------- church wall panels: each church flanks BOTH sides of its era
  // rev18: registry of hero/stop lights for the progressive 100% / 75% / 50% dimming by stop distance
  const stopLights = [];
  const regLight = (light, station, key = null, role = 'primary') => { if (light) { light.userData.stopRole = role; stopLights.push({ light, station, key, base: light.intensity, mul: 1, role }); } return light; };
  const churchPanels = [];
  ERAS.forEach((e, i) => {
    if (i < ERAS.length) return; // rev17: all seven eras now use sculpted 3D church bays (churchbays.js); the flat panels are no longer built
    const ch = CHURCHES.find(c => c.id === e.church);
    const panelW = Math.min(7.2, e.len * .42);
    for (const s of [i % 2 === 0 ? 1 : -1]) { // zigzag: one church per era, alternating walls
      const grp = new THREE.Group(); grp.position.set(s * (WALL_X - 0.05), 0, e.z); scene.add(grp);
      const face = s < 0 ? Math.PI / 2 : -Math.PI / 2;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(.25, 5.4, panelW + .3), matBronze); frame.position.set(s * .02, 4.3, 0); grp.add(frame);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(.3, 5.1, panelW), matObsidian); panel.position.set(-s * .06, 4.3, 0); grp.add(panel);
      const aw = Math.min(1.8, panelW * .3);
      const archShape = new THREE.Shape(); archShape.moveTo(-aw, -2.0); archShape.lineTo(-aw, .6); archShape.absarc(0, .6, aw, Math.PI, 0, true); archShape.lineTo(aw, -2.0);
      const archLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(archShape.getPoints(40).map(p => new THREE.Vector3(0, p.y, p.x))), new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: .5 }));
      archLine.position.set(-s * .23, 4.55, 0); grp.add(archLine);
      const lab = addLabel(textPlane(panelW - .5, 3.0, (g, W, H) => {
        g.textAlign = 'center'; g.fillStyle = 'rgba(232,194,122,.75)'; g.font = F_CINZEL(H * .13, 500);
        g.fillText(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i], W / 2, H * .2);
        g.fillStyle = '#f3e6cc'; fitText(g, T(ch.name).toUpperCase(), W * .88, H * .22, s2 => F_CINZEL(s2, 600)); g.fillText(T(ch.name).toUpperCase(), W / 2, H * .48);
        g.fillStyle = 'rgba(232,194,122,.85)'; fitText(g, T(ch.date), W * .8, H * .11, s2 => F_CINZEL(s2, 500)); g.fillText(T(ch.date), W / 2, H * .68);
        const yrs = e.id === 'era7' ? 'AD 1844 → THE END' : 'AD ' + e.y0 + ' – ' + e.y1;
        g.fillStyle = 'rgba(243,230,204,.7)'; fitText(g, yrs, W * .8, H * .1, s2 => F_CINZEL(s2, 500)); g.fillText(yrs, W / 2, H * .86);
      }, 120));
      lab.position.set(-s * .24, 4.35, 0); lab.rotation.y = face; grp.add(lab);
      for (const dz of [-panelW / 2 - 1.1, panelW / 2 + 1.1]) {
        const pl = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.4, 1.4), matPlinth); pl.position.set(-s * .9, .7, dz); pl.castShadow = true; grp.add(pl);
        const plTop = new THREE.Mesh(new THREE.BoxGeometry(1.5, .12, 1.6), matBronze); plTop.position.set(-s * .9, 1.46, dz); grp.add(plTop);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(.11, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false })); lamp.position.set(-s * .9, 1.64, dz); grp.add(lamp);
        pl.userData.pick = { type: 'church', id: ch.id }; pickables.push(pl);
      }
      const wl = new THREE.SpotLight(0xffd9a8, 60, 18, .66, .8, 1.6); wl.position.set(s * (WALL_X - 4.2), 9.5, e.z + 1.5); wl.target.position.set(s * (WALL_X - 0.1), 4.3, e.z); grp.add(wl); scene.add(wl.target);
      panel.userData.pick = { type: 'church', id: ch.id }; lab.userData.pick = panel.userData.pick;
      pickables.push(panel, lab);
      churchPanels.push({ ch, grp, panel });
    }
  });

  // Eras I-VII: groups + spotlights for the 3D bays (same placement as the flat panels they replace; rev17 extends I-III to all seven)
  ERAS.forEach((e, i) => {
    const ch = CHURCHES.find(c => c.id === e.church);
    for (const s of [i % 2 === 0 ? 1 : -1]) { // zigzag: one church per era, alternating walls
      const grp = new THREE.Group(); grp.position.set(s * (WALL_X - 0.05), 0, e.z); scene.add(grp);
      const wl = new THREE.SpotLight(0xffd9a8, 60, 18, .66, .8, 1.6); wl.position.set(s * (WALL_X - 4.2), 9.5, e.z + 1.5); wl.target.position.set(s * (WALL_X - 0.1), 4.3, e.z); grp.add(wl); scene.add(wl.target);
      churchPanels.push({ ch, grp, panel: grp });
      // warm gallery spots for the sculpted bays: a high key from the aisle side and a softer fill from along the wall
      // rev12: wide gallery / side fill lights pulled well down so the outer vertical flanks and top side returns of the bays
      // dissolve softly into darkness instead of cutting sharply against the black backdrop
      wl.intensity = 70; wl.angle = .5;
      const k2 = new THREE.SpotLight(0xffdcb0, 95, 20, .42, .85, 1.5); k2.position.set(s * (WALL_X - 5.0), 8.6, e.z + 3.2); k2.target.position.set(s * (WALL_X - 1.9), 3.2, e.z); grp.add(k2); scene.add(k2.target);
      const k3 = new THREE.SpotLight(0xffc890, 34, 18, .45, .9, 1.5); k3.position.set(s * (WALL_X - 4.6), 5.2, e.z - 4.0); k3.target.position.set(s * (WALL_X - 1.9), 2.8, e.z); grp.add(k3); scene.add(k3.target);
      // dedicated overhead spot: high above and slightly in front of the bay, raking down across pediment, columns and tablet,
      // casting long architectural shadows across the corridor floor
      // rev9: narrower cone (.52 -> .40 rad) with a softer penumbra (.55 -> .72) so the outer flanks of the bays fall off gently into darkness;
      // source raised 13.5 -> 17.5 and shifted 0.6 toward the wall, so it sits more directly above the bay while its floor shadows grow only slightly; intensity scaled for the extra distance
      // rev11: cone narrowed again .40 -> .28 rad and penumbra tightened .72 -> .44 so the flanks of the bays dissolve into darkness quickly; intensity lifted so the centre facade stays crisp
      // rev12: overhead key re-aimed onto the recessed front-centre facade and gold lettering (target moved toward the aisle),
      // cone narrowed .28 -> .24 rad with a soft penumbra so the outer flanks fall away into shadow
      const oh = new THREE.SpotLight(0xffe2bc, i === 1 ? 250 : 200, 46, .24, .62, 1.25);
      oh.position.set(s * (WALL_X - 6.6), 17.5, e.z + 3.2); oh.target.position.set(s * (WALL_X - 2.9), 2.6, e.z); scene.add(oh); scene.add(oh.target); // world-space: above and slightly in front of the bay
      oh.castShadow = true; oh.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048); oh.shadow.bias = -0.0003; oh.shadow.normalBias = .03; oh.shadow.camera.near = 6; oh.shadow.camera.far = 40;
      if (i === 1) { wl.intensity = 95; k2.intensity = 130; } // Smyrna reads darker: lift its existing gallery lights too // Smyrna reads darker: lift its existing gallery lights too
      grp.userData.overhead = oh;
      regLight(oh, i, 'church:' + ch.id, 'shadow'); [wl, k2, k3].forEach(l => regLight(l, i, 'church:' + ch.id, 'secondary'));
      // rev18: overhead key centred along the corridor over the bay (was z + 3.2 toward the visitor)
      oh.position.z = e.z; oh.target.position.z = e.z;
    }
  });
  const churchBays = mountChurchBays({ scene, T, pickables, churchPanels, wallX: WALL_X });
  // rev13: instanced weathered Roman arcade sidewalls behind the church models (front plane at |x| = 12.56, just behind the church backs at 12.45)
  // rev18: gentle warm, shadowless fill along both arcade sidewalls so the arches and weathered stone read a little more clearly while staying dark
  // rev22: the 26 arcade PointLights are gone; the same gentle warm sidewall lift is now an emissive term on the arcade stone (arcade.js), costing no lights
  const arcadeWalls = mountArcadeWalls({ scene, hideWalls: plainWalls, zFrom: Z_NEAR + 5, zTo: Z_FAR - 15 });

  // ---------------------------------------------------------------- era centrepieces (X = 0)
  const stations = [];
  let horsemanAnchor = null;
  const horsemanAnchors = {}; // rev10: 'white' (Era I), 'red' (Era II), 'black' (Era III), each dead centre on the floor
  const animated = [];
  function pedestal(r = 2.3, h = 1.0) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CylinderGeometry(r + .35, r + .55, .28, 48), matPlinth); b.position.y = .14; b.receiveShadow = true; g.add(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r + .12, h, 48), matObsidian); m.position.y = .28 + h / 2; m.castShadow = true; m.receiveShadow = true; g.add(m);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r + .02, .035, 8, 64), new THREE.MeshBasicMaterial({ color: GOLD, toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.y = .28 + h; g.add(ring);
    g.userData.top = .28 + h; return g;
  }
  function heroPlinth(w = 5.6, d = 4.4, h = .62) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(w + 1.3, .22, d + 1.3), matPlinth); b.position.y = .11; b.receiveShadow = true; g.add(b);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: 0x141110, roughness: .5, metalness: .3 })); m.position.y = .22 + h / 2; m.castShadow = true; m.receiveShadow = true; g.add(m);
    const top = new THREE.Mesh(new THREE.BoxGeometry(w + .3, .1, d + .3), matPlinth); top.position.y = .22 + h + .05; top.receiveShadow = true; g.add(top);
    // rev12: bright gold outline lines around the plinth top removed — stone edges read through lighting only
    g.userData.top = .22 + h + .1; return g;
  }
  function horsePlaceholder() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 3.0), matObsidian); body.position.y = 1.55; body.castShadow = true; g.add(body);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(.7, 1.5, .8), matObsidian); neck.position.set(0, 3.0, 1.25); neck.rotation.x = -.35; neck.castShadow = true; g.add(neck);
    for (const [x, z] of [[-.5, 1.0], [.5, 1.0], [-.5, -1.0], [.5, -1.0]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.32, 1.1, .34), matObsidian); l.position.set(x, .55, z); l.castShadow = true; g.add(l); }
    const rider = new THREE.Mesh(new THREE.CylinderGeometry(.28, .42, 1.5, 8), matObsidian); rider.position.set(0, 3.4, -.2); rider.castShadow = true; g.add(rider);
    return g;
  }

  const lecS1 = roughStoneMaps();
  const matTrimDark = new THREE.MeshStandardMaterial({ color: 0x3a2c1c, roughness: .62, metalness: .55 }); // rev12: dark aged bronze, no bright edge lines
  // angled museum title backer / lectern rail (low, ~0.5 high, face tilted ~38° back toward the viewer)
  function makeLectern(len, draw) {
    const g = new THREE.Group();
    // rev11: Daniel 2 Surface 1 (rough cracked ancient stone, surfaces.js roughStoneMaps) on the angled title stands, darkened so the gold lettering stays crisp
    const lecternStone = (rx, ry, shade) => {
      const ts = [lecS1.map, lecS1.normalMap, lecS1.roughnessMap].map(t => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(rx, ry); c.needsUpdate = true; return c; });
      return new THREE.MeshStandardMaterial({ map: ts[0], normalMap: ts[1], normalScale: new THREE.Vector2(.9, .9), roughnessMap: ts[2], color: shade, roughness: 1, metalness: .04 });
    };
    const D = 1.1, H = 0.5, FH = 0.06, LIP = 0.05, DEG = 38 * Math.PI / 180;
    // profile in (z, y): front (+z, toward the viewer) is low; the face rises back at 38° to the top rear edge
    const zTop = D / 2 - LIP - (H - FH) / Math.tan(DEG); // rear top edge
    const prof = new THREE.Shape();
    prof.moveTo(-D / 2, 0); prof.lineTo(D / 2, 0); prof.lineTo(D / 2, FH); prof.lineTo(D / 2 - LIP, FH);
    prof.lineTo(zTop, H); prof.lineTo(-D / 2, H); prof.lineTo(-D / 2, 0);
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(prof, { depth: len, bevelEnabled: false }), lecternStone(len / 3.2, .5, 0x5e534a));
    body.rotation.y = -Math.PI / 2; body.position.x = len / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
    // chamfered side cheeks, slightly proud of the body
    const ch = new THREE.Shape();
    ch.moveTo(-D / 2 - .03, 0); ch.lineTo(D / 2 + .03, 0); ch.lineTo(D / 2 + .03, FH + .01); ch.lineTo(D / 2 - LIP, FH + .02);
    ch.lineTo(zTop + .01, H + .035); ch.lineTo(-D / 2 - .03, H + .035); ch.lineTo(-D / 2 - .03, 0);
    for (const sd of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.ExtrudeGeometry(ch, { depth: .16, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2 }), lecternStone(.3, .5, 0x6a5e52));
      cheek.rotation.y = -Math.PI / 2; cheek.position.x = sd < 0 ? -len / 2 + .1 : len / 2 + .22; cheek.castShadow = true; cheek.receiveShadow = true; g.add(cheek);
      // rev12: bright tan outline lines tracing the title-stand side cheeks removed
    }
    // warm bronze trim along the top rear edge and the front lip
    // rev12: bright bronze edge trim along the top rear edge and front lip replaced by dark aged-bronze strips, so no light outline traces the stand
    const trimTop = new THREE.Mesh(new THREE.BoxGeometry(len + .12, .03, .06), matTrimDark); trimTop.position.set(0, H + .012, -D / 2 + .03); g.add(trimTop);
    const trimFront = new THREE.Mesh(new THREE.BoxGeometry(len + .12, .022, .035), matTrimDark); trimFront.position.set(0, FH + .012, D / 2 - .005); g.add(trimFront);
    // title mounted flush on the angled face
    const zA = D / 2 - LIP, yA = FH, zB = zTop, yB = H;
    const slopeLen = Math.hypot(zA - zB, yB - yA), tilt = Math.atan2(yB - yA, zA - zB);
    const label = textPlane(len - .6, slopeLen * .84, draw, 110);
    label.rotation.x = -(Math.PI / 2 - tilt);
    label.position.set(0, (yA + yB) / 2 + Math.cos(tilt) * .01, (zA + zB) / 2 + Math.sin(tilt) * .01);
    g.add(label);
    g.userData.label = label;
    return g;
  }

  function makeShaft() {
    const shaftMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color(0xffd9a0) }, uOpacity: { value: .11 } },
      vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float rim = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float fade = smoothstep(0., .35, vUv.y) * smoothstep(1., .55, vUv.y); gl_FragColor = vec4(uColor, uOpacity * rim * fade * (.35 + .65*vUv.y)); }',
    });
    return new THREE.Mesh(new THREE.CylinderGeometry(.6, 6.0, 20, 32, 1, true), shaftMat);
  }
  const bcAnchors = {}; // rev24: id -> { grp, st, pick } for the BC monuments (legs.js)
  STATIONS.forEach((st, i) => {
    const grp = new THREE.Group(); grp.position.set(st.x || 0, st.bc && st.x ? 0.004 : RUNNER_Y, st.z); scene.add(grp); // rev11: stands on the raised runner
    const pick = { type: 'station', id: st.id };
    if (st.bc) {
      bcAnchors[st.id] = { grp, st, pick };
      const big = st.model === 'statue';
      const spotB = new THREE.SpotLight(big ? 0xffd9a4 : 0xffe2b8, big ? 2600 : st.model === 'stele' ? 1500 : 900, big ? 90 : 48, big ? .40 : .46, .75, 1.5);
      spotB.position.set(st.x || 0, big ? 40 : 20, st.z - (big ? 6 : 0));
      spotB.target = grp; spotB.castShadow = false; spotB.shadow.mapSize.set(1024, 1024); spotB.shadow.bias = -0.0006; scene.add(spotB, spotB.target);
      const shaftB = makeShaft(); const sh = big ? 40 : 20; shaftB.position.set(st.x || 0, sh / 2, spotB.position.z); shaftB.scale.set(big ? 2.2 : 1, sh / 20, big ? 2.2 : 1);
      scene.add(shaftB);
      stations.push({ st, grp, spot: spotB, shaft: shaftB, floorLab: null, pick });
      regLight(spotB, i, 'station:' + st.id, 'shadow');
      return;
    }

    if (st.centerpiece === 'white') {
      // no plinth/platform under the First Horseman: it stands directly on the corridor floor
      horsemanAnchor = { grp, x: 0, z: 0, top: 0, pick, stationZ: st.z };
      horsemanAnchors.white = horsemanAnchor;
    } else if (['red', 'black', 'pale'].includes(st.centerpiece)) {
      // rev10: Red (Era II) and Black (Era III) Horsemen stand directly on the corridor floor like the First Horseman: no plinth, no placeholder figure, no floor seal disc/tag
      // rev13: Pale (Era IV) Horseman mounted the same way
      horsemanAnchors[st.centerpiece] = { grp, x: 0, z: 0, top: 0, pick, stationZ: st.z };
    } else if (st.centerpiece === 'pale') {
      const p = heroPlinth(5.4, 4.2, .6); grp.add(p);
      const col = { red: 0xb8412f, black: 0x3a3530, pale: 0x9aa07a }[st.centerpiece];
      const fig = horsePlaceholder(); fig.position.y = p.userData.top; grp.add(fig);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(.34, 32), new THREE.MeshBasicMaterial({ color: col, toneMapped: false }));
      disc.position.set(0, p.userData.top * .5, 2.12); grp.add(disc);
      const ord = { red: 'SECOND', black: 'THIRD', pale: 'FOURTH' }[st.centerpiece];
      const txt = ord + ' SEAL · ' + st.centerpiece.toUpperCase() + ' HORSE';
      const tag = addLabel(textPlane(4.2, .7, (g, W, H) => { g.textAlign = 'center'; g.fillStyle = 'rgba(232,194,122,.85)'; fitText(g, txt, W * .92, H * .5, s2 => F_CINZEL(s2, 600)); g.fillText(txt, W / 2, H * .68); }));
      tag.rotation.x = -Math.PI / 2; tag.position.set(0, 0.026, 3.3); grp.add(tag);
    } else if (st.centerpiece === 'altar') {
      // rev14: Seal V (Souls Under the Altar) 3D model stands directly on the raised runner, dead centre, like the Horsemen
      horsemanAnchors.seal5 = { grp, x: 0, z: 0, top: 0, pick, stationZ: st.z };
    } else if (st.centerpiece === 'altar-placeholder') {
      const p = heroPlinth(5.0, 4.0, .6); grp.add(p);
      const altar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.5, 2.2), matBronze); altar.position.set(0, p.userData.top + .75, .2); altar.castShadow = true; grp.add(altar);
      for (const [x, z] of [[-1, -.8], [1, -.8], [-1, 1.2], [1, 1.2]]) { const horn = new THREE.Mesh(new THREE.BoxGeometry(.3, .4, .3), matBronze); horn.position.set(x, p.userData.top + 1.7, z); grp.add(horn); }
      const fire = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffb35a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); fire.scale.set(1.8, 2.4, 1); fire.position.set(0, p.userData.top + 2.4, .2); grp.add(fire);
      animated.push({ fl: fire, ph: 2 });
      for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.26, 12, 8), matMarble); s.scale.y = .55; s.position.set(-1.6 + k * .8, p.userData.top + .14, 1.7); grp.add(s); }
    } else if (st.centerpiece === 'sanctuary') {
      const p = pedestal(4.2, .6); grp.add(p);
      const altar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 1.2), matBronze); altar.position.set(0, p.userData.top + .55, 0); altar.castShadow = true; grp.add(altar);
      const fire = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffb35a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); fire.scale.set(1.6, 2.0, 1); fire.position.set(0, p.userData.top + 1.7, 0); grp.add(fire);
      animated.push({ fl: fire, ph: 4 });
      RING.forEach((r, k) => {
        const a = -Math.PI / 2 + k / RING.length * Math.PI * 2; const x = Math.cos(a) * 3.1, z = Math.sin(a) * 3.1;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, .9, 10), matMarble); post.position.set(x, p.userData.top + .45, z); post.castShadow = true; grp.add(post);
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.17), new THREE.MeshStandardMaterial({ color: GOLD, emissive: 0x8a6420, emissiveIntensity: .8, roughness: .3, metalness: .6 })); gem.position.set(x, p.userData.top + 1.05, z); grp.add(gem);
        post.userData.pick = { type: 'ring', id: r.id }; gem.userData.pick = post.userData.pick; pickables.push(post, gem);
      });
      const rr = new THREE.Mesh(new THREE.RingGeometry(3.35, 3.42, 96), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: .7, side: THREE.DoubleSide, toneMapped: false })); rr.rotation.x = -Math.PI / 2; rr.position.y = p.userData.top + .01; grp.add(rr);
    } else if (st.centerpiece === 'jerusalem' && st.id === 'era7') {
      // rev24: the New Jerusalem now stands on its own final leg beyond Era VII (NJ_STOP); Era VII keeps its lectern and spotlight
    } else if (st.centerpiece === 'jerusalem') {
      const p = heroPlinth(6.6, 6.6, .9); grp.add(p);
      const city = new THREE.Group(); city.position.y = p.userData.top; grp.add(city);
      const NJ_K = st.nj ? 1.55 : 1; // rev24: grander holy city on the final leg
      const cube = new THREE.Mesh(new THREE.BoxGeometry(3.6 * NJ_K, 3.6 * NJ_K, 3.6 * NJ_K), new THREE.MeshStandardMaterial({ color: 0xd9c9a4, emissive: 0xffd28a, emissiveIntensity: .55, roughness: .35, metalness: .2, transparent: true, opacity: .92 })); cube.position.y = 1.8 * NJ_K; city.add(cube);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(cube.geometry), new THREE.LineBasicMaterial({ color: 0xfff1cf, toneMapped: false })); edges.position.copy(cube.position); city.add(edges);
      for (let f = 0; f < 4; f++) for (let k = 0; k < 3; k++) {
        const gate = new THREE.Mesh(new THREE.PlaneGeometry(.34, .68), new THREE.MeshBasicMaterial({ color: 0xfff4dc, toneMapped: false }));
        const off = (k - 1) * 1.0; const a = f * Math.PI / 2; gate.position.set(Math.sin(a) * 1.81 * NJ_K + Math.cos(a) * off * NJ_K, .5 * NJ_K, Math.cos(a) * 1.81 * NJ_K - Math.sin(a) * off * NJ_K); gate.scale.setScalar(NJ_K); gate.rotation.y = a; city.add(gate);
      }
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffe2b0, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(12 * NJ_K, 12 * NJ_K, 1); halo.position.y = 2.4 * NJ_K; city.add(halo);
      if (st.nj) { // rev24: soft golden glow column above the holy city, visible from Era VII down the corridor
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 5.5 * NJ_K, 60, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: .07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
        beam.position.y = 30; city.add(beam);
      }
    }

    // era title on an angled dark-stone museum lectern rail in front of the centrepiece
    const lecternZ = st.centerpiece === 'sanctuary' ? 6.6 : 4.6;
    const lectern = makeLectern(9.2, (g, W, H) => {
      g.textAlign = 'center'; g.fillStyle = 'rgba(240,206,140,1)'; g.font = F_CINZEL(H * .21, 600); g.fillText((st.nj ? 'FINAL LEG' : 'ERA ' + st.n) + '  ·  ' + T(st.date).toUpperCase(), W / 2, H * .33);
      g.fillStyle = 'rgba(246,236,214,.98)'; fitText(g, T(st.name).toUpperCase(), W * .94, H * .36, s2 => F_CINZEL(s2, 700)); g.fillText(T(st.name).toUpperCase(), W / 2, H * .78);
    });
    lectern.position.set(0, 0, lecternZ); grp.add(lectern);
    const floorLab = lectern.userData.label; addLabel(floorLab);

    const spot = new THREE.SpotLight(0xffe2b8, 520, 48, .46, .75, 1.5); spot.position.set(0, 20, st.z); // rev18: top-centre, straight above the centrepiece (was z + 4.5)
    // rev22: the rev18 trailing comment had swallowed the rest of this line, so the station spot (target, shadows, scene.add) never entered the scene
    spot.target = grp; spot.castShadow = i < 4; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0006; scene.add(spot, spot.target);
    const shaft = makeShaft(); shaft.position.set(0, 10, st.z); // rev18: shaft follows the top-centre spot
    scene.add(shaft); // rev22: scene.add had been swallowed by the trailing comment since rev18, so the cones were never drawn
    // (spotlight source orb removed: the shaft fades into the night sky)


    grp.traverse(o => { if (o.isMesh && !o.userData.pick) o.userData.pick = pick; if (o.isMesh && o.userData.pick) pickables.push(o); });
    stations.push({ st, grp, spot, shaft, floorLab, pick });
    regLight(spot, i, 'station:' + st.id, 'shadow');
  });

  // ---------------------------------------------------------------- engraved year markers along the floor
  const markZ = m => m.atEnd ? ERAS[m.era].z1 : yearToZ(m.year);
  YEAR_MARKS.forEach(m => {
    const z = markZ(m);
    const x = m.x ?? 0;
    const w = m.major ? 6.4 : 4.6, h = m.major ? 1.5 : 1.25;
    if (m.major) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(19, .07), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: .55, toneMapped: false }));
      line.rotation.x = -Math.PI / 2; line.position.set(0, 0.022 + RUNNER_Y, z); scene.add(line);
    }
    const lb = addLabel(textPlane(w, h, (g, W, H) => {
      g.textAlign = 'center';
      g.fillStyle = m.major ? 'rgba(246,226,180,.98)' : 'rgba(232,194,122,.92)';
      fitText(g, T(m.label).toUpperCase(), W * .94, H * (m.major ? .42 : .38), s2 => F_CINZEL(s2, m.major ? 700 : 600)); g.fillText(T(m.label).toUpperCase(), W / 2, H * .44);
      g.fillStyle = 'rgba(243,230,204,.78)'; fitText(g, T(m.sub), W * .94, H * .26, s2 => F_BODY(s2, true)); g.fillText(T(m.sub), W / 2, H * .84);
    }, 110));
    lb.rotation.x = -Math.PI / 2;
    lb.position.set(x, 0.026 + (m.x ? 0 : RUNNER_Y), m.major && !m.x ? z + (m.year === 31 ? -1.1 : 1.05) : z);
    scene.add(lb);
    if (m.x) {
      const inner = Math.abs(m.x) - w / 2, outer = 3.9;
      const c = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(.2, inner - outer), .03), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: .35, toneMapped: false }));
      c.rotation.x = -Math.PI / 2; c.position.set(Math.sign(m.x) * (outer + inner) / 2, 0.021, z); scene.add(c);
    }
    if (m.spanTo) {
      const z2 = yearToZ(m.spanTo);
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(.08, z - z2), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: .6, toneMapped: false }));
      bar.rotation.x = -Math.PI / 2; bar.position.set(x - 2.6, 0.022 + RUNNER_Y, (z + z2) / 2); scene.add(bar);
    }
  });

  // ---------------------------------------------------------------- bird's-eye labels (flat, outside the walls; fade in with elevation)
  const birdMats = [];
  const birdLabel = (mesh) => { mesh.material.opacity = 0; mesh.visible = false; birdMats.push(mesh); scene.add(mesh); return mesh; };
  ERAS.forEach((e, i) => {
    const lb = textPlane(24 * 1.6, 6.6 * 1.6, (g, W, H) => { // rev12: enlarged for the angled bird's-eye view
      g.textAlign = 'center'; g.fillStyle = 'rgba(232,194,122,.92)'; g.font = F_CINZEL(H * .2, 500); g.fillText('ERA ' + e.n, W * .5, H * .22);
      g.fillStyle = '#f6ead2'; fitText(g, T(e.name).toUpperCase(), W * .96, H * .24, s2 => F_CINZEL(s2, 700)); g.fillText(T(e.name).toUpperCase(), W * .5, H * .56);
      g.fillStyle = 'rgba(232,194,122,.85)'; fitText(g, T(e.date), W * .96, H * .17, s2 => F_BODY(s2, true)); g.fillText(T(e.date), W * .5, H * .86);
    }, 80);
    lb.rotation.x = -Math.PI / 2; lb.position.set(-(WALL_X + 2.4) - (innerWidth >= innerHeight ? (i % 2 ? 21.5 : 10.5) : 12), 0.03, e.z); // desktop: staggered in two rows so neighbouring era labels never overlap
    lb.userData.birdLabel = true;
    birdLabel(lb);
  });
  const danielMarks = [];
  DANIEL_STOPS.forEach((d, k) => {
    const z = yearToZ(d.year) + (d.pre || 0);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.12, .16, 1.4, 10), new THREE.MeshStandardMaterial({ color: 0x7f8fb0, roughness: .4, metalness: .7 })); post.position.set(3.9, .7 + RUNNER_Y, z); scene.add(post);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.22), new THREE.MeshBasicMaterial({ color: DANIEL_COL, toneMapped: false })); gem.position.set(3.9, 1.55 + RUNNER_Y, z); scene.add(gem);
    const lb = textPlane(25 * 1.6, 5.4 * 1.6, (g, W, H) => { g.textAlign = 'left'; /* rev12: enlarged Daniel stop labels */ g.fillStyle = '#c9d6ee'; fitText(g, T(d.label), W * .96, H * .4, s2 => F_CINZEL(s2, 600)); g.fillText(T(d.label), W * .02, H * .46); g.fillStyle = 'rgba(159,180,216,.75)'; g.font = F_BODY(H * .3, true); g.fillText(T(d.refs), W * .02, H * .86); });
    lb.rotation.x = -Math.PI / 2; lb.position.set(WALL_X + 2.4 + (innerWidth >= innerHeight ? (k % 2 ? 19 : 10.5) : 12), 0.03, z); lb.userData.birdLabel = true; // pre-AD 31 Daniel stops stacked beside the entrance
    birdLabel(lb);
    danielMarks.push(lb);
    const c = new THREE.Mesh(new THREE.PlaneGeometry(7.8, .035), new THREE.MeshBasicMaterial({ color: 0xb8a88a, transparent: true, opacity: .22, toneMapped: false })); c.rotation.x = -Math.PI / 2; c.position.set(0, 0.019 + RUNNER_Y, z); scene.add(c);
  });
  const trackTitles = [['REVELATION', -3.9, '#e8c27a'], ['DANIEL', 3.9, '#c9d6ee']].map(([t, x, css]) => {
    const lb = addLabel(textPlane(6, 1.2, (g, W, H) => { g.textAlign = 'center'; g.fillStyle = css; fitText(g, T(t), W * .9, H * .55, s2 => F_CINZEL(s2, 700)); g.fillText(T(t), W / 2, H * .66); }));
    lb.rotation.x = -Math.PI / 2; lb.position.set(x, 0.03 + RUNNER_Y, 15.5); birdLabel(lb); return lb;
  });

  const entrance = addLabel(textPlane(9, 1.6, (g, W, H) => { g.textAlign = 'center'; g.fillStyle = 'rgba(232,194,122,.8)'; fitText(g, T('The Revelation of Jesus Christ').toUpperCase(), W * .92, H * .34, s2 => F_CINZEL(s2, 600)); g.fillText(T('The Revelation of Jesus Christ').toUpperCase(), W / 2, H * .45); g.fillStyle = 'rgba(243,230,204,.6)'; g.font = F_BODY(H * .26, true); g.fillText(T('Revelation 1 : 1'), W / 2, H * .85); }));
  entrance.rotation.x = -Math.PI / 2; entrance.position.set(0, .026 + RUNNER_Y, 12.5); scene.add(entrance);

  // rev22: the 12 broad corridor PointLights are removed for GPU cost; their low warm gallery fill is folded into the hemisphere/directional base below
  //for (let z = 14; z > Z_END - 4; z -= 18) { const pl = new THREE.PointLight(0xffc890, 8, 26, 1.8); /* rev12: broad gallery fill lowered for the emerging-from-darkness look */ pl.position.set(0, 8, z - 9); scene.add(pl); }

  // ---------------------------------------------------------------- dust motes
  const N = innerWidth < 820 ? 700 : 1400; const dp = new Float32Array(N * 3), ds = new Float32Array(N); const R = rng(42);
  for (let i = 0; i < N; i++) { dp[i * 3] = (R() - .5) * 26; dp[i * 3 + 1] = R() * 18; dp[i * 3 + 2] = Z_NEAR - R() * (LEN + 10); ds[i] = R(); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('aSeed', new THREE.BufferAttribute(ds, 1));
  const dust = new THREE.Points(dg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uTex: { value: glowTex }, uScale: { value: innerHeight * .5 } },
    vertexShader: 'attribute float aSeed; uniform float uTime; uniform float uScale; varying float vA; void main(){ vec3 p = position; p.y += sin(uTime*.25 + aSeed*40.) * .35; p.x += cos(uTime*.18 + aSeed*30.) * .3; vec4 mv = modelViewMatrix * vec4(p,1.); float shaft = smoothstep(7.5, 1.5, abs(p.x)); vA = (.18 + .55*shaft) * (.5 + .5*sin(uTime*.7 + aSeed*60.)); gl_PointSize = (1.2 + aSeed*2.2) * uScale / max(1., -mv.z) * .12; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D uTex; varying float vA; void main(){ vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(1.0, .86, .62, t.a * vA); }',
  }));
  scene.add(dust);

  // ---------------------------------------------------------------- interaction
  const ray = new THREE.Raycaster(); const ptr = new THREE.Vector2();
  function pickAt(cx, cy) {
    ptr.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ptr, camera);
    const hits = ray.intersectObjects(pickables, false);
    for (const h of hits) { const p = h.object.userData.pick; if (!p) continue; return { pick: p, point: h.point }; }
    return null;
  }
  const state = { bird: false, elev: 0 };
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const h = pickAt(e.clientX, e.clientY); canvas.style.cursor = h ? 'pointer' : 'grab'; onHover && onHover(h, e.clientX, e.clientY); });

  function redrawLabels() { labels.forEach(l => l.userData.redraw()); birdMats.forEach(l => l.userData.redraw && l.userData.redraw()); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redrawLabels);

  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 64 : 50; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
  camera.fov = innerWidth < innerHeight ? 64 : 50; camera.updateProjectionMatrix();

  // desktop bird view is rolled 90° (timeline runs left→right), so turn flat bird labels to stay horizontal on screen
  const rollLabels = innerWidth >= innerHeight;
  function setElevation(e) {
    state.elev = e;
    // rev11: bird's-eye no longer rolls 90 deg (original angled view restored), so the flat bird labels stay unrotated
    const a = THREE.MathUtils.smoothstep(e, .25, .85);
    birdMats.forEach(l => { l.material.opacity = a; l.visible = a > .01; });
    scene.fog.density = 0.0115 + (0.0016 - 0.0115) * THREE.MathUtils.smoothstep(e, 0, 1);
    state.bird = e > .5;
    document.body.classList.toggle('bird', e > .6);
  }
  setElevation(0);

  return { bcAnchors, makeLectern, addLabel, RUNNER_Y, fitText, stopLights, regLight, reflector, skyMat, churchBays, get horsemanAnchor() { return horsemanAnchor; }, get horsemanAnchors() { return horsemanAnchors; }, arcadeWalls, pickables, renderer, scene, camera, stations, pickAt, state, redrawLabels, dust, danielMarks, trackTitles, animated, glowTex, birdMats, setElevation, bounds: { Z_START, Z_END } };
}
