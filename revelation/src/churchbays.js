import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { ERAS, CHURCHES } from './content.js?v=20261225rev23';

// ---------------------------------------------------------------------------------------------
// 3D church bays (Tripo H3.5) for Eras I–VII (rev17: IV–VII added) + dynamic 3D extruded gold lettering.
// Lettering uses the same Cinzel outline -> THREE.Shape -> ExtrudeGeometry approach as Daniel 2's
// raised ring titles (merged/src/podium-ab.js: textShapes + glyphs-cinzel / glyphs-lat / glyphs-ru).
// The letters are built at runtime from the i18n strings, never baked into the GLBs.
// ---------------------------------------------------------------------------------------------

const GLYPH_BASE = new URL('../../merged/src/', import.meta.url);
const DIGITS_URL = new URL('../data/glyphs-digits.json', import.meta.url);

// Tablet of each bay in the GLB's own local space (model height = 1, base at Y = 0, façade facing +Z).
// Measured with Blender ray scans of the front face (see report). z = front surface of the obsidian.
export const BAYS = [
  { id: 'ephesus', file: 'models/church-1-ephesus.glb', tablet: { x0: -0.127, x1: 0.127, y0: 0.143, y1: 0.668, z: 0.003 },
    // Smyrna's arch: the opening narrows toward the top, so the text block is kept lower and narrower
    area: { x0: -0.118, x1: 0.118, y0: 0.20, y1: 0.615 }, fitW: 0.322 },
  { id: 'smyrna', file: 'models/church-2-smyrna.glb', tablet: { x0: -0.106, x1: 0.106, y0: 0.176, y1: 0.705, z: -0.004 },
    area: { x0: -0.096, x1: 0.096, y0: 0.225, y1: 0.575 }, fitW: 0.300 },
  { id: 'pergamum', file: 'models/church-3-pergamum.glb', tablet: { x0: -0.111, x1: 0.111, y0: 0.213, y1: 0.392, z: 0.167 },
    area: { x0: -0.103, x1: 0.103, y0: 0.222, y1: 0.384 }, fitW: 0.415 },
  // rev17: Eras IV-VII
  { id: 'thyatira', file: 'models/church-4-thyatira.glb', tablet: { x0: -0.112, x1: 0.106, y0: 0.136, y1: 0.736, z: 0.015 },
    area: { x0: -0.102, x1: 0.096, y0: 0.170, y1: 0.640 }, fitW: 0.190 }, // rev17: fitW 0.300 -> 0.190 so THYATIRA stays inside the tablet
  { id: 'sardis', file: 'models/church-5-sardis.glb', tablet: { x0: -0.142, x1: 0.144, y0: 0.148, y1: 0.764, z: 0.022 },
    area: { x0: -0.131, x1: 0.133, y0: 0.170, y1: 0.742 }, fitW: 0.330 },
  { id: 'philadelphia', file: 'models/church-6-philadelphia.glb', tablet: { x0: -0.116, x1: 0.110, y0: 0.136, y1: 0.616, z: 0.034 },
    area: { x0: -0.106, x1: 0.100, y0: 0.152, y1: 0.600 }, fitW: 0.215 }, // rev17: fitW 0.322 -> 0.215 so PHILADELPHIA stays inside the tablet
  { id: 'laodicea', file: 'models/church-7-laodicea.glb', tablet: { x0: -0.272, x1: 0.272, y0: 0.214, y1: 0.556, z: -0.060 },
    area: { x0: -0.258, x1: 0.258, y0: 0.230, y1: 0.540 }, fitW: 0.415 },
];

let glyphPromise = null;
export function loadGlyphs() {
  if (glyphPromise) return glyphPromise;
  const get = u => fetch(u).then(r => { if (!r.ok) throw new Error('glyph fetch ' + u + ' ' + r.status); return r.json(); });
  const lang = window.__LANG || 'en';
  glyphPromise = Promise.all([
    get(new URL('glyphs-cinzel.json', GLYPH_BASE)),
    get(DIGITS_URL),
    lang === 'ru' ? get(new URL('glyphs-ru.json', GLYPH_BASE)) : (lang !== 'en' ? get(new URL('glyphs-lat.json', GLYPH_BASE)) : Promise.resolve(null)),
  ]).then(([cin, dig, extra]) => { const G = Object.assign({}, cin, dig); if (extra) Object.assign(G, extra); return G; });
  return glyphPromise;
}

// Daniel 2 textShapes (podium-ab.js), unchanged in logic: contours -> outers/holes by winding -> THREE.Shape
function textShapes(GLYPHS, txt, size, track = .08) {
  const shapes = []; let x = 0;
  for (const ch of txt) {
    const g = GLYPHS[ch] || (ch === '-' || ch === '–' || ch === '—' ? GLYPHS['-'] : null) || GLYPHS[' '];
    if (!g) { x += .3; continue; }
    const cs = g.c.map(c => c.map(([a, b]) => new THREE.Vector2((a + x) * size, b * size)));
    const outers = cs.filter(c => THREE.ShapeUtils.isClockWise(c)), holes = cs.filter(c => !THREE.ShapeUtils.isClockWise(c));
    const inside = (pt, poly) => { let o = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > pt.y) !== (b.y > pt.y) && pt.x < (b.x - a.x) * (pt.y - a.y) / (b.y - a.y) + a.x) o = !o; } return o; };
    const sh = outers.map(o => new THREE.Shape(o.slice().reverse()));
    holes.forEach(hh => { const k = outers.findIndex(o => inside(hh[0], o)); if (k >= 0) sh[k].holes.push(new THREE.Path(hh.slice().reverse())); else if (outers.length === 0) sh.push(new THREE.Shape(hh.slice().reverse())); });
    shapes.push(...sh); x += g.adv + track;
  }
  return { shapes, width: Math.max(0, (x - track) * size) };
}

let goldMat = null;
function goldMaterial() {
  if (goldMat) return goldMat;
  goldMat = new THREE.MeshStandardMaterial({ color: 0xe0b566, metalness: .9, roughness: .32, emissive: 0x7a5418, emissiveIntensity: .7 });
  return goldMat;
}

// Build one plaque: lines = [{ text, size, track }], stacked and centred, sized to fit (maxW, maxH).
// Returns a Group whose origin is the plaque centre, letters extruding toward +Z from z = 0.
export function buildPlaque(GLYPHS, lines, { maxW, maxH }) {
  const gap = 0.55; // gap between lines, in units of the line's own size
  const mk = (l, k) => { const size = l.size * k; const t = textShapes(GLYPHS, l.text, size, l.track ?? .08); return { ...t, size }; };
  const layout = k => {
    const ls = lines.map(l => mk(l, k));
    const w = Math.max(...ls.map(l => l.width));
    const h = ls.reduce((s, l) => s + l.size * .72, 0) + ls.slice(1).reduce((s, l) => s + l.size * gap, 0);
    return { ls, w, h };
  };
  let k = 1; let L = layout(k);
  if (L.w > maxW) { k *= maxW / L.w; L = layout(k); }
  if (L.h > maxH) { k *= maxH / L.h; L = layout(k); }
  const grp = new THREE.Group();
  let yTop = L.h / 2;
  const CAP = .70; // Cinzel cap height in em
  L.ls.forEach((l, i) => {
    if (!l.shapes.length) { yTop -= l.size * .72 + l.size * gap; return; }
    const depth = l.size * (i === 1 ? .085 : .07);
    const g = new THREE.ExtrudeGeometry(l.shapes, { depth, bevelEnabled: true, bevelThickness: depth * .28, bevelSize: l.size * .012, bevelSegments: 2, curveSegments: 3 });
    // baseline: the line occupies [yTop - 0.72*size, yTop]; cap block centred in that band
    const base = yTop - l.size * .72 + (l.size * .72 - l.size * CAP) / 2;
    g.translate(-l.width / 2, base, 0);
    const m = new THREE.Mesh(g, goldMaterial()); m.castShadow = true; m.receiveShadow = false;
    grp.add(m);
    yTop -= l.size * .72 + l.size * gap;
  });
  grp.userData.layout = { w: L.w, h: L.h, k };
  return grp;
}

// Years line, localized. English keeps "AD 31–100"; other languages reuse the site's own
// translation of "AD 31" (e.g. "31 d. C.", "31 apr. J.-C.", "31 н. э.") to place the era marker after the years.
function yearsText(e, T) {
  const en = 'AD ' + e.y0 + '–' + e.y1;
  if ((window.__LANG || 'en') === 'en') return en;
  const ad = window.__tr ? String(window.__tr('AD 31')) : '';
  const m = ad.match(/^\s*31\s*(.+)$/);
  return m ? e.y0 + '–' + e.y1 + ' ' + m[1].trim() : en;
}

export function plaqueLines(i, e, ch, T) {
  return [
    { text: String(i + 1).padStart(2, '0'), size: 0.034, track: .14 },
    { text: T(ch.name).toLocaleUpperCase(window.__LANG === 'ru' ? 'ru' : undefined), size: 0.058, track: .10 },
    { text: yearsText(e, T).toLocaleUpperCase(window.__LANG === 'ru' ? 'ru' : undefined), size: 0.036, track: .08 },
  ];
}

// Mount the 3D bays. panels: the churchPanels array from scene.js ({ ch, grp, panel }).
export function mountChurchBays({ scene, T, pickables, churchPanels, wallX, height = 5.7 * 1.5 }) {
  const state = { loaded: 0, errors: [], bays: [], tris: {} };
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const glyphsP = loadGlyphs();
  BAYS.forEach((bay, i) => {
    const e = ERAS[i]; const ch = CHURCHES.find(c => c.id === bay.id);
    const entries = churchPanels.filter(p => p.ch.id === bay.id);
    // remove the flat panels (frame, obsidian slab, arch line, canvas label, side lamp plinths); keep the group + its spotlight
    entries.forEach(p => {
      const keep = p.grp.children.filter(o => o.isLight);
      const drop = p.grp.children.filter(o => !o.isLight);
      drop.forEach(o => { p.grp.remove(o); o.traverse(m => { const k = pickables.indexOf(m); if (k >= 0) pickables.splice(k, 1); }); });
      p.flat = drop;
    });
    Promise.all([new Promise((res, rej) => loader.load(bay.file, res, undefined, rej)), glyphsP]).then(([gltf, GLYPHS]) => {
      const src = gltf.scene;
      let tris = 0; src.traverse(o => { if (o.isMesh) { const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; o.castShadow = true; o.receiveShadow = true; } });
      state.tris[bay.id] = Math.round(tris);
      const box = new THREE.Box3().setFromObject(src);
      entries.forEach(p => {
        const s = Math.sign(p.grp.position.x) || 1; // -1 left wall, +1 right wall
        const holder = new THREE.Group();
        // façade (+Z) turned inward toward X = 0; back of the bay rests against the wall face
        holder.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2;
        const model = src.clone(true); // shares geometry + materials with the other side: one download per church
        model.scale.setScalar(height);
        holder.add(model);
        const backDepth = -box.min.z * height; // distance from model origin to its back face
        holder.position.set(-s * backDepth, 0, 0); // holder is a child of the wall group: shift it back so the bay's back face meets the wall
        p.grp.add(holder);

        const a = bay.area, tb = bay.tablet;
        const plaque = buildPlaque(GLYPHS, plaqueLines(i, e, ch, T), { maxW: bay.fitW, maxH: (a.y1 - a.y0) });
        plaque.position.set((a.x0 + a.x1) / 2 * height, (a.y0 + a.y1) / 2 * height, tb.z * height + 0.020 * height);
        plaque.scale.setScalar(height); // plaque is laid out in the GLB's own units (model height = 1)
        plaque.userData.lines = plaqueLines(i, e, ch, T).map(l => l.text);
        holder.add(plaque);
        const pick = { type: 'church', id: ch.id };
        holder.traverse(o => { if (o.isMesh) { o.userData.pick = pick; pickables.push(o); } });
        state.bays.push({ id: bay.id, side: s, holder, plaque, entry: p });
      });
      state.loaded++;
    }).catch(err => { state.errors.push(bay.id + ': ' + (err && err.message || err)); console.error('Church bay failed', bay.id, err);
      // fall back to the flat panel if the 3D bay cannot load
      entries.forEach(p => { (p.flat || []).forEach(o => { p.grp.add(o); o.traverse(m => { if (m.userData.pick) pickables.push(m); }); }); });
    });
  });
  // Rebuild the 3D plaques from the current language's strings (used if the language changes without a reload).
  state.rebuildPlaques = async () => {
    glyphPromise = null;
    const GLYPHS = await loadGlyphs();
    state.bays.forEach(b => {
      const i = BAYS.findIndex(x => x.id === b.id); const bay = BAYS[i]; const e = ERAS[i]; const ch = CHURCHES.find(c => c.id === bay.id);
      b.plaque.children.slice().forEach(m => { b.plaque.remove(m); m.geometry.dispose(); const k = pickables.indexOf(m); if (k >= 0) pickables.splice(k, 1); });
      const a = bay.area;
      const np = buildPlaque(GLYPHS, plaqueLines(i, e, ch, T), { maxW: bay.fitW, maxH: (a.y1 - a.y0) });
      np.children.forEach(m => { b.plaque.add(m); m.userData.pick = { type: 'church', id: ch.id }; pickables.push(m); });
      b.plaque.userData.layout = np.userData.layout;
      b.plaque.userData.lines = plaqueLines(i, e, ch, T).map(l => l.text);
    });
  };
  state.lines = () => state.bays.map(b => ({ id: b.id, side: b.side, lines: b.plaque.userData.lines }));
  window.__churchBays = state;
  return state;
}
