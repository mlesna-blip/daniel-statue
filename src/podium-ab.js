// ROUGH MOCKUP ONLY (scratch copy, never deployed): "AB" = drum podium (A) with stacked slim overlay drums (B-like), marker at ground level.
import * as THREE from 'three';
// eve12: line-art illustrations for the main ring's lower band (engraved decals, see engraveDecal)
// eve13: Russian ring texts (page language switch). Engraved text is drawn on canvas and the 3D names use outline glyphs, so both are handled here, not by the DOM translator.
const LANG_RU = (window.__LANG || 'en') === 'ru'; let RU = null;
// eve38: Spanish / Portuguese ring texts, same mechanism as Russian
const LANG_LAT = ['es', 'pt', 'fr'].includes(window.__LANG) ? window.__LANG : null;
if (LANG_RU) { try { RU = (await import('./podium-ru.js?v=20261224launch1')).RING; window.__ruGlyphs = await fetch(new URL('./glyphs-ru.json?v=20261224launch1', import.meta.url)).then(r => r.json()); await document.fonts.load('700 40px "Cormorant Garamond"', 'ЁАЯабв').catch(() => { }); } catch (e) { console.warn('ru ring', e); } }
else if (LANG_LAT) { try { RU = (await import(`./podium-${LANG_LAT}.js?v=20261224launch1`)).RING; window.__latGlyphs = await fetch(new URL('./glyphs-lat.json?v=20261224launch1', import.meta.url)).then(r => r.json()); } catch (e) { console.warn(LANG_LAT + ' ring', e); } }
const ERAS = { ru: ['н. э.', 'до н. э.', 'сегодня', 'СЕГОДНЯ'], es: ['d. C.', 'a. C.', 'hoy', 'HOY'], pt: ['d.C.', 'a.C.', 'hoje', 'HOJE'], fr: ['apr. J.-C.', 'av. J.-C.', 'aujourd’hui', 'AUJOURD’HUI'] }[window.__LANG] || ['н. э.', 'до н. э.', 'сегодня', 'СЕГОДНЯ']; /* eve38 */
const L = s => !RU || !s ? s : (RU[s] ?? s.replace(/AD (\d+)/g, `$1 ${ERAS[0]}`).replace(/\bBC\b/g, ERAS[1]).replace(/\btoday\b/, ERAS[2]).replace(/\bTODAY\b/, ERAS[3]));
// eve21: writing on the wall right at 539 (end of Babylon), Cyrus Cylinder (538 decree) just after it, the 457 decree scroll centred on 457, the Daniel 8 goat on 331
const STONE_UP = 1.7; // eve21: the Stone section's title, verses, text line and dotted line move up together so its dotted line matches the other sections (6.9)
const NOW = window.__pmNow = Math.max(new Date().getFullYear(), 2027); // eve21: the present-day stop is this year, never earlier than 2027
const ILLS = [['babylon', -597, 3.2], ['jerusalem', -581, 3.0], ['wall', -548, 3.1], ['persia', -523, 2.2], ['ram', -483, 3.0], ['scroll', -457, 1.9], ['goat', -333, 2.8], ['alexander', -297, 2.9], ['legion', -135, 3.0], ['baptism', 27, 3.2], ['stephen', 34, 2.6], ['temple70', 70, 2.7], ['crown538', 538, 2.7], ['hands', 1496, 3.0], ['book1798', 1798, 3.0], ['books1844', 1844, 3.0], ['stone', 2125, 2.0]]; const ILL_BASE = 2.7;
const ILL = {}; await Promise.all([...new Set(ILLS.map(a => a[0]))].map(k => new Promise(res => { const im = new Image(); im.onload = () => { ILL[k] = im; res(); }; im.onerror = () => res(); im.src = 'data/relief3d/ill_' + k + '.png?v=20261224launch1'; })));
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
  for (const id in I) { const it = I[id]; it.holder.visible = true; it.plinths.forEach(q => (q.visible = false)); it.model.position.y = 0; // eve8: no plinths; the model keeps its own facing (rotation) so it never jumps when the dais starts moving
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
const OPEN = 2050, EDGE = 2200; // fix1: NOT dates. Layout positions only: the open, undated stretch after today (OPEN) and the outer rim of the dial (EDGE). Never shown to the visitor.
const SC = [[-625, -.03636], [-605, 0], [-539, .085], [-457, .145], [-331, .215], [-168, .28], [27, .36], [31, .397], [34, .432], [70, .468], [476, .54], [508, .56], [538, .58], [1798, .78], [1844, .85], [OPEN, .935], [EDGE, 1]];
const ARC = 330;
const fOf = y => { if (y <= SC[0][0]) return SC[0][1]; for (let i = 1; i < SC.length; i++) if (y <= SC[i][0]) { const [a, fa] = SC[i - 1], [b, fb] = SC[i]; return fa + (y - a) / (b - a) * (fb - fa); } return 1; };
const phiOf = y => fOf(y) * ARC;
const GOLD = ['#d9a73a', '#7b5a12'], SILV = ['#b4b8bf', '#5a5e67'], BRON = ['#b2723a', '#623812'], IRON = ['#7a8088', '#383d44'], CLAY = ['#a58468', '#4e3a2a'], STONE = ['#d8d2c0', '#8a826c'];
const KING = [
  { id: 'babylon', y0: -605, y1: -539, name: 'BABYLON', yrs: '605 – 539 BC', part: 'head of gold', c: GOLD, beast: 'lion', short: 'Babylon' },
  { id: 'persia', y0: -539, y1: -331, name: 'MEDO-PERSIA', yrs: '539 – 331 BC', part: 'chest & arms of silver', c: SILV, beast: 'bear', short: 'Medo-Persia' },
  { id: 'greece', y0: -331, y1: -168, name: 'GREECE', yrs: '331 – 168 BC', part: 'belly & thighs of bronze', c: BRON, beast: 'leopard', short: 'Greece' },
  { id: 'rome', y0: -168, y1: 476, name: 'ROME', yrs: '168 BC – AD 476', part: 'legs of iron', c: IRON, beast: 'fourth', short: 'Rome' },
  { id: 'divided', y0: 476, y1: OPEN, name: 'DIVIDED KINGDOMS', yrs: 'AD 476 – today', part: 'feet of iron & clay', c: CLAY, beast: 'fourth', short: 'Divided kingdoms' },
  { id: 'stone', y0: OPEN, y1: EDGE, name: 'THE STONE', yrs: 'Daniel 2:34–35, 44', part: '', c: STONE, beast: null, short: 'The stone', fade: true },
];
if (RU) KING.forEach(k => { k.name = L(k.name); k.yrs = L(k.yrs); k.short = L(k.short); k.part = L(k.part); });
const kingAt = y => y < -605 ? KING[0] : KING.find(k => y >= k.y0 && y < k.y1) || KING[5];
const yrTxt = y => y < 0 ? Math.abs(y) + ' BC' : 'AD ' + y;
// ================= v3 LOOK: aged bronze, muted tones, real relief =================
import GLYPHS from './glyphs-cinzel.json' with { type: 'json' };
if (window.__ruGlyphs) Object.assign(GLYPHS, window.__ruGlyphs); // eve13: Cyrillic capitals for the raised ring names
if (window.__latGlyphs) Object.assign(GLYPHS, window.__latGlyphs); // eve38: accented capitals (Á É Í Ó Ô Ã Ç …) for the raised Spanish / Portuguese names
let SEED = 7; const rnd = () => (SEED = (SEED * 16807) % 2147483647) / 2147483647; const rr = (a, b) => a + (b - a) * rnd();
// muted metal tints (albedo of a metal = its specular colour); eras differ by tone/patina, not hue
const T = { base: '#4a3826', dark: '#2a2017', gold: '#a08245', silver: '#857f72', bronze: '#7c6248', iron: '#5e5a52', clay: '#6e5a48', stone: '#9a937f',
  brass: '#9c8248', copper: '#7a5a44', verd: '#567060', verd2: '#657564' /* launch6: antique oxidized copper verdigris, distinct from the neighbouring metals */, pew: '#7a7466' };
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
  const W = spec.W || PXW, H = Math.round(W * h / (2 * Math.PI * R)), ppu = H / h; const px = y => phiOf(y) / 360 * W;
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
function engrave(u, txt, x, y, size, { align = 'left', weight = 700, col = '#c9a865', depth = 58, maxW, spacing = 0, outline = 0, topShade = 0 } = {}) {
  for (const [c, fill] of [[u.hx, `rgb(${depth},${depth},${depth})`], [u.ax, col]]) { c.save(); c.font = `${weight} ${size}px ${FS}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = fill; if (spacing) c.letterSpacing = `${(spacing * size).toFixed(2)}px`; if (maxW) { let s = size; while (c.measureText(txt).width > maxW && s > 10) { s -= 2; c.font = `${weight} ${s}px ${FS}`; if (spacing) c.letterSpacing = `${(spacing * s).toFixed(2)}px`; } }
    if (outline) { c.save(); c.lineJoin = 'round'; c.lineWidth = Math.max(2, c.measureText('M').width * .0 + outline * size); c.strokeStyle = c === u.hx ? 'rgb(28,28,28)' : 'rgba(12,8,5,.92)'; c.strokeText(txt, x, y); c.restore(); } // v13: dark inset halo behind the glyphs for contrast
    c.fillText(txt, x, y);
    if (topShade && c === u.ax && align === 'left') { // eve9: slim rings only - darken the TOP INNER edge of every engraved glyph (glyph minus a copy of itself shifted down/right = a thin band under each top edge)
      const fs = parseFloat((c.font.match(/(\d+(?:\.\d+)?)px/) || [0, size])[1]), pad = Math.ceil(fs * .3), tw = Math.ceil(c.measureText(txt).width) + pad * 2, th = Math.ceil(fs * 1.7), d = Math.max(2, fs * .085) * topShade;
      const t = document.createElement('canvas'); t.width = tw; t.height = th; const k = t.getContext('2d'); k.font = c.font; k.textAlign = 'left'; k.textBaseline = 'middle'; if (spacing) k.letterSpacing = c.letterSpacing;
      k.fillStyle = '#000'; k.fillText(txt, pad, th / 2); k.globalCompositeOperation = 'destination-out'; k.fillText(txt, pad + d * .3, th / 2 + d); k.globalCompositeOperation = 'source-in'; k.fillStyle = 'rgba(22,12,5,.9)'; k.fillRect(0, 0, tw, th);
      c.drawImage(t, x - pad, y - th / 2); }
    c.restore(); }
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

// rough, unfinished rock: where the timeline runs out (end side of the slot)
const END0 = 330, END1 = 338, SLOT1 = 348; // degrees: timeline ends at 330 (AD 2200 on the site scale), rough until 338, open slot 338-348, start cap 348-360
function rough(u, x0, x1) { const { hx, ax, H } = u; const g = ax.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, '#6f685a'); g.addColorStop(1, '#4b453b'); ax.fillStyle = g; ax.fillRect(x0, 0, x1 - x0, H);
  hx.save(); hx.beginPath(); hx.rect(x0, 0, x1 - x0, H); hx.clip(); for (let i = 0; i < (x1 - x0) * H / 260; i++) { const v = Math.round(rr(70, 200)); hx.fillStyle = `rgb(${v},${v},${v})`; hx.beginPath(); hx.ellipse(rr(x0, x1), rr(0, H), rr(4, 26), rr(3, 18), rr(0, 3), 0, 7); hx.fill(); } hx.restore();
  ax.save(); ax.globalAlpha = .5; for (let i = 0; i < (x1 - x0) * H / 900; i++) { ax.fillStyle = rnd() < .5 ? '#2e2a24' : '#8a8270'; ax.beginPath(); ax.ellipse(rr(x0, x1), rr(0, H), rr(3, 14), rr(2, 9), rr(0, 3), 0, 7); ax.fill(); } ax.restore(); }
// ---- ring content
const MARKS = [[-605, '605 BC'], [-539, '539'], [-457, '457'], [-331, '331'], [-168, '168'], [31, 'AD 31'], [476, '476'], [508, '508'], [538, '538'], [1798, '1798'], [1844, '1844'], [NOW, 'TODAY']];
const METALW = { babylon: L('GOLD'), persia: L('SILVER'), greece: L('BRONZE'), rome: L('IRON'), divided: L('IRON & CLAY') }; // eve12: the band line shows just the metal
function paintMain(chips) {
  return u => {
    const { W, H, ppu, px, hx, ax } = u; const yOf = yl => (L_H - yl) * ppu; // ring-local y (0 bottom) -> canvas y
    compassArcs(u, 0, W);
    KING.forEach((k, i) => {
      const X0 = px(k.y0), X1 = px(k.y1); ax.save();
      if (k.fade) { const g = ax.createLinearGradient(X0, 0, X1, 0); g.addColorStop(0, ERA_T[k.id]); g.addColorStop(.4, ERA_T[k.id]); g.addColorStop(1, '#6f685a'); ax.fillStyle = g; } else ax.fillStyle = ERA_T[k.id];
      ax.globalAlpha = .9; ax.fillRect(X0, 0, X1 - X0, H); ax.restore();
      if (k.id === 'divided') { noiseLayer(ax, W, H, 30, 0); ax.save(); ax.globalAlpha = .45; for (let j = 0; j < 160; j++) { ax.fillStyle = rnd() < .5 ? '#3f3a34' : '#7a6048'; ax.beginPath(); ax.ellipse(rr(X0, X1), rr(0, H), rr(20, 90), rr(10, 40), rr(0, 3), 0, 7); ax.fill(); } ax.restore(); }
      if (i && k.id !== 'divided') divider(u, X0); // merged: no hard seam between Rome and the Divided Kingdoms
      if (k.id === 'divided') { // merged: iron breaks up gradually: thin cracks + clay patches start before AD 476 and widen/spread into the Divided Kingdoms
        const A = px(380), B = px(476), C = Math.min(X1, px(900)), ramp = x => Math.max(0, Math.min(1, (x - A) / (C - A)));
        { const g = ax.createLinearGradient(px(430), 0, px(540), 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, ERA_T.rome); g.addColorStop(1, 'rgba(0,0,0,0)'); ax.save(); ax.globalAlpha = .5; ax.fillStyle = g; ax.fillRect(px(430), 0, px(540) - px(430), H); ax.restore(); }
        ax.save(); for (let j = 0; j < 260; j++) { const x = rr(A, C), q = ramp(x); if (rnd() > q * 1.2) continue; ax.globalAlpha = .25 + .45 * q; ax.fillStyle = rnd() < .6 ? '#8b6a4b' : '#a5846a'; ax.beginPath(); ax.ellipse(x, rr(0, H), rr(6, 30) * (.4 + q), rr(4, 14) * (.4 + q), rr(0, 3), 0, 7); ax.fill(); } ax.restore();
        // eve7c: the dark crack lines are removed (the clay patches and the colour blend stay)
      }
      const cx = (X0 + X1) / 2, w = X1 - X0;
      engrave(u, k.yrs + (METALW[k.id] ? '  ·  ' + METALW[k.id] : ''), cx, yOf(k.fade ? 8.6 + STONE_UP : 8.45), ppu * 1.9, { align: 'center', maxW: w * .9, weight: 700, col: '#d8b872' }); /* eve11: years + metal sit above the dotted line */
      motifs(u, X0, X1, yOf(k.fade ? 5.2 + STONE_UP : 6.9), ppu * .55, 'dots'); if (!RELIEFS[k.id]) motifs(u, X0, X1, yOf(18.6), ppu * 1.0, 'glyphs'); /* eve13: the glyph row (circles with a centre dot) showed through the relief cut-outs as 'holes' */
      if (k.fade) engrave(u, L('DAY AND HOUR UNKNOWN · MATT 24:36'), cx, yOf(6.9 + STONE_UP), ppu * 1.35, { align: 'center', maxW: w * .92, weight: 700, col: '#d8c79c' });
    });
    // year ticks on the lower lip band
    MARKS.forEach(([y, t]) => { const X = px(y); hx.fillStyle = 'rgb(55,55,55)'; hx.fillRect(X - 2, yOf(2.4), 4, ppu * 1.9); ax.fillStyle = '#1a120b'; ax.fillRect(X - 2, yOf(2.4), 4, ppu * 1.9); engrave(u, L(t), X + 8, yOf(1.5), ppu * 1.25, { weight: 700, col: '#d8b872' }); });
    // eve14: line-art illustrations engraved into the lower band, each centred on its year, standing on one baseline well below the dotted line (dots moved up). [key, year, height in ring units]
    window.__abIll = ILLS.map(([k, yr, hu]) => ({ k, year: yr, hu })); // eve21: illustration centres, so connectors start on the drawing
    ILLS.forEach(([k, yr, hu]) => { const im = ILL[k]; if (!im) return; const X = px(yr); const h = ppu * hu, w = h * im.width / im.height;
      const t = document.createElement('canvas'); t.width = Math.ceil(w) + 4; t.height = Math.ceil(h) + 4; const g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; for (const [dx, dy] of [[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]]) g.drawImage(im, 2 + dx, 2 + dy, w, h); /* slight dilation so the lines survive the ring's texel size */
      g.globalCompositeOperation = 'source-in'; const cx = X - t.width / 2, cy = yOf(ILL_BASE + hu / 2) - t.height / 2;
      g.fillStyle = 'rgb(62,62,62)'; g.fillRect(0, 0, t.width, t.height); hx.drawImage(t, cx, cy); g.fillStyle = '#d8b872'; g.fillRect(0, 0, t.width, t.height); ax.drawImage(t, cx, cy); });
    { const X = px(31), cw = ppu * .34, vh = ppu * 2.5, bw = ppu * 1.5, y0 = yOf(6.0); /* eve12: small engraved cross at AD 31, same recessed look as the lettering */ /* eve22: Golgotha - three engraved crosses here (the centre one as before, two smaller ones either side on the same ground); the light cross in front stays single */
      for (const [dx, k] of [[-1.45, .74], [1.45, .74], [0, 1]]) { const xc = X + dx * ppu, w = cw * (k < 1 ? .85 : 1), h = vh * k, b = bw * k, t = y0 + vh - h; for (const [c, f] of [[hx, 'rgb(58,58,58)'], [ax, '#d8b872']]) { c.fillStyle = f; c.fillRect(xc - w / 2, t, w, h); c.fillRect(xc - b / 2, t + h * .26, b, w); } } }
    { engrave(u, L('TIME NOT REVEALED'), px(OPEN) * .37 + px(EDGE) * .63, yOf(1.5), ppu * 1.25, { align: 'center', maxW: (px(EDGE) - px(OPEN)) * .66, weight: 700, col: '#d8b872' }); } // fix1: after TODAY the year row carries no years, only this
    for (let y = -600; y <= NOW; y += 50) { const X = px(y); hx.fillStyle = 'rgb(80,80,80)'; hx.fillRect(X - 1, yOf(1.1), 2, ppu * .6); }
    const g0 = END0 / 360 * W, g1 = END1 / 360 * W; rough(u, g0, g1 + 30); ax.fillStyle = T.dark; ax.fillRect(g1 + 30, 0, W - g1 - 30, H);
  };
}
const SPANS = { // S rings: [y0, y1, label, tone, half]
  w70: { title: '70 WEEKS', cells: [[-457, 27, '70 WEEKS · Dan 9:24–27 · 457 BC → AD 34', T.gold], [27, 31, '½ wk', T.copper], [31, 34, '½ wk', T.copper]] },
  d2300: { title: '2,300 DAYS', cells: [[-457, 1844, '2,300 DAYS · Dan 8:14 · 457 BC → AD 1844', T.brass]] },
  y1260: { title: '1,260 YEARS', cells: [[538, 1798, '1,260 YEARS · Dan 7:25 · AD 538 → 1798', T.verd]] },
  y1290: { title: '1,290 / 1,335', cells: [[508, 1798, '1,290 · Dan 12:11 · 508 → 1798', T.verd2, 0], [508, 1843, '1,335 · Dan 12:12 · 508 → 1843', T.pew, 1]] },
  d7: { title: 'DANIEL 7', cells: [[-605, -539, 'Lion', T.gold], [-539, -331, 'Bear', T.silver], [-331, -168, 'Leopard', T.bronze], [-168, 476, 'Fourth beast', T.iron], [476, 538, '10 horns', T.clay], [538, 1798, 'Little horn · 1,260 yrs', T.verd], [1844, OPEN, 'Judgment sits', T.brass], [OPEN, EDGE, 'Son of man', T.stone]] },
  d8: { title: 'DANIEL 8', cells: [[-539, -331, 'Ram', T.silver], [-331, -168, 'Goat · four horns', T.bronze], [-168, 1798, 'Little horn “exceeding great”', T.iron], [1844, OPEN, 'Sanctuary cleansed · 8:14', T.brass], [OPEN, EDGE, 'Broken without hand', T.stone]] },
  rev: { title: 'REVELATION', cells: [[-168, 476, 'Dragon · Rev 12:3–4', T.iron], [538, 1798, 'Sea beast · 42 months · Rev 13', T.verd], [1844, OPEN, 'Hour of judgment · Rev 14:7', T.brass], [OPEN, EDGE, 'Every eye · Rev 1:7', T.stone]] }, // eve26: Revelation parallels (top ring), from the linear timeline's Revelation lane
  d11: { title: 'DANIEL 11–12', cells: [[-539, -331, 'Persian kings', T.silver], [-331, -168, 'Alexander', T.bronze], [-168, 508, 'Rome · prince of the covenant', T.iron], [538, 1798, 'Abomination · persecution', T.clay], [1798, OPEN, 'Time of the end · 12:4', T.brass], [OPEN, EDGE, 'Michael stands up', T.stone]] },
};
function paintS(id) {
  const sp = SPANS[id];
  return u => {
    const { W, H, ppu, px, hx, ax } = u; const lip = ppu * .5, top = lip + 3, bot = H - lip - 3;
    ax.fillStyle = T.dark; ax.fillRect(0, 0, W, H); noiseLayer(hx, W, H, 6, .12);
    for (let y = -600; y <= NOW; y += 100) { const X = px(y); hx.fillStyle = 'rgb(90,90,90)'; hx.fillRect(X - 1, bot - ppu * .7, 2, ppu * .7); }
    const cells = sp.cells;
    cells.forEach(([y0, y1, txt, tone, half]) => {
      const X0 = px(y0) + 3, X1 = px(y1) - 3; let a = top, b = bot; if (half !== undefined) { const m = (top + bot) / 2; if (half === 0) b = m - 2; else a = m + 2; }
      raisedBand(u, X0, X1, a, b, tone, half !== undefined ? 150 : 158);
      const single = cells.length <= 2 && cells[0][1] - cells[0][0] > 300;
      const sz = (b - a) * .62;
      // v12: every slim-ring label starts at the segment's START edge (small padding): the edge the marker reaches first as time moves forward, so you read it as you approach
      engrave(u, L(txt).toUpperCase(), X0 + ppu * .9, (a + b) / 2 + 1, sz * 1.03, { maxW: X1 - X0 - ppu * 1.6, col: '#ecd49c', depth: 104, spacing: .04, weight: 700, topShade: 1 }); // eve9: topShade; merged: v12 embossed look (no outline), lighter warm fill + a little more weight/depth for contrast
      { ax.save(); ax.font = `700 ${sz * 1.03}px ${FONT}`; const tw = Math.min(ax.measureText(L(txt).toUpperCase()).width * 1.04, X1 - X0 - ppu * 1.6); ax.restore(); const LB = window.__abLbl = window.__abLbl || {}; (LB[id] = (LB[id] || []).filter(c => c.y0 !== y0)).push({ y0, y1, phi: (X0 + ppu * .9 + tw / 2) / W * 360, v: ((a + b) / 2 + 1) / H }); } // eve21: label centres, so connectors start at the text
      if (id === 'w70' && y0 === 31) { hx.fillStyle = 'rgb(25,25,25)'; hx.fillRect(X0 - 7, top, 8, bot - top); ax.fillStyle = 'rgba(255,214,140,.9)'; ax.fillRect(X0 - 5, top + 2, 4, bot - top - 4); } // split mark at AD 31 (midst of the week)
    });
    const g0 = END0 / 360 * W, g1 = END1 / 360 * W; rough(u, g0, g1 + 30);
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
function relMat(tone, light = 0) {
  if (!grimeTex) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256); noiseLayer(x, 256, 256, 8, .5, 'multiply'); noiseLayer(x, 256, 256, 2, .25, 'multiply'); grimeTex = new THREE.CanvasTexture(c); grimeTex.wrapS = grimeTex.wrapT = THREE.RepeatWrapping; grimeTex.repeat.set(.25, .25); grimeTex.colorSpace = THREE.SRGBColorSpace; }
  const c = new THREE.Color(tone).lerp(new THREE.Color(1, 1, 1), light * .34).multiplyScalar(1.25 + light * .22); return new THREE.MeshStandardMaterial({ color: c, map: grimeTex, metalness: .85 - light * .22, roughness: .38 + light * .06 });
}
// ---------- v11: kingdom reliefs baked from the reference art (data/relief3d): bronze albedo + normal + height + alpha cut-out, ~1024 px each, displaced plane bent onto the ring above the name
const RELIEFS = { dove: 1.609, divided: 5.629, babylon: 1024 / 526, persia: 1024 / 312, greece: 918 / 360, rome: 1024 / 264 }; // width / height of each baked image
let relTL = null; const relTex = (f, srgb, cb) => { relTL = relTL || new THREE.TextureLoader(); const t = relTL.load('data/relief3d/' + f + '?v=20261224launch1', cb); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
function engraveDecal(im, R, a0, yc, w, h) { // eve12: dark recessed line drawing (alpha = line mask) with a normal map so each line has a lit lower lip, like the engraved lettering
  const W = im.width, H = im.height, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const src = x.getImageData(0, 0, W, H).data;
  const hgt = new Float32Array(W * H); for (let i = 0; i < W * H; i++) hgt[i] = src[i * 4 + 3] / 255;
  const bl = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) { let s = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = X + dx; if (yy >= 0 && yy < H && xx >= 0 && xx < W) { s += hgt[yy * W + xx]; n++; } } bl[y * W + X] = s / n; }
  const al = x.createImageData(W, H), nm = x.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) { const i = y * W + X, l = bl[i]; const gx = (bl[y * W + Math.min(W - 1, X + 1)] - bl[y * W + Math.max(0, X - 1)]), gy = (bl[Math.min(H - 1, y + 1) * W + X] - bl[Math.max(0, y - 1) * W + X]);
    const nx = gx * 2.2, ny = -gy * 2.2, ln = Math.hypot(nx, ny, 1); nm.data[i * 4] = (nx / ln * .5 + .5) * 255; nm.data[i * 4 + 1] = (ny / ln * .5 + .5) * 255; nm.data[i * 4 + 2] = (1 / ln * .5 + .5) * 255; nm.data[i * 4 + 3] = 255;
    const a = Math.min(1, l * 1.6); al.data[i * 4] = 24; al.data[i * 4 + 1] = 15; al.data[i * 4 + 2] = 8; al.data[i * 4 + 3] = a * 235; }
  const ca = document.createElement('canvas'); ca.width = W; ca.height = H; ca.getContext('2d').putImageData(al, 0, 0); const cn = document.createElement('canvas'); cn.width = W; cn.height = H; cn.getContext('2d').putImageData(nm, 0, 0);
  const ta = new THREE.CanvasTexture(ca); ta.colorSpace = THREE.SRGBColorSpace; ta.anisotropy = 8; const tn = new THREE.CanvasTexture(cn); tn.anisotropy = 8;
  const g = new THREE.PlaneGeometry(w, h, Math.max(8, Math.round(w * 3)), 1); g.translate(0, yc, 0); bend(g, R, a0);
  const m = new THREE.MeshStandardMaterial({ map: ta, normalMap: tn, normalScale: new THREE.Vector2(1.4, 1.4), transparent: true, depthWrite: false, roughness: .7, metalness: .35, polygonOffset: true, polygonOffsetFactor: -2 });
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.renderOrder = 2; mesh.userData.ill = 1; return mesh; }
function reliefBand(id, R, a0, yc, hBand, maxW) {
  let h = hBand, w = h * RELIEFS[id]; if (w > maxW) { w = maxW; h = w / RELIEFS[id]; }
  const sx = Math.min(360, Math.round(w * 16)), sy = Math.max(24, Math.round(sx * h / w)), g = new THREE.PlaneGeometry(w, h, sx, sy); g.translate(0, yc, .1); bend(g, R, a0);
  let left = 4; const holder = {}; const done = () => { if (--left === 0 && holder.mesh) holder.mesh.visible = true; }; // eve7c: a relief stays hidden until its four maps have arrived, then appears (no flat grey plate while loading)
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: relTex('rel_' + id + '_alb.jpg', true, done), normalMap: relTex('rel_' + id + '_nrm.webp', false, done), normalScale: new THREE.Vector2(1.5, 1.5), displacementMap: relTex('rel_' + id + '_h.webp', false, done), displacementScale: .9, displacementBias: 0, alphaMap: relTex('rel_' + id + '_a.webp', false, done), alphaTest: .5, metalness: .72, roughness: .46 });
  const mesh = new THREE.Mesh(g, m); holder.mesh = mesh; mesh.visible = left <= 0; mesh.castShadow = mesh.receiveShadow = true; mesh.userData.relief = id; return mesh;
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


// v6: flat 2D plaque texture (world-space plane, not billboarded)
function plaqueTexture(yr, king, note) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 300; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, '#3a2a1c'); g.addColorStop(1, '#1d140d'); x.fillStyle = g; x.fillRect(0, 0, 1024, 300);
  x.strokeStyle = '#b9964f'; x.lineWidth = 8; x.strokeRect(14, 14, 996, 272); x.strokeStyle = 'rgba(185,150,79,.45)'; x.lineWidth = 3; x.strokeRect(26, 26, 972, 248);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#f2d48a'; fitText(x, yr, 940, 140, 700); x.fillText(yr, 512, note ? 92 : 104);
  x.fillStyle = '#e7d3a6'; fitText(x, king, 940, 52, 600); x.fillText(king, 512, note ? 190 : 208); if (note) { x.fillStyle = '#b9a67c'; fitText(x, note, 940, 36, 500, 'italic'); x.fillText(note, 512, 244); }
  const t = mkTex(c); t.anisotropy = 16; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}

// v7: floating year text only (no plate), with a soft dark shadow for legibility
// launch: one persistent canvas + texture for the floating year label (was a new canvas + GPU texture on every year tick)
let FL_C = null, FL_T = null;
function floatLabelTexture(yr, king, note) {
  const c = FL_C || (FL_C = document.createElement('canvas')); c.width = 1024; c.height = 300; const x = c.getContext('2d'); x.clearRect(0, 0, 1024, 300); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = 'rgba(0,0,0,.95)'; x.shadowBlur = 18;
  const draw = (t, y, size, w, col, st = '') => { x.fillStyle = col; fitText(x, t, 960, size, w, st); for (let i = 0; i < 3; i++) x.fillText(t, 512, y); };
  draw(yr, note ? 80 : 98, note ? 128 : 140, 700, '#f6dc9a'); draw(king, note ? 168 : 204, 50, 600, '#ecd9ad'); if (note) draw(note, 243, 58, 500, '#e8c27a', 'italic'); /* eve21: same beige as the card's verse reference */ // eve9: third line 36 -> 58 px (+60%), brighter
  if (FL_T) { FL_T.needsUpdate = true; return FL_T; }
  const t = FL_T = mkTex(c); t.anisotropy = 16; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
// ---------- build the stack (v4): solid arc rings on a solid core, open slot = start/end of time
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const BELOW = ['y1290', 'y1260', 'd2300', 'w70'], ABOVE = ['d7', 'd8', 'd11', 'rev']; /* eve26: Revelation ring at the very top */
const D2R = Math.PI / 180, RC = 37; // core radius = floor of the slot and of the recessed gaps
let built = null;
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// eve20: grain for the slot walls (ring end faces) - pits, hammer marks and a few hairline cracks; own PRNG so rnd() stays in step
const END_TEX = (() => { let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  x.fillStyle = '#7a6550'; x.fillRect(0, 0, S, S);
  for (const [cell, a] of [[2, .22], [6, .2], [18, .18], [48, .16]]) { const w = Math.ceil(S / cell), t = document.createElement('canvas'); t.width = t.height = w; const g = t.getContext('2d'), im = g.createImageData(w, w); for (let i = 0; i < w * w; i++) { const v = r() * 255; im.data[i * 4] = v; im.data[i * 4 + 1] = v * .92; im.data[i * 4 + 2] = v * .8; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); x.save(); x.globalAlpha = a; x.globalCompositeOperation = 'overlay'; x.imageSmoothingEnabled = true; x.drawImage(t, 0, 0, S, S); x.restore(); }
  x.strokeStyle = 'rgba(30,20,12,.55)'; for (let k = 0; k < 9; k++) { x.lineWidth = .6 + r() * 1.2; x.beginPath(); let px = r() * S, py = r() * S, a = r() * 6.28; x.moveTo(px, py); for (let i = 0; i < 18; i++) { a += (r() - .5) * .9; px += Math.cos(a) * 6; py += Math.sin(a) * 6; x.lineTo(px, py); } x.stroke(); }
  for (let k = 0; k < 140; k++) { x.fillStyle = `rgba(20,14,9,${.25 + r() * .35})`; x.beginPath(); x.arc(r() * S, r() * S, .6 + r() * 1.8, 0, 6.28); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 7, 1 / 7); t.anisotropy = 4; return t; })();
function ringMat(maps, extra = {}) { [maps.map, maps.normalMap, maps.roughnessMap].forEach(t => { t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; }); return new THREE.MeshStandardMaterial({ map: maps.map, normalMap: maps.normalMap, normalScale: new THREE.Vector2(1, 1), roughnessMap: maps.roughnessMap, roughness: 1, metalness: .78, ...extra }); }
// A closed solid ring sector: outer face (textured) + top/inner/bottom (cap material) + flat end faces. Every piece is displaced by the same
// function of (phi, y, r), so seams always coincide: chips are shallow dents, never holes.
function solidArc({ Rin, Rout, h, a0, a1, segs, bevel = .16, edge = .6, rows = 4, sideMat, capMat, endMat, uA0 = 0, uA1 = Math.PI * 2, disp }) {
  const hh = h / 2, side = [[Rout, -hh + bevel], [Rout, -hh + edge]]; for (let i = 1; i < rows; i++) side.push([Rout, -hh + edge + (h - 2 * edge) * i / rows]); side.push([Rout, hh - edge], [Rout, hh - bevel]);
  const rest = [[Rout, hh - bevel], [Rout - bevel, hh], [Rin, hh], [Rin, -hh], [Rout - bevel, -hh], [Rout, -hh + bevel]];
  const out = [];
  const lathe = (pts, mat, uvSide) => {
    const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs, a0, a1 - a0); const p = g.attributes.position, uv = g.attributes.uv, n = pts.length;
    for (let i = 0; i <= segs; i++) { const phi = a0 + (a1 - a0) * i / segs; for (let j = 0; j < n; j++) { const k = i * n + j; let [r, y] = pts[j]; if (disp) { const d = disp(phi, y, r); r += d[0]; y += d[1]; } p.setXYZ(k, r * Math.sin(phi), y, r * Math.cos(phi)); if (uvSide) uv.setXY(k, (phi - uA0) / (uA1 - uA0), (pts[j][1] + hh) / h); } }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; out.push(m);
  };
  lathe(side, sideMat, true); lathe(rest, capMat, false);
  const prof = [...side, ...rest.slice(1, -1)];
  for (const phi of [a0, a1]) { const g = new THREE.ShapeGeometry(new THREE.Shape(prof.map(([r, y]) => new THREE.Vector2(r, y)))); const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { let r = p.getX(k), y = p.getY(k); if (disp) { const d = disp(phi, y, r); r += d[0]; y += d[1]; } p.setXYZ(k, r * Math.sin(phi), y, r * Math.cos(phi)); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, endMat || capMat); m.castShadow = m.receiveShadow = true; out.push(m); }
  return out;
}
function makeDisp(R, h, chips, depth, roughFrom, roughTo, cover) {
  return (phi, y, r) => {
    let dr = 0, dy = 0; const hh = h / 2;
    if (r > R - .5) {
      const ay = Math.abs(y), t = ay > hh - .6 + 1e-3 ? (ay - (hh - .6)) / .6 : 0;
      if (t > 0) { let dent = 0; chips.forEach(c => { if ((y > 0) !== !!c.edge) return; const da = Math.abs(((phi - c.a) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI); const q = 1 - da / c.w; if (q > 0) dent = Math.max(dent, c.d * Math.min(1, q * 1.8) * (.8 + .2 * hash(Math.round(phi * 400), 1))); });
        dent = Math.min(dent, depth); dr -= dent * t; dy -= Math.sign(y) * dent * .55 * t; }
      const deg = phi / D2R; if (roughFrom != null && deg > roughFrom) { const a = Math.pow(Math.min(1, (deg - roughFrom) / (roughTo - roughFrom)), .8) * 1.1; dr -= a * (.35 + .65 * hash(Math.round(deg * 6), Math.round(y * 3))); }
    }
    if (cover && r > RC + .3) { const deg = phi / D2R; let w = 0; // v8: blank stretches recede toward the core, bevelled step at the span ends
      for (const [c0, c1] of cover) { const inA = c0 <= 0 ? deg >= c0 - 1 : deg >= c0 + .35 ? 1 : deg <= c0 - .35 ? 0 : (deg - (c0 - .35)) / .7; const inB = c1 >= END0 ? deg <= c1 + 9 : deg <= c1 - .35 ? 1 : deg >= c1 + .35 ? 0 : ((c1 + .35) - deg) / .7; const q = Math.min(typeof inA === 'number' ? inA : 1, typeof inB === 'number' ? inB : 1); w = Math.max(w, q); }
      dr -= (1 - Math.max(0, Math.min(1, w))) * 3.0; }
    return [dr, dy];
  };
}
function makeChipsV4(n, maxD) { const out = []; for (let i = 0; i < n; i++) out.push({ a: rr(.3, (END0 - 10) * D2R), w: rr(.012, .03), d: rr(.25, maxD), edge: rnd() < .6 ? 1 : 0 }); return out; }
// plain small canvas for a cap face (plaque)
function capMaps(arcLen, h, paint) { return ringMaps(arcLen / (2 * Math.PI), h, { W: 1024, paint, cracks: [], lip: h > 10 ? .5 : .3, normal: 3 }); }

// ---------- platform 1: the statue's round base, concentric wedge pavers (SIMPLE reference)
let blockTex = null;
function blockTexture() {
  if (blockTex) return blockTex; const N = 512, c = document.createElement('canvas'), b = document.createElement('canvas'); c.width = c.height = b.width = b.height = N; const x = c.getContext('2d'), y = b.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, N, N); noiseLayer(x, N, N, 24, .35, 'multiply'); noiseLayer(x, N, N, 4, .2, 'multiply');
  y.fillStyle = 'rgb(160,160,160)'; y.fillRect(0, 0, N, N); noiseLayer(y, N, N, 3, .25); noiseLayer(y, N, N, 16, .2);
  for (let i = 0; i < 14; i++) { y.strokeStyle = 'rgb(40,40,40)'; y.lineWidth = 1.4; crackPath(y, rr(0, N), rr(0, N), rr(40, 140), rr(0, 6.3), 1.4); x.strokeStyle = 'rgba(12,8,5,.85)'; x.lineWidth = 1.3; crackPath(x, rr(0, N), rr(0, N), rr(30, 90), rr(0, 6.3), 1); }
  const t1 = new THREE.CanvasTexture(c), t2 = new THREE.CanvasTexture(b); t1.colorSpace = THREE.SRGBColorSpace; [t1, t2].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 14, 1 / 14); t.anisotropy = 8; });
  return (blockTex = { map: t1, bump: t2 });
}
function sectorShape(r0, r1, a0, a1, chip) { // chip: [corner 0..3, size] cuts one corner (worn/chipped block)
  const N = 10, out = [], inn = []; for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N; out.push([Math.cos(a) * r1, Math.sin(a) * r1]); } for (let i = N; i >= 0; i--) { const a = a0 + (a1 - a0) * i / N; inn.push([Math.cos(a) * r0, Math.sin(a) * r0]); }
  let pts = out.concat(inn); if (chip) { const ci = [0, N, N + 1, 2 * N + 1][chip[0]], P = pts[ci], A = pts[(ci + pts.length - 1) % pts.length], B = pts[(ci + 1) % pts.length]; const towards = (Q, k) => { const dx = Q[0] - P[0], dy = Q[1] - P[1], l = Math.hypot(dx, dy); return [P[0] + dx / l * k, P[1] + dy / l * k]; }; pts.splice(ci, 1, towards(A, chip[1]), [P[0] + rr(-.1, .1), P[1] + rr(-.1, .1)].map((v, j) => (towards(A, chip[1] * .5)[j] + towards(B, chip[1] * .5)[j]) / 2 * 1), towards(B, chip[1])); }
  return new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))); }
function blockDisc(R) {
  const bt = blockTexture(), tones = ['#3e2f22', '#35281d', '#463526'].map(c => new THREE.MeshStandardMaterial({ color: c, map: bt.map, bumpMap: bt.bump, bumpScale: .6, metalness: .45, roughness: .62 }));
  const bands = [[0, 8.6, 1, 1.5], [8.6, 19.5, 12, 1.5], [19.5, 31.5, 20, 1.5], [31.5, R, 24, 2.1]], G = .42, per = [[], [], []];
  bands.forEach(([r0, r1, n, hgt]) => { for (let i = 0; i < n; i++) {
    let shape; if (n === 1) { shape = new THREE.Shape(); shape.absarc(0, 0, r1 - G / 2, 0, Math.PI * 2, false); }
    else { const a0 = i / n * Math.PI * 2 + rr(-.02, .02) * 0, a1 = (i + 1) / n * Math.PI * 2; const ga = G / 2 / ((r0 + r1) / 2); shape = sectorShape(r0 + G / 2, r1 - G / 2, a0 + ga, a1 - ga, rnd() < .22 ? [Math.floor(rnd() * 4), rr(.5, 1.3)] : null); }
    const g = new THREE.ExtrudeGeometry(shape, { depth: hgt - .3, bevelEnabled: true, bevelThickness: .15, bevelSize: .18, bevelSegments: 1, curveSegments: n === 1 ? 32 : Math.max(4, Math.round(36 / n * 2)) });
    g.rotateX(-Math.PI / 2); if (n > 1) { const am = (i + .5) / n * Math.PI * 2, rm = (r0 + r1) / 2, cxm = Math.cos(am) * rm, czm = -Math.sin(am) * rm; g.translate(-cxm, 0, -czm); g.rotateX(rr(-.012, .012)); g.rotateZ(rr(-.012, .012)); g.translate(cxm, 0, czm); } g.translate(0, .15 + rr(-.04, .04) - (rnd() < .1 ? .18 : 0), 0); per[Math.floor(rnd() * 3)].push(g); } });
  const grp = new THREE.Group();
  per.forEach((gs, k) => { if (!gs.length) return; const m = new THREE.Mesh(mergeGeometries(gs), tones[k]); m.castShadow = m.receiveShadow = true; grp.add(m); });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(R + .2, R + .2, 1.2, 128), new THREE.MeshStandardMaterial({ color: 0x0d0907, roughness: .95 })); base.position.y = .6; grp.add(base);
  return grp; // top of the rim blocks at ~2.1, inner blocks ~1.5
}

// ---------- platform 2: the beasts' dais, small square-ish pavers with a stepped gold meander (BABYLONIAN reference)
function daisTexture(R) {
  const S = 3072, ppu = S / (2 * R), c = document.createElement('canvas'), hc = document.createElement('canvas'); c.width = c.height = hc.width = hc.height = S; const x = c.getContext('2d'), hx = hc.getContext('2d');
  x.fillStyle = '#080605'; x.fillRect(0, 0, S, S); hx.fillStyle = 'rgb(12,12,12)'; hx.fillRect(0, 0, S, S); /* eve24: joint floors deeper */
  const cx = S / 2, cy = S / 2, G = .7 * ppu; /* eve24: joints .5 -> .7 units wide */
  const tonesD = ['#221d19', '#1d1916', '#26201b', '#201b17', '#1a1613'], GOLD = ['#64502e', '#5a4729', '#6a5432']; /* eve29: step-pyramid / border stones darker, about midway between the old gold (#a07c3c, #8f6e34, #aa8644) and the dark pavers */
  const blocks = []; // [r0, r1, a0, a1, col, hv]
  const gm = document.createElement('canvas'); gm.width = gm.height = 1024; const gx = gm.getContext('2d'); gx.fillStyle = '#000'; gx.fillRect(0, 0, 1024, 1024); const gk = 1024 / S;
  // centre disc split by a faint cross (mostly under the drum)
  const cR = 46 * ppu; for (let q = 0; q < 4; q++) { x.fillStyle = tonesD[q % 3]; hx.fillStyle = 'rgb(205,205,205)'; for (const c2 of [x, hx]) { c2.beginPath(); c2.moveTo(cx, cy); c2.arc(cx, cy, cR, q * Math.PI / 2 + .004, (q + 1) * Math.PI / 2 - .004); c2.closePath(); c2.fill(); } }
  // inner field: two courses of large pavers
  [[47.5, 53.5], [53.5, 59.5], [59.5, 65.5]].forEach(([r0, r1], ri) => { const n = Math.round(2 * Math.PI * (r0 + r1) / 2 / 7.6), off = ri % 2 ? .5 : 0;
    for (let i = 0; i < n; i++) blocks.push([r0, r1, (i + off) / n * Math.PI * 2, (i + 1 + off) / n * Math.PI * 2, tonesD[Math.floor(rnd() * 5)], rr(180, 212)]); });
  // border course: alternating gold/dark
  const B0 = 65.5, BR = 2.6, NCOL = 80, ROWS = 4, RW = (90.5 - 68.1) / ROWS;
  const border = (r0) => { const n = NCOL * 2; for (let i = 0; i < n; i++) blocks.push([r0, r0 + BR, i / n * Math.PI * 2, (i + 1) / n * Math.PI * 2, i % 2 ? GOLD[Math.floor(rnd() * 3)] : tonesD[Math.floor(rnd() * 5)], rr(190, 214)]); };
  border(B0);
  // outer band: 8 repeats x 12 columns x 5 rows of stepped pyramids (ziggurats) pointing outward and inward, like a Babylonian battlement
  const prof = [1, 2, 3, 2, 1];
  for (let row = 0; row < ROWS; row++) { const r0 = 68.1 + row * RW, r1 = r0 + RW;
    for (let i = 0; i < NCOL; i++) { const c12 = i % 10; let gold;
      if (c12 < 5) gold = row < prof[c12]; // outward-pointing stepped pyramid, base on the inner edge
      else gold = (ROWS - 1 - row) < prof[c12 - 5]; // inward-pointing, base on the outer edge
      blocks.push([r0, r1, i / NCOL * Math.PI * 2, (i + 1) / NCOL * Math.PI * 2, gold ? GOLD[Math.floor(rnd() * 3)] : tonesD[Math.floor(rnd() * 5)], gold ? rr(198, 216) : rr(178, 210)]); } }
  border(90.5); { const r0 = 93.1; const n = Math.round(2 * Math.PI * r0 / 6); for (let i = 0; i < n; i++) blocks.push([r0, R - .05, i / n * Math.PI * 2, (i + 1) / n * Math.PI * 2, tonesD[Math.floor(rnd() * 5)], rr(185, 205)]); }
  // draw blocks; some get a chipped corner, a few sit low (worn), a few are cracked
  const chipsAt = [];
  const tiles = []; /* eve25: every painted paver [r0, r1, a0, a1, worn] - the dais top is now real tile geometry built from these */
  blocks.forEach(([r0, r1, a0, a1, col, hv]) => { const worn = rnd() < .06; hv = Math.round(worn ? hv - 25 : hv); tiles.push([r0, r1, a0, a1, worn]);
    const ga0 = G / 2 / (r0 * ppu), ga1 = G / 2 / (r1 * ppu), R0 = (r0 + .25) * ppu, R1 = (r1 - .25) * ppu;
    for (const [c2, f] of [[x, col], [hx, `rgb(${hv},${hv},${hv})`]]) { c2.fillStyle = f; c2.beginPath(); c2.arc(cx, cy, R1, a0 + ga1, a1 - ga1); c2.arc(cx, cy, R0, a1 - ga0, a0 + ga0, true); c2.closePath(); c2.fill(); }
    if (GOLD.includes(col)) { const v = Math.round(rr(82, 126)); /* eve29: their glow scaled to match (was 150-230) */ gx.fillStyle = `rgb(${v},${v},${v})`; gx.beginPath(); gx.arc(cx * gk, cy * gk, R1 * gk, a0 + ga1, a1 - ga1); gx.arc(cx * gk, cy * gk, R0 * gk, a1 - ga0, a0 + ga0, true); gx.closePath(); gx.fill(); }
    if (rnd() < .16) { const useOuter = rnd() < .5, useEnd = rnd() < .5, rC = useOuter ? R1 : R0, aC = useEnd ? a1 - (useOuter ? ga1 : ga0) : a0 + (useOuter ? ga1 : ga0); chipsAt.push([cx + Math.cos(aC) * rC, cy + Math.sin(aC) * rC, rr(.5, 1.1) * ppu]); }
  });
  chipsAt.forEach(([px, py, s]) => { const pts = Array.from({ length: 6 }, (_, k) => [px + Math.cos(k / 6 * 6.28 + rr(-.3, .3)) * s * rr(.5, 1), py + Math.sin(k / 6 * 6.28 + rr(-.3, .3)) * s * rr(.5, 1)]);
    for (const [c2, f] of [[x, '#0b0806'], [hx, 'rgb(70,70,70)']]) { c2.fillStyle = f; c2.beginPath(); pts.forEach(([a, b], k) => k ? c2.lineTo(a, b) : c2.moveTo(a, b)); c2.closePath(); c2.fill(); } });
  hx.fillStyle = 'rgb(80,80,80)'; hx.fillRect(cx - 2, cy - cR, 4, 2 * cR); hx.fillRect(cx - cR, cy - 2, 2 * cR, 4);
  const hb = document.createElement('canvas'); hb.width = hb.height = S; const hbx = hb.getContext('2d'); hbx.filter = 'blur(1.4px)'; hbx.drawImage(hc, 0, 0); hbx.filter = 'none'; /* eve23: crisper joint edges (was 2.6 px) */
  const wb = document.createElement('canvas'); wb.width = wb.height = S; const wbx = wb.getContext('2d'); wbx.filter = 'blur(13px)' /* eve24: wider AO falloff into the tile edges */; wbx.drawImage(hc, 0, 0); wbx.filter = 'none'; const wd = wbx.getImageData(0, 0, S, S).data; /* eve23: wide blur of the joints -> ambient occlusion that pools in the grooves */
  noiseLayer(hbx, S, S, 3, .12); noiseLayer(hbx, S, S, 12, .1);
  for (let i = 0; i < 28; i++) { hbx.strokeStyle = 'rgb(50,50,50)'; hbx.lineWidth = 2; const a = rr(0, 6.3), r = rr(48, R - 2) * ppu; x.strokeStyle = 'rgba(6,4,3,.85)'; x.lineWidth = 1.6; const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r, an = rr(0, 6.3), L = rr(30, 90); const s0 = SEED; crackPath(hbx, px, py, L, an, 2); SEED = s0; crackPath(x, px, py, L, an, 1.6); }
  // grime: dark blotches settle in the grout and across worn blocks
  noiseLayer(x, S, S, 60, .35, 'multiply'); noiseLayer(x, S, S, 7, .22, 'multiply');
  for (let i = 0; i < 160; i++) { const a = rr(0, 6.3), r = rr(48, R) * ppu, g = x.createRadialGradient(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0, cx + Math.cos(a) * r, cy + Math.sin(a) * r, rr(10, 40)); g.addColorStop(0, 'rgba(5,3,2,.45)'); g.addColorStop(1, 'rgba(5,3,2,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); }
  const hd = hbx.getImageData(0, 0, S, S).data, ai = x.getImageData(0, 0, S, S), ad = ai.data; const nc = document.createElement('canvas'), rc = document.createElement('canvas'); nc.width = nc.height = rc.width = rc.height = S;
  const ni = nc.getContext('2d').createImageData(S, S), ri = rc.getContext('2d').createImageData(S, S), nd = ni.data, rd = ri.data, k = 2.2; /* eve25: the joints are real geometry now; the normal map only carries a subtle stone grain (was 18) */
  for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) { const i = (yy * S + xx) * 4, hv = hd[i], xl = hd[(yy * S + Math.max(0, xx - 1)) * 4], xr = hd[(yy * S + Math.min(S - 1, xx + 1)) * 4], yu = hd[(Math.max(0, yy - 1) * S + xx) * 4], yd = hd[(Math.min(S - 1, yy + 1) * S + xx) * 4];
    const dx = (xl - xr) / 255 * k, dy = (yd - yu) / 255 * k, l = Math.hypot(dx, dy, 1); nd[i] = (dx / l * .5 + .5) * 255; nd[i + 1] = (dy / l * .5 + .5) * 255; nd[i + 2] = (1 / l * .5 + .5) * 255; nd[i + 3] = 255;
    const e = (hv - 150) / 105, aoK = Math.min(1, Math.max(0, (wd[i] - 70) / 115)), ao = .06 + .94 * aoK * aoK * (3 - 2 * aoK), m = (e < 0 ? Math.max(.02, 1 + e * 1.05) : 1 + e * .25) * ao; /* eve24: near-black grooves */ ad[i] = Math.min(255, ad[i] * m); ad[i + 1] = Math.min(255, ad[i + 1] * m); ad[i + 2] = Math.min(255, ad[i + 2] * m);
    const r = e < 0 ? 255 : Math.max(.86, Math.min(1, .92 - e * .1)) * 255; /* eve24: less shiny stones */ rd[i] = rd[i + 1] = rd[i + 2] = r; rd[i + 3] = 255; }
  x.putImageData(ai, 0, 0); nc.getContext('2d').putImageData(ni, 0, 0); rc.getContext('2d').putImageData(ri, 0, 0);
  const t = (cv, s) => { const q = new THREE.CanvasTexture(cv); if (s) q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 8; return q; };
  noiseLayer(gx, 1024, 1024, 6, .35, 'multiply');
  return { map: t(c, true), normalMap: t(nc), roughnessMap: t(rc), emissiveMap: t(gm, true), tiles, cR };
}
function sideBlocks(R, h) { const W = 4096, H = 96, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#0f0a07'; x.fillRect(0, 0, W, H);
  for (let row = 0; row < 2; row++) { let px = row * 20; while (px < W) { const w = rr(40, 70); x.fillStyle = ['#2e2319', '#27201a', '#33271c'][Math.floor(rnd() * 3)]; x.fillRect(px + 2, row * H / 2 + 2, w - 4, H / 2 - 4); px += w; } }
  noiseLayer(x, W, H, 8, .3, 'multiply'); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(2, 1); return t; }
/* eve25: the dais top as REAL tiles. Every paver (the same list the texture is painted from) becomes a slightly bevelled block whose top sits exactly where the old flat
   top sat (y = TOP + .01, so beasts / braziers / the rings still stand on it); between them are recessed joints (.7 wide, DEPTH deep) with dark walls (vertex-colour
   gradient, darkest at the floor) and a near-black floor. All tiles are merged into one mesh and all walls into another, so the whole thing is 3 draw calls. */
function daisGeo(tiles, R, cR, DEPTH) {
  const B = .07, J = .35, tp = [], tu = [], wp = [], wc = []; let seed = 2025; const lr = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296; // local PRNG: the shared one is left untouched
  const pt = (r, a) => [Math.cos(a) * r, -Math.sin(a) * r];
  const emit = (P, a, b, c, out, colF) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nx * out[0] + ny * out[1] + nz * out[2] < 0) { const t = b; b = c; c = t; }
    for (const v of [a, b, c]) { P.push(v[0], v[1], v[2]); if (colF) colF(v); } };
  const TOPC = [.016, .011, .008], EDGEC = [.03, .021, .014], BOTC = [.003, .002, .0015];
  tiles.forEach(([r0, r1, a0, a1, worn]) => {
    const rim = r1 > R - .1, R0 = r0 + J, R1 = rim ? r1 : r1 - J, gI = J / r0, gO = J / R1, N = Math.max(1, Math.ceil((a1 - a0) / .05)), h = worn ? -.05 : 0;
    const loop = (ins, z) => { const O = [], I = []; const rO = R1 - ins, rI = R0 + ins; for (let k = 0; k <= N; k++) { const t = k / N; O.push([...pt(rO, a0 + gO + ins / rO + (a1 - a0 - 2 * (gO + ins / rO)) * t), z]); I.push([...pt(rI, a0 + gI + ins / rI + (a1 - a0 - 2 * (gI + ins / rI)) * t), z]); } return { O, I }; };
    const T = loop(B, h), E = loop(0, h - B), F = loop(0, h - DEPTH); const cx = (T.O[0][0] + T.O[N][0] + T.I[0][0] + T.I[N][0]) / 4, cy = (T.O[0][1] + T.O[N][1] + T.I[0][1] + T.I[N][1]) / 4;
    const outTo = (m, up) => [m[0] - cx, m[1] - cy, up];
    /* eve27: the bevel + joint walls are ONE dark, shadow-receiving mesh (no texture / emissive on the chamfer: that was the bright cream outline along every joint).
       Vertex colour: EDGEC at the very rim of the tile (a faint stone edge), TOPC just below, falling to BOTC at the joint floor. */
    const colF = v => { let c; if (v[2] > h - B + 1e-4) { const u = Math.min(1, Math.max(0, (v[2] - (h - B)) / B)); c = [0, 1, 2].map(i => TOPC[i] + (EDGEC[i] - TOPC[i]) * u); }
      else { const f = Math.min(1, Math.max(0, (v[2] - (h - DEPTH)) / (DEPTH - B))), q = f * f * f; c = [0, 1, 2].map(i => BOTC[i] + (TOPC[i] - BOTC[i]) * q); } wc.push(c[0], c[1], c[2]); };
    const addTop = (a, b, c, out) => emit(tp, a, b, c, out), addCh = (a, b, c, out) => emit(wp, a, b, c, out, colF); const mid = (...v) => [v.reduce((q, w) => q + w[0], 0) / v.length, v.reduce((q, w) => q + w[1], 0) / v.length];
    for (let k = 0; k < N; k++) { // top face
      addTop(T.O[k], T.O[k + 1], T.I[k + 1], [0, 0, 1]); addTop(T.O[k], T.I[k + 1], T.I[k], [0, 0, 1]);
      // chamfer: outer arc, inner arc
      for (const [A, Bq, A2, B2] of [[T.O[k], T.O[k + 1], E.O[k], E.O[k + 1]], [T.I[k], T.I[k + 1], E.I[k], E.I[k + 1]]]) { const m = mid(A, Bq, A2, B2); addCh(A, Bq, B2, outTo(m, 2)); addCh(A, B2, A2, outTo(m, 2)); }
    }
    for (const [A, A2] of [[[T.O[0], T.I[0]], [E.O[0], E.I[0]]], [[T.O[N], T.I[N]], [E.O[N], E.I[N]]]]) { const m = mid(A[0], A[1], A2[0], A2[1]); addCh(A[0], A[1], A2[1], outTo(m, 2)); addCh(A[0], A2[1], A2[0], outTo(m, 2)); }
    // walls (dark): from the chamfer edge down to the joint floor
    const wall = (a, b, fa, fb) => { const m = mid(a, b, fa, fb), out = outTo(m, 0); emit(wp, a, b, fb, out, colF); emit(wp, a, fb, fa, out, colF); };
    for (let k = 0; k < N; k++) { wall(E.O[k], E.O[k + 1], F.O[k], F.O[k + 1]); wall(E.I[k], E.I[k + 1], F.I[k], F.I[k + 1]); }
    wall(E.O[0], E.I[0], F.O[0], F.I[0]); wall(E.O[N], E.I[N], F.O[N], F.I[N]);
  });
  // flat centre disc (under the drum; its quarter-split texture is kept)
  const cg = new THREE.CircleGeometry(Math.min(47.2, 47.4), 96).toNonIndexed(), cp = cg.attributes.position.array; for (let i = 0; i < cp.length; i += 3) tp.push(cp[i], cp[i + 1], cp[i + 2]);
  for (let i = 0; i < tp.length; i += 3) tu.push((tp[i] / R + 1) / 2, (tp[i + 1] / R + 1) / 2);
  const top = new THREE.BufferGeometry(); top.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); top.setAttribute('uv', new THREE.Float32BufferAttribute(tu, 2)); top.computeVertexNormals();
  const wl = new THREE.BufferGeometry(); wl.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wl.setAttribute('color', new THREE.Float32BufferAttribute(wc, 3)); wl.computeVertexNormals();
  return { top, wl };
}
function dais2(R) {
  const g = new THREE.Group(), { tiles, cR, ...m } = daisTexture(R), DEPTH = .5, Y = TOP + .01, ROT = -Math.PI / 2;
  const { top: tg, wl } = daisGeo(tiles, R, cR, DEPTH);
  /* eve25: tile faces: matte cut stone (metalness .02, roughness map ~.92, env .05), subtle grain only (normalScale 1.0, normal strength 2.2; was 2.3 x 18) */
  const top = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ ...m, color: 0x6e6862, emissive: 0x6a4e22, emissiveIntensity: .55, metalness: .02, roughness: 1, envMapIntensity: .05, normalScale: new THREE.Vector2(1, 1) }));
  top.rotation.x = ROT; top.position.y = Y; top.receiveShadow = true; g.add(top);
  const walls = new THREE.Mesh(wl, new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 0 })); walls.rotation.x = ROT; walls.position.y = Y; walls.receiveShadow = true; g.add(walls);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 96), new THREE.MeshStandardMaterial({ color: 0x060403, roughness: 1, metalness: 0, envMapIntensity: 0 })); floor.rotation.x = ROT; floor.position.y = Y - DEPTH; floor.receiveShadow = true; g.add(floor);
  const side = new THREE.Mesh(new THREE.CylinderGeometry(R, R + .6, TOP, 160, 1, true), new THREE.MeshStandardMaterial({ map: sideBlocks(R, TOP), metalness: .4, roughness: .7 })); side.position.y = TOP / 2; side.receiveShadow = true; g.add(side);
  g.userData.tris = (tg.attributes.position.count + wl.attributes.position.count + 96 * 3) / 3;
  return g;
}

function build() {
  SEED = 7;
  const root = new THREE.Group(); root.position.z = CZ; add(root);
  const dai = dais2(94); dai.position.z = CZ; add(dai);
  const stack = new THREE.Group(); root.add(stack); const spin = new THREE.Group(); stack.add(spin);
  let gapMat, coreMat; // eve8: assigned below as a lit dark-bronze standard material (was an unlit pure-black MeshBasicMaterial with fog:false/toneMapped:false: ignored every light so it read as a void)
  const capMat = new THREE.MeshStandardMaterial({ color: 0x3a2b1d, roughness: .55, metalness: .8 }), endMat = new THREE.MeshStandardMaterial({ color: 0x2c2117, map: END_TEX, bumpMap: END_TEX, bumpScale: 1.6, roughness: .9, metalness: .25, envMapIntensity: .12, fog: false, side: THREE.DoubleSide }); /* eve20: slot walls get a dark cast-bronze / stone grain (still deep in shadow) */ /* eve17d: the slot walls (ring end faces) were the light surface Victor marked - now deep shadow */
  relMat(T.gold); capMat.map = grimeTex;
  gapMat = coreMat = new THREE.MeshStandardMaterial({ color: 0x150e09, roughness: .66, metalness: .6, map: grimeTex, side: THREE.DoubleSide }); coreMat = new THREE.MeshBasicMaterial({ color: 0x040303, fog: false, toneMapped: false, side: THREE.DoubleSide }); /* eve18: the slot's visible back is the CORE cylinder (tint test: it turns magenta) - a lit material picked up the warm lights and read as medium brown, so it is unlit near-black now */ /* eve17b: no fog either - the scene haze was what lifted the slot to grey-brown */ /* eve17: near-black deep shadow (no metal reflections, no grime map) */ /* eve16: the open slot's back wall (core) much darker */
  const A0 = 0, A1 = END1 * D2R, C0 = (SLOT1 - 360) * D2R; // ring arc 0..338 deg; start cap -12..0 deg; slot 338..348
  let y = 0;
  const gap = r => { solidArc({ Rin: RC, Rout: r - 2.2, h: GAP, a0: C0, a1: A1, segs: 240, bevel: .05, edge: .2, rows: 1, sideMat: gapMat, capMat: gapMat, endMat: gapMat }).forEach(m => { m.position.y = y + GAP / 2; m.renderOrder = 40; m.castShadow = false; spin.add(m); }); y += GAP; };
  const rings = []; const ring = (R, h, paint, nChips, maxD, capPaint, capStar, rid) => { const rg = new THREE.Group(); rg.userData = { rid, R, h, y0: y }; spin.add(rg); rings.push(rg);
    const chips = makeChipsV4(nChips, maxD); const W = PXW, Hh = Math.round(W * h / (2 * Math.PI * R));
    const cracks = chips.map(c => [c.a / (2 * Math.PI) * W, c.edge ? 2 : Hh - 2, rr(Hh * .25, Hh * .8), c.edge ? Math.PI / 2 + rr(-.6, .6) : -Math.PI / 2 + rr(-.6, .6)]);
    for (let i = 0; i < Math.ceil(nChips / 3); i++) cracks.push([rnd() * W * .9, rr(0, Hh), rr(Hh * .2, Hh * .5), rr(0, 6.3)]);
    const maps = ringMaps(R, h, { paint, cracks, lip: h > 10 ? .55 : .35, normal: h > 10 ? 3.4 : 2.6 });
    const cover = rid === 'L' ? null : SPANS[rid].cells.map(c => [c[0] <= -605 ? 0 : phiOf(c[0]), c[1] >= 2200 ? END1 : phiOf(c[1])]); rg.userData.cover = cover;
    const disp = makeDisp(R, h, chips, h > 10 ? .7 : .45, END0 + .5, END1, cover);
    solidArc({ Rin: RC, Rout: R, h, a0: A0, a1: A1, segs: h > 10 ? 900 : 2600, rows: h > 10 ? 10 : 4, sideMat: ringMat(maps), capMat, endMat, disp }).forEach(m => { m.position.y = y + h / 2; rg.add(m); });
    // start cap: a raised bronze block with its plaque
    const cm = capMaps(12 * D2R * (R + .45), h, capPaint);
    solidArc({ Rin: RC, Rout: R + .45, h, a0: C0, a1: 0, segs: 40, rows: 2, sideMat: ringMat(cm, { metalness: .82 }), capMat, endMat, uA0: C0, uA1: 0 }).forEach(m => { m.position.y = y + h / 2; m.userData.cap = 1; rg.add(m); });
    if (capStar) { const s = starShape(h * .13, 8); const g = new THREE.ExtrudeGeometry(s, { depth: .45, bevelEnabled: true, bevelThickness: .12, bevelSize: .08, bevelSegments: 2 }); g.translate(0, y + h * .62, 0); bend(g, R + .45, C0 / 2); const m = new THREE.Mesh(g, relMat(T.gold)); m.castShadow = m.receiveShadow = true; m.userData.cap = 1; rg.add(m); }
    const y0 = y; y += h; return y0;
  };
  const capS = title => u => { const { W, H, ppu } = u; engrave(u, title, W / 2, H / 2 + 1, H * .46, { align: 'center', maxW: W * .86, col: '#ecd49a', depth: 104 }); };
  const capL = u => { const { W, H, ppu } = u; const yOf = yl => (L_H - yl) * ppu;
    engrave(u, L('DANIEL 2'), W / 2, yOf(19.2), ppu * 1.5, { align: 'center', maxW: W * .84, col: '#ecd49a', depth: 104 });
    engrave(u, L('BEGINNING'), W / 2, yOf(8.6), ppu * 1.55, { align: 'center', maxW: W * .86, col: '#f3dca4', depth: 104 });
    engrave(u, L('605 BC'), W / 2, yOf(5.6), ppu * 2.3, { align: 'center', maxW: W * .86, col: '#f3dca4', depth: 104 });
    engrave(u, L('Daniel 1:1'), W / 2, yOf(3.2), ppu * 1.05, { align: 'center', maxW: W * .86, col: '#dcc28a', weight: 600, depth: 104 }); };
  BELOW.forEach(id => { ring(R_S, S_H, paintS(id), 2, .9, capS(L(SPANS[id].title)), false, id); gap(R_S); });
  // eve9: capStar off for the main ring (the star above 'BEGINNING' is gone; space left empty)
  const yL = ring(R_L, L_H, paintMain(), 9, 2.0, capL, false, 'L'); const LG = rings[rings.length - 1]; gap(R_S);
  ABOVE.forEach(id => { ring(R_S, S_H, paintS(id), 2, .9, capS(L(SPANS[id].title)), false, id); gap(R_S); });
  const H = y;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(RC, RC, H + .2, 96), coreMat); core.position.y = H / 2; core.renderOrder = 40; spin.add(core);
  // raised era titles + flanking emblems on the main ring
  let ROMEX = null; const SZ = {}; KING.forEach(k => { const a0 = phiOf(k.y0) * D2R, a1 = phiOf(k.y1) * D2R, arcLen = (a1 - a0) * R_L, probe = textShapes(k.name, 1), flank = arcLen > 30; let size = Math.min(6.2, (arcLen * (flank ? .78 : .9)) / (probe.width + (flank ? 3.2 : 0))); if (k.fade) size = Math.min(size, 3.6); SZ[k.id] = size; });
  { /* eve13: Babylon, Medo-Persia and Greece share one size; Rome and the Divided Kingdoms stay larger, a bit smaller than before */ const S3 = Math.min(SZ.babylon, SZ.persia, SZ.greece); ['babylon', 'persia', 'greece'].forEach(id => (SZ[id] = S3)); ['rome', 'divided'].forEach(id => (SZ[id] = Math.max(S3 * 1.05, SZ[id] * .86))); SZ.rome *= .85; /* eve17: ROME -15% (was tight against the years) */ }
  KING.forEach(k => {
    const a0 = phiOf(k.y0) * D2R, a1 = phiOf(k.y1) * D2R, arcLen = (a1 - a0) * R_L, ac = (a0 + a1) / 2;
    const size = SZ[k.id];
    const t = textShapes(k.name, size), mat = relMat(ERA_T[k.id], .25), yc = (k.id === 'rome' || k.id === 'divided') ? yL + 12.0 - SZ.rome * .36 + 1.1 : yL + 12.0 - size * .36 + (k.fade ? STONE_UP : 0); /* eve20: ROME up a bit, off the years line; DIVIDED KINGDOMS on the same baseline */ /* eve11/eve12: names sit just above the year + metal line (band below kept free for illustrations) */
    LG.add(raised(t.shapes, Math.max(.55, size * .16), R_L, ac, yc, mat, t.width / 2));
    if (RELIEFS[k.id]) { // v13: centre the relief vertically between the top of the era name and the top edge of the L band
      let hR = 5.0; const wMax = arcLen * .9; if (hR * RELIEFS[k.id] > wMax) hR = wMax / RELIEFS[k.id];
      const nameTop = yc + .722 * size + Math.max(.55, size * .16) * .22;
      LG.add(reliefBand(k.id, R_L, ac, (nameTop + yL + L_H) / 2, 5.0, wMax, mat)); if (k.id === 'rome') ROMEX = { ac, y: (nameTop + yL + L_H) / 2 }; }
    const er = size * .52, dx = t.width / 2 + er * 1.9, sh = k.id === 'babylon' ? s => crescentShape(er) : s => starShape(er * .9);
    // v12: the flanking star / crescent ornaments beside the era names are removed
  });
  const fixed = new THREE.Group(); stack.add(fixed);
  const p1 = blockDisc(R_S + 1.2); p1.position.y = H - .5; fixed.add(p1); // rim block tops ~H+1.6, inner pavers ~H+1.0
  // v5 marker: matte bronze pyramid pushed to the wall; a small housing with a lit slit sends a beam up the drum face ("you are here")
  const mk = makeMarker(); mk.scale.setScalar(.36); mk.position.set(0, TOP + 1.0, CZ + R_L + 1.4); add(mk); // eve10: sunk ~0.4 into the dais
  const mkGlow = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 16; i++) { const r = i / 16, e = Math.exp(-r * r * 4.2) * (1 - r); g.addColorStop(r, `rgba(255,${Math.round(150 + 50 * e)},${Math.round(60 + 60 * e)},${(.75 * e).toFixed(3)})`); } /* eve16: gaussian falloff, no visible edge */ x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mkTex(c), color: 0xffd9a0, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); sp.scale.set(9.5, 7.2, 1); sp.position.set(0, TOP + 1.9, CZ + R_L + .75); /* eve12: glow sits BEHIND the marker (from the camera) so the triangle reads as a silhouette against it */ sp.renderOrder = 45; sp.visible = false; add(sp); return sp; })(); // eve10: soft glow where the marker meets the drum wall
  mk.children[0].material = new THREE.MeshStandardMaterial({ color: 0x3d2e20, roughness: .72, metalness: .45, map: grimeTex });
  const bt = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 512; const x = c.getContext('2d'); const im = x.createImageData(128, 512);
    for (let yy = 0; yy < 512; yy++) for (let xx = 0; xx < 128; xx++) { const u = (xx - 63.5) / 64, v = 1 - yy / 511; const core = Math.exp(-u * u / .006), wing = Math.exp(-u * u / .09) * .35; const fall = Math.pow(1 - v, .5) * .75 + .25 * Math.exp(-v * 9); const a = Math.min(1, (core + wing) * fall); const i = (yy * 128 + xx) * 4; im.data[i] = 255; im.data[i + 1] = 214 + 30 * core; im.data[i + 2] = 150 + 70 * core; im.data[i + 3] = a * 255; }
    x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const beamMat = new THREE.MeshBasicMaterial({ map: bt, color: 0xffc888, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
  const hair = new THREE.Group(); hair.position.set(0, TOP + .05, CZ + R_L + .7); add(hair); const BH = H - .1;
  [[2.2, 0, 1], [2.2, Math.PI / 2, .5], [5.5, 0, .35]].forEach(([w, ry, op]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, BH), beamMat.clone()); m.material.opacity = .8 * op; m.geometry.translate(0, BH / 2, 0); m.rotation.y = ry; m.renderOrder = 45; hair.add(m); });
  const beamL = new THREE.SpotLight(0xffc37a, 170, 120, THREE.MathUtils.degToRad(1.6), .6, 1.2); beamL.position.set(0, TOP + 1, CZ + R_L + 9); beamL.target.position.set(0, TOP + H + 2, CZ + R_L - 1.5); add(beamL); add(beamL.target); hair.userData.light = beamL;
  // v6: flat plaque at the top of the beam, centred on it, fixed in world space facing outward
  const lblMat = new THREE.MeshBasicMaterial({ transparent: true, fog: false, toneMapped: false, alphaTest: .004 }); const lbl = new THREE.Mesh(new THREE.PlaneGeometry(26, 7.6), lblMat); lbl.renderOrder = 46; lbl.position.set(0, TOP + H + 7.2, CZ + R_L + 1.6); add(lbl);
  const glow = new THREE.PointLight(0xffb050, 14, 8, 1.8); glow.position.set(0, TOP + 1.2, CZ + R_L + 1.2); add(glow);
  const hl = new THREE.Group(); hl.visible = false;
  const key = new THREE.SpotLight(0xffd2a0, 16, 0, THREE.MathUtils.degToRad(17), .55, 0); key.position.set(-70, 175, 185); key.target.position.set(0, 24, CZ); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .04; key.shadow.camera.near = 50; key.shadow.camera.far = 600; add(key); add(key.target);
  const hpl = new THREE.SpotLight(0xffd6a0, 15, 0, THREE.MathUtils.degToRad(26), 1, 0); hpl.position.set(-8, 50, CZ + R_L + 64); hpl.target.position.set(4, TOP + L_H * .5, CZ + R_L); hpl.visible = false; add(hpl); add(hpl.target); // eve8: History - a soft warm light that falls on the raised ring's name panel (and spills toward the beast beside it);
  const rimL = new THREE.DirectionalLight(0xffa860, 1.3); rimL.position.set(40, 160, -120); add(rimL); built_rimL = rimL;
    // merged: AD 27 dove relief (displaced plane like the kingdom reliefs) on the 70-weeks ring, straddling the AD 27 mark
  const W70 = rings.find(r => r.userData.rid === 'w70'); let dove = null;
  if (false && W70) { /* eve11: dove relief removed for now */ const u = W70.userData, dh = u.h * .7; dove = reliefBand('dove', u.R + .05, phiOf(27) * D2R, u.y0 + u.h / 2, dh, dh * 1.7); dove.material.color.set(0xc89868); dove.material.displacementScale = .45; W70.add(dove); }
  // merged: cross of light at AD 31 on the main band, as if cast by the beam (additive, soft; shown by apply() only from AD 31 on)
  const CROSS_W = 1024, CROSS_H = 640; /* eve20: canvas aspect matches the plane exactly (no stretch); eve21: wider canvas for three crosses */
  const lightFigure = (x, cx, top, bot, armsY, arm, bar, k, rays) => { /* one figure of light: upright + crossbar (a cross, or a standing person with arms out) */
    const cy = armsY; const S = k;
    const halo = x.createRadialGradient(cx, cy, 0, cx, cy, 250 * S); halo.addColorStop(0, `rgba(255,180,90,${.9 * S})`); halo.addColorStop(.3, `rgba(240,145,55,${.45 * S})`); halo.addColorStop(.7, `rgba(220,120,40,${.12 * S})`); halo.addColorStop(1, 'rgba(220,120,40,0)'); x.fillStyle = halo; x.fillRect(cx - 260, cy - 260, 520, 520);
    if (rays) { x.save(); x.translate(cx, cy); const N = 40; for (let q = 0; q < N; q++) { const a = q / N * Math.PI * 2 + (q % 2) * .05, len = (q % 4 === 0 ? 245 : q % 2 ? 150 : 205) * S, wdt = q % 4 === 0 ? 2.4 : 1.4; x.rotate(a); const g = x.createLinearGradient(0, 0, len, 0); g.addColorStop(0, 'rgba(255,225,160,1)'); g.addColorStop(.35, 'rgba(255,190,100,.5)'); g.addColorStop(1, 'rgba(255,160,70,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -wdt); x.lineTo(len, 0); x.lineTo(0, wdt); x.closePath(); x.fill(); x.rotate(-a); } x.restore(); }
    const beam = (x0, y0, w, h, blur, col) => { x.save(); x.filter = `blur(${blur}px)`; x.fillStyle = col; x.fillRect(x0, y0, w, h); x.restore(); };
    const f = Math.max(.55, S);
    beam(cx - 32 * f, top - 6, 64 * f, bot - top + 12, 26 * f, 'rgba(255,170,70,.55)'); beam(cx - arm - 6, cy - 32 * f, arm * 2 + 12, 64 * f, 26 * f, 'rgba(255,170,70,.55)');
    beam(cx - bar / 2 - 6, top + 4, bar + 12, bot - top - 8, 10 * f, 'rgba(255,196,110,.85)'); beam(cx - arm + 4, cy - bar / 2 - 6, arm * 2 - 8, bar + 12, 10 * f, 'rgba(255,196,110,.85)');
    beam(cx - 5 * f, top + 16 * f, 10 * f, bot - top - 32 * f, 3, 'rgba(255,236,190,.95)'); beam(cx - arm + 14 * f, cy - 5 * f, arm * 2 - 28 * f, 10 * f, 3, 'rgba(255,236,190,.95)');
    const R = 64 * f, core = x.createRadialGradient(cx, cy, 0, cx, cy, R); core.addColorStop(0, `rgba(255,255,250,${S})`); core.addColorStop(.3, `rgba(255,240,200,${.85 * S})`); core.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = core; x.fillRect(cx - R, cy - R, R * 2, R * 2); };
  const mkCross = () => { const c = document.createElement('canvas'); c.width = CROSS_W; c.height = CROSS_H; const x = c.getContext('2d'); x.globalCompositeOperation = 'lighter';
    /* eve20: reference proportions - upright ~1.7x the crossbar width, crossbar 1/3 down; visible starburst + broad amber halo, white-hot centre */
    /* eve21: Golgotha - three crosses: the large one in the centre, two smaller ones either side standing on the same ground */
    const bot = 570; /* eve22: back to ONE cross of light; the three crosses are now engraved on the ring at AD 31 */
    { const cx = 512, top = 70, cy = top + (bot - top) / 3; lightFigure(x, cx, top, bot, cy, Math.round((bot - top) / 1.7 / 2), 20, 1, true); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const mkPerson = () => { /* eve22: present-day stop - an OUTLINED standing person of light (glowing contour, not filled), arms down at the sides */ const c = document.createElement('canvas'); c.width = CROSS_W; c.height = CROSS_H; const x = c.getContext('2d'); x.globalCompositeOperation = 'lighter';
    const cx = 512, top = 120, bot = 610, cy = top + (bot - top) * .4;
    const halo = x.createRadialGradient(cx, cy, 0, cx, cy, 250); halo.addColorStop(0, 'rgba(255,180,90,.42)'); halo.addColorStop(.35, 'rgba(240,145,55,.2)'); halo.addColorStop(.75, 'rgba(220,120,40,.05)'); halo.addColorStop(1, 'rgba(220,120,40,0)'); x.fillStyle = halo; x.fillRect(0, 0, CROSS_W, CROSS_H);
    /* eve30: Victor's reference - a young man seen from behind, standing straight, arms at his sides, loose short-sleeve shirt and trousers, head tilted up a little */
    /* eve31: less stiff - the two sides differ (right arm hangs a touch away from the body, shirt tail flares a little more on the right, left foot slightly in), head a little off-centre and tilted */
    const P = [[12, 74], [17, 86], [50, 94], [66, 101], [77, 117], [84, 170], [75, 176], [74, 212], [71, 250], [74, 264], [69, 280], [60, 282], [56, 264], [57, 218], [58, 186], [58, 236], [55, 246], [48, 250], [46, 334], [44, 440], [50, 466], [46, 480], [16, 480], [12, 466], [8, 334], [3, 264]];
    const PL = [[12, 74], [16, 86], [46, 96], [62, 103], [72, 119], [78, 172], [69, 177], [66, 214], [64, 252], [66, 266], [61, 280], [53, 281], [51, 264], [53, 218], [55, 186], [55, 234], [52, 242], [46, 246], [44, 332], [40, 440], [42, 466], [38, 480], [12, 480], [9, 466], [7, 332], [3, 262]];
    const contour = () => { x.beginPath(); x.moveTo(cx - P[0][0], top + P[0][1]); P.forEach(([dx, dy]) => x.lineTo(cx + dx, top + dy)); for (let q = PL.length - 1; q >= 0; q--) x.lineTo(cx - PL[q][0], top + PL[q][1]); x.closePath(); };
    const fig = (blur, col, w) => { x.save(); x.filter = `blur(${blur}px)`; x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round';
      /* head: slightly tall oval (tilted up), short tousled hair breaking the top outline */ x.beginPath(); const HD = 32; for (let q = 0; q <= 48; q++) { const t = q / 48 * Math.PI * 2, top_ = Math.cos(t) < -.15 ? 0 : 0; const tuft = Math.sin(t) < -.2 ? 3.5 * Math.max(0, Math.sin(q * 1.9)) * (-Math.sin(t)) : 0; const rx = 29 + tuft, ry = 37 + tuft + top_; const ex = Math.cos(t) * rx, ey = Math.sin(t) * ry, rt = -.09, px = cx + 4 + ex * Math.cos(rt) - ey * Math.sin(rt), py = top + 37 + ex * Math.sin(rt) + ey * Math.cos(rt); q ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); x.stroke(); contour(); x.stroke(); x.restore(); };
    fig(22, 'rgba(255,170,70,.55)', 26); fig(8, 'rgba(255,196,110,.85)', 11); fig(1.5, 'rgba(255,240,200,.95)', 4);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const crossH = 15.6, mkG = d => { const g = new THREE.PlaneGeometry(crossH * CROSS_W / CROSS_H * d, crossH * d); g.translate(0, yL + L_H * .66, 0); return g; }; /* eve20: crossing point sits above the raised ROME title */ /* eve19: +25% and lower, still above the ROME label */ /* eve17: bigger, flat, centred on the beam but floating in front of it (between the beam and the viewer) */ /* eve16: floats just off the ring above the ROME name (turns with the ring), away from the beam */ // eve7c: fixed to the front (where the beam falls), not to the turning ring: it stays visible at every stop from AD 31 on
  const crossFix = new THREE.Group(); crossFix.position.z = R_L + 7.5; stack.add(crossFix);
  const lightCross = new THREE.Mesh(mkG(1), new THREE.MeshBasicMaterial({ map: mkCross('rgba(255,240,210,.95)', '#ffffff'), color: 0xfff4e2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  const under = new THREE.Mesh(mkG(1.06), new THREE.MeshBasicMaterial({ map: mkCross('rgba(8,5,3,.95)', 'rgba(8,5,3,.95)'), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false })); under.renderOrder = 43; under.visible = false; under.userData.off = true; crossFix.add(under); lightCross.userData.under = under;
  lightCross.material.color.setRGB(1.35, 1.15, .9); /* eve17: brighter (not tone-mapped, additive) */ lightCross.renderOrder = 44; lightCross.visible = false; crossFix.add(lightCross);
  /* eve21: present-day figure: same treatment as the cross, lower than the cross (yL is the TOP of the stack, so .66 put it up by the statue's feet; .40 puts it on the main band, just below where the cross sits) */ const pg = new THREE.PlaneGeometry(crossH * CROSS_W / CROSS_H * .8, crossH * .8); pg.translate(0, yL + L_H * .40 - crossH * .3, 0); /* eve30: a little lower (was - crossH * .2) */ const lightNow = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: mkPerson(), color: 0xfff4e2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); lightNow.material.color.setRGB(1.35, 1.15, .9); lightNow.renderOrder = 44; lightNow.frustumCulled = false; /* eve21b: the plane's vertices are shifted in the geometry, so the stale bounding sphere culled it */ lightNow.visible = false; lightNow.userData.k = 0; crossFix.add(lightNow);
  // hook for the crucifixion cross (not built yet): an empty group on the 70-weeks ring at AD 31
  const crossSlot = new THREE.Group(); crossSlot.name = 'crossSlot'; if (W70) { const u = W70.userData, a = phiOf(31) * D2R; crossSlot.position.set(Math.sin(a) * (u.R + 1), u.y0 + u.h, Math.cos(a) * (u.R + 1)); crossSlot.rotation.y = a; W70.add(crossSlot); }
  return { root, spin, H, mk, mkGlow, hair, lbl, lblMat, glow, dai, key, hpl, rings, fogs: [], hl, beamL, dove, crossSlot, lightCross, lightNow, rimL, core };
}
const BEASTS = { lion: -72, bear: -44, leopard: 44, fourth: 72 };
function beastLight(id, lit) { for (const k in I) I[k].mats.forEach(m => m.userData.c0.setScalar(1.8)); } // v13: era lighting is done in podium-live (same look as the click highlight, 30% dimmer)
// merged: snapshot of everything apply() touches in the main scene, so leaving Prophecy restores the site exactly
let SNAP = null, REST = false, built_rimL = null;
function snapshot() { if (SNAP) return; SNAP = { statueY: statue.position.y, br: [...O.bowls, ...O.fires, ...O.lights].map(o => o.position.clone()), glyphUpd: window.glyphs && window.glyphs.update, glyphVis: window.glyphs ? window.glyphs.slots.map(q => q.sp.visible) : [],
  beasts: Object.fromEntries(Object.entries(I).map(([id, it]) => [id, { pos: it.holder.position.clone(), rotY: it.holder.rotation.y, sc: it.holder.scale.x, vis: it.holder.visible, mrot: it.model.rotation.y, my: it.model.position.y, pv: it.plinths.map(q => q.visible), ps: it.plinths.map(q => [q.scale.clone(), q.position.y]), c0: it.mats.map(m => m.userData.c0.clone()), bright: it.__bright }])) }; }
function restore() { if (!SNAP) return; const S = SNAP; statue.position.y = S.statueY; [...O.bowls, ...O.fires, ...O.lights].forEach((o, i) => o.position.copy(S.br[i]));
  if (window.glyphs) { window.glyphs.update = S.glyphUpd; window.glyphs.slots.forEach((q, i) => (q.sp.visible = S.glyphVis[i])); }
  for (const id in S.beasts) { const it = I[id], q = S.beasts[id]; it.holder.position.copy(q.pos); it.holder.rotation.y = q.rotY; it.holder.scale.setScalar(q.sc); it.holder.visible = q.vis; it.model.rotation.y = q.mrot; it.model.position.y = q.my; it.plinths.forEach((p, k) => { p.visible = q.pv[k]; p.scale.copy(q.ps[k][0]); p.position.y = q.ps[k][1]; }); it.mats.forEach((m, k) => m.userData.c0.copy(q.c0[k])); it.__bright = q.bright; }
  if (!REST) { O.plat.visible = true; O.planes.forEach(p => (p.visible = true)); if (O.rub) O.rub.visible = true; } O.map.position.z = O.mapZ; O.map.visible = true; SNAP = null; } // eve10: map back on leaving Prophecy
const hidden = new Map();
function suspend() { if (!built) return; if (built.align) built.align.prevS = 0; restore(); }
function resume() { snapshot(); }
const lerpA = (a, b, t) => a + (((b - a) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) * t - Math.PI * t; // shortest-way angle lerp (radians)
// ---- eve7c: History mode raises ONLY the empire-name ring (L) under the statue's feet and turns it so the empire in focus faces the camera
const HIST = { on: false, base: 0, ang: null };
// eve20: History spotlight - the panel in focus is lit from above by the existing History spot (hpl: tight cone, soft penumbra), the other
// panels dim through a lerped colour multiplier on the raised ring's materials (shader patch, angle-based), plus a faint additive light cone.
const HDIM = { uF0: { value: 0 }, uF1: { value: .5 }, uDim: { value: 0 } }; let hdimTo = [0, .5], hcone = null;
function hdimPatch(Lg) { Lg.traverse(o => { if (!o.isMesh) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!m || m.userData.hdim || !m.isMeshStandardMaterial) return; m.userData.hdim = 1; const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); Object.assign(sh.uniforms, HDIM);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vHdLp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHdLp = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vHdLp; uniform float uF0, uF1, uDim;\nfloat hdimIn() { float a = atan(vHdLp.x, vHdLp.y); if (a < 0.) a += 6.2831853; return smoothstep(uF0 - .045, uF0 + .045, a) * (1. - smoothstep(uF1 - .045, uF1 + .045, a)); }')
      .replace('#include <map_fragment>', '#include <map_fragment>\nfloat hdK = hdimIn(); diffuseColor.rgb *= mix(1. - .62 * uDim, 1. + .1 * uDim, hdK);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mix(1. - .75 * uDim, 1. + .15 * uDim, hdK);'); };
  const ck = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => ''; m.customProgramCacheKey = () => ck() + '|hdim'; m.needsUpdate = true; }); }); }
function hdimCone(b) { if (hcone) return hcone; const g = new THREE.CylinderGeometry(3.5, 16, 1, 48, 1, true); g.translate(0, -.5, 0);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uO: { value: 0 } },
    vertexShader: 'varying float vY; varying float vE; void main(){ vY = -position.y; vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.); vE = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uO; varying float vY; varying float vE; void main(){ float a = smoothstep(.05, .7, vY) * (1. - smoothstep(.8, 1., vY)) * pow(vE, 1.6); gl_FragColor = vec4(vec3(1., .82, .58) * a * uO, 1.); }' });
  hcone = new THREE.Mesh(g, m); hcone.renderOrder = 41; hcone.frustumCulled = false; hcone.visible = false; add(hcone); return hcone; }
function histEnd() { if (!HIST.on) return; HIST.on = false; const b = built; if (!b) return; b.spin.children.forEach(c => (c.visible = true)); b.key.visible = false; b.key.intensity = 16; b.hpl.visible = false; HDIM.uDim.value = 0; if (hcone) hcone.visible = false; b.spin.rotation.y = 0; b.rings.forEach(rg => (rg.position.y = 0)); b.root.position.y = TOP - (b.H + .03); statue.position.y = HIST.base; HIST.ang = null; }
// hr 0..1 = how far the ring has risen; mid = phi (deg on the drum scale) of the empire in focus; dt for the turn smoothing
function histApply(hr, mid, dt) { if (!built || (REST === false)) return; const b = built, H = b.H;
  if (hr <= .0005 && !HIST.on) return; if (SNAP) return; // Prophecy owns the podium while it is rising/active
  const Lg = b.rings.find(r => r.userData.rid === 'L');
  if (!HIST.on) { HIST.on = true; HIST.base = statue.position.y; b.spin.children.forEach(c => (c.visible = c === Lg || c === b.core)); hdimPatch(Lg); hdimCone(b); }
  if (HIST.ang === null) HIST.ang = mid; else { const d = ((mid - HIST.ang + 540) % 360) - 180; const k = 1 - Math.exp(-dt * 2.6); HIST.ang += d * k; if (Math.abs(d) < .02) HIST.ang = mid; } // shortest way round, eased
  b.key.visible = hr > .05; b.key.intensity = 16 * Math.min(1, hr) * .5; b.hpl.visible = hr > .05; b.hpl.intensity = 46 * Math.min(1, hr); // soft key on the raised ring while History runs (eve20: key lower, the spot carries the focus)
  { const yT = TOP - .03 + hr * (L_H + .03) - L_H * .5; b.hpl.position.set(0, yT + L_H * .5 + 64, CZ + R_L + 30); b.hpl.target.position.set(0, yT - 1, CZ + R_L); b.hpl.angle = THREE.MathUtils.degToRad(13); b.hpl.penumbra = .7;
    const kq = KING.find(k => mid >= phiOf(k.y0) - .01 && mid <= phiOf(Math.min(k.y1, 2200)) + .01) || KING[0]; hdimTo = [phiOf(kq.y0) * D2R, phiOf(Math.min(kq.y1, 2200)) * D2R];
    const kk = 1 - Math.exp(-dt * 3.2); HDIM.uF0.value += (hdimTo[0] - HDIM.uF0.value) * kk; HDIM.uF1.value += (hdimTo[1] - HDIM.uF1.value) * kk; HDIM.uDim.value += ((hr > .5 ? 1 : 0) - HDIM.uDim.value) * (1 - Math.exp(-dt * 1.6));
    if (hcone) { const P = b.hpl.position, T = new THREE.Vector3(0, yT - 3, CZ + R_L + 1.5), d = T.clone().sub(P); hcone.position.copy(P); hcone.scale.set(1, d.length(), 1); hcone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize()); hcone.visible = hr > .05; hcone.material.uniforms.uO.value = .032 * HDIM.uDim.value; } }
  b.spin.rotation.y = -HIST.ang * D2R; Lg.rotation.y = 0;
  Lg.position.y = H - (Lg.userData.y0 + L_H);
  b.root.position.y = TOP - (H + .03) + hr * (L_H + .03); statue.position.y = HIST.base + hr * L_H;
  if (hr <= .0005) histEnd(); }
function apply(s, year, phiShown, offs) {
  if (!built) built = build(); const b = built, H = b.H;
  if (REST && s <= .001 && !SNAP) { // round podium at rest (every mode outside Prophecy): the drum sits flush, the square site platform stays gone, nothing else is touched
    O.plat.visible = false; O.planes.forEach(p => (p.visible = false)); if (O.rub) O.rub.visible = false; b.root.position.y = TOP - (H + .03); b.dai.rotation.y = 0;
    b.mk.visible = b.mkGlow.visible = b.hair.visible = b.lbl.visible = b.glow.visible = b.key.visible = b.beamL.visible = false; b.hpl.visible = false; if (b.rimL) b.rimL.visible = false; if (b.align) { b.align.prevS = 0; b.align.seg = null; } if (b.lightCross) { b.lightCross.visible = false; b.lightCross.userData.k = 0; b.crossK = 0; } return true; }
  snapshot();
  O.plat.visible = false; O.planes.forEach(p => (p.visible = false)); if (O.rub) O.rub.visible = false;
  if (window.glyphs) { window.glyphs.update = () => {}; window.glyphs.slots.forEach(q => (q.sp.visible = false)); }
  b.root.position.y = TOP - (1 - s) * (H + .03); statue.position.y = SNAP.statueY + s * (TOP + 1.02 + H - SNAP.statueY); /* eve20: was TOP - .4 + H (toes ~1.4 sunk) */
  b.spin.rotation.y = -(phiShown ?? phiOf(year)) * Math.PI / 180; b.rings.forEach(rg => { const id = rg.userData.rid, st = offs && offs.__stag && offs.__stag[id]; rg.position.y = ((offs && offs.__rise && offs.__rise[id]) || 0) * (H + .03); rg.rotation.y = ((offs && offs[id]) || 0) + (st != null ? -(st - (phiShown ?? phiOf(year))) * Math.PI / 180 : 0); });
  const on = s > .5; /* eve13: every Prophecy light (key spot, beam, glow, rim), the beam shafts, the marker glow and the label ease in/out with the rise (s) - nothing is switched on or off at s = .5 */
  const lk = Math.max(0, Math.min(1, (s - .06) / .74)), lks = lk * lk * (3 - 2 * lk), lv = lks > .002; b.lk = lks;
  b.mk.visible = on || lv; b.mkGlow.visible = b.hair.visible = b.lbl.visible = b.glow.visible = b.key.visible = b.beamL.visible = lv; if (b.rimL) b.rimL.visible = lv;
  b.key.intensity = 16 * lks; if (b.rimL) b.rimL.intensity = 1.3 * lks; b.beamL.intensity = (b.beamI || 170) * lks; b.glow.intensity = (b.glowI || 14) * lks; b.mkGlow.material.opacity = .9 * lks; b.lblMat.opacity = lks;
  b.hair.children.forEach(m => { if (m.userData.op0 !== undefined) m.material.opacity = Math.min(1, (m.userData.opT !== undefined ? m.userData.opT : m.userData.op0) * lks); });
  // launch: redraw at most ~20 Hz while the year is scrubbing fast; once the year has settled (~90 ms unchanged) the final year is always drawn
  if (on && b._lk !== year) { const nowL = performance.now(); if (b._lkPend !== year) { b._lkPend = year; b._lkPendT = nowL; }
    if (b._lk === undefined || nowL - (b._lkT || 0) >= 50 || nowL - b._lkPendT >= 90) { b._lk = year; b._lkT = nowL; clearTimeout(b._lkTimer); b._lkTimer = 0; const k = kingAt(year); const note = L(year >= OPEN ? 'day and hour unknown · Matt 24:36' : EVENT[year] || ''); b.lblMat.map = year < -605 ? floatLabelTexture(L('DANIEL 2'), L('THE DREAM'), L('Nebuchadnezzar dreams · Dan 2:1')) : floatLabelTexture(year >= OPEN ? L('THE STONE') : year > NOW ? L('TIME NOT REVEALED') : L(yrTxt(year)), k.short.toUpperCase() + (k.part ? ' · ' + k.part : ''), note); b.lblMat.needsUpdate = true; } else if (!b._lkTimer) b._lkTimer = setTimeout(() => { b._lkTimer = 0; const pp = b._lkPend; b._lkPend = undefined; if (on && b._lk !== pp) { b._lkPend = pp; apply(s, pp, phiShown, offs); } }, 95); /* launch: if the year settles inside the throttle window, draw the final year once apply() stops being called */ }
  if (b._lkSeen !== b.lblMat.map) { b._lkSeen = b.lblMat.map; b._lkF = 3; } else if (b._lkF > 0) b._lkF--;
  b.lbl.visible = lv && on && !document.body.classList.contains('presenting') /* eve32: Presenter shows the year at the top, not on the beam */ && !!b.lblMat.map && !(b._lkF > 0) && !!(b.lblMat.map.image && b.lblMat.map.image.width); /* eve16: the plaque only shows once the podium is up and its new texture has had a few frames to upload (no white flash during the raise) */ /* eve15: never draw the label plane before its texture exists (an untextured MeshBasicMaterial is a plain white rectangle over the belly) */
  // v12: entering Prophecy (s: 0 -> 1) the outer dais (with its braziers) turns with the L ring and the four beasts slide from their old spots to the dais angle of their kingdom's name,
  // so each stands centred under its name and stays there while the stack rotates. s = 0 keeps the previous layout exactly.
  // v13: alignment travel is kept short. Dais angle D and beast angles are unwrapped continuously (never the long way round).
  // D follows the L ring (beasts stay under their names while stepping); on entering Prophecy it is chosen congruent to the ring angle (mod 360) as the small counter-clockwise (seen from above) offset.
  const Lg = b.rings.find(r => r.userData.rid === 'L'), angL = (-(phiShown ?? phiOf(year)) * D2R + (Lg ? Lg.rotation.y : 0)) / D2R; // degrees
  const wrap = a => ((a % 360) + 540) % 360 - 180; // (-180,180]
  // merged: every dais turn takes the short way (|turn| <= 180 deg). Entering: D = wrap(angL). Stepping: the dais tweens from where it is to the
  // final angle of the target year by the shortest arc, in step with the ring tween's progress (it does not follow the ring's long way round).
  const T = b.align || (b.align = { D: 0, prevS: 0, B: {}, seg: null });
  const angT = (-phiOf(year) * D2R + (Lg ? Lg.rotation.y : 0)) / D2R; // the L ring's final angle for the target year
  // eve9: the dais is LOCKED to the L ring (the ring that carries the kingdom names): D = ring angle + a constant 360-multiple chosen once on entry (the short way from rest).
  // Before, D tweened towards the target year by its own segment (re-started every frame during Play and while the ring's stagger offset moved), so the beasts stalled
  // and then caught up with a snap. Now beasts, braziers and dais turn frame-for-frame with the ring: same easing, same duration, no separate tween.
  if (s <= .001) { T.D = 0; T.prevS = 0; T.C = null; for (const id in BEASTS) T.B[id] = BEASTS[id]; }
  else {
    if (T.prevS <= .001 || T.C == null) T.C = wrap(angT) - angT;
    T.D = angL + T.C; T.prevS = s;
    for (const id in BEASTS) { const kk = KING.find(q => q.beast === id && q.id !== 'divided'); T.B[id] = (phiOf(kk.y0) + phiOf(kk.y1)) / 2 + T.D; }
  }
  window.__daisLog = { D: T.D, angT, angL, s };
  const dDeg = s * T.D;
  b.dai.rotation.y = dDeg * D2R;
  beastReset();
  /* eve10: braziers stay exactly where they are in the other modes (no Prophecy layout, so they never fly through the drum) */
  for (const id in BEASTS) { const w = T.B[id] === undefined ? BEASTS[id] : T.B[id], q = SNAP.beasts[id], t = w * D2R, it = I[id];
    it.model.rotation.y = q.mrot; if (s <= .001) { it.holder.position.copy(q.pos); it.holder.rotation.y = q.rotY; it.holder.scale.setScalar(q.sc); continue; }
    const p1x = Math.sin(t) * 72, p1z = CZ + Math.cos(t) * 72, r0 = Math.hypot(q.pos.x, q.pos.z - CZ), th0 = Math.atan2(q.pos.x, q.pos.z - CZ), th = lerpA(th0, t, s), r = r0 + (72 - r0) * s;
    it.holder.position.set(Math.sin(th) * r, q.pos.y + (TOP - q.pos.y) * s, CZ + Math.cos(th) * r); it.holder.scale.setScalar(q.sc); it.holder.rotation.y = lerpA(q.rotY + q.mrot, t - BS[id], s) - q.mrot; /* eve8: size never changes; the whole facing (holder + model) tweens the short way from the rest facing */ }
  { /* eve12: braziers ride the outer podium with the beasts: in Prophecy each sits midway between two beasts (ring-relative, so they turn with the ring), and they travel there on the same outward arc the beasts use (never through the drum); every other mode keeps the site's rest layout */
    const m = ['lion', 'bear', 'leopard', 'fourth'].map(id => T.B[id] === undefined ? BEASTS[id] : T.B[id]).sort((p, q) => p - q), tg = [(m[0] + m[1]) / 2, (m[1] + m[2]) / 2, (m[2] + m[3]) / 2, m[3] + (m[3] - m[2]) / 2];
    const nB = O.bowls.length; for (let i = 0; i < nB; i++) { const p0 = SNAP.br[i], r0 = Math.hypot(p0.x, p0.z - CZ), th0 = Math.atan2(p0.x, p0.z - CZ), th = lerpA(th0, tg[i % 4] * D2R, s), r = r0 + (72 - r0) * s, x = Math.sin(th) * r, z = CZ + Math.cos(th) * r;
      [O.bowls[i], O.fires[i], O.lights[i]].forEach(o => { if (o) { o.position.x = x; o.position.z = z; } }); } }
  { const lc = b.lightCross, want = on && (window.__crossWant ? window.__crossWant() : year === 31) ? 1 : 0; /* eve9: cross only at the AD 31 stop (see __crossWant in podium-live) */ lc.userData.k = (lc.userData.k || 0) + (want - (lc.userData.k || 0)) * .08; if (!want && lc.userData.k < .3) lc.userData.k = 0; /* eve21b: crosses fully gone once faded, never a dim copy away from AD 31 */ lc.material.opacity = Math.min(1, lc.userData.k * 1.25); if (lc.userData.under && !lc.userData.under.userData.off) { lc.userData.under.material.opacity = .55 * lc.userData.k; lc.userData.under.visible = lc.visible = lc.userData.k > .01; } lc.visible = lc.userData.k > .01; b.crossK = lc.userData.k; } if (b.lightNow) { const ln = b.lightNow, w2 = on && window.__nowWant ? window.__nowWant() : 0; ln.userData.k += (w2 - ln.userData.k) * .08; ln.material.opacity = Math.min(1, ln.userData.k * 1.25); ln.visible = ln.userData.k > .01; } /* eve21: present-day figure */
  if (s <= .001) restore(); else { beastLight(on ? kingAt(year).beast : null, on); { const mk = lks * lks * (3 - 2 * lks); O.map.position.z = O.mapZ + 64 * mk; O.map.visible = mk < .995; /* eve13: the map slides away/back smoothly with the rise instead of vanishing */ } } // eve10: no map in Prophecy (was pushed back 64 units and slid in/out) return true;
}
const EVENT = { '-539': 'Babylon falls to Cyrus · Dan 5:30–31', '-480': 'the ram pushes west · Dan 8:4', '-457': 'decree to rebuild Jerusalem · Ezra 7', '-331': 'Gaugamela · Dan 8:5, 21', 1496: 'alliances by marriage · Dan 2:43', '-605': "Nebuchadnezzar's accession · Dan 1:1", '-586': 'Jerusalem falls · 2 Kings 25:8–9', '-323': 'Alexander dies · Dan 8:8', '-301': 'four kingdoms after Ipsus · Dan 8:22', 508: 'the 1,290 and 1,335 years begin · Dan 12:11–12', 34: 'Stephen stoned · Acts 7:59–60', 70: 'Jerusalem destroyed · Luke 21:20', 538: 'the 1,260 years begin', 1844: 'the 2,300 days end · Daniel 8:14', 27: 'baptism · Luke 3:21–22', 31: 'the cross · Daniel 9:26–27', 1798: 'the 1,260 years end', [NOW]: 'you are here' };
function fogTick(t) { if (!built) return; built.fogs.forEach(sp => { const u = sp.userData, a = (u.a + t * u.w) * D2R; sp.position.x = Math.sin(a) * u.r; sp.position.z = Math.cos(a) * u.r; }); }
const hlLineMat = new LineMaterial({ color: 0xf0cc82, linewidth: 2.2, transparent: true, opacity: .4, depthTest: true, depthWrite: false, toneMapped: false, fog: false, worldUnits: false }); hlLineMat.resolution.set(innerWidth * devicePixelRatio, innerHeight * devicePixelRatio);
function setHL(rg, a0, a1) { const hl = built.hl; if (!rg) { hl.visible = false; return; } const u = rg.userData; hl.children.slice().forEach(c => { c.geometry.dispose(); hl.remove(c); });
  // v7: analytic rounded rectangle on the cylinder surface (independent of chips, dents, labels); offset outward past the raised relief
  const Ro = u.R + 1.6, hh = u.h / 2 - (u.h > 10 ? .7 : .28), dA = a1 - a0, halfW = dA / 2 * Ro, am = (a0 + a1) / 2;
  let r = Math.max(.3, Math.min(.085 * u.h, hh * .6, halfW * .45)); const rA = r / Ro;
  const pts = [], P = (a, y) => pts.push(Math.sin(a) * Ro, y, Math.cos(a) * Ro);
  const N = Math.max(8, Math.round(dA * 60)), C = 10;
  const arc = (ca, cy, s0, s1) => { for (let k = 0; k <= C; k++) { const t = s0 + (s1 - s0) * k / C; P(ca + Math.cos(t) * rA, cy + Math.sin(t) * r); } };
  // start bottom-left corner end, go up left edge
  P(a0, -hh + r); P(a0, hh - r);
  arc(a0 + rA, hh - r, Math.PI, Math.PI / 2);                       // top-left corner: from (a0, hh-r) to (a0+rA, hh)
  for (let i = 1; i <= N; i++) P(a0 + rA + (dA - 2 * rA) * i / N, hh);
  arc(a1 - rA, hh - r, Math.PI / 2, 0);                   // top-right: to (a1, hh-r)
  P(a1, -hh + r);
  arc(a1 - rA, -hh + r, 0, -Math.PI / 2);                            // bottom-right
  for (let i = 1; i <= N; i++) P(a1 - rA - (dA - 2 * rA) * i / N, -hh);
  arc(a0 + rA, -hh + r, -Math.PI / 2, -Math.PI);                 // bottom-left back to start
  pts.push(pts[0], pts[1], pts[2]);
  const lg = new LineGeometry(); lg.setPositions(pts); const ln = new Line2(lg, hlLineMat); ln.computeLineDistances(); ln.renderOrder = 47; ln.frustumCulled = false; hl.add(ln);
  if (hl.parent !== rg) rg.add(hl); hl.position.y = u.y0 + u.h / 2; hl.visible = true; }
window.__ab = { histApply, histEnd, get hist() { return HIST; }, get built() { return built; }, build() { if (!built) built = build(); return built; }, rest(v = true) { REST = v; if (v) { if (!built) built = build(); apply(0, NOW, phiOf(NOW), {}); } }, get SNAP() { return SNAP; }, fogTick, setHL, END0, END1, SLOT1, SPANS, kingAt, label(v) { if (built) built.lbl.visible = v; }, SC, phiOf, apply, KING, suspend, resume, restore, teardown() { restore(); added.forEach(o => o.parent && o.parent.remove(o)); added.length = 0; built = null; O.plat.visible = true; O.planes.forEach(p => (p.visible = true)); if (O.rub) O.rub.visible = true; O.map.position.z = O.mapZ; } };
export const ready = true;
