// ROUGH MOCKUP ONLY (scratch copy, never deployed): "AB" = drum podium (A) with stacked slim overlay drums (B-like), marker at ground level.
import * as THREE from 'three';
const D = window.director, world = D.world, scene = world.scene, TOP = world.PLAT_TOP, CZ = 2, I = window.__bsh.items, statue = D.statue.root;
if (window.__pm) window.__pm.teardown();
if (window.__ab) window.__ab.teardown();
const added = []; const add = o => { scene.add(o); added.push(o); return o; };
const O = window.__pmO || (window.__pmO = (() => {
  const kids = scene.children;
  const bowls = kids.filter(c => c.isMesh && c.geometry.type === 'BufferGeometry' && Math.abs(c.position.y - TOP) < .01 && Math.abs(Math.abs(c.position.x) - 66) < .01);
  const map = kids.find(c => c.name === 'historyMap');
  return { plat: world.plat, planes: kids.filter(c => c.isMesh && c.geometry.type === 'PlaneGeometry' && Math.abs(c.position.y - (TOP + .05)) < .3),
    rub: kids.find(c => c.isInstancedMesh && c.geometry.type === 'DodecahedronGeometry'), bowls, fires: world.fires, lights: world.brazierLights,
    map, mapZ: map.position.z, stepMat: world.plat.children[0].material, pavMat: world.plat.children[4].material };
})());
const FONT = "'Cormorant SC','Cormorant Garamond',Georgia,serif";
function fitText(ctx, txt, maxW, size, weight = 600, style = '') { let s = size; do { ctx.font = `${style} ${weight} ${s}px ${FONT}`; if (ctx.measureText(txt).width <= maxW) break; s -= 2; } while (s > 10); return s; }
function metalGrad(ctx, y0, y1, c, d) { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c); g.addColorStop(.55, c); g.addColorStop(1, d); return g; }
const mkTex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const stone = (rx, ry, tint) => { const m = O.stepMat.clone(); ['map', 'normalMap', 'roughnessMap'].forEach(k => { if (m[k]) { m[k] = m[k].clone(); m[k].wrapS = m[k].wrapT = THREE.RepeatWrapping; m[k].repeat.set(rx, ry); m[k].needsUpdate = true; } }); m.color = new THREE.Color(tint || 0x3a2e25); return m; };
const paved = (rx, ry) => { const m = O.pavMat.clone(); ['map', 'normalMap', 'roughnessMap'].forEach(k => { if (m[k]) { m[k] = m[k].clone(); m[k].wrapS = m[k].wrapT = THREE.RepeatWrapping; m[k].repeat.set(rx, ry); m[k].needsUpdate = true; } }); return m; };
const texMat = (t, em = .32) => new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: em, roughness: .55, metalness: .35 });
const cyl = (r0, r1, h, seg, open, mat, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg, 1, open), mat); m.position.y = y; m.receiveShadow = m.castShadow = true; return m; };
const flat = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; return m; };

const BS = { lion: -Math.PI / 2, bear: 0, leopard: 0, fourth: 0 }; // native heading (forward = (sin psi, cos psi))
function beastReset() {
  for (const id in I) { const it = I[id]; it.model.rotation.y = 0; it.holder.scale.setScalar(1); it.holder.visible = true; it.plinths.forEach(q => (q.visible = true)); it.model.position.y = 1.6;
    it.plinths[0].scale.set(it.len * .78, 1.6, it.len * .5); it.plinths[0].position.y = .8; it.plinths[1].scale.set(it.len * .86, .5, it.len * .58); it.plinths[1].position.y = .25;
    if (!it.__bright) { it.__bright = 1; it.mats.forEach(m => m.userData.c0.setScalar(2.4)); } }
}
function beastAt(id, theta, r, y, face, scale = 1.3) {
  const it = I[id], t = theta * Math.PI / 180; it.holder.position.set(Math.sin(t) * r, y, CZ + Math.cos(t) * r); it.holder.scale.setScalar(scale);
  const psi = face === 'in' ? t + Math.PI : face === 'tan' ? t + Math.PI / 2 : face; it.holder.rotation.y = psi - BS[id];
}
function brazierRing(r, y, startDeg = 45) { const n = O.bowls.length;
  O.bowls.forEach((b, i) => { const a = (startDeg + i * 360 / n) * Math.PI / 180; b.position.set(Math.sin(a) * r, y, CZ + Math.cos(a) * r); });
  O.fires.forEach((f, i) => { const a = (startDeg + i * 360 / n) * Math.PI / 180; f.position.set(Math.sin(a) * r, y + 6.2, CZ + Math.cos(a) * r); });
  O.lights.forEach((L, i) => { const a = (startDeg + i * 360 / n) * Math.PI / 180; L.position.set(Math.sin(a) * r, y + 9.8, CZ + Math.cos(a) * r); }); }
// ---------- the site's own time scale (data/prophecy.json "scale"): year -> position 0..1; the drum covers ARC degrees, the rest is the gap before 605 BC
const SC = [[-625, 0], [-605, .02], [-539, .085], [-457, .145], [-331, .215], [-168, .28], [27, .36], [31, .397], [34, .432], [70, .468], [476, .54], [508, .56], [538, .58], [1798, .78], [1844, .85], [2050, .935], [2200, 1]];
const ARC = 330;
const fOf = y => { if (y <= SC[0][0]) return 0; for (let i = 1; i < SC.length; i++) if (y <= SC[i][0]) { const [a, fa] = SC[i - 1], [b, fb] = SC[i]; return fa + (y - a) / (b - a) * (fb - fa); } return 1; };
const phiOf = y => fOf(y) * ARC;
const GOLD = ['#d9a73a', '#7b5a12'], SILV = ['#b4b8bf', '#5a5e67'], BRON = ['#b2723a', '#623812'], IRON = ['#7a8088', '#383d44'], CLAY = ['#a58468', '#4e3a2a'], STONE = ['#d8d2c0', '#8a826c'];
const KING = [
  { id: 'babylon', y0: -605, y1: -539, name: 'BABYLON', yrs: '605 – 539 BC', part: 'head of gold', c: GOLD, beast: 'lion', short: 'Babylon' },
  { id: 'persia', y0: -539, y1: -331, name: 'MEDO-PERSIA', yrs: '539 – 331 BC', part: 'chest & arms of silver', c: SILV, beast: 'bear', short: 'Medo-Persia' },
  { id: 'greece', y0: -331, y1: -168, name: 'GREECE', yrs: '331 – 168 BC', part: 'belly & thighs of bronze', c: BRON, beast: 'leopard', short: 'Greece' },
  { id: 'rome', y0: -168, y1: 476, name: 'ROME', yrs: '168 BC – AD 476', part: 'legs of iron', c: IRON, beast: 'fourth', short: 'Rome' },
  { id: 'divided', y0: 476, y1: 2050, name: 'DIVIDED KINGDOMS', yrs: 'AD 476 – today', part: 'feet of iron & clay', c: CLAY, beast: 'fourth', short: 'Divided kingdoms' },
  { id: 'stone', y0: 2050, y1: 2200, name: 'THE STONE', yrs: 'Daniel 2:34–35, 44', part: '', c: STONE, beast: null, short: 'The stone', fade: true },
];
const kingAt = y => KING.find(k => y >= k.y0 && y < k.y1) || KING[5];
const yrTxt = y => y < 0 ? Math.abs(y) + ' BC' : 'AD ' + y;
// ================= v3 LOOK: aged bronze, muted tones, real relief =================
import GLYPHS from './glyphs-cinzel.json' with { type: 'json' };
let SEED = 7; const rnd = () => (SEED = (SEED * 16807) % 2147483647) / 2147483647; const rr = (a, b) => a + (b - a) * rnd();
// muted metal tints (albedo of a metal = its specular colour); eras differ by tone/patina, not hue
const T = { base: '#4a3826', dark: '#2a2017', gold: '#a08245', silver: '#857f72', bronze: '#7c6248', iron: '#5e5a52', clay: '#6e5a48', stone: '#9a937f',
  brass: '#9c8248', copper: '#7a5a44', verd: '#6f7258', verd2: '#7c6e58', pew: '#7a7466' };
const ERA_T = { babylon: T.gold, persia: T.silver, greece: T.bronze, rome: T.iron, divided: T.clay, stone: T.stone };
const L_H = 22, S_H = 4.4, GAP = .7, R_L = 48, R_S = 46;
const PXW = 8192;
function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function noiseLayer(ctx, W, H, cell, alpha, op = 'source-over', tint) {
  const w = Math.max(2, Math.ceil(W / cell)), h = Math.max(2, Math.ceil(H / cell)); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const im = g.createImageData(w, h);
  for (let i = 0; i < w * h; i++) { const v = rnd() * 255; im.data[i * 4] = tint ? tint[0] * v / 255 : v; im.data[i * 4 + 1] = tint ? tint[1] * v / 255 : v; im.data[i * 4 + 2] = tint ? tint[2] * v / 255 : v; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = op; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(c, 0, 0, W, H); ctx.restore();
}
function crackPath(ctx, x, y, len, ang, w) { ctx.beginPath(); ctx.moveTo(x, y); let a = ang; for (let i = 0; i < len; i += 6) { a += rr(-.5, .5); x += Math.cos(a) * 6; y += Math.sin(a) * 6; ctx.lineTo(x, y); if (rnd() < .025) { const s = ctx.lineWidth; ctx.stroke(); ctx.lineWidth = s * .6; crackPath(ctx, x, y, len * .4, a + rr(-1.2, 1.2), w * .6); ctx.lineWidth = s; ctx.beginPath(); ctx.moveTo(x, y); } } ctx.stroke(); }
function star(ctx, x, y, r, n = 8) { ctx.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r * .42 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); ctx.fill(); }
function crescent(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(x, y - r * .38, r * .82, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
// Build maps for one ring. spec.paint(hc, ac, u) draws height (gray, 128 = surface) and albedo; u = helpers.
function ringMaps(R, h, spec) {
  const W = PXW, H = Math.round(W * h / (2 * Math.PI * R)), ppu = H / h; const px = y => phiOf(y) / 360 * W;
  const hc = document.createElement('canvas'), ac = document.createElement('canvas'); hc.width = ac.width = W; hc.height = ac.height = H; const hx = hc.getContext('2d'), ax = ac.getContext('2d');
  hx.fillStyle = 'rgb(128,128,128)'; hx.fillRect(0, 0, W, H); ax.fillStyle = spec.base || T.base; ax.fillRect(0, 0, W, H);
  // casting pits + hammer marks
  noiseLayer(hx, W, H, 3, .10); noiseLayer(hx, W, H, 14, .12);
  const u = { W, H, ppu, px, hx, ax };
  spec.paint(u);
  // edge lips: raised rounded bands at top/bottom
  const lip = Math.max(3, Math.round(ppu * (spec.lip ?? .5)));
  for (const y0 of [0, H - lip]) { const g = hx.createLinearGradient(0, y0, 0, y0 + lip); g.addColorStop(0, 'rgb(150,150,150)'); g.addColorStop(.5, 'rgb(178,178,178)'); g.addColorStop(1, 'rgb(150,150,150)'); hx.fillStyle = g; hx.fillRect(0, y0, W, lip); }
  hx.fillStyle = 'rgb(96,96,96)'; hx.fillRect(0, lip, W, 2); hx.fillRect(0, H - lip - 2, W, 2);
  // scratches
  hx.lineWidth = 1; ax.lineWidth = 1;
  for (let i = 0; i < W * H / 9000; i++) { const x = rnd() * W, y = rnd() * H, a = rr(-.5, .5) + (rnd() < .5 ? 0 : Math.PI / 2 * rr(.6, 1)), l = rr(8, 60); hx.strokeStyle = 'rgba(100,100,100,.55)'; ax.strokeStyle = 'rgba(210,180,130,.22)'; for (const c of [hx, ax]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } }
  // cracks (from chips and random)
  (spec.cracks || []).forEach(([x, y, len, ang]) => { hx.strokeStyle = 'rgb(48,48,48)'; hx.lineWidth = 1.8; crackPath(hx, x, y, len, ang, 1.8); });
  // grime in albedo
  noiseLayer(ax, W, H, 60, .28, 'multiply'); noiseLayer(ax, W, H, 7, .22, 'multiply'); noiseLayer(ax, W, H, 160, .12, 'overlay', [150, 160, 120]);
  // pixel pass: height -> normal; albedo darkened in recesses, polished on raised; roughness
  const hd = hx.getImageData(0, 0, W, H).data, ai = ax.getImageData(0, 0, W, H), ad = ai.data;
  const nc = document.createElement('canvas'), rc = document.createElement('canvas'); nc.width = rc.width = W; nc.height = rc.height = H; const ni = nc.getContext('2d').createImageData(W, H), ri = rc.getContext('2d').createImageData(W, H), nd = ni.data, rd = ri.data;
  const k = spec.normal ?? 3.2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, hv = hd[i], xl = hd[(y * W + (x ? x - 1 : W - 1)) * 4], xr = hd[(y * W + (x < W - 1 ? x + 1 : 0)) * 4], yu = hd[((y ? y - 1 : 0) * W + x) * 4], yd = hd[((y < H - 1 ? y + 1 : y) * W + x) * 4];
    let dx = (xl - xr) / 255 * k, dy = (yd - yu) / 255 * k, l = Math.hypot(dx, dy, 1); nd[i] = (dx / l * .5 + .5) * 255; nd[i + 1] = (dy / l * .5 + .5) * 255; nd[i + 2] = (1 / l * .5 + .5) * 255; nd[i + 3] = 255;
    const e = (hv - 128) / 128; const m = e < 0 ? 1 + e * 1.5 : 1 + e * .55; ad[i] = Math.min(255, ad[i] * m); ad[i + 1] = Math.min(255, ad[i + 1] * m); ad[i + 2] = Math.min(255, ad[i + 2] * m);
    const r = Math.max(.18, Math.min(.95, .52 - e * .55 + (ad[i + 1] < 40 ? .15 : 0))) * 255; rd[i] = rd[i + 1] = rd[i + 2] = r; rd[i + 3] = 255;
  }
  ax.putImageData(ai, 0, 0); nc.getContext('2d').putImageData(ni, 0, 0); rc.getContext('2d').putImageData(ri, 0, 0);
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { map: tex(ac, true), normalMap: tex(nc), roughnessMap: tex(rc), H, ppu };
}
const FS = "'Cormorant SC','Cormorant Garamond',Georgia,serif";
// engraved inlaid text: recessed in height, pale worn gold in albedo
function engrave(u, txt, x, y, size, { align = 'left', weight = 700, col = '#c9a865', depth = 58, maxW } = {}) {
  for (const [c, fill] of [[u.hx, `rgb(${depth},${depth},${depth})`], [u.ax, col]]) { c.save(); c.font = `${weight} ${size}px ${FS}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = fill; if (maxW) { let s = size; while (c.measureText(txt).width > maxW && s > 10) { s -= 2; c.font = `${weight} ${s}px ${FS}`; } } c.fillText(txt, x, y); c.restore(); }
}
function divider(u, x, full = true) { const { hx, ax, H } = u; hx.fillStyle = 'rgb(50,50,50)'; hx.fillRect(x - 3, 0, 6, H); hx.fillStyle = 'rgb(170,170,170)'; hx.fillRect(x - 7, 0, 3, H); hx.fillRect(x + 4, 0, 3, H); ax.fillStyle = 'rgba(15,10,6,.8)'; ax.fillRect(x - 3, 0, 6, H); }
function raisedBand(u, x0, x1, y0, y1, col, lvl = 162) { const { hx, ax } = u; hx.fillStyle = `rgb(${lvl},${lvl},${lvl})`; hx.fillRect(x0, y0, x1 - x0, y1 - y0); hx.fillStyle = 'rgb(70,70,70)'; hx.fillRect(x0, y0, x1 - x0, 2); hx.fillRect(x0, y1 - 2, x1 - x0, 2); hx.fillRect(x0, y0, 2, y1 - y0); hx.fillRect(x1 - 2, y0, 2, y1 - y0); ax.fillStyle = col; ax.fillRect(x0, y0, x1 - x0, y1 - y0); }
// low-relief motif row: dots, circles, stars, crescents, faint compass arcs
function motifs(u, x0, x1, y, s, kind) {
  const { hx } = u; hx.save(); hx.fillStyle = 'rgb(168,168,168)'; hx.strokeStyle = 'rgb(165,165,165)'; hx.lineWidth = Math.max(1.5, s * .12);
  if (kind === 'dots') for (let x = x0 + s; x < x1 - s; x += s * 1.1) { hx.beginPath(); hx.arc(x, y, s * .22, 0, 7); hx.fill(); }
  else { let i = 0; for (let x = x0 + s * 2; x < x1 - s * 2; x += s * 3.2, i++) { const m = i % 4; if (m === 0) star(hx, x, y, s * .9); else if (m === 1) { hx.beginPath(); hx.arc(x, y, s * .55, 0, 7); hx.stroke(); hx.beginPath(); hx.arc(x, y, s * .15, 0, 7); hx.fill(); } else if (m === 2) crescent(hx, x, y + s * .15, s * .6); else { hx.beginPath(); hx.arc(x, y, s * .2, 0, 7); hx.fill(); } } }
  hx.restore();
}
function compassArcs(u, x0, x1) { const { hx, H } = u; hx.save(); hx.strokeStyle = 'rgba(150,150,150,.55)'; hx.lineWidth = 2; for (let x = x0 + 300; x < x1 - 200; x += rr(500, 900)) { const r = rr(H * .6, H * 1.3); hx.beginPath(); hx.arc(x, H * rr(.3, 1.4), r, Math.PI * 1.1, Math.PI * 1.9); hx.stroke(); } hx.restore(); }

// ---- ring content
const MARKS = [[-605, '605 BC'], [-539, '539'], [-457, '457'], [-331, '331'], [-168, '168'], [31, 'AD 31'], [476, '476'], [538, '538'], [1798, '1798'], [1844, '1844'], [2026, 'TODAY']];
function paintMain(chips) {
  return u => {
    const { W, H, ppu, px, hx, ax } = u; const yOf = yl => (L_H - yl) * ppu; // ring-local y (0 bottom) -> canvas y
    compassArcs(u, 0, W);
    KING.forEach((k, i) => {
      const X0 = px(k.y0), X1 = px(k.y1); ax.save();
      if (k.fade) { const g = ax.createLinearGradient(X0, 0, X1, 0); g.addColorStop(0, ERA_T[k.id]); g.addColorStop(.45, ERA_T[k.id]); g.addColorStop(1, T.dark); ax.fillStyle = g; } else ax.fillStyle = ERA_T[k.id];
      ax.globalAlpha = .9; ax.fillRect(X0, 0, X1 - X0, H); ax.restore();
      if (k.id === 'divided') { noiseLayer(ax, W, H, 30, 0); ax.save(); ax.globalAlpha = .45; for (let j = 0; j < 160; j++) { ax.fillStyle = rnd() < .5 ? '#3f3a34' : '#7a6048'; ax.beginPath(); ax.ellipse(rr(X0, X1), rr(0, H), rr(20, 90), rr(10, 40), rr(0, 3), 0, 7); ax.fill(); } ax.restore(); }
      if (i) divider(u, X0);
      const cx = (X0 + X1) / 2, w = X1 - X0;
      engrave(u, k.yrs + (k.part ? '  ·  ' + k.part.toUpperCase() : ''), cx, yOf(5.0), ppu * 1.9, { align: 'center', maxW: w * .9, weight: 700, col: '#d8b872' });
      motifs(u, X0, X1, yOf(6.9), ppu * .55, 'dots'); motifs(u, X0, X1, yOf(18.6), ppu * 1.0, 'glyphs');
      if (k.fade) engrave(u, 'day and hour unknown · Matt 24:36', cx, yOf(3.2), ppu * 1.0, { align: 'center', maxW: w * .9, weight: 500 });
    });
    // year ticks on the lower lip band
    MARKS.forEach(([y, t]) => { const X = px(y); hx.fillStyle = 'rgb(55,55,55)'; hx.fillRect(X - 2, yOf(2.4), 4, ppu * 1.9); ax.fillStyle = '#1a120b'; ax.fillRect(X - 2, yOf(2.4), 4, ppu * 1.9); engrave(u, t, X + 8, yOf(1.5), ppu * 1.25, { weight: 700, col: '#d8b872' }); });
    for (let y = -600; y <= 2100; y += 50) { const X = px(y); hx.fillStyle = 'rgb(80,80,80)'; hx.fillRect(X - 1, yOf(1.1), 2, ppu * .6); }
    // gap: ring title
    const g0 = ARC / 360 * W, g1 = W; ax.fillStyle = T.dark; ax.fillRect(g0, 0, g1 - g0, H); divider(u, g0);
    engrave(u, 'DANIEL 2', (g0 + g1) / 2, yOf(12), ppu * 4, { align: 'center', maxW: (g1 - g0) * .85 }); engrave(u, 'the great image', (g0 + g1) / 2, yOf(7.5), ppu * 1.6, { align: 'center', weight: 500 });
  };
}
const SPANS = { // S rings: [y0, y1, label, tone, half]
  w70: { title: '70 WEEKS', cells: [[-457, 27, '70 WEEKS · Dan 9:24–27 · 457 BC → AD 34', T.gold], [27, 34, '1 wk', T.copper]] },
  d2300: { title: '2,300 DAYS', cells: [[-457, 1844, '2,300 DAYS · Dan 8:14 · 457 BC → AD 1844', T.brass]] },
  y1260: { title: '1,260 YEARS', cells: [[538, 1798, '1,260 YEARS · Dan 7:25 · AD 538 → 1798', T.verd]] },
  y1290: { title: '1,290 / 1,335', cells: [[508, 1798, '1,290 · Dan 12:11 · 508 → 1798', T.verd2, 0], [508, 1844, '1,335 · Dan 12:12 · 508 → 1844', T.pew, 1]] },
  d7: { title: 'DANIEL 7', cells: [[-605, -539, 'Lion', T.gold], [-539, -331, 'Bear', T.silver], [-331, -168, 'Leopard', T.bronze], [-168, 476, 'Fourth beast', T.iron], [476, 538, '10 horns', T.clay], [538, 1798, 'Little horn · 1,260 yrs', T.verd], [1844, 2050, 'Judgment sits', T.brass], [2050, 2200, 'Son of man', T.stone]] },
  d8: { title: 'DANIEL 8', cells: [[-539, -331, 'Ram', T.silver], [-331, -168, 'Goat · four horns', T.bronze], [-168, 1798, 'Little horn “exceeding great”', T.iron], [1798, 2050, 'Sanctuary cleansed · 8:14', T.brass], [2050, 2200, 'Broken without hand', T.stone]] },
  d11: { title: 'DANIEL 11–12', cells: [[-539, -331, 'Persian kings', T.silver], [-331, -168, 'Alexander', T.bronze], [-168, 476, 'Rome · prince of the covenant', T.iron], [476, 1798, 'Abomination · persecution', T.clay], [1798, 2050, 'Time of the end · 12:4', T.brass], [2050, 2200, 'Michael stands up', T.stone]] },
};
function paintS(id) {
  const sp = SPANS[id];
  return u => {
    const { W, H, ppu, px, hx, ax } = u; const lip = ppu * .5, top = lip + 3, bot = H - lip - 3;
    ax.fillStyle = T.dark; ax.fillRect(0, 0, W, H); noiseLayer(hx, W, H, 6, .12);
    for (let y = -600; y <= 2200; y += 100) { const X = px(y); hx.fillStyle = 'rgb(90,90,90)'; hx.fillRect(X - 1, bot - ppu * .7, 2, ppu * .7); }
    const cells = sp.cells;
    cells.forEach(([y0, y1, txt, tone, half]) => {
      const X0 = px(y0) + 3, X1 = px(y1) - 3; let a = top, b = bot; if (half !== undefined) { const m = (top + bot) / 2; if (half === 0) b = m - 2; else a = m + 2; }
      raisedBand(u, X0, X1, a, b, tone, half !== undefined ? 150 : 158);
      const single = cells.length <= 2 && cells[0][1] - cells[0][0] > 300;
      const sz = (b - a) * .62;
      if (single || half !== undefined) engrave(u, txt.toUpperCase(), X0 + ppu * 1.2, (a + b) / 2 + 1, sz, { maxW: X1 - X0 - ppu * 2, col: '#d9bf86', depth: 92 });
      else engrave(u, txt.toUpperCase(), (X0 + X1) / 2, (a + b) / 2 + 1, sz, { align: 'center', maxW: X1 - X0 - ppu * 1.2, col: '#d9bf86', depth: 92 });
    });
    const g0 = ARC / 360 * W; divider(u, g0); engrave(u, sp.title, (g0 + W) / 2, H / 2 + 1, (bot - top) * .7, { align: 'center', col: '#b89656', maxW: (W - g0) * .85 });
  };
}
// ---- geometry: ring side with chipped edges + caps; chips are notches in the rim
function ringGeo(R, h, chips) {
  const N = 720, side = new THREE.CylinderGeometry(R, R, h, N, 1, true), p = side.attributes.position;
  const notch = (ang, edge) => { let d = 0; chips.forEach(c => { if (c.edge !== edge) return; let da = Math.abs(((ang - c.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI); const t = 1 - da / c.w; if (t > 0) d = Math.max(d, c.d * Math.min(1, t * 2.2) * (0.75 + .25 * Math.sin(ang * 900))); }); return d; };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), top = y > 0, d = notch(a, top ? 1 : 0); if (d > 0) { const s = (R - d * .55) / R; p.setXYZ(i, x * s, y - (top ? 1 : -1) * d, z * s); } }
  side.computeVertexNormals();
  const cap = (top) => { const g = new THREE.RingGeometry(R - 1.6, R, N, 1); g.rotateX(top ? -Math.PI / 2 : Math.PI / 2); g.rotateY(top ? 0 : 0); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), r = Math.hypot(x, z), a = Math.atan2(x, z); if (r > R - .01) { const d = notch(a, top ? 1 : 0); if (d > 0) { const s = (R - d * .55) / R; q.setXYZ(i, x * s, (top ? 1 : -1) * (h / 2 - d), z * s); continue; } } q.setY(i, (top ? 1 : -1) * h / 2); } g.computeVertexNormals(); return g; };
  return { side, top: cap(true), bot: cap(false) };
}
function makeChips(n, R, h, maxD) { const out = []; for (let i = 0; i < n; i++) out.push({ a: rr(-Math.PI, Math.PI), w: rr(.015, .04), d: rr(.35, maxD), edge: rnd() < .6 ? 1 : 0 }); return out; }
// ---- raised titles: Cinzel outlines -> Shape -> Extrude, bent onto the drum
function textShapes(txt, size, track = .08) {
  const shapes = []; let x = 0;
  for (const ch of txt) { const g = GLYPHS[ch] || GLYPHS[' ']; if (!g) { x += .3; continue; }
    const cs = g.c.map(c => c.map(([a, b]) => new THREE.Vector2((a + x) * size, b * size)));
    const outers = cs.filter(c => THREE.ShapeUtils.isClockWise(c)), holes = cs.filter(c => !THREE.ShapeUtils.isClockWise(c));
    const inside = (pt, poly) => { let o = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > pt.y) !== (b.y > pt.y) && pt.x < (b.x - a.x) * (pt.y - a.y) / (b.y - a.y) + a.x) o = !o; } return o; };
    const sh = outers.map(o => { const s = new THREE.Shape(o.slice().reverse()); return s; });
    holes.forEach(hh => { const k = outers.findIndex(o => inside(hh[0], o)); if (k >= 0) sh[k].holes.push(new THREE.Path(hh.slice().reverse())); });
    shapes.push(...sh); x += g.adv + track; }
  return { shapes, width: (x - track) * size };
}
function crescentShape(r) { const pts = [], a = 50 * Math.PI / 180, d = .45, rho = Math.hypot(Math.cos(a) - d, Math.sin(a)), b = Math.atan2(Math.sin(a), Math.cos(a) - d);
  for (let t = a; t <= Math.PI * 2 - a + 1e-6; t += (Math.PI * 2 - 2 * a) / 40) pts.push(new THREE.Vector2(Math.cos(t) * r, Math.sin(t) * r));
  for (let t = -b; t >= -(Math.PI * 2 - b) - 1e-6; t -= (Math.PI * 2 - 2 * b) / 40) pts.push(new THREE.Vector2((d + rho * Math.cos(t)) * r, rho * Math.sin(t) * r));
  const s = new THREE.Shape(pts); return s; }
function starShape(r, n = 8) { const pts = []; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, q = i % 2 ? r * .45 : r; pts.push(new THREE.Vector2(Math.sin(a) * q, Math.cos(a) * q)); } return new THREE.Shape(pts); }
function bend(geo, R, a0) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = a0 + x / R, r = R + z; p.setXYZ(i, r * Math.sin(a), y, r * Math.cos(a)); } geo.computeVertexNormals(); return geo; }
let grimeTex = null;
function relMat(tone) {
  if (!grimeTex) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256); noiseLayer(x, 256, 256, 8, .5, 'multiply'); noiseLayer(x, 256, 256, 2, .25, 'multiply'); grimeTex = new THREE.CanvasTexture(c); grimeTex.wrapS = grimeTex.wrapT = THREE.RepeatWrapping; grimeTex.repeat.set(.25, .25); grimeTex.colorSpace = THREE.SRGBColorSpace; }
  const c = new THREE.Color(tone).multiplyScalar(1.25); return new THREE.MeshStandardMaterial({ color: c, map: grimeTex, metalness: .85, roughness: .38 });
}
function raised(shapes, depth, R, a0, y, mat, off = 0) {
  const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelThickness: depth * .22, bevelSize: Math.min(.12, depth * .12), bevelSegments: 2, curveSegments: 4 });
  g.translate(-off, y, 0); bend(g, R, a0); const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
}
// ---------- the amber cracked pyramid marker (from prophecy-spiral.js, p8)
function makeMarker() {
  function crackTex() {
    const N = 256, c = document.createElement('canvas'), h = document.createElement('canvas'); c.width = c.height = h.width = h.height = N; const g = c.getContext('2d'), hg = h.getContext('2d');
    let sd = 11; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const pts = Array.from({ length: 11 }, () => [rn() * N, rn() * N, .8 + rn() * .35]), fine = Array.from({ length: 70 }, () => [rn() * N, rn() * N]);
    const im = g.createImageData(N, N), hm = hg.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let d1 = 1e9, d2 = 1e9, id = 0; for (let i = 0; i < pts.length; i++) for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { const dx = pts[i][0] + ox - x, dy = pts[i][1] + oy - y, d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; id = i; } else if (d < d2) d2 = d; }
      let f1 = 1e9, f2 = 1e9; for (const p of fine) for (const ox of [-N, 0, N]) { const d = Math.hypot(p[0] + ox - x, p[1] - y); if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
      const crack = 1 - Math.min(1, Math.max(0, ((d2 - d1) - 1.2) / 3.2)), hair = 1 - Math.min(1, Math.max(0, ((f2 - f1) - .6) / 2.4));
      const k = .78 + .22 * pts[id][2] * (((id * 37) % 7) / 7 + .5) * .7, n = rn() * .06;
      let r = 236 * k, gg = 148 * k, b = 46 * k; const edge = Math.max(crack, hair * .3); r *= 1 - .82 * edge; gg *= 1 - .88 * edge; b *= 1 - .9 * edge; const i4 = (y * N + x) * 4;
      im.data[i4] = Math.min(255, r * (1 + n)); im.data[i4 + 1] = Math.min(255, gg * (1 + n)); im.data[i4 + 2] = Math.min(255, b * (1 + n)); im.data[i4 + 3] = 255;
      const hv = 255 * (.62 + .3 * (pts[id][2] - .8) / .35 - .55 * edge + n * .5); hm.data[i4] = hm.data[i4 + 1] = hm.data[i4 + 2] = hv; hm.data[i4 + 3] = 255;
    }
    g.putImageData(im, 0, 0); hg.putImageData(hm, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    const b = new THREE.CanvasTexture(h); b.wrapS = b.wrapT = THREE.RepeatWrapping; return [t, b];
  }
  const [stoneMap, stoneBump] = crackTex();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: stoneMap, emissive: 0xffffff, emissiveMap: stoneMap, emissiveIntensity: .55, bumpMap: stoneBump, bumpScale: 2.2, metalness: .08, roughness: .62, side: THREE.DoubleSide });
  const V = { A: [0, 6.4, 0], L: [-6.4, -3.8, -1.4], R: [6.4, -3.8, -1.4], F: [0, -1.4, 3.6] };
  const faces = [['A', 'L', 'F'], ['A', 'F', 'R'], ['L', 'R', 'F'], ['A', 'R', 'L']].map(f => f.map(k => new THREE.Vector3(...V[k])));
  const pos = [], nor = [], uv = [];
  const tri = (a, b, c, n, ca, ex, ey, off) => { for (const p of [a, b, c]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); const r = p.clone().sub(ca); uv.push(off[0] + r.dot(ex) / 9, off[1] + r.dot(ey) / 9); } };
  faces.forEach((f, fi) => {
    const [a, b, c] = f, n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), cen = a.clone().add(b).add(c).divideScalar(3), ex = b.clone().sub(a).normalize(), ey = n.clone().cross(ex).normalize(), off = [fi * .31, fi * .53];
    const inn = f.map(p => cen.clone().add(p.clone().sub(cen).multiplyScalar(.84)).addScaledVector(n, .35));
    tri(inn[0], inn[1], inn[2], n, cen, ex, ey, off);
    for (let k = 0; k < 3; k++) { const p0 = f[k], p1 = f[(k + 1) % 3], i0 = inn[k], i1 = inn[(k + 1) % 3], mid = p0.clone().add(p1).multiplyScalar(.5), bn = n.clone().add(mid.sub(cen).normalize().multiplyScalar(.9)).normalize();
      tri(p0, p1, i1, bn, cen, ex, ey, off); tri(p0, i1, i0, bn, cen, ex, ey, off); }
  });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const g = new THREE.Group(), mesh = new THREE.Mesh(geo, mat); g.add(mesh); return g;
}
function labelTexture(yr, king, note) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 300; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = 'rgba(0,0,0,.95)'; x.shadowBlur = 14; x.fillStyle = '#f2d48a'; fitText(x, yr, 980, 150, 700); x.fillText(yr, 512, 92);
  x.fillStyle = '#e7d3a6'; fitText(x, king, 980, 54, 600); x.fillText(king, 512, 195); if (note) { x.fillStyle = '#b9a67c'; fitText(x, note, 980, 38, 500, 'italic'); x.fillText(note, 512, 250); }
  return mkTex(c);
}

// ---------- build the stack (v3)
const BELOW = ['y1290', 'y1260', 'd2300', 'w70'], ABOVE = ['d7', 'd8', 'd11'];
let built = null;
function ringMat(maps, extra = {}) { return new THREE.MeshStandardMaterial({ map: maps.map, normalMap: maps.normalMap, normalScale: new THREE.Vector2(1, 1), roughnessMap: maps.roughnessMap, roughness: 1, metalness: .78, ...extra }); }
function build() {
  SEED = 7;
  const root = new THREE.Group(); root.position.z = CZ; add(root);
  const dai = dais([96, 93, 90]); dai.position.z = CZ; add(dai);
  const stack = new THREE.Group(); root.add(stack); const spin = new THREE.Group(); stack.add(spin);
  const gapMat = new THREE.MeshStandardMaterial({ color: 0x0b0806, roughness: .9, metalness: .2 });
  let y = 0;
  const gap = r => { const m = cyl(r - 2.2, r - 2.2, GAP, 160, false, gapMat, y + GAP / 2); spin.add(m); y += GAP; };
  const ring = (R, h, paint, nChips, maxD) => {
    const chips = makeChips(nChips, R, h, maxD); const W = PXW, Hh = Math.round(W * h / (2 * Math.PI * R));
    const cracks = chips.map(c => { const u = ((c.a / (2 * Math.PI)) % 1 + 1) % 1; return [u * W, c.edge ? 2 : Hh - 2, rr(Hh * .25, Hh * .8), c.edge ? Math.PI / 2 + rr(-.6, .6) : -Math.PI / 2 + rr(-.6, .6)]; });
    for (let i = 0; i < Math.ceil(nChips / 3); i++) cracks.push([rnd() * W, rr(0, Hh), rr(Hh * .2, Hh * .5), rr(0, 6.3)]);
    const maps = ringMaps(R, h, { paint, cracks, lip: h > 10 ? .55 : .35, normal: h > 10 ? 3.4 : 2.6 });
    const mat = ringMat(maps), capMat = new THREE.MeshStandardMaterial({ color: 0x3a2b1d, roughness: .55, metalness: .8, map: grimeTex || null });
    const g = ringGeo(R, h, chips); const side = new THREE.Mesh(g.side, mat), top = new THREE.Mesh(g.top, capMat), bot = new THREE.Mesh(g.bot, capMat);
    [side, top, bot].forEach(m => { m.position.y = y + h / 2; m.castShadow = m.receiveShadow = true; spin.add(m); });
    const y0 = y; y += h; return y0;
  };
  relMat(T.gold); // init grime tex
  BELOW.forEach(id => { ring(R_S, S_H, paintS(id), 2, .9); gap(R_S); });
  const yL = ring(R_L, L_H, paintMain(), 9, 2.0); gap(R_S);
  ABOVE.forEach(id => { ring(R_S, S_H, paintS(id), 2, .9); gap(R_S); });
  // raised era titles + flanking emblems on the main ring
  KING.forEach(k => {
    const a0 = phiOf(k.y0) * Math.PI / 180, a1 = phiOf(k.y1) * Math.PI / 180, arcLen = (a1 - a0) * R_L, ac = (a0 + a1) / 2;
    const probe = textShapes(k.name, 1); const flank = arcLen > 30; let size = Math.min(6.2, (arcLen * (flank ? .78 : .9)) / (probe.width + (flank ? 3.2 : 0))); if (k.fade) size = Math.min(size, 3.6);
    const t = textShapes(k.name, size), mat = relMat(ERA_T[k.id]), yc = yL + 11.4 - size * .36;
    spin.add(raised(t.shapes, Math.max(.55, size * .16), R_L, ac, yc, mat, t.width / 2));
    const er = size * .52, dx = t.width / 2 + er * 1.9, sh = k.id === 'babylon' ? s => crescentShape(er) : s => starShape(er * .9);
    if (flank) for (const sgn of [-1, 1]) { const shp = sh(); const g = new THREE.ExtrudeGeometry(shp, { depth: Math.max(.45, size * .12), bevelEnabled: true, bevelThickness: .12, bevelSize: .08, bevelSegments: 2, curveSegments: 6 });
      if (k.id === 'babylon') g.rotateZ(sgn > 0 ? 0 : Math.PI); g.translate(sgn * dx, yc + size * .36, 0); bend(g, R_L, ac); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; spin.add(m); }
  });
  const H = y;
  const fixed = new THREE.Group(); stack.add(fixed);
  const capS = stone(9, .3, 0x3a2e24);
  fixed.add(cyl(R_S + .6, R_S + .6, 1.6, 192, false, capS, H + .8), flat(new THREE.CircleGeometry(R_S + .6, 128), paved(2, 2), H + 1.62));
  // marker: 3x smaller than v2
  const mk = makeMarker(); mk.scale.setScalar(.5); mk.position.set(0, TOP + 1.9, CZ + 62); add(mk);
  const hair = new THREE.Mesh(new THREE.PlaneGeometry(.22, H + 1), new THREE.MeshBasicMaterial({ color: 0xffd88a, transparent: true, opacity: .32, toneMapped: false, depthWrite: false })); hair.position.set(0, TOP + H / 2, CZ + R_L + 2.2); add(hair);
  const lblMat = new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }); const lbl = new THREE.Sprite(lblMat); lbl.renderOrder = 30; lbl.scale.set(24, 7, 1); lbl.position.set(15.5, TOP + 3.4, CZ + 66); add(lbl);
  const glow = new THREE.PointLight(0xffb050, 120, 22, 1.8); glow.position.set(0, TOP + 4, CZ + 64); add(glow);
  // warm top-front key with shadows (shows the relief), warm rim from above-behind
  const key = new THREE.SpotLight(0xffd2a0, 16, 0, THREE.MathUtils.degToRad(17), .55, 0); key.position.set(-70, 175, 185); key.target.position.set(0, 24, CZ); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .04; key.shadow.camera.near = 50; key.shadow.camera.far = 600; add(key); add(key.target);
  const rimL = new THREE.DirectionalLight(0xffa860, 1.3); rimL.position.set(40, 160, -120); add(rimL);
  return { root, spin, H, mk, hair, lbl, lblMat, glow, dai, key };
}
function dais(rs, h = .8) { const g = new THREE.Group(); rs.forEach((r, i) => g.add(cyl(r, r, h, 160, false, i === rs.length - 1 ? paved(r / 48, r / 48) : stone(r / 18, 1), h * (i + .5)))); return g; }
const BEASTS = { lion: -72, bear: -44, leopard: 44, fourth: 72 };
function beastLight(id, lit) { for (const k in I) I[k].mats.forEach(m => m.userData.c0.setScalar(k === id && lit ? 3.4 : 1.8)); }
function apply(s, year) {
  if (!built) built = build(); const b = built, H = b.H;
  O.plat.visible = false; O.planes.forEach(p => (p.visible = false)); if (O.rub) O.rub.visible = false;
  if (window.glyphs) { window.glyphs.update = () => {}; window.glyphs.slots.forEach(q => (q.sp.visible = false)); }
  b.root.position.y = TOP - (1 - s) * (H + .03); statue.position.y = TOP - 1.2 + s * H;
  b.spin.rotation.y = -phiOf(year) * Math.PI / 180;
  const on = s > .5; b.mk.visible = b.hair.visible = b.lbl.visible = b.glow.visible = b.key.visible = on;
  if (on) { const k = kingAt(year); const note = year >= 2050 ? 'day and hour unknown · Matt 24:36' : EVENT[year] || ''; b.lblMat.map = labelTexture(year >= 2050 ? 'THE STONE' : yrTxt(year), k.short.toUpperCase() + (k.part ? ' · ' + k.part : ''), note); b.lblMat.needsUpdate = true; }
  beastReset(); brazierRing(86, TOP, 40);
  for (const id in BEASTS) beastAt(id, BEASTS[id], 72, TOP, 'in', 1.25);
  beastLight(on ? kingAt(year).beast : null, on);
  O.map.position.z = O.mapZ + 64; return true;
}
const EVENT = { '-605': "Nebuchadnezzar's accession · Dan 1:1", 31: 'the cross · Daniel 9:26–27', 1798: 'the 1,260 years end', 2026: 'you are here' };
window.__ab = { label(v) { if (built) built.lbl.visible = v; }, SC, phiOf, apply, KING, teardown() { added.forEach(o => o.parent && o.parent.remove(o)); added.length = 0; built = null; O.plat.visible = true; O.planes.forEach(p => (p.visible = true)); if (O.rub) O.rub.visible = true; O.map.position.z = O.mapZ; } };
export const ready = true;
