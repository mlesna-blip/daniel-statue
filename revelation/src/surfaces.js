import * as THREE from 'three';

// ---------------------------------------------------------------------------------------------
// Daniel 2 floor surfaces, ported for the linear Revelation corridor (no circular layout).
//  Surface 1  rough cracked stone            <- podium-ab.js blockTexture() (platform 1 wedge-paver stone: noise + cracks)
//  Surface 2  beveled square-ish pavers      <- podium-ab.js daisTexture() + daisGeo() (beasts' dais: dark joints, bevel AO, grain)
//  Surface 3  dark polished speckled stone   <- podium-ab.js blockTexture() grain, polished (low roughness, clear-coat sheen)
// ---------------------------------------------------------------------------------------------
function lcg(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function cnv(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
const g = v => `rgb(${v | 0},${v | 0},${v | 0})`;
function tex(c, rx = 1, ry = 1, srgb = false) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; }

// value-noise layers (stand-in for Daniel 2's noiseLayer, tileable)
function noiseLayer(ctx, W, H, cell, amt, op = 'source-over') {
  const R = lcg(cell * 7919 + W);
  const gw = Math.ceil(W / cell) + 2, gh = Math.ceil(H / cell) + 2; const grid = new Float32Array(gw * gh); for (let i = 0; i < grid.length; i++) grid[i] = R();
  const img = ctx.getImageData(0, 0, W, H); const d = img.data;
  const sm = t => t * t * (3 - 2 * t);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const fx = x / cell, fy = y / cell, ix = Math.floor(fx), iy = Math.floor(fy), tx = sm(fx - ix), ty = sm(fy - iy);
    const a = grid[iy * gw + ix], b = grid[iy * gw + ix + 1], c = grid[(iy + 1) * gw + ix], e = grid[(iy + 1) * gw + ix + 1];
    const v = (a + (b - a) * tx) * (1 - ty) + (c + (e - c) * tx) * ty; // 0..1
    const i = (y * W + x) * 4;
    if (op === 'multiply') { const m = 1 - amt * (1 - v); d[i] *= m; d[i + 1] *= m; d[i + 2] *= m; }
    else { const k = (v - .5) * 2 * amt * 255; d[i] += k; d[i + 1] += k; d[i + 2] += k; }
  }
  ctx.putImageData(img, 0, 0);
}
function crackPath(ctx, x, y, len, ang, R) {
  ctx.beginPath(); ctx.moveTo(x, y);
  let px = x, py = y;
  for (let s = 0; s < len; s += 6) { ang += (R() - .5) * .9; px += Math.cos(ang) * 6; py += Math.sin(ang) * 6; ctx.lineTo(px, py); if (R() < .12) { ctx.moveTo(px, py); } }
  ctx.stroke();
}

// height canvas -> normal + roughness maps (Daniel 2 pbrSet idea)
function pbrFromHeight(hc, { strength = 3, rBase = .8, rRange = .2, roughFromHeight = true } = {}) {
  const W = hc.width, H = hc.height; const src = hc.getContext('2d').getImageData(0, 0, W, H).data;
  const hgt = (x, y) => src[(((y + H) % H) * W + ((x + W) % W)) * 4] / 255;
  const [nc, nx] = cnv(W, H), [rc, rx] = cnv(W, H); const ni = nx.createImageData(W, H), ri = rx.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (hgt(x + 1, y) - hgt(x - 1, y)) * strength, dy = (hgt(x, y + 1) - hgt(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1); const i = (y * W + x) * 4;
    ni.data[i] = (-dx / l * .5 + .5) * 255; ni.data[i + 1] = (dy / l * .5 + .5) * 255; ni.data[i + 2] = (1 / l * .5 + .5) * 255; ni.data[i + 3] = 255;
    const h = hgt(x, y); const r = roughFromHeight ? rBase + rRange * (1 - h) : rBase + rRange * h;
    ri.data[i] = ri.data[i + 1] = ri.data[i + 2] = Math.min(255, r * 255); ri.data[i + 3] = 255;
  }
  nx.putImageData(ni, 0, 0); rx.putImageData(ri, 0, 0);
  return { normalMap: nc, roughnessMap: rc };
}

// ---------- Surface 1: rough cracked stone (platform 1 block stone, Daniel 2 blockTexture)
export function roughStoneMaps() {
  const N = 512, [c, x] = cnv(N), [b, y] = cnv(N); const R = lcg(17);
  x.fillStyle = '#6a5646'; x.fillRect(0, 0, N, N); noiseLayer(x, N, N, 24, .35, 'multiply'); noiseLayer(x, N, N, 4, .2, 'multiply');
  y.fillStyle = g(160); y.fillRect(0, 0, N, N); noiseLayer(y, N, N, 3, .25); noiseLayer(y, N, N, 16, .2);
  for (let i = 0; i < 26; i++) { const s0 = R(); y.strokeStyle = g(40); y.lineWidth = 1.6; crackPath(y, R() * N, R() * N, 40 + R() * 140, R() * 6.3, R); x.strokeStyle = 'rgba(12,8,5,.85)'; x.lineWidth = 1.4; crackPath(x, R() * N, R() * N, 30 + R() * 90, R() * 6.3, R); void s0; }
  // broken slab seams: irregular large plates
  for (let i = 0; i < 7; i++) { const yy = R() * N; y.strokeStyle = g(55); y.lineWidth = 3; crackPath(y, 0, yy, N * 1.1, (R() - .5) * .5, R); x.strokeStyle = 'rgba(10,7,5,.7)'; x.lineWidth = 2.4; crackPath(x, 0, yy + 2, N * 1.1, (R() - .5) * .5, R); }
  const pr = pbrFromHeight(b, { strength: 2.6, rBase: .78, rRange: .2 });
  return { map: tex(c, 1, 1, true), normalMap: tex(pr.normalMap), roughnessMap: tex(pr.roughnessMap), bump: tex(b) };
}

// ---------- Surface 2: beveled square-ish pavers (beasts' dais), laid as a straight running-bond grid
// tile = 1024 px covering 8 x 8 world units (pavers 2 x 2 units), joints .7 units -> same proportions as the dais tiles.
export function paverMaps() {
  const S = 1024, ppu = S / 8, [c, x] = cnv(S), [hc, hx] = cnv(S); const R = lcg(2025);
  const rr = (a, b) => a + R() * (b - a);
  x.fillStyle = '#080605'; x.fillRect(0, 0, S, S); hx.fillStyle = g(12); hx.fillRect(0, 0, S, S);
  const tonesD = ['#2a2420', '#25201c', '#2e2722', '#272220', '#221e1a'];
  const J = .7 * ppu, P = 2 * ppu;
  const tiles = [];
  for (let row = 0; row < 4; row++) for (let col = -1; col < 5; col++) {
    const x0 = col * P + (row % 2 ? P / 2 : 0), y0 = row * P;
    const worn = R() < .06; const hv = Math.round(worn ? rr(180, 212) - 25 : rr(178, 212));
    const tone = tonesD[Math.floor(R() * 5)];
    tiles.push([x0, y0, worn]);
    x.fillStyle = tone; x.fillRect(x0 + J / 2, y0 + J / 2, P - J, P - J);
    hx.fillStyle = g(hv); hx.fillRect(x0 + J / 2, y0 + J / 2, P - J, P - J);
    if (R() < .16) { const cxp = x0 + (R() < .5 ? J / 2 : P - J / 2), cyp = y0 + (R() < .5 ? J / 2 : P - J / 2), s = rr(.5, 1.1) * ppu * .45;
      const pts = Array.from({ length: 6 }, (_, k) => [cxp + Math.cos(k / 6 * 6.28 + rr(-.3, .3)) * s * rr(.5, 1), cyp + Math.sin(k / 6 * 6.28 + rr(-.3, .3)) * s * rr(.5, 1)]);
      for (const [c2, f] of [[x, '#0b0806'], [hx, g(70)]]) { c2.fillStyle = f; c2.beginPath(); pts.forEach(([a, b], k) => k ? c2.lineTo(a, b) : c2.moveTo(a, b)); c2.closePath(); c2.fill(); } }
  }
  const [hb, hbx] = cnv(S); hbx.filter = 'blur(1.4px)'; hbx.drawImage(hc, 0, 0); hbx.filter = 'none';
  const [wb, wbx] = cnv(S); wbx.filter = 'blur(13px)'; wbx.drawImage(hc, 0, 0); wbx.filter = 'none'; const wd = wbx.getImageData(0, 0, S, S).data;
  noiseLayer(hbx, S, S, 3, .12); noiseLayer(hbx, S, S, 12, .1);
  for (let i = 0; i < 22; i++) { const px = R() * S, py = R() * S, an = R() * 6.3, L = 30 + R() * 80; hbx.strokeStyle = g(50); hbx.lineWidth = 2; crackPath(hbx, px, py, L, an, R); x.strokeStyle = 'rgba(6,4,3,.85)'; x.lineWidth = 1.6; crackPath(x, px, py, L, an, R); }
  noiseLayer(x, S, S, 60, .35, 'multiply'); noiseLayer(x, S, S, 7, .22, 'multiply');
  // pixel pass: height -> normal; albedo darkened in recesses + AO in the joints; roughness
  const hd = hbx.getImageData(0, 0, S, S).data; const ai = x.getImageData(0, 0, S, S);
  const [nc, nx] = cnv(S), [rc, rx] = cnv(S); const ni = nx.createImageData(S, S), ri = rx.createImageData(S, S);
  const hv = (xx, yy) => hd[(((yy + S) % S) * S + ((xx + S) % S)) * 4] / 255;
  const ad = ai.data;
  for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) {
    const i = (yy * S + xx) * 4;
    const dx = (hv(xx + 1, yy) - hv(xx - 1, yy)) * 2.2, dy = (hv(xx, yy + 1) - hv(xx, yy - 1)) * 2.2; const l = Math.hypot(dx, dy, 1);
    ni.data[i] = (-dx / l * .5 + .5) * 255; ni.data[i + 1] = (dy / l * .5 + .5) * 255; ni.data[i + 2] = (1 / l * .5 + .5) * 255; ni.data[i + 3] = 255;
    const e = (hd[i] - 150) / 105, aoK = Math.min(1, Math.max(0, (wd[i] - 70) / 115)), ao = .06 + .94 * aoK * aoK * (3 - 2 * aoK), m = (e < 0 ? Math.max(.02, 1 + e * 1.05) : 1 + e * .25) * ao;
    ad[i] = Math.min(255, ad[i] * m); ad[i + 1] = Math.min(255, ad[i + 1] * m); ad[i + 2] = Math.min(255, ad[i + 2] * m);
    const r = e < 0 ? 255 : Math.max(.86, Math.min(1, .92 - e * .1)) * 255; ri.data[i] = ri.data[i + 1] = ri.data[i + 2] = r; ri.data[i + 3] = 255;
  }
  x.putImageData(ai, 0, 0); nx.putImageData(ni, 0, 0); rx.putImageData(ri, 0, 0);
  return { map: tex(c, 1, 1, true), normalMap: tex(nc), roughnessMap: tex(rc), unitsPerTile: 8 };
}

// ---------- Surface 3: dark polished speckled stone (granite / marble), large slabs with hairline seams
export function polishedMaps() {
  const S = 1024, [c, x] = cnv(S), [hc, hx] = cnv(S); const R = lcg(31);
  x.fillStyle = '#4a3a30'; x.fillRect(0, 0, S, S);
  hx.fillStyle = g(150); hx.fillRect(0, 0, S, S);
  noiseLayer(x, S, S, 48, .22, 'multiply'); noiseLayer(x, S, S, 9, .12);
  // mineral speckles: light feldspar, warm flecks, dark mica
  for (let i = 0; i < 26000; i++) {
    const v = R(), px = R() * S, py = R() * S, s = .6 + R() * (v > .92 ? 3.2 : 1.6);
    x.fillStyle = v > .62 ? `rgba(214,190,160,${.10 + R() * .28})` : v > .3 ? `rgba(150,110,78,${.08 + R() * .2})` : `rgba(14,10,8,${.15 + R() * .35})`;
    x.beginPath(); x.ellipse(px, py, s, s * (.5 + R() * .6), R() * 3, 0, 7); x.fill();
  }
  // faint crystalline veins
  for (let i = 0; i < 9; i++) { x.strokeStyle = `rgba(190,160,130,${.05 + R() * .07})`; x.lineWidth = 1 + R() * 2.5; crackPath(x, R() * S, R() * S, 200 + R() * 500, R() * 6.3, R); }
  noiseLayer(hx, S, S, 3, .08);
  // slab seams every 4 units (tile covers 8 x 8 units)
  // rev12: seams a tad wider (3 -> 8 px, ~0.06 units) and deeper (darker bed, lower height) so the recessed joints read clearly
  for (const p of [0, S / 2]) {
    const W8 = 8;
    for (const o of [-S, 0]) {
      x.fillStyle = 'rgba(4,3,2,.92)'; x.fillRect(p + o - W8 / 2, 0, W8, S); x.fillRect(0, p + o - W8 / 2, S, W8);
      hx.fillStyle = g(28); hx.fillRect(p + o - W8 / 2, 0, W8, S); hx.fillRect(0, p + o - W8 / 2, S, W8);
    }
    // soft shadow lip on the plate edges beside each joint (depth cue)
    for (const o of [-S, 0]) for (const sd of [-1, 1]) {
      const q = p + o + sd * (W8 / 2);
      x.fillStyle = 'rgba(6,4,3,.35)'; if (sd < 0) { x.fillRect(q - 4, 0, 4, S); x.fillRect(0, q - 4, S, 4); } else { x.fillRect(q, 0, 4, S); x.fillRect(0, q, S, 4); }
      hx.fillStyle = g(110); if (sd < 0) { hx.fillRect(q - 3, 0, 3, S); hx.fillRect(0, q - 3, S, 3); } else { hx.fillRect(q, 0, 3, S); hx.fillRect(0, q, S, 3); }
    }
  }
  const pr = pbrFromHeight(hc, { strength: 1.2, rBase: .2, rRange: .25 });
  return { map: tex(c, 1, 1, true), normalMap: tex(pr.normalMap), roughnessMap: tex(pr.roughnessMap) };
}

// Daniel 2 starry sky (merged/src/scene.js skyVert/skyFrag), same noise, Milky Way band and star layers.
export const skyVert = `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`
// rev8: rotates the star field so the Milky Way band arcs across the sky straight ahead down the corridor (-Z),
// rising from the left horizon, cresting high in the forward view and falling toward the right.
export const SKY_ROT = [0, 0, 0]; // rev14: rebuilt night sky (sky-night-v2) is authored for the corridor view as-is: Milky Way frames the right/upper view, top-left stays dark behind the title // Euler XYZ radians applied to the sampling direction;
export const skyFrag = `
uniform float uTime; uniform float uGain; varying vec3 vDir;
float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x), f.y), mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x), f.y), f.z); }
float fbm3(vec3 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*n3(p); p=p*2.07+vec3(1.7,9.2,3.1); a*=.5; } return v; }
// rev12: soft, slightly larger, blurred stars — a gentle gaussian disc with a soft halo instead of razor-sharp 1 px dots;
// per-star size varies subtly with the cell hash
float stars(vec3 d, float sc, float th){ vec3 p = d*sc; vec3 i = floor(p); vec3 f = fract(p) - .5; float r = h3(i); if (r < th) return 0.;
  vec3 o = vec3(h3(i+1.3), h3(i+2.7), h3(i+5.1)) - .5; float dd = length(f - o*.6); float sz = .15 + .09 * h3(i+7.7);
  float disc = exp(-dd*dd/(sz*sz)); float halo = exp(-dd*dd/(sz*sz*5.0)) * .22; return (disc + halo) * (.35 + .65 * (r - th) / (1. - th)); }
// rev12: subtle shooting star — one faint streak glides across the upper sky roughly every 6 s (some passes stay empty)
float meteor(vec3 dw, float t){
  float per = 6.0; float id = floor(t / per); float ph = fract(t / per);
  float on = step(.28, h3(vec3(id, 3.1, 7.7)));
  float life = smoothstep(0., .12, ph) * (1. - smoothstep(.55, .95, ph)) * step(ph, .95);
  float a0 = h3(vec3(id, 1.7, 2.3)) * 6.2832; float e0 = .42 + .42 * h3(vec3(id, 5.3, 1.1));
  vec3 s0 = normalize(vec3(cos(a0) * cos(e0), sin(e0), sin(a0) * cos(e0)));
  float aa = h3(vec3(id, 9.1, 4.4)) * 6.2832;
  vec3 t1 = normalize(cross(s0, vec3(0., 1., 0.001))); vec3 t2 = cross(s0, t1);
  vec3 md = normalize(t1 * cos(aa) + t2 * sin(aa) - s0 * .25);
  float head = ph * .62; float L = .16;
  vec3 rel = dw - s0;
  float u = dot(rel, md);
  float perp = length(rel - md * u - s0 * (dot(rel, s0)));
  float behind = head - u;
  float along = step(0., behind) * step(behind, L) * (1. - behind / L);
  float w = .0022;
  float streak = exp(-perp*perp/(w*w)) * along * along;
  float hd = length(dw - normalize(s0 + md * head));
  streak += exp(-hd*hd/(w*w*2.2)) * .8;
  return streak * life * on;
}
uniform mat3 uRot; uniform sampler2D uSky;
void main(){
  vec3 dw = normalize(vDir); float h = dw.y;
  // rev12: photographic dark-night Milky Way sky baked into a seamless 4096x2048 equirectangular texture (img/sky-night.webp),
  // sampled with the same rev8 rotation so the band still arcs across the sky straight ahead down the corridor.
  // The 3 pale elliptical galaxy blobs of rev11 are gone.
  vec3 d = normalize(uRot * dw);
  vec2 uv = vec2(atan(d.z, d.x) * .15915494 + .5, asin(clamp(d.y, -1., 1.)) * .31830989 + .5);
  vec3 col = texture2D(uSky, uv).rgb;
  col += vec3(.86,.88,.96) * meteor(dw, uTime) * .42 * smoothstep(.05, .25, h); // rev12: subtle occasional shooting stars
  gl_FragColor = vec4(col, 1.);
}`;

// ---------- rev8: side-aisle stone plates — rough Surface 1 stone laid as plates that sit tightly together,
// separated by narrow but deep, dark recessed gaps (tile = 1024 px covering 8 x 8 world units).
export function sidePlateMaps() {
  const S = 1024, U = 8, ppu = S / U, [c, x] = cnv(S), [hc, hx] = cnv(S); const R = lcg(77);
  const rr = (a, b) => a + R() * (b - a);
  // rough Surface 1 stone as the plate face (same noise + cracks as roughStoneMaps)
  const s1 = roughStoneMaps();
  x.drawImage(s1.map.image, 0, 0, S, S);
  noiseLayer(x, S, S, 11, .18, 'multiply');
  // deep gap bed: almost black
  const gap = document.createElement('canvas'); gap.width = gap.height = S;
  // plate layout: irregular running-bond plates ~1.9 x 1.25 units, gaps ~0.11 units
  const G = .11 * ppu;
  hx.fillStyle = g(8); hx.fillRect(0, 0, S, S);
  const rows = 6, rh = S / rows; // 1.333 units per row
  const plates = [];
  for (let row = 0; row < rows; row++) {
    const y0 = row * rh; let xx = -((row * 0.37) % 1) * 2.2 * ppu - ppu;
    while (xx < S + ppu) {
      const w = rr(1.55, 2.35) * ppu;
      plates.push([xx, y0, w, rh, rr(-1, 1)]);
      xx += w;
    }
  }
  // draw plates into a mask; plates drawn 3x3 wrapped so the tile repeats seamlessly
  const tone = [.92, 1.0, .86, 1.05, .96];
  for (const [px, py, w, h, t] of plates) for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
    const x0 = px + G / 2 + ox, y0 = py + G / 2 + oy, pw = w - G, ph = h - G;
    const k = tone[Math.floor(R() * tone.length)];
    // plate height: high plateau, slightly uneven top
    hx.fillStyle = g(205 + t * 14); hx.fillRect(x0, y0, pw, ph);
    // subtle worn edges: lighter rim just inside the edge
    hx.strokeStyle = g(232); hx.lineWidth = 2; hx.strokeRect(x0 + 2, y0 + 2, pw - 4, ph - 4);
    void k;
  }
  // bevel: blur height a little so plate edges slope down into the gap, then a wider blur for gap AO
  const [hb, hbx] = cnv(S); hbx.filter = 'blur(2.2px)'; hbx.drawImage(hc, 0, 0); hbx.filter = 'none';
  const [wb, wbx] = cnv(S); wbx.filter = 'blur(9px)'; wbx.drawImage(hc, 0, 0); wbx.filter = 'none';
  noiseLayer(hbx, S, S, 3, .16); noiseLayer(hbx, S, S, 14, .12);
  for (let i = 0; i < 30; i++) { const px = R() * S, py = R() * S; hbx.strokeStyle = g(90); hbx.lineWidth = 1.8; crackPath(hbx, px, py, 30 + R() * 90, R() * 6.3, R); }
  const hd = hbx.getImageData(0, 0, S, S).data, wd = wbx.getImageData(0, 0, S, S).data;
  const ai = x.getImageData(0, 0, S, S); const ad = ai.data;
  const [nc, nx] = cnv(S), [rc, rx] = cnv(S); const ni = nx.createImageData(S, S), ri = rx.createImageData(S, S);
  const hv = (xx, yy) => hd[(((yy + S) % S) * S + ((xx + S) % S)) * 4] / 255;
  for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) {
    const i = (yy * S + xx) * 4;
    const dx = (hv(xx + 1, yy) - hv(xx - 1, yy)) * 4.2, dy = (hv(xx, yy + 1) - hv(xx, yy - 1)) * 4.2; const l = Math.hypot(dx, dy, 1);
    ni.data[i] = (-dx / l * .5 + .5) * 255; ni.data[i + 1] = (dy / l * .5 + .5) * 255; ni.data[i + 2] = (1 / l * .5 + .5) * 255; ni.data[i + 3] = 255;
    const hgt = hd[i] / 255;
    const gapK = Math.min(1, Math.max(0, (hgt - .06) / .62));           // 0 in the deep gap, 1 on the plate face
    const ao = .5 + .5 * Math.min(1, wd[i] / 170);
    const m = (.07 + .93 * gapK * gapK) * ao;                           // gaps go very dark
    ad[i] = ad[i] * m * 1.02; ad[i + 1] = ad[i + 1] * m; ad[i + 2] = ad[i + 2] * m * .98;
    const r = gapK < .5 ? .98 : .9; ri.data[i] = ri.data[i + 1] = ri.data[i + 2] = r * 255; ri.data[i + 3] = 255;
  }
  x.putImageData(ai, 0, 0); nx.putImageData(ni, 0, 0); rx.putImageData(ri, 0, 0);
  void gap;
  return { map: tex(c, 1, 1, true), normalMap: tex(nc), roughnessMap: tex(rc), unitsPerTile: U };
}
