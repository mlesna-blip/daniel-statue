import * as THREE from 'three';
import { STATIONS, CHURCHES, RING, DANIEL_STOPS } from './content.js?v=20261223rev2';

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

// text drawn to a canvas; redrawn when fonts finish loading and when the language changes
function textPlane(w, h, draw, px = 110) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.userData.redraw = () => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height); tex.needsUpdate = true; };
  mesh.userData.redraw(); return mesh;
}
const F_CINZEL = (s, w = 600) => `${w} ${s}px Cinzel, 'Cormorant SC', serif`;
const F_BODY = (s, it = false) => `${it ? 'italic ' : ''}${s}px 'Cormorant Garamond', Georgia, serif`;
function fitText(g, text, maxW, size, font) { let s = size; g.font = font(s); while (g.measureText(text).width > maxW && s > 8) { s -= 1; g.font = font(s); } return s; }
function spaced(text, sp = ' ') { return text; }

export function createScene({ canvas, T, onPick, onHover }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 820 ? 1.75 : 2)); renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030202); scene.fog = new THREE.FogExp2(0x050302, 0.0115);
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 600);

  // lights — Daniel 2 palette: warm key from above, cool violet fill, orange rim
  scene.add(new THREE.HemisphereLight(0x4a3c55, 0x120b07, 0.55));
  const sun = new THREE.DirectionalLight(0x8070a0, 0.35); sun.position.set(-40, 80, 60); scene.add(sun);
  const rim = new THREE.DirectionalLight(0xff8a40, 0.5); rim.position.set(60, 30, -200); scene.add(rim);

  const stone = stoneTexture('#1b1612', '#2e261e', 5); stone.repeat.set(10, 40);
  const wallStone = stoneTexture('#1d1712', '#332920', 9);
  const matFloor = new THREE.MeshStandardMaterial({ map: stone, color: 0x8a7c6c, roughness: .62, metalness: .12 });
  const matWall = new THREE.MeshStandardMaterial({ map: wallStone, color: 0x9a8a78, roughness: .85, metalness: .05 });
  const matObsidian = new THREE.MeshStandardMaterial({ color: 0x0e0c0b, roughness: .28, metalness: .55 });
  const matPlinth = new THREE.MeshStandardMaterial({ color: 0x26201b, roughness: .7, metalness: .1 });
  const matBronze = new THREE.MeshStandardMaterial({ color: 0x8a6432, roughness: .38, metalness: .85 });
  const matMarble = new THREE.MeshStandardMaterial({ color: 0xcfc2aa, roughness: .45, metalness: .05 });

  const Z_NEAR = 30, Z_FAR = -140, LEN = Z_NEAR - Z_FAR, ZMID = (Z_NEAR + Z_FAR) / 2;
  const WALL_X = 12.5;

  // ---------------------------------------------------------------- floor: engraved gallery paving
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, LEN + 40), matFloor); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, ZMID - 10); floor.receiveShadow = true; scene.add(floor);
  // paving joints
  const joints = [];
  for (let z = Z_NEAR; z >= Z_FAR - 20; z -= 4) joints.push(-26, 0.012, z, 26, 0.012, z);
  for (let x = -26; x <= 26; x += 4) joints.push(x, 0.012, Z_NEAR, x, 0.012, Z_FAR - 20);
  const jg = new THREE.BufferGeometry(); jg.setAttribute('position', new THREE.Float32BufferAttribute(joints, 3));
  scene.add(new THREE.LineSegments(jg, new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: .45 })));
  // central walkway of darker obsidian slabs
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(9.6, LEN + 30), new THREE.MeshStandardMaterial({ map: stoneTexture('#0f0d0c', '#1d1916', 11), color: 0x8f8a86, roughness: .3, metalness: .5 }));
  walk.rotation.x = -Math.PI / 2; walk.position.set(0, 0.006, ZMID - 8); walk.receiveShadow = true; scene.add(walk);

  // ---------------------------------------------------------------- timeline tracks inlaid in the floor
  function track(x, color, z0, z1, width = 0.16) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(width, z0 - z1), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, (z0 + z1) / 2); scene.add(m);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(width * 7, z0 - z1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .09, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    glow.rotation.x = -Math.PI / 2; glow.position.set(x, 0.018, (z0 + z1) / 2); scene.add(glow);
    return m;
  }
  track(-3.9, GOLD, 22, -124, .18);           // Revelation track
  track(3.9, DANIEL_COL, 22, -124, .14);      // Daniel track
  // tick marks along both tracks
  const ticks = new THREE.Group(); scene.add(ticks);
  for (let z = 20; z >= -122; z -= 2) for (const [x, col] of [[-3.9, GOLD], [3.9, DANIEL_COL]]) {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(.55, .05), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .55, toneMapped: false }));
    t.rotation.x = -Math.PI / 2; t.position.set(x, 0.021, z); ticks.add(t);
  }

  // ---------------------------------------------------------------- side walls: modular bays
  const wallGroup = new THREE.Group(); scene.add(wallGroup);
  const WALL_H = 8.2;
  for (const s of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.6, WALL_H, LEN + 20), matWall); wall.position.set(s * (WALL_X + 0.8), WALL_H / 2, ZMID - 5); wall.receiveShadow = true; wall.castShadow = true; wallGroup.add(wall);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(2.3, .5, LEN + 20), matPlinth); cornice.position.set(s * (WALL_X + 0.65), WALL_H + .25, ZMID - 5); wallGroup.add(cornice);
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, .7, LEN + 20), matPlinth); base.position.set(s * (WALL_X + 0.6), .35, ZMID - 5); wallGroup.add(base);
    // pilasters every 8 units (modular bays)
    for (let z = Z_NEAR - 6; z >= Z_FAR - 10; z -= 8) { // bays offset so no pilaster covers a church panel
      const p = new THREE.Mesh(new THREE.BoxGeometry(.9, WALL_H - .4, 1.3), matPlinth); p.position.set(s * (WALL_X - 0.3), (WALL_H - .4) / 2 + .3, z); p.castShadow = true; p.receiveShadow = true; wallGroup.add(p);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.2, .45, 1.7), matBronze); cap.position.set(s * (WALL_X - 0.3), WALL_H - .2, z); wallGroup.add(cap);
      const pb = new THREE.Mesh(new THREE.BoxGeometry(1.25, .5, 1.75), matPlinth); pb.position.set(s * (WALL_X - 0.3), .95, z); wallGroup.add(pb);
      // gold inlay line on pilaster face
      const inlay = new THREE.Mesh(new THREE.PlaneGeometry(.06, WALL_H - 2.2), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: .35, toneMapped: false }));
      inlay.position.set(s * (WALL_X - 0.76), WALL_H / 2 + .2, z); inlay.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2; wallGroup.add(inlay);
    }
  }
  // entrance pylons
  for (const s of [-1, 1]) {
    const py = new THREE.Mesh(new THREE.BoxGeometry(2.6, 11, 2.6), matWall); py.position.set(s * (WALL_X - .2), 5.5, 20); py.castShadow = true; scene.add(py);
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.2, .6, 3.2), matBronze); top.position.set(s * (WALL_X - .2), 11.3, 20); scene.add(top);
  }
  // far end: great arch framing the New Jerusalem glow
  {
    const archL = new THREE.Mesh(new THREE.BoxGeometry(2.2, 13, 2.2), matWall), archR = archL.clone();
    archL.position.set(-6, 6.5, -126); archR.position.set(6, 6.5, -126); scene.add(archL, archR);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(15, 1.6, 2.4), matPlinth); lintel.position.set(0, 13.6, -126); scene.add(lintel);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), new THREE.MeshBasicMaterial({ color: 0x040302 })); back.position.set(0, 18, Z_FAR - 18); scene.add(back);
  }

  // ---------------------------------------------------------------- labels registry (redraw on language / fonts)
  const labels = [];
  const addLabel = m => { labels.push(m); return m; };

  // ---------------------------------------------------------------- church wall panels
  const pickables = [];
  const churchPanels = [];
  CHURCHES.forEach((ch, i) => {
    const s = ch.side, grp = new THREE.Group(); grp.position.set(s * (WALL_X - 0.05), 0, ch.z); scene.add(grp);
    const face = s < 0 ? Math.PI / 2 : -Math.PI / 2;
    // recessed framed panel
    const frame = new THREE.Mesh(new THREE.BoxGeometry(.25, 5.2, 5.4), matBronze); frame.position.set(s * .02, 4.3, 0); grp.add(frame);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(.3, 4.9, 5.1), matObsidian); panel.position.set(-s * .06, 4.3, 0); grp.add(panel);
    // engraved arch motif
    const archShape = new THREE.Shape(); archShape.moveTo(-1.7, -1.9); archShape.lineTo(-1.7, .6); archShape.absarc(0, .6, 1.7, Math.PI, 0, true); archShape.lineTo(1.7, -1.9);
    const archLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(archShape.getPoints(40).map(p => new THREE.Vector3(0, p.y, p.x))), new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: .55 }));
    archLine.position.set(-s * .23, 4.55, 0); grp.add(archLine);
    // numeral + name
    const lab = addLabel(textPlane(4.6, 2.6, (g, W, H) => {
      g.textAlign = 'center'; g.fillStyle = 'rgba(232,194,122,.75)'; g.font = F_CINZEL(H * .16, 500);
      g.fillText(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i], W / 2, H * .26);
      g.fillStyle = '#f3e6cc'; fitText(g, T(ch.name).toUpperCase(), W * .88, H * .24, s2 => F_CINZEL(s2, 600)); g.fillText(T(ch.name).toUpperCase(), W / 2, H * .6);
      g.fillStyle = 'rgba(232,194,122,.85)'; fitText(g, T(ch.date), W * .8, H * .14, s2 => F_CINZEL(s2, 500)); g.fillText(T(ch.date), W / 2, H * .84);
    }, 120));
    lab.position.set(-s * .24, 4.35, 0); lab.rotation.y = face; grp.add(lab);
    // plinth with a small lamp
    const pl = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.4, 1.6), matPlinth); pl.position.set(-s * .9, .7, 0); pl.castShadow = true; grp.add(pl);
    const plTop = new THREE.Mesh(new THREE.BoxGeometry(1.5, .12, 1.8), matBronze); plTop.position.set(-s * .9, 1.46, 0); grp.add(plTop);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.11, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false })); lamp.position.set(-s * .9, 1.64, 0); grp.add(lamp);
    // wall-wash light
    const wl = new THREE.SpotLight(0xffd9a8, 55, 16, .62, .8, 1.6); wl.position.set(s * (WALL_X - 4.2), 9.5, ch.z + 1.5); wl.target.position.set(s * (WALL_X - 0.1), 4.3, ch.z); grp.add(wl); scene.add(wl.target);
    panel.userData.pick = { type: 'church', id: ch.id }; lab.userData.pick = panel.userData.pick; pl.userData.pick = panel.userData.pick;
    pickables.push(panel, lab, pl);
    churchPanels.push({ ch, grp, panel, lamp });
  });

  // ---------------------------------------------------------------- stations: plinths + placeholder monoliths
  const stations = [];
  let horsemanAnchor = null;
  const glowTex = glowTexture();
  function pedestal(r = 2.3, h = 1.0) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CylinderGeometry(r + .35, r + .55, .28, 48), matPlinth); b.position.y = .14; b.receiveShadow = true; g.add(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r + .12, h, 48), matObsidian); m.position.y = .28 + h / 2; m.castShadow = true; m.receiveShadow = true; g.add(m);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r + .02, .035, 8, 64), new THREE.MeshBasicMaterial({ color: GOLD, toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.y = .28 + h; g.add(ring);
    g.userData.top = .28 + h; return g;
  }
  function obelisk(h, w, mat = matObsidian) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(w * .78, w, h, 4, 1), mat); body.rotation.y = Math.PI / 4; body.position.y = h / 2; body.castShadow = true; g.add(body);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(w * .78 * Math.SQRT2, w * 1.1, 4), matBronze); tip.rotation.y = Math.PI / 4; tip.position.y = h + w * .55; g.add(tip);
    return g;
  }
  function tablet(w, h, d = .35) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matObsidian); m.castShadow = true; return m; }

  const animated = [];
  STATIONS.forEach((st, i) => {
    const grp = new THREE.Group(); grp.position.set(0, 0, st.z); scene.add(grp);
    const pick = { type: 'station', id: st.id };
    const peds = [];
    const addPed = (x, z, r, h) => { const p = pedestal(r, h); p.position.set(x, 0, z); grp.add(p); peds.push(p); return p; };

    if (st.id === 'churches') {
      // seven slender candlestick-like steles in an arc
      const p = addPed(0, 0, 3.4, .8);
      for (let k = 0; k < 7; k++) {
        const a = (k - 3) / 3 * 1.15; const x = Math.sin(a) * 2.5, z = -Math.cos(a) * 1.2 + .8;
        const st1 = new THREE.Mesh(new THREE.CylinderGeometry(.11, .15, 2.0 + (k === 3 ? .5 : 0) - Math.abs(k - 3) * .08, 12), matBronze); st1.position.set(x, p.userData.top + 1.05, z); st1.castShadow = true; grp.add(st1);
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(.2, .1, .16, 12), matBronze); cup.position.set(x, st1.position.y + (2.0 + (k === 3 ? .5 : 0) - Math.abs(k - 3) * .08) / 2 + .08, z); grp.add(cup);
        const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffc070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); fl.scale.set(.9, 1.2, 1); fl.position.set(x, cup.position.y + .35, z); grp.add(fl);
        animated.push({ fl, ph: k });
      }
    } else if (st.id === 'seals') {
      // four rider plinths in a row, awaiting the Four Horsemen models
      [-3.6, -1.2, 1.2, 3.6].forEach((x, k) => {
        const p = addPed(x, (k === 1 || k === 2) ? -.4 : .3, .95, 1.1 + (k === 0 ? .0 : 0));
        const fig = obelisk(1.9, .42, k === 3 ? matPlinth : matObsidian); fig.position.set(x, p.userData.top, (k === 1 || k === 2) ? -.4 : .3); if (k !== 0) grp.add(fig);
        if (k === 0) horsemanAnchor = { grp, x, z: .3, top: p.userData.top, pick, stationZ: st.z };
        // seal disc on the plinth front
        const disc = new THREE.Mesh(new THREE.CircleGeometry(.26, 24), new THREE.MeshBasicMaterial({ color: [0xf1e6cf, 0xb8412f, 0x2a2622, 0x9aa07a][k], toneMapped: false }));
        disc.position.set(x, .95, ((k === 1 || k === 2) ? -.4 : .3) + 1.0); grp.add(disc);
      });
    } else if (st.id === 'trumpets') {
      const p = addPed(0, 0, 3.2, .9);
      for (let k = 0; k < 7; k++) {
        const x = (k - 3) * .85;
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, 2.4, 10), matBronze); tube.position.set(x, p.userData.top + 1.2, 0); tube.rotation.z = (k - 3) * .07; tube.castShadow = true; grp.add(tube);
        const bell = new THREE.Mesh(new THREE.CylinderGeometry(.26, .07, .6, 14, 1, true), matBronze); bell.position.set(x - (k - 3) * .17, p.userData.top + 2.55, 0); bell.rotation.z = (k - 3) * .07; grp.add(bell);
      }
    } else if (st.id === 'beasts') {
      // sea beast monolith flanked by the dragon and the earth beast plinths
      const p = addPed(0, 0, 2.2, 1.0);
      const mono = tablet(2.6, 4.6, .7); mono.position.set(0, p.userData.top + 2.3, 0); grp.add(mono);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, .7, 3), matObsidian); cap.rotation.z = Math.PI / 2; cap.rotation.y = Math.PI / 2; cap.scale.set(1, 1, .54); cap.position.set(0, p.userData.top + 4.6, 0); grp.add(cap);
      [-3.4, 3.4].forEach(x => { const q = addPed(x, .6, .9, .8); const o = obelisk(2.2, .5); o.position.set(x, q.userData.top, .6); grp.add(o); });
      // "1260" engraved band
      const band = addLabel(textPlane(2.4, .6, (g, W, H) => { g.textAlign = 'center'; g.fillStyle = 'rgba(232,194,122,.9)'; g.font = F_CINZEL(H * .62, 600); g.fillText('1 2 6 0', W / 2, H * .72); }));
      band.position.set(0, p.userData.top + 1.0, .36); grp.add(band);
    } else if (st.id === 'sanctuary') {
      const p = addPed(0, 0, 4.2, .6);
      // altar at the centre
      const altar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 1.2), matBronze); altar.position.set(0, p.userData.top + .55, 0); altar.castShadow = true; grp.add(altar);
      const fire = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffb35a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); fire.scale.set(1.6, 2.0, 1); fire.position.set(0, p.userData.top + 1.7, 0); grp.add(fire); animated.push({ fl: fire, ph: 2 });
      RING.forEach((r, k) => {
        const a = -Math.PI / 2 + k / RING.length * Math.PI * 2; const x = Math.cos(a) * 3.1, z = Math.sin(a) * 3.1;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, .9, 10), matMarble); post.position.set(x, p.userData.top + .45, z); post.castShadow = true; grp.add(post);
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.17), new THREE.MeshStandardMaterial({ color: GOLD, emissive: 0x8a6420, emissiveIntensity: .8, roughness: .3, metalness: .6 })); gem.position.set(x, p.userData.top + 1.05, z); grp.add(gem);
        post.userData.pick = { type: 'ring', id: r.id }; gem.userData.pick = post.userData.pick; pickables.push(post, gem);
        const lb = addLabel(textPlane(2.2, .5, (g, W, H) => { g.textAlign = 'center'; g.fillStyle = 'rgba(243,230,204,.92)'; fitText(g, T(r.name).toUpperCase(), W * .95, H * .5, s2 => F_CINZEL(s2, 600)); g.fillText(T(r.name).toUpperCase(), W / 2, H * .62); }));
        lb.position.set(x * 1.22, p.userData.top + 1.45, z * 1.22); grp.add(lb); lb.userData.billboard = true; lb.userData.birdOnly = true;
      });
      const rr = new THREE.Mesh(new THREE.RingGeometry(3.35, 3.42, 96), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: .7, side: THREE.DoubleSide, toneMapped: false })); rr.rotation.x = -Math.PI / 2; rr.position.y = p.userData.top + .01; grp.add(rr);
    } else if (st.id === 'jerusalem') {
      const p = addPed(0, 0, 3.4, 1.0);
      // luminous city: stepped cube with twelve gates suggested by glowing slits
      const city = new THREE.Group(); city.position.y = p.userData.top; grp.add(city);
      const cube = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 3.2), new THREE.MeshStandardMaterial({ color: 0xd9c9a4, emissive: 0xffd28a, emissiveIntensity: .55, roughness: .35, metalness: .2, transparent: true, opacity: .92 })); cube.position.y = 1.6; city.add(cube);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(cube.geometry), new THREE.LineBasicMaterial({ color: 0xfff1cf, toneMapped: false })); edges.position.copy(cube.position); city.add(edges);
      for (let f = 0; f < 4; f++) for (let k = 0; k < 3; k++) {
        const gate = new THREE.Mesh(new THREE.PlaneGeometry(.32, .62), new THREE.MeshBasicMaterial({ color: 0xfff4dc, toneMapped: false }));
        const off = (k - 1) * .9; const a = f * Math.PI / 2; gate.position.set(Math.sin(a) * 1.61 + Math.cos(a) * off, .45, Math.cos(a) * 1.61 - Math.sin(a) * off); gate.rotation.y = a; city.add(gate);
      }
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffe2b0, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(11, 11, 1); halo.position.y = 2.2; city.add(halo);
    }

    // station name inlaid on the floor in front of the plinth (eye level) and a floating name for bird's-eye
    const floorLab = addLabel(textPlane(8, 1.3, (g, W, H) => {
      g.textAlign = 'center'; g.fillStyle = 'rgba(232,194,122,.85)'; g.font = F_CINZEL(H * .26, 500); g.fillText(st.n + '  ·  ' + T(st.date).toUpperCase(), W / 2, H * .34);
      g.fillStyle = 'rgba(243,230,204,.95)'; fitText(g, T(st.name).toUpperCase(), W * .94, H * .42, s2 => F_CINZEL(s2, 700)); g.fillText(T(st.name).toUpperCase(), W / 2, H * .86);
    }, 110));
    floorLab.rotation.x = -Math.PI / 2; floorLab.position.set(0, 0.025, 6.2); grp.add(floorLab);
    const airLab = addLabel(textPlane(12, 2.2, (g, W, H) => {
      g.textAlign = 'center'; g.fillStyle = 'rgba(232,194,122,.9)'; g.font = F_CINZEL(H * .24, 500); g.fillText(st.n, W / 2, H * .28);
      g.fillStyle = '#f6ead2'; fitText(g, T(st.name).toUpperCase(), W * .95, H * .36, s2 => F_CINZEL(s2, 700)); g.fillText(T(st.name).toUpperCase(), W / 2, H * .68);
      g.fillStyle = 'rgba(232,194,122,.8)'; fitText(g, T(st.date), W * .9, H * .2, s2 => F_BODY(s2, true)); g.fillText(T(st.date), W / 2, H * .95);
    }, 100));
    airLab.position.set(-12.6, 9.2, 0); airLab.scale.setScalar(1.7); airLab.userData.billboard = true; airLab.userData.birdOnly = true; airLab.material.opacity = 0; grp.add(airLab);

    // overhead spotlight with visible shaft
    const spot = new THREE.SpotLight(0xffe2b8, 420, 42, .42, .75, 1.5); spot.position.set(0, 19, st.z + 3.5); spot.target = grp; spot.castShadow = i < 4; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0006; scene.add(spot, spot.target);
    const shaftMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color(0xffd9a0) }, uOpacity: { value: .11 } },
      vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float rim = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float fade = smoothstep(0., .35, vUv.y) * smoothstep(1., .8, vUv.y) ; gl_FragColor = vec4(uColor, uOpacity * rim * (.25 + .75*vUv.y)); }',
    });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.5, 5.2, 19, 32, 1, true), shaftMat); shaft.position.set(0, 9.5, st.z + 1.4); scene.add(shaft);
    const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffe0b0, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false })); lampGlow.scale.set(2.2, 2.2, 1); lampGlow.position.set(0, 19, st.z + 3.5); scene.add(lampGlow);

    grp.traverse(o => { if (o.isMesh && !o.userData.pick) o.userData.pick = pick; if (o.isMesh && o.userData.pick) pickables.push(o); });
    stations.push({ st, grp, spot, shaft, airLab, floorLab, pick });
  });

  // Daniel track markers (bird's-eye): small blue-silver posts and labels on the right side
  const danielMarks = [];
  DANIEL_STOPS.forEach(d => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.12, .16, 1.4, 10), new THREE.MeshStandardMaterial({ color: 0x7f8fb0, roughness: .4, metalness: .7 })); post.position.set(3.9, .7, d.z); scene.add(post);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.22), new THREE.MeshBasicMaterial({ color: DANIEL_COL, toneMapped: false })); gem.position.set(3.9, 1.55, d.z); scene.add(gem);
    const lb = addLabel(textPlane(9, 1.6, (g, W, H) => { g.textAlign = 'center'; g.fillStyle = '#c9d6ee'; fitText(g, T(d.label), W * .95, H * .42, s2 => F_CINZEL(s2, 600)); g.fillText(T(d.label), W * .5, H * .5); g.fillStyle = 'rgba(159,180,216,.75)'; g.font = F_BODY(H * .3, true); g.fillText(T(d.refs), W * .5, H * .9); }));
    lb.position.set(12.2, 3.4, d.z); lb.scale.setScalar(1.5); lb.userData.billboard = true; lb.userData.birdOnly = true; lb.material.opacity = 0; scene.add(lb);
    danielMarks.push(lb);
    // connector ticks between tracks
    const c = new THREE.Mesh(new THREE.PlaneGeometry(7.8, .035), new THREE.MeshBasicMaterial({ color: 0xb8a88a, transparent: true, opacity: .22, toneMapped: false })); c.rotation.x = -Math.PI / 2; c.position.set(0, 0.019, d.z); scene.add(c);
  });
  // track titles at the entrance, bird's-eye only
  const trackTitles = [['REVELATION', -3.9, GOLD, '#e8c27a'], ['DANIEL', 3.9, DANIEL_COL, '#c9d6ee']].map(([t, x, , css]) => {
    const lb = addLabel(textPlane(6, 1.2, (g, W, H) => { g.textAlign = 'center'; g.fillStyle = css; fitText(g, T(t), W * .9, H * .55, s2 => F_CINZEL(s2, 700)); g.fillText(T(t), W / 2, H * .66); }));
    lb.rotation.x = -Math.PI / 2; lb.position.set(x, 0.03, 15.5); lb.material.opacity = 0; lb.userData.birdOnly = true; scene.add(lb); return lb;
  });

  // entrance inscription
  const entrance = addLabel(textPlane(9, 1.6, (g, W, H) => { g.textAlign = 'center'; g.fillStyle = 'rgba(232,194,122,.8)'; fitText(g, T('The Revelation of Jesus Christ').toUpperCase(), W * .92, H * .34, s2 => F_CINZEL(s2, 600)); g.fillText(T('The Revelation of Jesus Christ').toUpperCase(), W / 2, H * .45); g.fillStyle = 'rgba(243,230,204,.6)'; g.font = F_BODY(H * .26, true); g.fillText(T('Revelation 1 : 1'), W / 2, H * .85); }));
  entrance.rotation.x = -Math.PI / 2; entrance.position.set(0, .026, 12.5); scene.add(entrance);

  // ambient corridor spots between stations (keep walls readable)
  for (let z = 14; z > -120; z -= 20) { const pl = new THREE.PointLight(0xffc890, 18, 26, 1.8); pl.position.set(0, 8, z - 10); scene.add(pl); }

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

  // ---------------------------------------------------------------- interaction: hover / click
  const ray = new THREE.Raycaster(); const ptr = new THREE.Vector2();
  function pickAt(cx, cy) {
    ptr.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ptr, camera);
    const hits = ray.intersectObjects(pickables, false);
    for (const h of hits) { const p = h.object.userData.pick; if (!p) continue; if (h.object.userData.birdOnly && !state.bird) continue; return { pick: p, point: h.point }; }
    return null;
  }
  const state = { bird: false };
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const h = pickAt(e.clientX, e.clientY); canvas.style.cursor = h ? 'pointer' : 'grab'; onHover && onHover(h, e.clientX, e.clientY); });

  function redrawLabels() { labels.forEach(l => l.userData.redraw()); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redrawLabels);

  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 64 : 50; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
  camera.fov = innerWidth < innerHeight ? 64 : 50; camera.updateProjectionMatrix();

  return { get horsemanAnchor() { return horsemanAnchor; }, renderer, scene, camera, stations, pickAt, state, redrawLabels, dust, danielMarks, trackTitles, animated, glowTex };
}
