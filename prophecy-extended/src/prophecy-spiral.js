// Prophecy draft, round 4 (p5): "Spiral of Time" — a carved band of time receding into the fog.
// You look (almost level) into a spiral of 2½ coils: today, 2026, is the wide coil nearest you; 605 BC is the small coil
// far back, in front of the statue, which stands still in the fog. The band is a thick, carved metal ribbon with gold lips,
// a dark face and year numbers + ticks etched along it. Prophecy periods are thin glowing grooves inlaid in the face.
// Scroll travels back in time (the camera moves in, the statue clears); drag turns the spiral only; the statue never turns.
import * as THREE from 'three';
import { gsap } from 'gsap';
export function createSpiral(A) {
  const { world, D, byId, esc, $, root } = A;
  const scene = world.scene, cam = world.camera;
  // ---------- time ↔ spiral (astronomical years: 605 BC = -604; data years use -605 for 605 BC)
  const astro = y => (y < 0 ? y + 1 : y);
  const Y0 = -604, Y1 = 2026, SPAN = Y1 - Y0, TAIL = 0.1, UMAX = 1 + TAIL;
  const uOf = y => (astro(y) - Y0) / SPAN, aOfU = u => Y0 + u * SPAN;
  const showY = a => { a = Math.round(a); return a <= 0 ? `${1 - a} BC` : a < 1000 ? `AD ${a}` : String(a); };
  // axis runs along z toward the viewer; the far (605 BC) end sits just in front of the statue
  const TURNS = 2.5, R0 = 74, R1 = 186, ZB = 46, ZT = 250, HB = 32, TK = 5, LIP = 2.2, AY = 60, TAU = Math.PI * 2;
  const ang = u => -u * TURNS * TAU, rad = u => R0 + (R1 - R0) * u, zOf = u => ZB + (ZT - ZB) * u;
  const sAt = u => TURNS * TAU * (R0 * u + (R1 - R0) * u * u / 2), STOT = sAt(UMAX);
  // local point on the band: side −1 (back edge) … 1 (front edge); lift = inward toward the axis
  // the band's face is tilted toward you (a shallow cone, like a carved washer): T runs across the face back→front, NF is its normal
  const TH_ = 58 * Math.PI / 180, Tr = Math.sin(TH_), Tz = Math.cos(TH_), Nr = -Math.cos(TH_), Nz = Math.sin(TH_);
  const P = (u, side = 0, lift = 0, out = new THREE.Vector3()) => { const a = ang(u), r = rad(u) + side * HB / 2 * Tr + lift * Nr; return out.set(Math.cos(a) * r, Math.sin(a) * r, zOf(u) + side * HB / 2 * Tz + lift * Nz); };
  // ---------- metal colours, blended (kept subtle inside the material)
  const MC = [[-604, '#e9c06a'], [-546, '#e9c06a'], [-532, '#cfd2d8'], [-338, '#cfd2d8'], [-324, '#d09460'], [-175, '#d09460'], [-160, '#b3b6bc'], [460, '#b3b6bc'], [500, '#aa9d90'], [1900, '#b88a5c'], [2026, '#c9a06c'], [2290, '#f0e2c4']].map(([y, c]) => [y, new THREE.Color(c)]);
  const colAt = a => { for (let i = 1; i < MC.length; i++) if (a <= MC[i][0]) { const k = (a - MC[i - 1][0]) / (MC[i][0] - MC[i - 1][0]); return MC[i - 1][1].clone().lerp(MC[i][1], Math.max(0, Math.min(1, k))); } return MC[MC.length - 1][1].clone(); };
  const FOG = new THREE.Color(0x060403);
  const U = { uFocus: { value: 1 }, uSpan: { value: .17 }, uLight: { value: 0 }, uDraw: { value: UMAX }, uTime: { value: 0 }, uFog: { value: FOG }, uAlpha: { value: 1 }, uDens: { value: .0022 } };
  const group = new THREE.Group(); group.name = 'spiralOfTime'; group.visible = false; group.position.set(0, AY, 0); scene.add(group);

  // ---------- etched face: year numbers, ticks and faint wedge-script, laid out by arc length so text keeps its shape
  const TW = 8192, TV = 128, cv = document.createElement('canvas'); cv.width = TW; cv.height = TV;
  const etch = new THREE.CanvasTexture(cv); etch.colorSpace = THREE.NoColorSpace; etch.anisotropy = 8;
  const xOf = u => sAt(u) / STOT * TW, yOfV = v => (1 - v) * TV; // v: 0 back edge … 1 front edge
  function paint() {
    const g = cv.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, TW, TV); g.globalCompositeOperation = 'lighter';
    // faint wedge-script (green channel), deterministic
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.fillStyle = 'rgb(0,255,0)'; g.strokeStyle = 'rgb(0,255,0)'; g.lineWidth = 1.2;
    for (let x = 6; x < xOf(1) - 4; x += 5 + rnd() * 9) { const y = yOfV(.12 + rnd() * .34), s = 3 + rnd() * 3, k = rnd();
      g.beginPath(); if (k < .5) { g.moveTo(x, y - s); g.lineTo(x + s * .9, y - s); g.lineTo(x + s * .45, y - s * .3); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x + s * .45, y - s * .4); g.lineTo(x + s * .45, y + s); g.stroke(); }
      else { g.moveTo(x - s * .2, y); g.lineTo(x + s * .7, y - s * .45); g.lineTo(x + s * .7, y + s * .45); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x + s * .6, y); g.lineTo(x + s * 1.6, y); g.stroke(); } }
    // engraving (red channel): rules, ticks, numbers
    g.fillStyle = 'rgb(255,0,0)'; g.strokeStyle = 'rgb(255,0,0)';
    const x1 = xOf(1); g.fillRect(0, yOfV(.955) - 1, x1, 2); g.fillRect(0, yOfV(.5) - 1, x1, 1.4);
    const font = document.fonts && document.fonts.check('600 30px Cinzel') ? 'Cinzel' : 'Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    for (let yr = -600; yr <= 2020; yr += 10) { if (yr === 0) continue; const x = xOf(uOf(yr)), major = yr % 100 === 0, mid = yr % 50 === 0;
      const v0 = major ? .76 : mid ? .82 : .87; g.fillRect(x - (major ? 1.6 : 1), yOfV(.95), major ? 3.2 : 2, yOfV(v0) - yOfV(.95));
      if (major && yr !== -600 && yr !== 2000) { g.font = `600 28px ${font}`; g.fillText(yr < 0 ? `${-yr} BC` : yr < 1000 ? `AD ${yr}` : String(yr), x, yOfV(.53)); } }
    { const x = xOf(uOf(1)); g.fillRect(x - 2, yOfV(.95), 4, yOfV(.74) - yOfV(.95)); g.font = `600 22px ${font}`; g.fillText('BC · AD', x, yOfV(.53)); }
    { const x = xOf(1); g.fillRect(x - 2.5, yOfV(.95), 5, yOfV(.5) - yOfV(.95)); g.font = `700 30px ${font}`; g.fillText('2026', x - 48, yOfV(.53)); }
    g.font = `600 28px ${font}`; g.fillText('605 BC', xOf(0) + 62, yOfV(.53));
    etch.needsUpdate = true;
  }
  paint(); if (document.fonts) document.fonts.load('600 30px Cinzel').then(paint).catch(() => {});

  // ---------- the band: a swept profile (dark etched face, raised gold lips, dark back)
  function bandGeo(u0, u1, n) {
    const h = HB / 2, L = 2.6, K = LIP; // corners in the (radial, z) plane; t = across the face, nn = out of the face
    const pt = (s, l) => [s * Tr + l * Nr, s * Tz + l * Nz];
    const F0 = -h, F1 = h; // [start, end, normal(r,z), id]
    const SEG = [[pt(F0 + L, 0), pt(F1 - L, 0), [Nr, Nz], 0],
      [pt(F1 - L, 0), pt(F1 - L, K), [-Tr, -Tz], 1], [pt(F1 - L, K), pt(F1, K), [Nr, Nz], 1], [pt(F1, K), pt(F1, -TK), [Tr, Tz], 1],
      [pt(F1, -TK), pt(F0, -TK), [-Nr, -Nz], 2],
      [pt(F0, -TK), pt(F0, K), [-Tr, -Tz], 1], [pt(F0, K), pt(F0 + L, K), [Nr, Nz], 1], [pt(F0 + L, K), pt(F0 + L, 0), [Tr, Tz], 1]];
    const N = Math.max(8, Math.round(n * (u1 - u0))), pos = [], nor = [], au = [], av = [], ax = [], aid = [], col = [], idx = [];
    let base = 0;
    for (const [p0, p1, [nr, nz], id] of SEG) {
      for (let i = 0; i <= N; i++) { const u = u0 + (u1 - u0) * i / N, a = ang(u), ca = Math.cos(a), sa = Math.sin(a), R = rad(u), z = zOf(u), c = colAt(aOfU(u)), x = sAt(u) / STOT;
        for (const [dr, dz] of [p0, p1]) { pos.push(ca * (R + dr), sa * (R + dr), z + dz); nor.push(ca * nr, sa * nr, nz); au.push(u); av.push(((dr * Tr + dz * Tz) + h) / HB); ax.push(x); aid.push(id); col.push(c.r, c.g, c.b); }
        if (i < N) { const k = base + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
      base += (N + 1) * 2; }
    const g = new THREE.BufferGeometry(); const A3 = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
    A3('position', pos, 3); A3('normal', nor, 3); A3('aU', au, 1); A3('aV', av, 1); A3('aX', ax, 1); A3('aId', aid, 1); A3('color', col, 3); g.setIndex(idx); return g;
  }
  const FALL = `float fall(float u){ float d = (u - uFocus) / uSpan; return exp(-d * d); }`;
  const bandMat = new THREE.ShaderMaterial({ uniforms: { ...U, uTex: { value: etch } }, transparent: true, depthWrite: true, side: THREE.DoubleSide,
    vertexShader: `attribute float aU; attribute float aV; attribute float aX; attribute float aId; attribute vec3 color;
      varying float vU; varying float vV; varying float vX; varying float vId; varying vec3 vC; varying vec3 vW; varying vec3 vN; varying float vD;
      void main(){ vU = aU; vV = aV; vX = aX; vId = aId; vC = color; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vec4 m = viewMatrix * w; vD = -m.z; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float uFocus, uSpan, uLight, uDraw, uTime, uAlpha, uDens; uniform vec3 uFog; uniform sampler2D uTex;
      varying float vU; varying float vV; varying float vX; varying float vId; varying vec3 vC; varying vec3 vW; varying vec3 vN; varying float vD; ${FALL}
      void main(){
        if (vU > uDraw) discard;
        float f = fall(vU), b = max(mix(.1, 1., f), uLight * .82);
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (dot(N, V) < 0.) N = -N;
        vec3 L = normalize(vec3(-.45, .8, .55)), L2 = normalize(vec3(.6, -.2, -.8));
        float dif = max(dot(N, L), 0.), back = max(dot(N, L2), 0.), rim = pow(1. - max(dot(N, V), 0.), 3.);
        float spec = pow(max(dot(reflect(-L, N), V), 0.), 28.);
        vec3 metal = vC, c;
        if (vId < .5) {                       // the face: dark metal, gold-filled engraving, faint wedge-script
          vec4 tx = texture2D(uTex, vec2(vX, vV));
          vec3 base = mix(vec3(.028, .024, .021), metal * .07, .6) * (.55 + .9 * dif) + metal * .05 * rim;
          c = base + metal * tx.r * (.42 + .75 * dif + .35 * f) + metal * tx.g * .075;
        } else if (vId < 1.5) {               // raised gold / bronze lips with a soft rim light
          c = metal * (.2 + .85 * dif + .25 * back) + metal * rim * .8 + vec3(1., .88, .68) * spec * .55;
        } else {                              // the dark back of the band
          c = vec3(.022, .018, .015) + metal * (.06 * dif + .22 * rim);
        }
        c *= .22 + .95 * b;
        float head = (uDraw < ${UMAX.toFixed(2)} - .001) ? smoothstep(.02, 0., uDraw - vU) : 0.; c += vec3(1., .8, .5) * head * 1.6;
        float fogK = 1. - exp(-pow(uDens * vD, 2.)); fogK = max(fogK * (1. - uLight * .5), (1. - b) * .5);
        c = mix(uFog, c, 1. - fogK);
        float tail = vU > 1. ? 1. - smoothstep(1., ${UMAX.toFixed(2)}, vU) * .9 : 1.;
        gl_FragColor = vec4(c, tail * uAlpha);
      }` });
  const band = new THREE.Mesh(bandGeo(0, UMAX, 1500), bandMat); band.renderOrder = 2; group.add(band);

  // ---------- thin strips riding on the face (grooves, beads, threads)
  function stripGeo(u0, u1, s0, s1, lift, n, sideFn, liftFn) {
    const N = Math.max(8, Math.round(n * (u1 - u0))), pos = [], au = [], as = [], idx = [], v = new THREE.Vector3();
    for (let i = 0; i <= N; i++) { const u = u0 + (u1 - u0) * i / N, so = sideFn ? sideFn(u) : 0, lo = liftFn ? liftFn(u) : 0;
      for (const [s, k] of [[s0, -1], [s1, 1]]) { P(u, s + so, lift + lo, v); pos.push(v.x, v.y, v.z); au.push(u); as.push(k); }
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(au, 1)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(as, 1)); g.setIndex(idx); return g;
  }
  const OVS_V = `attribute float aU; attribute float aSide; varying float vU; varying float vS; varying float vD; void main(){ vU = aU; vS = aSide; vec4 m = modelViewMatrix * vec4(position, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }`;
  const OVS = `uniform float uFocus, uSpan, uLight, uDraw, uOn, uDens; uniform vec3 uCol; varying float vU; varying float vS; varying float vD; ${FALL}
    void main(){ if (vU > uDraw || uOn < .003) discard; float f = fall(vU); float k = uOn * mix(.4, 1., max(f, uLight * .8)) * smoothstep(1., .25, abs(vS));
      k *= .25 + .75 * exp(-pow(uDens * vD, 2.)); gl_FragColor = vec4(uCol * k * 1.35, 1.); }`;
  function overlay(u0, u1, s0, s1, color, lift = .3, sideFn, liftFn, n = 1200) {
    const m = new THREE.ShaderMaterial({ uniforms: { ...U, uOn: { value: 0 }, uCol: { value: new THREE.Color(color) } }, vertexShader: OVS_V, fragmentShader: OVS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(stripGeo(u0, u1, s0, s1, lift, n, sideFn, liftFn), m); mesh.renderOrder = 3; group.add(mesh); mesh.userData.on = 0; mesh.userData.want = 0; return mesh;
  }
  const pU = id => { const p = D.periods.find(x => x.id === id); return [uOf(p.from), uOf(p.to), p.color]; };
  // grooves in the lower (back) half of the face, one lane each; numbers + ticks live in the front half
  const LANE = { p1290: [-.74, -.66], p1335: [-.74, -.66], p2300: [-.6, -.51], p70: [-.45, -.36], p69: [-.45, -.36], p1: [-.45, -.36], p1260: [-.3, -.21] };
  const OV = {};
  ['p2300', 'p69', 'p1', 'p1260', 'p1290'].forEach(id => { const [a, b, c] = pU(id); OV[id] = overlay(a, b, LANE[id][0], LANE[id][1], c); });
  { const [, , c] = pU('p1335'); OV.p1335 = overlay(uOf(1798), uOf(1844) - .0004, LANE.p1335[0], LANE.p1335[1], c); }
  // 1,260 as 3½ beads of 360 years: a time, times (two), half a time — raised pills across the groove lanes
  const BEAD = [[538, 898, '#f6e2b0', 'A time'], [898, 1258, '#eab45a', 'Times'], [1258, 1618, '#eab45a', 'Times'], [1618, 1798, '#ea8a70', 'Half a time']];
  const beads = BEAD.map(([a, b, c]) => overlay(uOf(a) + .003, uOf(b) - .003, -.68, -.16, c, .9));
  // ---------- markers
  const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,246,220,1)'); r.addColorStop(.25, 'rgba(255,214,150,.75)'); r.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const sprite = (s, op = 1) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: op, fog: false })); m.scale.setScalar(s); m.renderOrder = 4; group.add(m); return m; };
  const STOPS = D.stops.filter(s => s.id !== 'coming').map(s => ({ id: s.id, u: uOf(s.year), s }));
  STOPS.forEach(o => { o.spr = sprite(7, 0); P(o.u, .1, 1.2, o.spr.position); });
  const today = sprite(16, 1); P(1, 0, 1.5, today.position);
  const stone = sprite(34, .9); P(UMAX, 0, 6, stone.position);

  // ---------- DOM
  const CHIPS = [['p70', '70 Weeks'], ['p1260', 'Time, Times & Half'], ['p2300', '2,300 Days'], ['p1290', '1,290 & 1,335'], ['par', 'Parallels']];
  const ERAS = [['babylon', 'Babylon'], ['persia', 'Medo-Persia'], ['greece', 'Greece'], ['rome', 'Rome'], ['divided', 'Divided kingdoms']];
  const el = $(`<section class="lay lay-spiral">
    <div class="sp-catch"></div><div class="sp-labels"></div>
    <div class="sp-bottom">
      <div class="sp-read"><button type="button" class="sp-prev" aria-label="Earlier">‹</button><div class="sp-yr"><div class="n">2026</div><div class="s">you are here</div></div><button type="button" class="sp-next" aria-label="Later">›</button></div>
      <div class="sp-chips">${CHIPS.map(([k, n]) => `<button type="button" data-sp="${k}"${k === 'p1290' ? ' class="dim"' : ''}>${n}</button>`).join('')}<span class="sp-sep"></span><button type="button" class="sp-light" title="Light the whole spiral">Light all</button></div>
      <div class="sp-kings">${ERAS.map(([k, n]) => `<button type="button" data-era="${k}">${n}</button>`).join('')}</div>
    </div>
    <div class="sp-ends"><button type="button" data-end="1" class="on">Today</button><button type="button" data-end="0">605 BC</button></div>
    <aside class="sp-card"></aside>
    <div class="sp-hint">Scroll to travel back in time · drag to turn the spiral</div>
    <button type="button" class="sp-skip">Skip ›</button>
  </section>`);
  root.prepend(el); const q = s => el.querySelector(s);
  const LBL = {}; const lab = (key, html, cls = '') => { let e = LBL[key]; if (!e) { e = LBL[key] = $(`<div class="sp-l ${cls}"></div>`); q('.sp-labels').appendChild(e); } if (e._h !== html) { e.innerHTML = html; e._h = html; } return e; };

  // ---------- state
  const S = { tU: 1, fU: 1, span: .17, tSpan: .17, light: 0, sel: null, era: null, intro: 0, introOn: false, az: 0, azUser: 0, tilt: 0, idle: 0, card: null, skip: false, active: false, threads: [] };
  window.__spiral = S;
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
  function pickEra(era) {
    clearThreads(); S.era = era; el.querySelectorAll('[data-era]').forEach(b => b.classList.toggle('on', b.dataset.era === era)); if (!era) return;
    const e = D.eras.find(x => x.id === era); const u0 = uOf(Math.max(e.from, -605)), u1 = uOf(Math.min(e.to, 2026)); const s = byId[era], list = (s && s.parallels) || [];
    const n = list.length, fan = u => { const k = Math.min((u - u0) / .03, (u1 - u) / .03, 1); const x = Math.max(0, k); return x * x * (3 - 2 * x); };
    list.forEach((p, i) => { const base = n > 1 ? -1 + 2 * i / (n - 1) : 0, col = THREAD_COL[p[0]] || '#e8c27a';
      const m = overlay(u0, u1, -.05, .05, col, .6, u => -.3 + base * .25 * fan(u), u => fan(u) * (5 + i * 6), 1400); m.userData.want = 1; m.userData.thread = { i, n, base, u0, u1, p, col }; S.threads.push(m); });
    S.tU = (u0 + u1) / 2; S.tSpan = Math.max(.09, (u1 - u0) * .62); parCard(era); A.st.cur !== era && goQuiet(era);
  }
  let quiet = false; const goQuiet = id => { quiet = true; A.go(id); quiet = false; };
  function select(k) {
    if (k === 'par') { const on = S.sel !== 'par'; S.sel = on ? 'par' : null; el.classList.toggle('kings', on); if (on) pickEra(S.era || 'rome'); else { pickEra(null); showCard(null); S.tSpan = .17; } refreshChips(); return; }
    el.classList.remove('kings'); pickEra(null);
    if (S.sel === k) { S.sel = null; showCard(null); S.tSpan = .17; refreshChips(); return; }
    S.sel = k; const ids = k === 'p70' ? ['p69', 'p1'] : k === 'p1290' ? ['p1290', 'p1335'] : [k];
    const lo = Math.min(...ids.map(i => pU(i)[0])), hi = Math.max(...ids.map(i => pU(i)[1])); S.tU = (lo + hi) / 2; S.tSpan = Math.max(.06, (hi - lo) * .62);
    showCard(k === 'p1290' ? 'p1290' : k === 'p70' ? 'p70' : k); goQuiet(k === 'p1290' ? 'p1290' : k); refreshChips();
  }
  function refreshChips() { el.querySelectorAll('[data-sp]').forEach(b => b.classList.toggle('on', b.dataset.sp === S.sel)); }
  // stepping between stops (‹ earlier, › later)
  const SEQ = [...STOPS.map(o => ({ id: o.id, u: o.u })), { id: 'today', u: 1 }, { id: 'coming', u: UMAX }].sort((a, b) => a.u - b.u);
  function stepStop(d) { endIntro(); const cur = S.tU; let t = d < 0 ? [...SEQ].reverse().find(o => o.u < cur - .002) : SEQ.find(o => o.u > cur + .002); if (!t) return; focusStop(t.id, t.u); }
  function focusStop(id, u) { if (S.sel) { S.sel = null; el.classList.remove('kings'); pickEra(null); refreshChips(); } S.tU = u; S.tSpan = .17; if (id === 'today') { showCard(null); return; } showCard(id); goQuiet(id); }

  S.coils = TURNS * UMAX; // what reads as circles on screen: 2½ coils + the short tail
  // ---------- input
  function endIntro() { if (S.introOn) { S.skip = true; } }
  const onWheel = e => { if (!S.active || (e.target.closest && e.target.closest('.sp-card, .pr-deep, .pr-tray'))) return; endIntro(); S.idle = 0; S.tU = Math.max(0, Math.min(UMAX, S.tU - e.deltaY * .00032)); if (S.sel && !S.era) { S.sel = null; refreshChips(); } if (S.card && !S.sel) { const n = nearestStop(S.tU, .02); if (!n || n.id !== S.card) showCard(null); } };
  addEventListener('wheel', onWheel, { passive: true });
  // drag turns the spiral only (the statue never moves); a little vertical drag raises or lowers the eye
  let drag = null; const catcher = q('.sp-catch');
  catcher.addEventListener('pointerdown', e => { endIntro(); drag = { x: e.clientX, y: e.clientY, az: S.azUser, tilt: S.tilt }; catcher.setPointerCapture(e.pointerId); catcher.classList.add('grab'); });
  catcher.addEventListener('pointermove', e => { if (!drag) return; S.azUser = drag.az + (e.clientX - drag.x) * .005; S.tilt = Math.max(-1, Math.min(1, drag.tilt + (e.clientY - drag.y) * .004)); S.idle = 0; });
  catcher.addEventListener('pointerup', () => { drag = null; catcher.classList.remove('grab'); });
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('sp-skip')) { endIntro(); return; }
    if (b.dataset.sp) { endIntro(); select(b.dataset.sp); return; }
    if (b.dataset.era) { pickEra(b.dataset.era); return; }
    if (b.classList.contains('sp-light')) { setLight(!S.light); return; }
    if (b.dataset.end) { endIntro(); focusStop(b.dataset.end === '1' ? 'today' : 'babylon', b.dataset.end === '1' ? 1 : 0); return; }
    if (b.classList.contains('sp-prev')) { stepStop(-1); return; } if (b.classList.contains('sp-next')) { stepStop(1); return; }
  });

  // ---------- camera + per-frame
  const v = new THREE.Vector3(), camP = new THREE.Vector3(), camT = new THREE.Vector3(), from = { p: new THREE.Vector3(), t: new THREE.Vector3() };
  const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const FOCUS_AT = Math.PI * .94; // the focused stretch turns round to the left of the screen (the card sits on the right)
  // eye nearly level, a little above and to the right of the axis; near 605 BC it is close to the statue, at 2026 far back
  function pose(cu, back, outP, outT) { const c = Math.min(cu, 1.04), d = (150 + 172 * c) * (1 + .12 * back); const z = zOf(c) + d;
    outP.set(.15 * d, AY + .1 * d + S.tilt * .22 * d, z); outT.set(0, AY - 16, zOf(c) - 150); }
  function camU() { // keep a whole selected arc in frame: aim at its near (later) end
    if (S.light) return 1;
    if (S.sel === 'par' && S.era) { const e = D.eras.find(x => x.id === S.era); return Math.min(1, uOf(Math.min(e.to, 2026)) + .03); }
    if (S.sel && S.sel !== 'par') { const ids = S.sel === 'p70' ? ['p69', 'p1'] : S.sel === 'p1290' ? ['p1290', 'p1335'] : [S.sel]; return Math.min(1, Math.max(...ids.map(i => pU(i)[1])) + .03); }
    return S.tU;
  }
  let lastLabelT = 0;
  function drive(t, dt0) {
    // wall-clock step so slow frames don't stretch the intro or the glides
    const now = performance.now() / 1000, dt = Math.min(.25, Math.max(dt0, now - (S.wall || now))); S.wall = now;
    U.uTime.value = t; S.idle += dt; U.uDens.value = scene.fog.density;
    if (S.introOn) {
      // from Assembled: ease in to face the statue, then pull back through the spiral while it draws 605 BC → today
      S.intro += dt * (S.skip ? 4 : 1); const T1 = 1.4, T2 = 7, k = S.intro;
      const draw = Math.max(0, Math.min(1, (k - T1 * .6) / (T2 - T1 - .4))); U.uDraw.value = Math.min(UMAX, ease(draw) * S.tU + 1e-4); U.uAlpha.value = Math.min(1, k / 1.4);
      Object.values(OV).forEach(m => (m.userData.want = .7));
      S.cU = S.tU; pose(S.tU, 0, camP, camT);
      const near = new THREE.Vector3(8, AY + 6, ZB + 70), nearT = new THREE.Vector3(0, AY - 2, -60);
      if (k < T1) { const e = ease(k / T1); cam.position.lerpVectors(from.p, near, e); world.controls.target.lerpVectors(from.t, nearT, e); }
      else { const e = ease(Math.min(1, (k - T1) / (T2 - T1))); cam.position.lerpVectors(near, camP, e); world.controls.target.lerpVectors(nearT, camT, e); }
      S.fU = U.uDraw.value; U.uFocus.value = S.fU; U.uSpan.value = .2;
      S.az = S.azUser + FOCUS_AT - ang(S.tU) - (S.tU - U.uDraw.value) * .6; group.rotation.z = S.az;
      if (k >= T2) { S.introOn = false; U.uDraw.value = UMAX; el.classList.remove('intro'); Object.values(OV).forEach(m => (m.userData.want = 0)); }
    } else {
      S.fU += (S.tU - S.fU) * (1 - Math.exp(-dt * 3)); S.span += (S.tSpan - S.span) * (1 - Math.exp(-dt * 2.5));
      U.uFocus.value = S.fU; U.uSpan.value = S.span;
      if (S.idle > 6 && !drag) S.azUser += dt * .02; // very slow turn when idle
      const wantAz = S.azUser + FOCUS_AT - ang(S.fU);
      S.az += (wantAz - S.az) * (1 - Math.exp(-dt * 2.2)); group.rotation.z = S.az;
      S.lk = (S.lk || 0) + (S.light - (S.lk || 0)) * (1 - Math.exp(-dt * 2));
      S.cU = (S.cU == null ? S.fU : S.cU) + (camU() - (S.cU == null ? S.fU : S.cU)) * (1 - Math.exp(-dt * 2.4));
      pose(S.cU, S.lk, camP, camT);
      const a = 1 - Math.exp(-dt * 2.4); cam.position.lerp(camP, a); world.controls.target.lerp(camT, a);
    }
    cam.lookAt(world.controls.target); group.updateMatrixWorld();
    // grooves: quiet when nothing is chosen (a faint line where the focused year sits inside them); a chip lights its own
    const ay = aOfU(S.fU);
    const per = id => D.periods.find(p => p.id === id);
    const inside = id => { const p = per(id); return ay >= astro(p.from) && ay <= astro(p.to); };
    if (!S.introOn) Object.entries(OV).forEach(([id, m]) => { let w = 0; if (S.sel) { w = (S.sel === id || (S.sel === 'p70' && (id === 'p69' || id === 'p1')) || (S.sel === 'p1290' && id === 'p1335')) ? 1 : 0; if (S.sel === 'p2300' && (id === 'p69' || id === 'p1')) w = .3; if (S.sel === 'p1260' && id === 'p1260') w = .15; if (S.sel === 'par') w = 0; }
      else { w = inside(id) ? .35 : .06; if (id === 'p1290' || id === 'p1335') w *= .45; } w = Math.max(w, S.light * .4); m.userData.want = w; });
    beads.forEach(m => (m.userData.want = S.sel === 'p1260' ? 1 : 0));
    [...Object.values(OV), ...beads, ...S.threads].forEach(m => { m.userData.on += (m.userData.want - m.userData.on) * (1 - Math.exp(-dt * 3)); m.material.uniforms.uOn.value = m.userData.on; m.material.uniforms.uDraw.value = U.uDraw.value; });
    STOPS.forEach(o => { const near = Math.exp(-Math.pow((o.u - S.fU) / .05, 2)); o.spr.material.opacity = S.introOn ? (o.u < U.uDraw.value ? .45 : 0) : Math.max(near, S.light * .45) * .9; });
    today.material.opacity = (U.uDraw.value >= 1 ? .55 + .35 * Math.sin(t * 2.2) : 0); today.scale.setScalar(14 + 3 * Math.sin(t * 2.2));
    stone.material.opacity = U.uDraw.value >= UMAX - .001 ? .45 + .3 * Math.max(0, (S.fU - .9) * 5) + .2 * S.light : 0;
    readout(); if (t - lastLabelT > .03) { lastLabelT = t; labels(); }
  }
  function readout() {
    const a = aOfU(Math.min(S.fU, 1)); const n = q('.sp-yr .n'), s = q('.sp-yr .s');
    let big, sub;
    if (S.fU > 1.012) { big = 'The stone'; sub = 'day and hour unknown'; }
    else if (S.fU > .992 && !S.sel) { big = '2026'; sub = 'you are here'; }
    else { big = showY(a); const o = nearestStop(S.fU, .012); const e = D.eras.find(x => a >= astro(x.from) && a < astro(x.to)); sub = S.introOn ? 'how we got here' : o ? (A.view(o.id).kicker || o.s.short) : e ? e.name : ''; }
    if (n.textContent !== big) n.textContent = big; if (s.textContent !== sub) s.textContent = sub;
    el.querySelectorAll('[data-end]').forEach(b => b.classList.toggle('on', (b.dataset.end === '1' && S.tU > .99) || (b.dataset.end === '0' && S.tU < .01)));
  }
  const scr = new THREE.Vector3();
  function place(e, p3) { scr.copy(p3).applyMatrix4(group.matrixWorld).project(cam); const x = (scr.x * .5 + .5) * innerWidth, y = (-scr.y * .5 + .5) * innerHeight; e._x = x; e._y = y; e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; return scr.z < 1 && x > -40 && x < innerWidth + 40 && y > 60 && y < innerHeight - 40; }
  function labels() {
    const show = [];
    const add = (k, e, p3) => { if (place(e, p3)) show.push([k, e]); };
    if (!S.introOn) {
      if (S.sel === 'p1260') BEAD.forEach(([a, b, c, n], i) => add('b' + i, lab('b' + i, `<b style="color:${c}">${n}</b><em>${a}–${b}</em>`, 'bead'), P((uOf(a) + uOf(b)) / 2, -.45, 14, v)));
      if (S.sel && S.sel !== 'par' && S.sel !== 'p1260') { const ids = S.sel === 'p70' ? ['p69', 'p1'] : S.sel === 'p1290' ? ['p1290', 'p1335'] : [S.sel]; ids.forEach(id => { const p = D.periods.find(x => x.id === id); const lbl = p.ijLabel ? p.ijLabel[A.st.ij ? 'on' : 'off'] : p.label; add('p' + id, lab('p' + id, `<b style="color:${p.color}">${esc(lbl)}</b><em>${esc(A.yr(p.from))} → ${esc(A.yr(p.to))}</em>`, 'per'), P((uOf(p.from) + uOf(p.to)) / 2, -.5, 16, v)); }); }
      S.threads.forEach((m, i) => { const T = m.userData.thread; const u = T.u0 + (.2 + .6 * (T.n > 1 ? T.i / (T.n - 1) : .5)) * (T.u1 - T.u0); add('th' + i, lab('th' + i, `<b style="color:${T.col}">${esc(T.p[0])}</b><em>${esc(T.p[1])}</em>`, 'thread'), P(u, -.3 + T.base * .25, 6 + T.i * 6, v)); });
      const ends = S.sel === 'p70' ? ['decree', 'baptism', 'cross', 'stephen'] : S.sel === 'p2300' ? ['decree', 'y1844'] : S.sel === 'p1290' ? ['y1798', 'y1844'] : S.sel === 'p1260' ? ['papal', 'y1798'] : [];
      ends.forEach(id => { const o = STOPS.find(x => x.id === id); if (!o) return; o.spr.material.opacity = .9; add('s' + id, lab('s' + id, `<em>${esc(o.s.date)}</em><b>${esc(o.s.short)}</b>`, 'stop'), P(o.u, .3, 12, v)); });
      if ((S.fU > .9 && S.fU < .985) || S.light) add('today', lab('today', `<em>2026</em><b>You are here</b>`, 'here'), P(1, .2, 12, v));
      if (S.fU > .97 || S.light) add('stone', lab('stone', `<em>Day and hour unknown</em><b>The stone</b>`, 'here'), P(UMAX, 0, 14, v));
      // stops near the focus (reveal as you go); nearest first so the collision pass keeps the right ones
      if (S.sel !== 'par') STOPS.filter(o => Math.abs(o.u - S.fU) < .05 || S.light > .5).sort((a, b) => Math.abs(a.u - S.fU) - Math.abs(b.u - S.fU)).forEach(o => { if (show.some(x => x[0] === 's' + o.id)) return; const d = A.view(o.id); add('s' + o.id, lab('s' + o.id, `<em>${esc(o.s.date)}</em><b>${esc(o.s.short || d.title)}</b>`, 'stop'), P(o.u, .3, 12, v)); });
    }
    // collision pass: nudge a label down or up once; if it still collides, leave it out
    const boxes = [[innerWidth / 2 - 230, innerHeight - 175, innerWidth / 2 + 230, innerHeight]], keep = new Set(); // keep clear of the year readout
    if (S.card) { const r = q('.sp-card').getBoundingClientRect(); boxes.push([r.left - 8, r.top, r.right, r.bottom]); }
    for (const [k, e] of show) { const w = e.offsetWidth || 120, h = e.offsetHeight || 36; let ok = false;
      for (const dy of [0, h + 4, -(h + 4), 2 * (h + 4)]) { const x = e._x + 14, y = e._y - 16 + dy; if (!boxes.some(b => x < b[2] + 6 && b[0] < x + w + 6 && y < b[3] + 3 && b[1] < y + h + 3)) { boxes.push([x, y, x + w, y + h]); if (dy) e.style.transform = `translate(${e._x.toFixed(1)}px, ${(e._y + dy).toFixed(1)}px)`; ok = true; break; } }
      if (ok) keep.add(k); }
    Object.entries(LBL).forEach(([k, e]) => e.classList.toggle('on', keep.has(k)));
  }

  // ---------- lifecycle: only the spiral, the storm sky, the fog and the statue
  const FOG0 = { d: null }; let HID = [];
  function clearStage() { HID = []; scene.children.forEach(c => { if (!c.visible || c === group || c.name === 'statue' || c.isLight || c.type === 'Object3D') return; if (c.isPoints) { if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); if (c.geometry.boundingBox.max.z > -700) return; } if (c.isMesh && c.material && c.material.isShaderMaterial) return; c.visible = false; HID.push(c); }); }
  function show() {
    S.active = true; group.visible = true; el.classList.add('intro'); FOG0.d = scene.fog.density; gsap.to(scene.fog, { density: .0021, duration: 2.5 }); clearStage();
    from.p.copy(cam.position); from.t.copy(world.controls.target); S.intro = 0; S.wall = 0; S.introOn = true; S.skip = false; S.cU = null;
    const st = A.st.cur; const o = STOPS.find(x => x.id === st); S.tU = o ? o.u : 1; S.fU = 0; U.uDraw.value = 0; U.uAlpha.value = 0; S.idle = 0; if (o) showCard(st); else showCard(null);
  }
  function hide() { S.active = false; group.visible = false; clearThreads(); S.sel = null; S.era = null; el.classList.remove('kings', 'intro'); refreshChips(); showCard(null); HID.forEach(c => (c.visible = true)); HID = []; if (FOG0.d != null) gsap.to(scene.fog, { density: FOG0.d, duration: 1.2 }); }
  function onGo(id) { if (quiet || !S.active) return; if (id === 'intro') return; const o = STOPS.find(x => x.id === id); if (o) { endIntro(); focusStop(id, o.u); return; } if (id === 'coming') { focusStop('coming', UMAX); return; } if (CHIPS.some(c => c[0] === id)) { if (S.sel !== id) select(id); } }
  function onKey(e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { stepStop(-1); return true; } if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { stepStop(1); return true; } return false; }
  function onIJ() { if (S.card && !S.card.startsWith('par:')) showCard(S.card); }
  const frame = () => ({ x: S.card ? .1 : 0, y: 0 });
  return { el, show, hide, onGo, onKey, onIJ, drive, frame, S, uOf };
}
