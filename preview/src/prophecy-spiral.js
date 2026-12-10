// Prophecy draft, round 5 (p6): "Spiral of Time" — a thick carved band of time that grows out of the statue's head.
// The spiral is small (2½ coils): it starts at the top of the innermost coil, where a tapering lead-in comes out of the
// statue's head, and widens toward you until 2026. The year you are on always turns to the top, under the readout, where a
// carved gold marker points at it and a spotlight follows. Everything else stays dark; a shallow depth of field softens
// near pieces. Prophecy periods float beside the band as thin lines you can click; time, times and half a time is a
// glowing wedge from the axis. The camera starts close on the head and pulls back over time while a second spotlight walks
// down the statue (head → chest → belly → legs → feet). Event emblems (a dove, a cross) hang in the well of the spiral.
import * as THREE from 'three';
import { gsap } from 'gsap';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
export function createSpiral(A) {
  const { world, D, byId, esc, $, root } = A;
  const scene = world.scene, cam = world.camera;
  // ---------- time ↔ spiral (astronomical years: 605 BC = -604; data years use -605 for 605 BC)
  const astro = y => (y < 0 ? y + 1 : y);
  const Y0 = -604, Y1 = 2026, SPAN = Y1 - Y0, TAIL = 0.1, UMAX = 1 + TAIL, LEAD = .24;
  // p8: a cheated, roughly proportional scale — close events get room, long gaps shrink (each leg of a similar scroll length)
  const KEYS = [[-604, 0], [-538, .09], [-330, .21], [-167, .32], [27, .46], [31, .53], [1798, .75], [1844, .84], [2026, 1]];
  const seg = (arr, k, v) => { let i = 1; while (i < arr.length - 1 && v > arr[i][k]) i++; return i; };
  const uOf = y => { const a = astro(y), i = seg(KEYS, 0, a), [a0, u0] = KEYS[i - 1], [a1, u1] = KEYS[i]; return u0 + (a - a0) / (a1 - a0) * (u1 - u0); };
  const aOfU = u => { const i = seg(KEYS, 1, u), [a0, u0] = KEYS[i - 1], [a1, u1] = KEYS[i]; return a0 + (u - u0) / (u1 - u0) * (a1 - a0); };
  const showY = a => { a = Math.round(a); return a <= 0 ? `${1 - a} BC` : a < 1000 ? `AD ${a}` : String(a); };
  // half the p5 size; the axis runs along z toward the viewer; the lead-in (u < 0) runs straight back into the head
  // p10: a tunnel. The spiral's axis is the camera's own line (through the head, along the dolly direction), so every coil is
  // centred on the statue. The camera sits on the axis at dOf(u); the coil for year u sits DS in front of it, so each year comes
  // round at the same depth, and its radius is solved so the band's lowest edge clears the fixed marker by the same gap every time.
  // Earlier coils lie deeper (smaller, fainter: the start is far away), later ones nearer (bigger), the end widens to cheat perspective.
  const TURNS = 1.1, TAU = Math.PI * 2, DS = 80, GAP_Y = 258, TK = 3, KL = .8;
  const HBf = u => 13 + 8 * Math.max(0, Math.min(u, UMAX)); // face width grows toward today (p10 B7: wider for the reliefs)
  const ang = u => -u * TURNS * TAU;
  const dOf = u => 100 + 170 * Math.sign(u) * Math.pow(Math.abs(u), 1.1); // the camera's distance back from the head for year u
  const zOf = u => dOf(u) - DS; // axial position of the coil (along the camera line, + = toward you)
  // face of the band, tilted 60° off the axis: it faces you down the tunnel; the inner (lower-on-screen) edge is the one nearest the marker
  const TH_ = 60 * Math.PI / 180, Tr = Math.sin(TH_), Tz = Math.cos(TH_), Nr = -Math.cos(TH_), Nz = Math.sin(TH_);
  const RT = (() => { const kT = (540 - GAP_Y) / 540 * Math.tan(35 * Math.PI / 180), out = [];
    for (let i = 0; i <= 160; i++) { const u = -LEAD - .05 + (UMAX + .1 + LEAD) * i / 160, d = dOf(u), s0 = d - DS, h = HBf(u) / 2; let lo = 1, hi = 400;
      const cs = [[-h, 0], [-h, KL], [h, 0], [h, KL], [-h, -TK], [h, -TK]].map(([a, l]) => [a * Tr + l * Nr, a * Tz + l * Nz]);
      for (let k = 0; k < 50; k++) { const r = (lo + hi) / 2, m = Math.min(...cs.map(([dr, dz]) => (r + dr) / (d - s0 - dz))); if (m < kT) lo = r; else hi = r; }
      out.push([u, (lo + hi) / 2]); } return out; })();
  const rad = u => { const x = (u - RT[0][0]) / (RT[RT.length - 1][0] - RT[0][0]) * (RT.length - 1), i = Math.max(0, Math.min(RT.length - 2, Math.floor(x))), f = x - i; return RT[i][1] + (RT[i + 1][1] - RT[i][1]) * f; };
  const sc = u => { if (u >= 0) return 1; const t = Math.max(0, 1 + u / LEAD); return .55 + .45 * t * t * (3 - 2 * t); }; // the lead-in narrows a little as it fades
  // arc length along the centre-line (for the face texture)
  const ARC = (() => { const out = [[-LEAD, 0]]; let L = 0, prev = null; for (let i = 0; i <= 2000; i++) { const u = -LEAD + (UMAX + LEAD) * i / 2000, a = ang(u), r = rad(u), p = [Math.cos(a) * r, Math.sin(a) * r, zOf(u)]; if (prev) L += Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]); prev = p; out.push([u, L]); } return out; })();
  const sAt = u => { const x = Math.max(0, Math.min(2000, (u + LEAD) / (UMAX + LEAD) * 2000)), i = Math.min(1999, Math.floor(x)), f = x - i; return ARC[i + 1][1] + (ARC[i + 2][1] - ARC[i + 1][1]) * f; }, S0 = sAt(-LEAD), STOT = sAt(UMAX) - S0;
  // Q: a point beside the path (dr radial, + = outward; dz along the axis, + = toward you)
  const Q = (u, dr = 0, dz = 0, out = new THREE.Vector3()) => { const a = ang(u), r = rad(u) + dr; return out.set(Math.cos(a) * r, Math.sin(a) * r, zOf(u) + dz); };
  const P = (u, side = 0, lift = 0, out) => Q(u, side * HBf(u) / 2 * Tr * sc(u) + lift * Nr, side * HBf(u) / 2 * Tz * sc(u) + lift * Nz, out);
  // ---------- metal colours, blended (kept subtle inside the material)
  const MC = [[-604, '#e9c06a'], [-546, '#e9c06a'], [-532, '#cfd2d8'], [-338, '#cfd2d8'], [-324, '#d09460'], [-175, '#d09460'], [-160, '#b3b6bc'], [460, '#b3b6bc'], [500, '#aa9d90'], [1900, '#b88a5c'], [2026, '#c9a06c'], [2290, '#f0e2c4']].map(([y, c]) => [y, new THREE.Color(c)]);
  const colAt = a => { for (let i = 1; i < MC.length; i++) if (a <= MC[i][0]) { const k = (a - MC[i - 1][0]) / (MC[i][0] - MC[i - 1][0]); return MC[i - 1][1].clone().lerp(MC[i][1], Math.max(0, Math.min(1, k))); } return MC[MC.length - 1][1].clone(); };
  const FOG = new THREE.Color(0x050403);
  const U = { uLo: { value: 1 }, uHi: { value: 1 }, uSoft: { value: .035 }, uLight: { value: 0 }, uDraw: { value: UMAX }, uTime: { value: 0 }, uFog: { value: FOG }, uAlpha: { value: 1 }, uDens: { value: .002 }, uSpot: { value: new THREE.Vector3() }, uAmb: { value: .05 } };
  const WIN = `float win(float u){ float d = max(max(uLo - u, u - uHi), 0.) / uSoft; return exp(-d * d); }`;
  const T0 = new THREE.Vector3(0, 101, 14), DIR0 = new THREE.Vector3(.07, .11, 1).normalize(); // the camera line (p8): head → back along DIR0
  const QA = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), DIR0), QZ = new THREE.Quaternion(), ZAX = new THREE.Vector3(0, 0, 1);
  const group = new THREE.Group(); group.name = 'spiralOfTime'; group.visible = false; group.position.copy(T0); group.quaternion.copy(QA); scene.add(group);
  const fx = new THREE.Group(); fx.name = 'spiralFx'; fx.visible = false; scene.add(fx); // marker, lights, emblems, veils (world space; never turned)

  // ---------- face texture: R = faint decade ticks (engraved), G = relief height (kingdom beasts, then rosettes)
  const TW = 8192, TV = 128;
  const xOfU = u => (sAt(u) - S0) / STOT * TW, yOfV = v => (1 - v) * TV;
  const cvA = document.createElement('canvas'); cvA.width = TW; cvA.height = TV;
  const etch = new THREE.CanvasTexture(cvA); etch.colorSpace = THREE.NoColorSpace; etch.anisotropy = 8;
  const MOTIF = [['babylon', ['lion']], ['persia', ['bear', 'ram']], ['greece', ['leopard', 'goat']], ['rome', ['fourth']]];
  const imgs = {}; const loadImg = k => imgs[k] || (imgs[k] = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = `data/beasts/line/${k}.png`; }));
  function rosette(g, x, y, s) { g.beginPath(); g.arc(x, y, s * .22, 0, TAU); g.fill(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.ellipse(x + Math.cos(a) * s * .5, y + Math.sin(a) * s * .5, s * .24, s * .11, a, 0, TAU); g.fill(); } g.lineWidth = 3; g.beginPath(); g.arc(x, y, s * .86, 0, TAU); g.stroke(); }
  async function paint() {
    const W = TW, H = TV;
    const AX = (TW / STOT) / (TV / 16); // texels per world unit along the band vs across it: draw everything pre-stretched so it lands in proportion
    const cr = document.createElement('canvas'); cr.width = W; cr.height = H; const r = cr.getContext('2d');
    r.fillStyle = '#000'; r.fillRect(0, 0, W, H); r.fillStyle = '#fff';
    for (let yr = -600; yr <= 2020; yr += 10) { if (!yr) continue; const x = xOfU(uOf(yr)), big = yr % 100 === 0; r.fillRect(x - (big ? 1.4 : .8), yOfV(.97), big ? 2.8 : 1.6, yOfV(big ? .88 : .92) - yOfV(.97)); }
    r.fillRect(xOfU(-LEAD), yOfV(.975), xOfU(1) - xOfU(-LEAD), 2);
    const ch = document.createElement('canvas'); ch.width = W; ch.height = H; const h = ch.getContext('2d');
    h.fillStyle = '#000'; h.fillRect(0, 0, W, H); h.fillStyle = '#fff'; h.strokeStyle = '#fff';
    const ih = H * .62, iy = yOfV(.84);
    for (const [era, keys] of MOTIF) { const e = D.eras.find(x => x.id === era); if (!e) continue; const x0 = xOfU(uOf(Math.max(e.from, -605))), x1 = xOfU(uOf(e.to)); const list = (await Promise.all(keys.map(loadImg))).filter(Boolean); if (!list.length) continue;
      const step = Math.max(ih * 1.4 * AX, 150), n = Math.max(1, Math.floor((x1 - x0) / step)), gap = (x1 - x0) / n;
      for (let i = 0; i < n; i++) { const im = list[i % list.length], w = ih * im.width / im.height * AX, cx = x0 + gap * (i + .5); // p10: in proportion
        // p10: no ctx.filter (it silently draws nothing on a canvas this wide in some browsers): a soft mound from offset copies, then the lines
        h.save(); h.globalAlpha = .09; for (let k = 0; k < 8; k++) { const a0 = k / 8 * TAU; h.drawImage(im, cx - w / 2 + Math.cos(a0) * 5 * AX, iy + Math.sin(a0) * 5, w, ih); } h.restore();
        h.save(); h.globalAlpha = 1; h.drawImage(im, cx - w / 2, iy, w, ih); h.restore(); } } // carved lines
    { const e = D.eras.find(x => x.id === 'rome'); const x0 = xOfU(uOf(e ? e.to : 476)), x1 = xOfU(1); h.save(); for (let x = x0 + 60 * AX; x < x1 - 40 * AX; x += 120 * AX) { h.save(); h.translate(x, yOfV(.48)); h.scale(AX, 1); rosette(h, 0, 0, ih * .42); h.restore(); } h.restore(); }
    // p10: B = wear (ancient carved wood / stone): grain streaks along the band, dark specks and short worn scratches; 255 = clean
    const cw = document.createElement('canvas'); cw.width = W; cw.height = H; const wg = cw.getContext('2d'); wg.fillStyle = '#fff'; wg.fillRect(0, 0, W, H);
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) { const y = rnd() * H, x = rnd() * W, l = 200 + rnd() * 1400; wg.fillStyle = `rgba(0,0,0,${.05 + rnd() * .12})`; wg.fillRect(x, y, l, .6 + rnd() * 1.6); } // grain
    wg.save(); wg.scale(AX, 1);
    for (let i = 0; i < 5200; i++) { const x = rnd() * W / AX, y = rnd() * H, s0 = .35 + Math.pow(rnd(), 3) * 2.6; wg.fillStyle = `rgba(0,0,0,${.35 + rnd() * .6})`; wg.beginPath(); wg.ellipse(x, y, s0 * (.7 + rnd()), s0 * (.7 + rnd() * .6), rnd() * 3, 0, TAU); wg.fill(); } // specks / pits
    for (let i = 0; i < 260; i++) { const x = rnd() * W / AX, y = rnd() * H; wg.fillStyle = `rgba(0,0,0,${.55 + rnd() * .4})`; wg.beginPath(); wg.moveTo(x, y); for (let k = 0; k < 6; k++) wg.lineTo(x + (rnd() - .5) * 9, y + (rnd() - .5) * 9); wg.fill(); } // chipped flakes
    wg.lineCap = 'round'; for (let i = 0; i < 1400; i++) { const x = rnd() * W / AX, y = rnd() * H, a0 = rnd() * TAU, l = 2 + rnd() * 9; wg.strokeStyle = `rgba(0,0,0,${.3 + rnd() * .5})`; wg.lineWidth = .5 + rnd() * .9; wg.beginPath(); wg.moveTo(x, y); wg.lineTo(x + Math.cos(a0) * l, y + Math.sin(a0) * l); wg.stroke(); } // scratches
    wg.restore();
    const a = r.getImageData(0, 0, W, H), b = h.getImageData(0, 0, W, H), wd = wg.getImageData(0, 0, W, H), o = cvA.getContext('2d').createImageData(W, H);
    for (let i = 0; i < a.data.length; i += 4) { o.data[i] = a.data[i]; o.data[i + 1] = b.data[i]; o.data[i + 2] = wd.data[i]; o.data[i + 3] = 255; }
    cvA.getContext('2d').putImageData(o, 0, 0); etch.needsUpdate = true; S.reliefReady = true;
  }

  // ---------- the band: a swept, tapered profile (etched face with low relief, raised lips, dark back)
  function bandGeo(u0, u1, n) {
    const h = .5, L = .08, K = KL / 10, TKn = TK / 10; // profile in units of the face width (scaled per u by HBf(u))
    const pt = (s, l) => [s * Tr + l * Nr, s * Tz + l * Nz];
    const SEG = [[pt(-h + L, 0), pt(h - L, 0), [Nr, Nz], 0],
      [pt(h - L, 0), pt(h - L, K), [-Tr, -Tz], 1], [pt(h - L, K), pt(h, K), [Nr, Nz], 1], [pt(h, K), pt(h, -TKn), [Tr, Tz], 1],
      [pt(h, -TKn), pt(-h, -TKn), [-Nr, -Nz], 2],
      [pt(-h, -TKn), pt(-h, K), [-Tr, -Tz], 1], [pt(-h, K), pt(-h + L, K), [Nr, Nz], 1], [pt(-h + L, K), pt(-h + L, 0), [Tr, Tz], 1]];
    const N = Math.max(8, Math.round(n * (u1 - u0))), pos = [], nor = [], tg = [], bt = [], au = [], av = [], ax = [], aid = [], col = [], idx = [];
    let base = 0; const e = 1e-4;
    for (const [p0, p1, [nr, nz], id] of SEG) {
      for (let i = 0; i <= N; i++) { const u = u0 + (u1 - u0) * i / N, a = ang(u), ca = Math.cos(a), sa = Math.sin(a), R = rad(u), z = zOf(u), c = colAt(aOfU(u)), x = (sAt(u) - S0) / STOT, k = sc(u) * HBf(u);
        const a2 = ang(u + e), R2 = rad(u + e); let tx = Math.cos(a2) * R2 - ca * R, ty = Math.sin(a2) * R2 - sa * R, tz = zOf(u + e) - z; const tl = Math.hypot(tx, ty, tz) || 1;
        for (const [dr, dz] of [p0, p1]) { pos.push(ca * (R + dr * k), sa * (R + dr * k), z + dz * k); nor.push(ca * nr, sa * nr, nz); tg.push(tx / tl, ty / tl, tz / tl); bt.push(ca * Tr, sa * Tr, Tz); au.push(u); av.push((dr * Tr + dz * Tz) + h); ax.push(x); aid.push(id); col.push(c.r, c.g, c.b); }
        if (i < N) { const q = base + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
      base += (N + 1) * 2; }
    const g = new THREE.BufferGeometry(); const A3 = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
    A3('position', pos, 3); A3('normal', nor, 3); A3('aT', tg, 3); A3('aB', bt, 3); A3('aU', au, 1); A3('aV', av, 1); A3('aX', ax, 1); A3('aId', aid, 1); A3('color', col, 3); g.setIndex(idx); return g;
  }
  const BAND_OPT = { uniforms: { ...U, uTex: { value: etch }, uZCut: { value: 0 } }, transparent: true, depthWrite: true, side: THREE.DoubleSide,
    vertexShader: `attribute float aU; attribute float aV; attribute float aX; attribute float aId; attribute vec3 color; attribute vec3 aT; attribute vec3 aB;
      varying float vU; varying float vV; varying float vX; varying float vId; varying vec3 vC; varying vec3 vW; varying vec3 vN; varying vec3 vT; varying vec3 vB; varying float vD;
      void main(){ vU = aU; vV = aV; vX = aX; vId = aId; vC = color; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; mat3 M = mat3(modelMatrix); vN = normalize(M * normal); vT = normalize(M * aT); vB = normalize(M * aB); vec4 m = viewMatrix * w; vD = -m.z; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float uLo, uHi, uSoft, uLight, uDraw, uTime, uAlpha, uDens, uAmb, uZCut; uniform vec3 uFog, uSpot; uniform sampler2D uTex;
      varying float vU; varying float vV; varying float vX; varying float vId; varying vec3 vC; varying vec3 vW; varying vec3 vN; varying vec3 vT; varying vec3 vB; varying float vD; ${WIN}
      void main(){
        if (vU > uDraw) discard;
        float w = win(vU);
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
        // p10 look: old carved wood / sandstone (matte, warm brown and tan, worn), tinted only a little by the kingdom's metal
        vec2 uv = vec2(vX, vV); vec4 tx = texture2D(uTex, uv); float wear = tx.b;
        float g1 = texture2D(uTex, vec2(vX * 3.1 + .37, vV * .21)).b;                  // a second, stretched wear lookup = broad mottling
        vec3 tint = mix(vec3(1.), vC / max(max(vC.r, vC.g), vC.b), .22);
        vec3 tan = vec3(.62, .43, .25) * tint, brown = vec3(.25, .15, .08) * tint;
        vec3 alb; float ao = 1.;
        if (vId < .5) {                                  // the face: low relief (bump from the height map) + engraved ticks
          float h = tx.g;
          float hx = texture2D(uTex, uv + vec2(1. / ${TW}., 0.)).g - h, hv = texture2D(uTex, uv + vec2(0., 1. / ${TV}.)).g - h;
          float wx = texture2D(uTex, uv + vec2(1. / ${TW}., 0.)).b - wear, wv = texture2D(uTex, uv + vec2(0., 1. / ${TV}.)).b - wear;
          N = normalize(N - 2.4 * (hx * normalize(vT) + hv * normalize(vB)) + .5 * (wx * normalize(vT) + wv * normalize(vB)));
          float tick = tx.r, edge = smoothstep(.62, .97, vV);                      // the face lightens toward its outer edge (like the ref)
          alb = mix(brown, tan, .08 + .55 * edge + .5 * h) * (.75 + .25 * g1) * (1. - .5 * tick) * (.7 + .45 * h);
          alb *= mix(.35, 1., wear); ao = .7 + .3 * h;
        } else if (vId < 1.5) { alb = tan * 1.12 * (.8 + .2 * g1) * mix(.45, 1., wear) * (1. - .45 * tx.r); }   // worn lips, only a shade lighter
        else { alb = brown * .45 * (.8 + .2 * g1); }    // the back: dark brown, never black
        if (dot(N, V) < 0.) N = -N;
        vec3 Ls = normalize(uSpot - vW);
        vec3 Lh = normalize(cameraPosition + vec3(-12., -6., 0.) - vW);              // a soft lamp at your shoulder lights every coil you face
        float dif = max(dot(N, Ls), 0.), hd = max(dot(N, Lh), 0.), rim = pow(1. - max(dot(N, V), 0.), 3.);
        float spec = pow(max(dot(reflect(-Lh, N), V), 0.), 12.) * .05 * wear;     // matte: the faintest sheen
        float deep = exp(-max(vD - ${DS}., 0.) * .011);                             // earlier coils sink into the dark
        float lit = (.12 + .5 * hd) * (.4 + .6 * deep) + w * .45 * dif + uAmb * .6;
        vec3 c = alb * ao * lit + tan * spec + tan * rim * .05 * deep;
        c *= .35 + .65 * deep;
        // p10: a long, slow falloff along the band before the start (no end cap): ~a quarter turn, eased twice
        float lead = smoothstep(${(-LEAD * .96).toFixed(3)}, 0., vU); lead = lead * lead * lead;
        if (lead < .002) discard;
        float head = (uDraw < ${UMAX.toFixed(2)} - .001) ? smoothstep(.02, 0., uDraw - vU) : 0.; c += vec3(1., .8, .5) * head * 1.4;
        float fogK = 1. - exp(-pow(uDens * .7 * vD, 2.)); c = mix(c, uFog, fogK * (1. - uLight * .5));
        float tail = 1. - smoothstep(.975, ${(UMAX - .005).toFixed(3)}, vU); tail = tail * tail; // p10: the stone end fades just as slowly
        float nearK = smoothstep(7., 30., vD);                       // p10: coils that sweep right past the camera thin out
        float a = tail * lead * nearK * uAlpha; if (a < max(.004, uZCut)) discard;
        gl_FragColor = vec4(c, a);
      }` };
  const bandMat = new THREE.ShaderMaterial(BAND_OPT);
  // p10: the fading ends (before the start, after the stone) are drawn last: a depth-only pass first (so their lips and back hide each
  // other properly - no seam), then the colour without writing depth. Being last, their invisible tails never cut the fog behind them.
  const fadeDepth = new THREE.ShaderMaterial({ ...BAND_OPT, uniforms: { ...BAND_OPT.uniforms, uZCut: { value: .3 } }, colorWrite: false, depthWrite: true }); // only the solid part writes depth, so the faint tail never cuts fog behind it
  const fadeMat = new THREE.ShaderMaterial({ ...BAND_OPT, depthWrite: false });
  const band = new THREE.Mesh(bandGeo(0, 1, 1500), bandMat); band.renderOrder = 2; group.add(band);
  const gLead = bandGeo(-LEAD, 0, 1500), gTail = bandGeo(1, UMAX, 1500);
  const bandLead = new THREE.Mesh(gLead, fadeMat), bandTail = new THREE.Mesh(gTail, fadeMat), zLead = new THREE.Mesh(gLead, fadeDepth), zTail = new THREE.Mesh(gTail, fadeDepth);
  zLead.renderOrder = zTail.renderOrder = 2; bandLead.renderOrder = bandTail.renderOrder = 2.5; /* right after the band, before the fog wisps (so fog lies over both alike) */ group.add(zLead, zTail, bandLead, bandTail);

  // ---------- floating lines (detached from the band): tubes that follow the spiral beside it; clickable
  const LINE_V = `attribute float aU; varying float vU; varying float vD; varying vec3 vN; varying vec3 vW; void main(){ vU = aU; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vec4 m = viewMatrix * w; vD = -m.z; gl_Position = projectionMatrix * m; }`;
  const LINE_F = `uniform float uLo, uHi, uSoft, uLight, uDraw, uOn, uHover, uDens, uU0, uU1; uniform vec3 uCol, uFog; varying float vU; varying float vD; varying vec3 vN; varying vec3 vW; ${WIN}
    void main(){ if (vU > uDraw || uOn + uHover < .003) discard; vec3 V = normalize(cameraPosition - vW); float core = pow(max(dot(normalize(vN), V), 0.), 1.5);
      float ends = smoothstep(uU0, uU0 + .004, vU) * smoothstep(uU1, uU1 - .004, vU);
      float k = (uOn + uHover * .6) * mix(.35, 1., max(win(vU), uLight * .7)) * (.35 + .9 * core) * (.4 + .6 * ends);
      k *= .3 + .7 * exp(-pow(uDens * vD, 2.)); gl_FragColor = vec4(uCol * k * 1.5, 1.); }`;
  function tube(u0, u1, off, radius, color, n = 900) {
    const N = Math.max(12, Math.round(n * (u1 - u0))), pts = []; for (let i = 0; i <= N; i++) { const u = u0 + (u1 - u0) * i / N, [dr, dz] = off(u); pts.push(Q(u, dr, dz)); }
    const curve = new THREE.CatmullRomCurve3(pts), RS = 10, geo = new THREE.TubeGeometry(curve, N, radius, RS, false);
    const au = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= RS; j++) au.push(u0 + (u1 - u0) * i / N); geo.setAttribute('aU', new THREE.Float32BufferAttribute(au, 1));
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...U, uOn: { value: 0 }, uHover: { value: 0 }, uU0: { value: u0 }, uU1: { value: u1 }, uCol: { value: new THREE.Color(color) } }, vertexShader: LINE_V, fragmentShader: LINE_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.renderOrder = 3; m.userData.on = 0; m.userData.want = 0; m.userData.hover = 0; m.userData.curve = curve; group.add(m); return m;
  }
  const pU = id => { const p = D.periods.find(x => x.id === id); return [uOf(p.from), uOf(p.to), p.color]; };
  // p10: the lines float just above the carved face (lifted along its normal), each in its own lane across the face, so they ride with
  // the year, never cross the gap above the marker, and stay on screen; thicker, chunkier tubes (B2)
  const LANE = { p2300: -.4, p69: .02, p1: .02, p1290: .46, p1335: .46 }, LIFT = 1.7;
  const laneOff = id => u => { const k = HBf(u) / 2 * LANE[id] * sc(u); return [k * Tr + LIFT * Nr, k * Tz + LIFT * Nz]; };
  const OV = {}, PICK = [];
  ['p2300', 'p69', 'p1', 'p1290'].forEach(id => { const [a, b, c] = pU(id); OV[id] = tube(a, b, laneOff(id), id === 'p1290' ? .85 : 1.05, c); });
  { const [, , c] = pU('p1335'); OV.p1335 = tube(uOf(1798), uOf(1844), laneOff('p1335'), .85, c, 4000); }
  const pickMat = new THREE.MeshBasicMaterial({ visible: false });
  Object.entries(OV).forEach(([id, m]) => { const p = new THREE.Mesh(new THREE.TubeGeometry(m.userData.curve, 200, 3.2, 6, false), pickMat); p.userData.pick = id === 'p69' || id === 'p1' ? 'p70' : id === 'p1335' ? 'p1290' : id; p.userData.line = m; group.add(p); PICK.push(p); });
  // ---------- time, times and half a time: a glowing wedge from the axis sweeping the 1,260-year arc, cut 1 + 2 + ½
  const BEAD = [[538, 898, '#f6e2b0', 'A time'], [898, 1258, '#eab45a', 'Times'], [1258, 1618, '#eab45a', 'Times'], [1618, 1798, '#ea8a70', 'Half a time']];
  const wedge = (() => {
    const [a, b] = [uOf(538), uOf(1798)], N = 700, pos = [], au = [], ar = [], col = [], idx = [];
    for (let i = 0; i <= N; i++) { const u = a + (b - a) * i / N, y = aOfU(u), bd = BEAD.find(x => y <= astro(x[1])) || BEAD[3], c = new THREE.Color(bd[2]);
      const hb = HBf(u) / 2; for (const [dr, k] of [[-(rad(u) - 3), 0], [-hb * Tr - .4, 1]]) { const v = Q(u, dr, k ? -hb * Tz - .3 : -hb * Tz - 6); /* p10: hangs from the band's inner edge */ pos.push(v.x, v.y, v.z); au.push(u); ar.push(k); col.push(c.r, c.g, c.b); }
      if (i < N) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(au, 1)); g.setAttribute('aR', new THREE.Float32BufferAttribute(ar, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const cuts = BEAD.slice(0, 3).map(x => uOf(x[1]));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, uOn: { value: 0 }, uCuts: { value: new THREE.Vector3(...cuts) }, uA: { value: a }, uB: { value: b } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `attribute float aU; attribute float aR; attribute vec3 color; varying float vU; varying float vR; varying vec3 vC; varying float vD; void main(){ vU = aU; vR = aR; vC = color; vec4 m = modelViewMatrix * vec4(position, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }`,
      fragmentShader: `uniform float uOn, uDraw, uDens, uA, uB; uniform vec3 uCuts; varying float vU; varying float vR; varying vec3 vC; varying float vD;
        void main(){ if (uOn < .003 || vU > uDraw) discard;
          float spoke = 0.; for (int i = 0; i < 3; i++) spoke = max(spoke, exp(-pow((vU - uCuts[i]) / .0016, 2.)));
          spoke = max(spoke, max(exp(-pow((vU - uA) / .0016, 2.)), exp(-pow((vU - uB) / .0016, 2.))));
          float body = .05 + .42 * pow(vR, 2.2) + .5 * smoothstep(.9, 1., vR);
          float k = uOn * (body + spoke * (.25 + .75 * vR) * 1.4) * (.35 + .65 * exp(-pow(uDens * vD, 2.))) * smoothstep(.45, .97, vR); /* p10 B11: fades to nothing halfway to the centre */
          gl_FragColor = vec4(vC * k, 1.); }` }));
    m.renderOrder = 3; group.add(m); m.userData.on = 0; m.userData.want = 0; return m;
  })();
  // ---------- stop studs and end glows
  const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,246,220,1)'); r.addColorStop(.25, 'rgba(255,214,150,.75)'); r.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const sprite = (s, op = 1, parent = group) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: op, fog: false })); m.scale.setScalar(s); m.renderOrder = 4; parent.add(m); return m; };
  const SHOW = ['babylon', 'persia', 'greece', 'rome', 'baptism', 'cross', 'y1798', 'y1844']; // p7/p8: only the main events for now
  const STOPS = D.stops.filter(s => SHOW.includes(s.id)).map(s => ({ id: s.id, u: uOf(s.year), s }));
  // p10 B8: events are carved bronze bosses set into the face (no glowing dots): they catch the light, and swell / warm a little
  // when the marker comes to rest on them (driven by the damped position, so no bounce)
  const STUD_SIDE = -.78; // on the inner part of the face, nearest the marker, so the one you stop on is always in view
  const studGeo = (() => { const pr = [[0, -.6], [1.55, -.6], [1.62, 0], [1.78, .12], [1.7, .3], [1.38, .4], [1.3, .52], [1.05, .78], [.62, .95], [0, 1.02]].map(([x, y]) => new THREE.Vector2(x, y)); const g = new THREE.LatheGeometry(pr, 28); g.computeVertexNormals(); return g; })();
  const studMat = () => new THREE.MeshStandardMaterial({ color: 0xa27c4e, metalness: .55, roughness: .42, emissive: 0xffb060, emissiveIntensity: 0, transparent: true, fog: false });
  const studAt = (u, size) => { const m = new THREE.Mesh(studGeo, studMat()), a = ang(u); P(u, STUD_SIDE, -.25, m.position);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a) * Nr, Math.sin(a) * Nr, Nz).normalize()); m.userData.s0 = size * HBf(u) / 17; m.scale.setScalar(m.userData.s0); m.renderOrder = 2; group.add(m); return m; };
  STOPS.forEach(o => { o.spr = studAt(o.u, 1); });
  const today = studAt(1, 1.25);
  const studLight = new THREE.PointLight(0xffe2b8, 0, 90, 1.2); fx.add(studLight); // a small lamp just in front of the year you are on
  const stone = sprite(9, .5); P(1.06, 0, 3, stone.position); // p10: a small soft glow where the band is already fading (B10)

  // ---------- the marker: a carved gold finial with an inset lapis gem, pointing at the year; it splits for a stretch
  // p8 marker: a low faceted amber stone pyramid (tetrahedron), bevelled faces with cracked, chipped plates, worn edges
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
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: stoneMap, emissive: 0xffffff, emissiveMap: stoneMap, emissiveIntensity: .16, bumpMap: stoneBump, bumpScale: 2.2, metalness: .08, roughness: .62 });
  function makeMarker() {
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
    const g = new THREE.Group(), mesh = new THREE.Mesh(geo, stoneMat); mesh.material.side = THREE.DoubleSide; mesh.material.depthTest = false; mesh.material.transparent = true; mesh.renderOrder = 40; g.add(mesh); g.scale.setScalar(1 / 3); g.rotation.order = 'YXZ'; fx.add(g); return g;
  }
  const mk = [makeMarker(), makeMarker()]; mk.forEach(m => m.traverse(o => o.layers.set(1))); cam.layers.enable(1); mk[1].visible = false;
  // a static soft light stands in front of the band (no hovering)
  const spot = new THREE.Object3D(); spot.target = new THREE.Object3D(); spot.angle = .2; fx.add(spot); fx.add(spot.target);
  const statueSpot = new THREE.SpotLight(0xffe7c4, 0, 0, .16, .8, 0); fx.add(statueSpot); fx.add(statueSpot.target); statueSpot.position.set(10, 230, 190);

  // ---------- event emblems that live along the timeline (placeholders: a dove at the baptism, a cross at the crucifixion)
  const glow = c => new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: .05, emissive: c, emissiveIntensity: .18, transparent: true });
  function makeDove() { const g = new THREE.Group(), m = glow(0xf4f1ea);
    const b = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), m); b.scale.set(3.4, 1.5, 1.6); g.add(b);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), m); hd.position.set(3.4, .9, 0); g.add(hd);
    const bk = new THREE.Mesh(new THREE.ConeGeometry(.35, 1.1, 6), glow(0xd9a34a)); bk.rotation.z = -Math.PI / 2; bk.position.set(4.9, .8, 0); g.add(bk);
    const ws = new THREE.Shape(); ws.moveTo(0, 0); ws.quadraticCurveTo(2.5, 3.5, 1.2, 8.5); ws.quadraticCurveTo(-1.2, 5, -2.6, 1.4); ws.lineTo(0, 0);
    const wg = new THREE.ExtrudeGeometry(ws, { depth: .25, bevelEnabled: false });
    for (const s of [1, -1]) { const w = new THREE.Mesh(wg, m); w.rotation.x = s * (Math.PI / 2 - .45); w.position.set(-.2, .6, s * .6); g.add(w); }
    const tl = new THREE.Mesh(new THREE.ConeGeometry(1.2, 3.2, 4), m); tl.rotation.z = Math.PI / 2; tl.scale.z = .3; tl.position.set(-4.2, .1, 0); g.add(tl);
    g.rotation.y = -.35; return g; }
  function makeCross() { const g = new THREE.Group(), m = glow(0x9a7650);
    const v = new THREE.Mesh(new THREE.BoxGeometry(2.2, 22, 2.2), m); g.add(v); const h = new THREE.Mesh(new THREE.BoxGeometry(13, 2.2, 2.2), m); h.position.y = 5.5; g.add(h); return g; }
  const EMBLEMS = [ // add more here: { id, year, make, at: [x, y offset from the axis] }
    { id: 'baptism', year: 27, make: makeDove, at: [0, 6], s: 1.7 },
    { id: 'cross', year: 31, make: makeCross, at: [0, 0], s: 1.35 }];
  // p10 B9/B14: both centred on the statue (on the camera line, in front of the figure); the dove passes quickly, the cross stays
  const E_D = 40, E_Y = -30;
  EMBLEMS.forEach(e => { e.u = uOf(e.year); e.obj = e.make(); e.obj.scale.setScalar(e.s); e.obj.position.copy(T0).addScaledVector(DIR0, E_D).add(new THREE.Vector3(e.at[0], e.at[1] + E_Y, 0)); fx.add(e.obj); e.mats = []; e.obj.traverse(o => { if (o.material) { e.mats.push(o.material); o.material.transparent = true; o.material.depthTest = false; } if (o.isMesh) o.renderOrder = 7; /* drawn over the coils that ring the statue, so the cross is never cut */ }); });
  // ---------- strategic fog: soft veils in front of the statue that thicken once the kingdoms are spent
  const fogTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(40,32,26,1)'); r.addColorStop(.55, 'rgba(30,24,20,.55)'); r.addColorStop(1, 'rgba(20,16,12,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  // p10 B4: fog wisps that float between the coils, at depths between them (in the spiral's frame, so they sit in the tunnel's gaps)
  const wispTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26; i++) { const x = 128 + (rnd() - .5) * 120, y = 128 + (rnd() - .5) * 70, r0 = 22 + rnd() * 46, gr = g.createRadialGradient(x, y, 0, x, y, r0); gr.addColorStop(0, `rgba(196,170,140,${.10 + rnd() * .12})`); gr.addColorStop(1, 'rgba(196,170,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const WISPS = [], WV = new THREE.Vector3(); { let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 34; i++) { const u = -.12 + 1.2 * (i + rnd() * .6) / 34, a = ang(u) + (rnd() - .5) * 1.6, r = rad(u) * (.55 + rnd() * .6), z = zOf(u) - 10 - rnd() * 40;
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: wispTex, transparent: true, depthWrite: false, opacity: 0, fog: false, rotation: rnd() * 6 }));
      m.position.set(Math.cos(a) * r, Math.sin(a) * r, z); const sz = 34 + rnd() * 40; m.scale.set(sz * 1.6, sz, 1); m.renderOrder = 1; /* drawn before the coils: fog shows in the gaps between them, never cut by a coil edge */ m.userData = { base: .22 + rnd() * .25, ph: rnd() * 6, p0: m.position.clone() }; group.add(m); WISPS.push(m); } }
  // p10 B9: from the baptism on, pale haze settles over the statue (between it and the dove / cross) so it is very faint; two thin
  // layers also drift in front of the cross later on (B14 "fog overlays")
  const HAZE = [[-14, -30, 5, 70, .55], [16, -48, 7, 80, .55], [0, -12, 9, 64, .5], [-6, -70, 4, 90, .5], [10, -20, 11, 60, .45], [0, -40, 12, 100, .4], [-10, -36, E_D + 8, 46, .5, 1], [12, -28, E_D + 10, 40, .45, 1]]
    .map(([x, y, d, sz, base, front]) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: wispTex, transparent: true, depthWrite: false, opacity: 0, fog: false, rotation: x * .1 })); m.position.copy(T0).addScaledVector(DIR0, d).add(new THREE.Vector3(x, y, 0)); m.scale.set(sz * 1.5, sz, 1); m.renderOrder = front ? 8 : 1; /* drawn before the band: it veils the statue, and every coil paints over it cleanly (no sprite-plane cuts) */ m.userData = { base: base * 1.35, x0: m.position.x, front: !!front }; fx.add(m); return m; });
  const veils = [[-30, 40, 12, 150], [34, 70, 20, 160], [0, 20, 28, 190], [-8, 95, 34, 140]].map(([x, y, z, s]) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex, transparent: true, depthWrite: false, opacity: 0, fog: false })); m.position.set(x, y, z); m.scale.setScalar(s); m.renderOrder = 1; fx.add(m); return m; });

  // ---------- shallow depth of field (cheap: depth-aware gather, near side blurs most); only while the spiral is up
  class DofPass extends Pass {
    constructor() { super(); this.needsSwap = true; this.enabled = false;
      this.mat = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uNear: { value: .5 }, uFar: { value: 6000 }, uFocus: { value: 120 }, uRange: { value: .3 }, uMax: { value: 26 }, uDbg: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
        fragmentShader: `uniform sampler2D tDiffuse, tDepth; uniform float uNear, uFar, uFocus, uRange, uMax, uDbg; uniform vec2 uRes; varying vec2 vUv;
          float lin(float d){ float z = d * 2. - 1.; return 2. * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
          float coc(vec2 uv){ float z = lin(texture2D(tDepth, uv).x); float near = smoothstep(.7, .32, z / uFocus); vec2 e = (uv - .5) * vec2(1.25, 1.); float edge = smoothstep(.3, .5, length(e)); return near * edge; }
          void main(){ float c = coc(vUv); vec4 acc = texture2D(tDiffuse, vUv); float ws = 1.;
            if (c > .03) { for (int i = 0; i < 16; i++) { float a = float(i) * 2.39996, r = sqrt(float(i) + .5) / 4.; vec2 uv = vUv + vec2(cos(a), sin(a)) * r * c * uMax / uRes; float cs = coc(uv); float w = cs >= c * .5 ? 1. : cs * 2.; acc += texture2D(tDiffuse, uv) * w; ws += w; } }
            gl_FragColor = acc / ws; if (uDbg > .5) gl_FragColor = vec4(c, lin(texture2D(tDepth, vUv).x) / 200., 0., 1.); }` });
      this.fsq = new FullScreenQuad(this.mat); }
    render(renderer, writeBuffer, readBuffer) { const u = this.mat.uniforms; u.tDiffuse.value = readBuffer.texture; u.tDepth.value = readBuffer.depthTexture; u.uNear.value = cam.near; u.uFar.value = cam.far; u.uRes.value.set(readBuffer.width, readBuffer.height);
      if (this.renderToScreen) renderer.setRenderTarget(null); else { renderer.setRenderTarget(writeBuffer); if (this.clear) renderer.clear(); } this.fsq.render(renderer); }
  }
  let dof = null;
  function ensureDof() { if (dof || !world.composer) return; const C = world.composer;
    try { for (const rt of [C.renderTarget1, C.renderTarget2]) { if (!rt.depthTexture) { rt.depthTexture = new THREE.DepthTexture(rt.width, rt.height); rt.dispose(); } }
      dof = new DofPass(); C.insertPass(dof, 1); } catch (e) { console.warn('dof off', e); dof = null; } }

  // ---------- DOM (the year readout and ‹ › now sit at the top, over the marker)
  const CHIPS = [['p70', '70 Weeks'], ['p1260', 'Time, Times & Half'], ['p2300', '2,300 Days'], ['p1290', '1,290 & 1,335'], ['par', 'Parallels']];
  const ERAS = [['babylon', 'Babylon'], ['persia', 'Medo-Persia'], ['greece', 'Greece'], ['rome', 'Rome'], ['divided', 'Divided kingdoms']];
  const el = $(`<section class="lay lay-spiral">
    <div class="sp-catch"></div><div class="sp-labels"></div>
    <div class="sp-top"><div class="sp-read"><button type="button" class="sp-prev" aria-label="Earlier">‹</button><div class="sp-yr"><div class="n">2026</div><div class="s">you are here</div></div><button type="button" class="sp-next" aria-label="Later">›</button></div></div>
    <div class="sp-bottom">
      <div class="sp-kings">${ERAS.map(([k, n]) => `<button type="button" data-era="${k}">${n}</button>`).join('')}</div>
      <div class="sp-chips">${CHIPS.map(([k, n]) => `<button type="button" data-sp="${k}"${k === 'p1290' ? ' class="dim"' : ''}>${n}</button>`).join('')}<span class="sp-sep"></span><button type="button" class="sp-light" title="Raise the light on everything">Light all</button></div>
    </div>
    <div class="sp-ends"><button type="button" data-end="1" class="on">Today</button><button type="button" data-end="0">605 BC</button></div>
    <aside class="sp-card"></aside>
    <div class="sp-hint">Scroll to travel through time · drag to turn the spiral · click a floating line</div>
    <button type="button" class="sp-skip">Skip ›</button>
  </section>`);
  root.prepend(el); const q = s => el.querySelector(s);
  const LBL = {}; const lab = (key, html, cls = '') => { let e = LBL[key]; if (!e) { e = LBL[key] = $(`<div class="sp-l ${cls}"></div>`); q('.sp-labels').appendChild(e); } if (e._h !== html) { e.innerHTML = html; e._h = html; } return e; };

  // ---------- state
  const S = { tU: 1, fU: 1, light: 0, sel: null, era: null, intro: 0, introOn: false, az: 0, azUser: 0, tilt: 0, idle: 0, card: null, skip: false, active: false, threads: [], lo: 1, hi: 1, hover: null };
  window.__spiral = S; S.coils = TURNS * UMAX;
  S.gapProbe = () => { // debug: screen span (CSS px) of the band cross-section at the year you are on
    const P = band.geometry.attributes.position, AU = band.geometry.attributes.aU, w = new THREE.Vector3(); let lo = -1e9, hi = 1e9, xs = 0, n = 0;
    group.updateMatrixWorld(true); for (let i = 0; i < P.count; i++) { if (Math.abs(AU.getX(i) - S.fU) > .0015) continue;
      w.fromBufferAttribute(P, i).applyMatrix4(band.matrixWorld).project(cam); const y = (1 - w.y) / 2 * innerHeight; lo = Math.max(lo, y); hi = Math.min(hi, y); xs += (w.x + 1) / 2 * innerWidth; n++; }
    return { bandTop: Math.round(hi), bandBot: Math.round(lo), x: Math.round(xs / n) }; };
  paint();
  function setLight(on) { S.light = on ? 1 : 0; q('.sp-light').classList.toggle('on', on); gsap.to(U.uLight, { value: S.light, duration: .9 }); }
  function nearestStop(u, win) { let best = null, bd = win; STOPS.forEach(o => { const d = Math.abs(o.u - u); if (d < bd) { bd = d; best = o; } }); return best; }
  // card: KJV first, then the Adventist reading, other readings folded
  function showCard(id) {
    const c = q('.sp-card'); if (!id) { c.classList.remove('on'); S.card = null; return; }
    const d = A.view(id); if (!d) return; S.card = id; const v = d.verses && d.verses[0];
    const first = (d.reading || [])[0] || '';
    c.innerHTML = `<div class="k">${esc(d.kicker || d.date || '')}</div><h2>${esc(d.title)}</h2>${v ? `<blockquote><p>“${esc(v.text)}”</p><cite>${esc(v.ref)}</cite></blockquote>` : ''}<h3>The Adventist reading</h3><p class="r">${esc(first)}</p>${d.others ? `<details><summary>Other readings</summary><p>${esc(d.others)}</p></details>` : ''}<button type="button" class="sp-deep" data-deep="${esc(id)}">Go deeper ›</button>`;
    c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
  }
  function parCard(era) {
    const s = byId[era], c = q('.sp-card'); if (!s) return; S.card = 'par:' + era;
    c.innerHTML = `<div class="k">${esc(s.date)} · parallels</div><h2>${esc(s.title || s.short)}</h2><p class="r">Each vision names this power in its own picture. The threads split from the ribbon and rejoin where the kingdom ends.</p><div class="sp-par">${(s.parallels || []).map((p, i) => { const ic = A.ICON(p[3]); return `<div class="pp" style="--c:${THREAD_COL[p[0]] || '#e8c27a'}">${ic ? `<img src="${ic}" alt="">` : `<span class="dot"></span>`}<div><b>${esc(p[0])} · ${esc(p[1])}</b>${p[4] ? `<q>${esc(p[4].text.length > 120 ? p[4].text.slice(0, p[4].text.lastIndexOf(' ', 118)) + '…' : p[4].text)}</q><cite>${esc(p[4].ref)}</cite>` : ''}</div></div>`; }).join('')}</div><button type="button" class="sp-deep" data-deep="${esc(era)}">Go deeper ›</button>`;
    c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
  }
  const THREAD_COL = { 'Daniel 2': '#f0d9a0', 'Daniel 7': '#eba95a', 'Daniel 8': '#e88a78', 'Daniel 11': '#8fb4d6', 'Daniel 12': '#8fb4d6', 'Revelation': '#b79ad8' };
  function clearThreads() { S.threads.forEach(m => { group.remove(m); m.geometry.dispose(); m.material.dispose(); }); S.threads = []; Object.keys(LBL).filter(k => k.startsWith('th')).forEach(k => { LBL[k].remove(); delete LBL[k]; }); }
  // p10 B12: parallels as translucent sheets of light. Each vision is a glowing ribbon the width of the face that peels up off the
  // carved band where the kingdom begins, floats in its own layer (stacked toward you, a little offset so every layer shows), and lays
  // back down where the kingdom ends. Bright rims, a soft see-through body, faint drifting light lines: you read them as layers of
  // the same stretch of time, not as wires.
  function ribbon(u0, u1, i, n, fan, color) {
    const N = Math.max(40, Math.round(2600 * (u1 - u0))), W = 8, pos = [], au = [], as = [], idx = [];
    const lift = u => .5 + fan(u) * (3.2 + i * 3.4), mid = u => fan(u) * (i - (n - 1) / 2) * .3, half = .36, v = new THREE.Vector3();
    for (let k = 0; k <= N; k++) { const u = u0 + (u1 - u0) * k / N; for (let j = 0; j <= W; j++) { const sj = -1 + 2 * j / W; P(u, mid(u) + sj * half, lift(u), v); pos.push(v.x, v.y, v.z); au.push(u); as.push(sj); }
      if (k < N) for (let j = 0; j < W; j++) { const q = k * (W + 1) + j; idx.push(q, q + 1, q + W + 1, q + 1, q + W + 2, q + W + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(au, 1)); g.setAttribute('aS', new THREE.Float32BufferAttribute(as, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, uOn: { value: 0 }, uHover: { value: 0 }, uU0: { value: u0 }, uU1: { value: u1 }, uCol: { value: new THREE.Color(color) } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `attribute float aU; attribute float aS; varying float vU; varying float vS; varying float vD; void main(){ vU = aU; vS = aS; vec4 m = modelViewMatrix * vec4(position, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }`,
      fragmentShader: `uniform float uOn, uDraw, uDens, uTime, uU0, uU1; uniform vec3 uCol; varying float vU; varying float vS; varying float vD;
        void main(){ if (uOn < .003 || vU > uDraw) discard; float e = abs(vS);
          float rim = smoothstep(.72, .97, e) * (1. - smoothstep(.97, 1., e)), body = .16 * (1. - e * e);
          float flow = .5 + .5 * sin((vU - uTime * .004) * 900. + vS * 2.); flow = pow(flow, 8.) * .18 * (1. - e);
          float ends = smoothstep(uU0, uU0 + .01, vU) * smoothstep(uU1, uU1 - .01, vU);
          float k = uOn * (rim * .55 + body * .7 + flow) * (.35 + .65 * ends) * (.4 + .6 * exp(-pow(uDens * vD, 2.)));
          gl_FragColor = vec4(uCol * k, 1.); }` }));
    m.renderOrder = 6; m.userData.on = 0; m.userData.off = u => { const l = lift(u), sd = mid(u) * HBf(u) / 2 * sc(u); return [sd * Tr + l * Nr, sd * Tz + l * Nz]; }; group.add(m); return m;
  }
  // parallels: one floating thread per vision, leaving the band where the kingdom begins and rejoining where it ends
  function pickEra(era) {
    clearThreads(); S.era = era; el.querySelectorAll('[data-era]').forEach(b => b.classList.toggle('on', b.dataset.era === era)); if (!era) return;
    const e = D.eras.find(x => x.id === era); const u0 = uOf(Math.max(e.from, -605)), u1 = uOf(Math.min(e.to, 2026)); const s = byId[era], list = (s && s.parallels) || [];
    const n = list.length, span = u1 - u0, fan = u => { const k = Math.min((u - u0) / (span * .22), (u1 - u) / (span * .22), 1); const x = Math.max(0, k); return x * x * (3 - 2 * x); };
    list.forEach((p, i) => { const col = THREAD_COL[p[0]] || '#e8c27a';
      const m = ribbon(u0, u1, i, n, fan, col); m.userData.want = 1; m.userData.thread = { i, n, u0, u1, p, col, off: m.userData.off }; S.threads.push(m); });
    S.tU = (u0 + u1) / 2; S.lo = u0; S.hi = u1; parCard(era); A.st.cur !== era && goQuiet(era);
  }
  let quiet = false; const goQuiet = id => { quiet = true; A.go(id); quiet = false; };
  const rangeOf = k => { const ids = k === 'p70' ? ['p69', 'p1'] : k === 'p1290' ? ['p1290', 'p1335'] : [k]; return [Math.min(...ids.map(i => pU(i)[0])), Math.max(...ids.map(i => pU(i)[1]))]; };
  function select(k) {
    if (k === 'par') { const on = S.sel !== 'par'; S.sel = on ? 'par' : null; el.classList.toggle('kings', on); if (on) pickEra(S.era || 'rome'); else { pickEra(null); showCard(null); } refreshChips(); return; }
    el.classList.remove('kings'); pickEra(null);
    if (S.sel === k) { S.sel = null; showCard(null); refreshChips(); return; }
    S.sel = k; const [lo, hi] = rangeOf(k); S.lo = lo; S.hi = hi; S.tU = (lo + hi) / 2;
    showCard(k === 'p1290' ? 'p1290' : k === 'p70' ? 'p70' : k); goQuiet(k === 'p1290' ? 'p1290' : k); refreshChips();
  }
  function refreshChips() { el.querySelectorAll('[data-sp]').forEach(b => b.classList.toggle('on', b.dataset.sp === S.sel)); }
  const SEQ = [...STOPS.map(o => ({ id: o.id, u: o.u })), { id: 'today', u: 1 }, { id: 'coming', u: UMAX }].sort((a, b) => a.u - b.u);
  function stepStop(d) { endIntro(); const cur = S.tU; let t = d < 0 ? [...SEQ].reverse().find(o => o.u < cur - .002) : SEQ.find(o => o.u > cur + .002); if (!t) return; focusStop(t.id, t.u); }
  function focusStop(id, u) { if (S.sel) { S.sel = null; el.classList.remove('kings'); pickEra(null); refreshChips(); } S.tU = u; if (id === 'today') { showCard(null); return; } showCard(id); goQuiet(id); }

  // ---------- input
  function endIntro() { if (S.introOn) { S.skip = true; } }
  const onWheel = e => { if (!S.active || (e.target.closest && e.target.closest('.sp-card, .pr-deep, .pr-tray'))) return; endIntro(); S.idle = 0; S.tU = Math.max(0, Math.min(UMAX, S.tU - e.deltaY * .00032)); if (S.sel && !S.era) { S.sel = null; refreshChips(); } if (S.card && !S.sel) { const n = nearestStop(S.tU, .02); if (!n || n.id !== S.card) showCard(null); } };
  addEventListener('wheel', onWheel, { passive: true });
  // drag turns the spiral only (the statue never moves); a little vertical drag raises or lowers the eye; a click picks a floating line
  let drag = null; const catcher = q('.sp-catch'), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pickAt = (x, y) => { ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam); const h = ray.intersectObjects(PICK, false).filter(i => i.object.userData.line.userData.on > .02 || S.light); return h.length ? h[0].object.userData.pick : null; };
  catcher.addEventListener('pointerdown', e => { endIntro(); drag = { x: e.clientX, y: e.clientY, az: S.azUser, tilt: S.tilt, moved: 0 }; catcher.setPointerCapture(e.pointerId); catcher.classList.add('grab'); });
  catcher.addEventListener('pointermove', e => { if (!drag) { const now = performance.now(); if (now - (S.lastPick || 0) > 90) { S.lastPick = now; S.hover = pickAt(e.clientX, e.clientY); catcher.classList.toggle('pick', !!S.hover); } return; }
    drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y)); S.azUser = drag.az + (e.clientX - drag.x) * .005; S.tilt = Math.max(-1, Math.min(1, drag.tilt + (e.clientY - drag.y) * .004)); S.idle = 0; });
  catcher.addEventListener('pointerup', e => { const d = drag; drag = null; catcher.classList.remove('grab'); if (d && d.moved < 5) { const id = pickAt(e.clientX, e.clientY); if (id) select(id); } });
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('sp-skip')) { endIntro(); return; }
    if (b.dataset.sp) { endIntro(); select(b.dataset.sp); return; }
    if (b.dataset.era) { pickEra(b.dataset.era); return; }
    if (b.classList.contains('sp-light')) { setLight(!S.light); return; }
    if (b.dataset.end) { endIntro(); focusStop(b.dataset.end === '1' ? 'today' : 'babylon', b.dataset.end === '1' ? 1 : 0); return; }
    if (b.classList.contains('sp-prev')) { stepStop(-1); return; } if (b.classList.contains('sp-next')) { stepStop(1); return; }
  });

  // ---------- camera, light and per-frame
  const v = new THREE.Vector3(), v2 = new THREE.Vector3(), camP = new THREE.Vector3(), camT = new THREE.Vector3(), from = { p: new THREE.Vector3(), t: new THREE.Vector3() };
  const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // where the statue's spotlight rests: head (Babylon) → chest/arms → belly → legs → feet
  const SEC = { babylon: 100, persia: 80, greece: 60, rome: 34, divided: 11 };
  const secY = u => { const a = aOfU(Math.max(0, Math.min(1, u))); const e = D.eras.find(x => a >= astro(x.from) && a < astro(x.to)); return e && SEC[e.id] != null ? SEC[e.id] : 11; };
    const DIR = new THREE.Vector3();
  // p8: the camera only dollies straight back along one line from the p7 start framing; the target never moves
  function pose(cu, mode, outP, outT) { const c = Math.max(0, Math.min(cu, 1.04)); const d = dOf(c) * (mode === 2 ? 1.1 : 1); // p10: the same dOf the coils are built on
    outT.copy(T0); outP.copy(T0).addScaledVector(DIR0, d); }
  // p10 dial: the angle (in the spiral's own frame) that points at the top of the screen; the year you are on turns to it
  const upL = new THREE.Vector3(), qInv = QA.clone().invert();
  const topAngle = () => { upL.set(0, 1, 0).applyQuaternion(cam.quaternion).applyQuaternion(qInv); return Math.atan2(upL.y, upL.x); };
  const BASE = new Map(); let mine = null;
  function lights(Lk, dt) { // the scene goes dark; the spotlights carry attention; "Light all" raises the ambient
    if (!mine) { mine = new Set(); fx.traverse(o => o.isLight && mine.add(o)); }
    scene.traverse(o => { if (!o.isLight || mine.has(o) || o === world.hemi || o === world.key) return; if (!BASE.has(o)) BASE.set(o, o.intensity); o.intensity = BASE.get(o) * (.22 + .6 * Lk); });
    world.hemi.intensity = .05 + .45 * Lk; world.key.intensity = 2.4 + 4 * Lk; // p10 B5: the statue keeps a plain, even light (no spotlight); hl() marks the slice as in History
  }
  function restoreLights() { BASE.forEach((b, o) => (o.intensity = b)); BASE.clear(); world.hemi.intensity = .12; world.key.intensity = 8; }
  const mW = [new THREE.Vector3(), new THREE.Vector3()], rW = new THREE.Vector3(), qY = new THREE.Quaternion(), qS = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  // the marker, year, text and arrows sit at one fixed screen place at every year: the marker rides the camera
  const MK_NDC_Y = .44, MK_DIST = 100, mkLight = new THREE.DirectionalLight(0xffd9a0, 2.6); fx.add(mkLight); fx.add(mkLight.target); mkLight.layers.set(1); mkLight.target.layers.set(1);
  function placeMarker(m) { cam.updateMatrixWorld(true); v.set(0, MK_NDC_Y, .5).unproject(cam).sub(cam.position).normalize(); m.position.copy(cam.position).addScaledVector(v, MK_DIST); m.quaternion.copy(cam.quaternion); { // p9: key light from the upper front, slightly left of axis (camera space), so the faces read differently
    const rt = v2.set(1, 0, 0).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    mkLight.position.copy(m.position).addScaledVector(v, -9).addScaledVector(rt, -7).addScaledVector(up, 8); mkLight.target.position.copy(m.position); } }
  let lastLabelT = 0;
  function drive(t, dt0) {
    const now = performance.now() / 1000, dt = Math.min(.25, Math.max(dt0, now - (S.wall || now))); S.wall = now;
    U.uTime.value = t; S.idle += dt; groundKeep();
    S.lk = (S.lk || 0) + (S.light - (S.lk || 0)) * (1 - Math.exp(-dt * 2)); const Lk = S.lk;
    if (S.introOn) {
      // from Assembled: settle close on the head, then pull back while the band draws out of the head to today
      S.intro += dt * (S.skip ? 4 : 1); const T1 = 1.4, T2 = 7.2, k = S.intro;
      const draw = ease(Math.max(0, Math.min(1, (k - T1 * .5) / (T2 - T1)))); U.uDraw.value = Math.min(UMAX, -LEAD + (S.tU + LEAD) * draw + 1e-4); U.uAlpha.value = Math.min(1, k / 1.2);
      const ud = Math.max(0, U.uDraw.value); S.fU = ud; S.lo = S.hi = ud;
      pose(k < T1 ? 0 : ud, 0, camP, camT);
      if (k < T1) { const e = ease(k / T1); cam.position.lerpVectors(from.p, camP, e); world.controls.target.lerpVectors(from.t, camT, e); }
      else { cam.position.copy(camP); world.controls.target.copy(camT); }
      S.az = -ang(ud) + S.azUser;
      if (k >= T2) { S.introOn = false; U.uDraw.value = UMAX; el.classList.remove('intro'); }
    } else {
      { // p9: critically damped spring (no overshoot), smooth ease from rest instead of the exponential jump
        const w = 4.2, x = S.fU - S.tU, vv = S.fV || 0, e = Math.exp(-w * dt), b = vv + w * x;
        S.fU = S.tU + (x + b * dt) * e; S.fV = (vv - w * b * dt) * e;
        if (Math.abs(S.fU - S.tU) < 1e-5 && Math.abs(S.fV) < 1e-4) { S.fU = S.tU; S.fV = 0; } }
      const stretch = S.sel && S.sel !== 'par' || (S.sel === 'par' && S.era);
      const lo = stretch ? S.lo : S.fU, hi = stretch ? S.hi : S.fU; S.wLo = (S.wLo == null ? lo : S.wLo) + (lo - S.wLo) * (1 - Math.exp(-dt * 3)); S.wHi = (S.wHi == null ? hi : S.wHi) + (hi - S.wHi) * (1 - Math.exp(-dt * 3));
      S.az = -ang(S.fU) + S.azUser; // p10: dial — the year you are on turns to the top, exactly above the fixed marker
      const cu = Lk > .5 ? 1 : stretch ? (S.lo + S.hi) / 2 : S.fU; S.cU = cu; // p9: no extra lag
      pose(S.cU, Lk > .5 ? 2 : stretch ? 1 : 0, camP, camT);
      cam.position.copy(camP); world.controls.target.copy(camT); // p9: camera follows the same smoothed u, no second lag
    }
    cam.lookAt(world.controls.target); cam.updateMatrixWorld(); group.quaternion.copy(QA).multiply(QZ.setFromAxisAngle(ZAX, S.az + topAngle())); group.updateMatrixWorld();
    const stretchNow = !S.introOn && ((S.sel && S.sel !== 'par') || (S.sel === 'par' && S.era));
    U.uLo.value = S.introOn ? S.lo : S.wLo; U.uHi.value = S.introOn ? S.hi : S.wHi; U.uSoft.value = stretchNow ? .022 : .04; U.uAmb.value = .04 + .5 * Lk;
    // fog thickens as time runs on; veils settle in front of the statue once the kingdoms are spent (baptism, cross)
    const fu = S.fU; scene.fog.density = (.0014 + .0014 * sm(0, 1, fu)) * (1 - .45 * Lk); U.uDens.value = scene.fog.density;
    const veil = (sm(.2, .27, fu) * .5 + sm(.27, 1, fu) * .35) * (1 - .6 * Lk); veils.forEach((s, i) => { s.material.opacity = veil * (.75 + .25 * Math.sin(t * .2 + i)); s.position.x += Math.sin(t * .05 + i) * .01; });
    lights(Lk, dt); HID.forEach(c => (c.visible = false));
    // markers: one on the year; for a stretch it splits onto the two ends; a spotlight hovers over them and widens to the stretch
    const two = stretchNow;
    placeMarker(mk[0]); mk[1].visible = false;
    const wp = u => Q(u, 0, 0, new THREE.Vector3()).applyMatrix4(group.matrixWorld);
    const mid = two ? wp(S.wLo).lerp(wp(S.wHi), .5) : wp(fu), spread = two ? wp(S.wLo).distanceTo(wp(S.wHi)) : 0;
    const sp = mW[1].copy(mid).add(v.set(10, 34 + spread * .25, 70 + spread * .35)); spot.position.copy(sp); spot.target.position.copy(mid);
    U.uSpot.value.copy(spot.position);
    // the statue's own spotlight walks down the figure, and dims as the kingdoms pass
    statueSpot.intensity = 0; // p10 B5: no special statue spotlight
    if (dof) { dof.enabled = true; dof.mat.uniforms.uFocus.value = DS; /* p10: focus on the coil you are on */ dof.mat.uniforms.uRange.value = .32; }
    // lines, wedge, threads
    const ay = aOfU(fu), per = id => D.periods.find(p => p.id === id), inside = id => { const p = per(id); return ay >= astro(p.from) && ay <= astro(p.to); };
    Object.entries(OV).forEach(([id, m]) => { let w;
      if (S.introOn) w = .45; else if (S.sel) { const grp = S.sel === 'p70' ? ['p69', 'p1'] : S.sel === 'p1290' ? ['p1290', 'p1335'] : [S.sel]; w = grp.includes(id) ? 1 : (S.sel === 'p2300' && (id === 'p69' || id === 'p1')) ? .3 : 0; if (S.sel === 'par' || S.sel === 'p1260') w = 0; }
      else { w = inside(id) ? .3 : .08; if (id === 'p1290' || id === 'p1335') w *= .5; }
      m.userData.want = Math.max(w, Lk * .45); const pk = PICK.find(p => p.userData.line === m); m.userData.hover += ((S.hover && pk && pk.userData.pick === S.hover ? 1 : 0) - m.userData.hover) * (1 - Math.exp(-dt * 8)); m.material.uniforms.uHover.value = m.userData.hover; });
    wedge.userData.want = S.introOn ? 0 : S.sel === 'p1260' ? 1 : S.sel ? .1 : Math.max(.24, Lk * .4); /* p10 B11: present but quiet by default; lights up when chosen */
    [...Object.values(OV), wedge, ...S.threads].forEach(m => { m.userData.on += (m.userData.want - m.userData.on) * (1 - Math.exp(-dt * 3)); m.material.uniforms.uOn.value = m.userData.on; m.material.uniforms.uDraw.value = U.uDraw.value; });
    const stud = (m, uu, on) => { const near = Math.exp(-Math.pow((uu - fu) / .012, 2)); m.visible = on; m.material.opacity = 1; m.scale.setScalar(m.userData.s0 * (1 + .22 * near)); m.material.emissiveIntensity = .03 + .35 * near + .1 * Lk; };
    STOPS.forEach(o => stud(o.spr, o.u, !S.introOn || o.u < U.uDraw.value)); stud(today, 1, U.uDraw.value >= 1);
    studLight.position.copy(spot.position); studLight.intensity = S.introOn ? 0 : 900;
    WISPS.forEach(m => { const d = m.getWorldPosition(WV).distanceTo(cam.position), o = m.userData; m.position.x = o.p0.x + Math.sin(t * .07 + o.ph) * 3; m.position.y = o.p0.y + Math.cos(t * .05 + o.ph) * 2;
      m.material.opacity = (S.introOn ? 0 : 1) * o.base * sm(DS + 12, DS + 60, d) * (1 - sm(230, 340, d)) * (1 - .5 * Lk); /* only behind the coil you are on: never over the year */ });
    stone.material.opacity = U.uDraw.value >= UMAX - .001 ? .22 + .25 * Math.max(0, Math.min(1, (fu - .9) * 5)) + .1 * Lk : 0;
    // emblems: appear as you reach them, then recede and fade as later ones come forward
    EMBLEMS.forEach(e => { const dove = e.id === 'baptism';
      const op = dove ? sm(e.u - .05, e.u - .015, fu) * (1 - sm(e.u + .012, e.u + .04, fu)) : sm(e.u - .035, e.u - .008, fu) * (1 - .3 * sm(e.u + .08, UMAX, fu));
      e.obj.visible = op > .01 && !S.introOn; e.mats.forEach(m => (m.opacity = op)); if (!dove) e.obj.scale.setScalar(e.s * (1 - .28 * sm(e.u, UMAX, fu)));
      e.obj.rotation.y = (dove ? -.35 : 0) + Math.sin(t * .4 + e.u * 50) * (dove ? .25 : .12); e.obj.position.y = T0.y + E_Y + e.at[1] + DIR0.y * E_D + Math.sin(t * .8 + e.u * 30) * .8; });
    { const k = (S.introOn ? 0 : 1) * sm(uOf(-5), uOf(27), fu) * (1 - .45 * Lk); HAZE.forEach((m, i) => { const late = m.userData.front ? sm(uOf(31) + .08, 1, fu) * .55 : 1; m.material.opacity = k * late * m.userData.base * (.85 + .15 * Math.sin(t * .25 + i)); m.position.x = m.userData.x0 + Math.sin(t * .06 + i * 1.7) * 4; }); }
    readout(); if (t - lastLabelT > .03) { lastLabelT = t; labels(); }
  }
  S.dbg = { cam, band, bandLead, bandTail, mk, wedge, OV, EMBLEMS, studGeo, get dof() { return dof; }, group, Q, uOf, line: id => OV[id] };
  function readout() {
    const a = aOfU(Math.min(S.fU, 1)); const n = q('.sp-yr .n'), s = q('.sp-yr .s');
    let big, sub;
    if (S.fU > 1.012) { big = 'The stone'; sub = 'day and hour unknown'; }
    else if (S.fU > .992 && !S.sel) { big = '2026'; sub = 'you are here'; }
    else { big = showY(a); const o = nearestStop(S.fU, .012); const e = D.eras.find(x => a >= astro(x.from) && a < astro(x.to)); sub = S.introOn ? 'how we got here' : o ? (A.view(o.id).kicker || o.s.short) : e ? e.name : ''; }
    if (n.textContent !== big) { n.textContent = big; n.classList.toggle("long", big.length > 7); } if (s.textContent !== sub) s.textContent = sub;
    el.querySelectorAll('[data-end]').forEach(b => b.classList.toggle('on', (b.dataset.end === '1' && S.tU > .99) || (b.dataset.end === '0' && S.tU < .01)));
  }
  const scr = new THREE.Vector3();
  function place(e, p3, world_ = false) { scr.copy(p3); if (!world_) scr.applyMatrix4(group.matrixWorld); scr.project(cam); const x = (scr.x * .5 + .5) * innerWidth, y = (-scr.y * .5 + .5) * innerHeight; e._x = x; e._y = y; e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; return scr.z < 1 && x > -40 && x < innerWidth + 40 && y > 60 && y < innerHeight - 40; }
  function labels() {
    const show = [];
    const add = (k, e, p3, w) => { if (place(e, p3, w)) show.push([k, e]); };
    if (!S.introOn) {
      if (S.sel === 'p1260') BEAD.forEach(([a, b, c, n], i) => { const um = (uOf(a) + uOf(b)) / 2; add('b' + i, lab('b' + i, `<b style="color:${c}">${n}</b><em>${a}–${b}</em>`, 'bead'), Q(um, -rad(um) * .5, -2, v)); });
      if (S.sel && S.sel !== 'par' && S.sel !== 'p1260') { const ids = S.sel === 'p70' ? ['p69', 'p1'] : S.sel === 'p1290' ? ['p1290', 'p1335'] : [S.sel]; ids.forEach(id => { const p = D.periods.find(x => x.id === id); const lbl = p.ijLabel ? p.ijLabel[A.st.ij ? 'on' : 'off'] : p.label; const um = id === 'p1335' ? (uOf(1798) + uOf(1844)) / 2 : (uOf(p.from) + uOf(p.to)) / 2; add('p' + id, lab('p' + id, `<b style="color:${p.color}">${esc(lbl)}</b><em>${esc(A.yr(p.from))} → ${esc(A.yr(p.to))}</em>`, 'per'), Q(um, laneOff(id)(um)[0], laneOff(id)(um)[1], v)); }); }
      if (S.hover && !S.sel) { const p = D.periods.find(x => x.id === (S.hover === 'p70' ? 'p69' : S.hover)); if (p) { const id = S.hover === 'p70' ? 'p69' : S.hover; const um = (uOf(p.from) + uOf(p.to)) / 2; add('hv', lab('hv', `<b style="color:${p.color}">${esc(S.hover === 'p70' ? '70 weeks' : p.label)}</b><em>click to frame the whole stretch</em>`, 'per'), Q(um, laneOff(id)(um)[0], laneOff(id)(um)[1], v)); } }
      S.threads.forEach((m, i) => { const T = m.userData.thread; const u = T.u0 + (.25 + .5 * (T.n > 1 ? T.i / (T.n - 1) : .5)) * (T.u1 - T.u0); const [dr, dz] = T.off(u); add('th' + i, lab('th' + i, `<b style="color:${T.col}">${esc(T.p[0])}</b><em>${esc(T.p[1])}</em>`, 'thread'), Q(u, dr, dz, v)); });
      const ends = S.sel === 'p70' ? ['decree', 'baptism', 'cross', 'stephen'] : S.sel === 'p2300' ? ['decree', 'y1844'] : S.sel === 'p1290' ? ['y1798', 'y1844'] : S.sel === 'p1260' ? ['papal', 'y1798'] : [];
      ends.forEach(id => { const o = STOPS.find(x => x.id === id); if (!o) return; add('s' + id, lab('s' + id, `<em>${esc(o.s.date)}</em><b>${esc(o.s.short)}</b>`, 'stop'), Q(o.u, -12, 0, v)); });
      if ((S.fU > .9 && S.fU < .985) || S.light) add('today', lab('today', `<em>2026</em><b>You are here</b>`, 'here'), Q(1, -12, 0, v));
      if (S.fU > .97 || S.light) add('stone', lab('stone', `<em>Day and hour unknown</em><b>The stone</b>`, 'here'), Q(UMAX, -12, 0, v));
      if (S.sel !== 'par') STOPS.filter(o => (Math.abs(o.u - S.fU) < .045 && Math.abs(o.u - S.fU) > .012) || S.light > .5).sort((a, b) => Math.abs(a.u - S.fU) - Math.abs(b.u - S.fU)).forEach(o => { if (show.some(x => x[0] === 's' + o.id)) return; const d = A.view(o.id); add('s' + o.id, lab('s' + o.id, `<em>${esc(o.s.date)}</em><b>${esc(o.s.short || d.title)}</b>`, 'stop'), Q(o.u, -12, 0, v)); });
    }
    // collision pass: nudge once; if it still collides, leave it out. Keep clear of the readout (top), chips (bottom) and card
    const tr = q('.sp-top').getBoundingClientRect(), boxes = [[tr.left - 20, tr.top - 8, tr.right + 20, tr.bottom + 8], [innerWidth / 2 - 420, innerHeight - 120, innerWidth / 2 + 420, innerHeight]], keep = new Set();
    if (S.card) { const r = q('.sp-card').getBoundingClientRect(); boxes.push([r.left - 8, r.top, r.right, r.bottom]); }
    for (const [k, e] of show) { const w = e.offsetWidth || 120, h = e.offsetHeight || 36; let ok = false;
      for (const dy of [0, h + 4, -(h + 4), 2 * (h + 4)]) { const x = e._x + 14, y = e._y - 16 + dy; if (!boxes.some(b => x < b[2] + 6 && b[0] < x + w + 6 && y < b[3] + 3 && b[1] < y + h + 3)) { boxes.push([x, y, x + w, y + h]); if (dy) e.style.transform = `translate(${e._x.toFixed(1)}px, ${(e._y + dy).toFixed(1)}px)`; ok = true; break; } }
      if (ok) keep.add(k); }
    Object.entries(LBL).forEach(([k, e]) => e.classList.toggle('on', keep.has(k)));
  }

  // ---------- lifecycle: only the spiral, the storm sky, the fog and the statue
  const FOG0 = { d: null }; let HID = [];
  function clearStage() { HID = []; scene.children.forEach(c => { if (!c.visible || c === group || c === fx || c === world.plat || c.name === 'statue' || c.isLight || c.type === 'Object3D') return; if (c.isPoints) { if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); if (c.geometry.boundingBox.max.z > -700) return; } if (c.isMesh && c.material && c.material.isShaderMaterial) return; c.visible = false; HID.push(c); }); }
  // p10 B13: the ground keeps the map's terrain and the brick platform, but not the empire territories (no live changes): the territory
  // SDF textures are swapped for a blank one (everything "outside"), the POIs stay hidden and the clay is only barely lit
  const BLANK = (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 0, 255]), 1, 1); t.needsUpdate = true; return t; })();
  let GROUND = null;
  function groundOn() { const map = scene.getObjectByName('historyMap'); if (!map) return; const terr = map.children.find(c => c.material && c.material.uniforms && c.material.uniforms.uTA); if (!terr) return;
    const u = terr.material.uniforms; GROUND = { map, terr, vis: map.visible, kids: map.children.map(c => [c, c.visible]), TA: u.uTA.value, TB: u.uTB.value, rev: u.uReveal.value, dim: u.uDim.value };
    map.visible = true; map.children.forEach(c => (c.visible = c === terr)); groundKeep(); }
  function groundKeep() { if (!GROUND) return; const u = GROUND.terr.material.uniforms; u.uTA.value = BLANK; u.uTB.value = BLANK; u.uReveal.value = .32; u.uDim.value = .5; GROUND.map.visible = true; GROUND.map.children.forEach(c => { if (c !== GROUND.terr) c.visible = false; }); /* map.js can re-show its route trails */ }
  function groundOff() { if (!GROUND) return; const g = GROUND, u = g.terr.material.uniforms; u.uTA.value = g.TA; u.uTB.value = g.TB; u.uReveal.value = g.rev; u.uDim.value = g.dim; g.kids.forEach(([c, v]) => (c.visible = v)); if (A.st.active) g.map.visible = false; /* on exit prophecy.js has already restored the map */ GROUND = null; }
  function show() {
    S.active = true; group.visible = true; fx.visible = true; el.classList.add('intro'); FOG0.d = scene.fog.density; clearStage(); groundOn(); ensureDof(); if (dof) dof.enabled = true;
    from.p.copy(cam.position); from.t.copy(world.controls.target); S.intro = 0; S.wall = 0; S.introOn = true; S.skip = false; S.cU = null; S.wLo = S.wHi = null;
    const st = A.st.cur; const o = STOPS.find(x => x.id === st); S.tU = o ? o.u : 1; S.fU = 0; U.uDraw.value = -LEAD; U.uAlpha.value = 0; S.idle = 0; if (o) showCard(st); else showCard(null);
  }
  function hide() { S.active = false; group.visible = false; fx.visible = false; if (dof) dof.enabled = false; clearThreads(); S.sel = null; S.era = null; el.classList.remove('kings', 'intro'); refreshChips(); showCard(null); HID.forEach(c => (c.visible = true)); HID = []; groundOff(); restoreLights(); if (FOG0.d != null) scene.fog.density = FOG0.d; }
  function onGo(id) { if (quiet || !S.active) return; if (id === 'intro') return; const o = STOPS.find(x => x.id === id); if (o) { endIntro(); focusStop(id, o.u); return; } if (id === 'coming') { focusStop('coming', UMAX); return; } if (CHIPS.some(c => c[0] === id)) { if (S.sel !== id) select(id); } }
  function onKey(e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { stepStop(-1); return true; } if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { stepStop(1); return true; } return false; }
  function onIJ() { if (S.card && !S.card.startsWith('par:')) showCard(S.card); }
  const frame = () => ({ x: 0, y: 0 }); // p8: the scene never shifts sideways for the card
  return { el, show, hide, onGo, onKey, onIJ, drive, frame, S, uOf };
}
