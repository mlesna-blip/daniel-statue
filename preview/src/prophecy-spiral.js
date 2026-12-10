// Prophecy draft, round 3: "Spiral of Time" — a spiral within a well.
// You stand at the rim (today, 2026) and look down a fog-soaked well. A metal-coloured ribbon spirals down its walls through
// exactly three turns to 605 BC, where the statue stands at the bottom. Scroll to descend (go back in time) or climb.
// Parts far from the focused year sink into the fog; "Light all" raises the whole spiral. Prophecy arcs ride on the ribbon,
// the 1,260 splits into 3½ beads of 360 years, and a kingdom pick splits the ribbon into one thread per vision.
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
  const TURNS = 3, R0 = 100, R1 = 250, YB = 30, YT = 330, PH = TURNS * Math.PI * 2;
  const ang = u => PH - u * TURNS * Math.PI * 2, rad = u => R0 + (R1 - R0) * u, hgt = u => YB + (YT - YB) * u, hw = u => 10 + 9 * u;
  const P = (u, side = 0, lift = 0, out = new THREE.Vector3()) => { const a = ang(u), r = rad(u) + side * hw(u); return out.set(Math.sin(a) * r, hgt(u) + lift, Math.cos(a) * r); };
  // ---------- metal colours, blended
  const MC = [[-604, '#f2c766'], [-546, '#f2c766'], [-532, '#d9dce2'], [-338, '#d9dce2'], [-324, '#dc9452'], [-175, '#dc9452'], [-160, '#aeb3bd'], [460, '#aeb3bd'], [500, '#ab9c8e'], [1900, '#b47e55'], [2026, '#c39468'], [2290, '#f6ecd8']].map(([y, c]) => [y, new THREE.Color(c)]);
  const colAt = a => { for (let i = 1; i < MC.length; i++) if (a <= MC[i][0]) { const k = (a - MC[i - 1][0]) / (MC[i][0] - MC[i - 1][0]); return MC[i - 1][1].clone().lerp(MC[i][1], Math.max(0, Math.min(1, k))); } return MC[MC.length - 1][1].clone(); };
  const FOG = new THREE.Color(0x0a0705);
  const U = { uFocus: { value: 1 }, uSpan: { value: .17 }, uLight: { value: 0 }, uDraw: { value: UMAX }, uTime: { value: 0 }, uFog: { value: FOG }, uAlpha: { value: 1 } };
  const group = new THREE.Group(); group.name = 'spiralOfTime'; group.visible = false; scene.add(group);

  // ---------- strip builder: a band across the ribbon from side s0 to s1 (−1..1), u0..u1
  function stripGeo(u0, u1, s0, s1, lift, n, sideFn, liftFn) {
    const N = Math.max(8, Math.round(n * (u1 - u0))), pos = [], au = [], as = [], col = [], idx = [], v = new THREE.Vector3();
    for (let i = 0; i <= N; i++) { const u = u0 + (u1 - u0) * i / N, c = colAt(aOfU(u)), so = sideFn ? sideFn(u) : 0, lo = liftFn ? liftFn(u) : 0;
      for (const [s, k] of [[s0, -1], [s1, 1]]) { P(u, s + so, lift + lo, v); pos.push(v.x, v.y, v.z); au.push(u); as.push(k); col.push(c.r, c.g, c.b); }
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(au, 1)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(as, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
  }
  const VS = `attribute float aU; attribute float aSide; attribute vec3 color; varying float vU; varying float vS; varying vec3 vC; varying vec3 vW; varying float vD;
    void main(){ vU = aU; vS = aSide; vC = color; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 m = viewMatrix * w; vD = -m.z; gl_Position = projectionMatrix * m; }`;
  const FALL = `float fall(float u){ float d = (u - uFocus) / uSpan; return exp(-d * d); }`;
  // the ribbon: no outline, soft edges, sinks into the fog away from the focused year and deeper in the well
  const ribbonMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, transparent: true, depthWrite: true, side: THREE.DoubleSide,
    fragmentShader: `uniform float uFocus, uSpan, uLight, uDraw, uTime, uAlpha; uniform vec3 uFog; varying float vU; varying float vS; varying vec3 vC; varying vec3 vW; varying float vD; ${FALL}
    void main(){
      if (vU > uDraw) discard;
      float f = fall(vU), b = mix(.12, 1., f); b = max(b, uLight * .75);
      float deep = mix(.5, 1., smoothstep(20., 340., vW.y)); b *= mix(deep, 1., uLight * .7);
      float sheen = .62 + .5 * pow(1. - abs(vS), 1.6) + .08 * sin(vU * 260. - uTime * .8) * f;
      vec3 c = vC * sheen * (.18 + .82 * b);
      float head = (uDraw < ${UMAX.toFixed(2)} - .001) ? smoothstep(.025, 0., uDraw - vU) : 0.; c += vec3(1., .78, .45) * head * 2.2;
      c = mix(uFog, c, clamp(b * 1.15 + head, 0., 1.));
      float tail = vU > 1. ? 1. - smoothstep(1., ${UMAX.toFixed(2)}, vU) * .85 : 1.;
      float edge = smoothstep(1., .7, abs(vS));
      gl_FragColor = vec4(c, edge * tail * uAlpha);
    }` });
  const ribbon = new THREE.Mesh(stripGeo(0, UMAX, -1, 1, 0, 1100), ribbonMat); ribbon.renderOrder = 2; group.add(ribbon);
  // overlay strips (additive glow riding on the ribbon)
  const OVS = `uniform float uFocus, uSpan, uLight, uDraw, uOn; uniform vec3 uCol; varying float vU; varying float vS; varying vec3 vC; varying vec3 vW; varying float vD; ${FALL}
    void main(){ if (vU > uDraw || uOn < .003) discard; float f = fall(vU); float k = uOn * mix(.45, 1., max(f, uLight * .8)) * smoothstep(1., .35, abs(vS)); gl_FragColor = vec4(uCol * k * 1.25, 1.); }`;
  function overlay(u0, u1, s0, s1, color, lift = .9, sideFn, liftFn, n = 900) {
    const m = new THREE.ShaderMaterial({ uniforms: { ...U, uOn: { value: 0 }, uCol: { value: new THREE.Color(color) } }, vertexShader: VS, fragmentShader: OVS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(stripGeo(u0, u1, s0, s1, lift, n, sideFn, liftFn), m); mesh.renderOrder = 3; group.add(mesh); mesh.userData.on = 0; mesh.userData.want = 0; return mesh;
  }
  const pU = id => { const p = D.periods.find(x => x.id === id); return [uOf(p.from), uOf(p.to), p.color]; };
  const LANE = { p2300: [.42, .86], p70: [-.02, .36], p69: [-.02, .36], p1: [-.02, .36], p1260: [-.44, -.06], p1290: [-.88, -.52], p1335: [-.88, -.52] };
  const OV = {};
  ['p2300', 'p69', 'p1', 'p1260', 'p1290'].forEach(id => { const [a, b, c] = pU(id); OV[id] = overlay(a, b, LANE[id][0], LANE[id][1], c); });
  { const [a, , c] = pU('p1335'); OV.p1335 = overlay(uOf(1798), uOf(1844) - .0004, LANE.p1335[0], LANE.p1335[1], c); }
  // 1,260 as 3½ beads of 360 years: a time, times (two), half a time
  const BEAD = [[538, 898, '#f6e2b0', 'A time'], [898, 1258, '#eab45a', 'Times'], [1258, 1618, '#eab45a', 'Times'], [1618, 1798, '#ea8a70', 'Half a time']];
  const beads = BEAD.map(([a, b, c]) => overlay(uOf(a) + .0016, uOf(b) - .0016, -.78, .78, c, 2.2));
  // ---------- markers (sprites) + labels
  const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,246,220,1)'); r.addColorStop(.25, 'rgba(255,214,150,.75)'); r.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const sprite = (s, op = 1) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: op, fog: false })); m.scale.setScalar(s); m.renderOrder = 4; group.add(m); return m; };
  const STOPS = D.stops.filter(s => s.id !== 'coming').map(s => ({ id: s.id, u: uOf(s.year), s }));
  STOPS.forEach(o => { o.spr = sprite(9, 0); P(o.u, 0, 3.5, o.spr.position); });
  const today = sprite(18, 1); P(1, 0, 4, today.position);
  const stone = sprite(70, .9); P(UMAX, 0, 10, stone.position);
  // ---------- the well: dark brick walls that fall off into darkness with depth (no outlines)
  const wallR = y => { const u = Math.max(0, Math.min(UMAX, (y - YB) / (YT - YB))); return rad(u) + hw(u) + 34; };
  const WT = 900, WB = -6, WL = 385; // the shaft rises past the eye so nothing outside the well shows
  const wallMat = new THREE.ShaderMaterial({ uniforms: { uLight: U.uLight, uFog: U.uFog, uAlpha: U.uAlpha }, transparent: true, depthWrite: true, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vW; varying float vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 m = viewMatrix * w; vD = -m.z; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float uLight, uAlpha; uniform vec3 uFog; varying vec3 vW; varying float vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.7); }
      void main(){
        float th = atan(vW.x, vW.z) / 6.2831853 + .5, row = vW.y / 7.5, rid = floor(row);
        float x = th * 120. + mod(rid, 2.) * .5, bid = floor(x);
        vec2 q = vec2(fract(x), fract(row)); float mortar = smoothstep(0., .07, q.x) * smoothstep(1., .93, q.x) * smoothstep(0., .12, q.y) * smoothstep(1., .88, q.y);
        float n = h(vec2(bid, rid)); vec3 brick = mix(vec3(.30, .19, .11), vec3(.40, .27, .15), n) * mix(.55, 1., mortar);
        float damp = .55 + .45 * sin(th * 37.7 + vW.y * .021) * sin(th * 13.1 - vW.y * .013); // fog-soaked patches
        float lit = pow(smoothstep(${WB}., ${WL}., vW.y), 3.) * .17 * damp * smoothstep(${WL + 260}., ${WL}., vW.y) + .006; lit += uLight * .035;
        vec3 c = brick * lit; float top = 1.;
        c = mix(uFog, c, exp(-vD * .0011) * .95);
        gl_FragColor = vec4(c, uAlpha * top);
      }` });
  const wall = new THREE.Mesh(new THREE.LatheGeometry(Array.from({ length: 41 }, (_, i) => { const y = WB + (WT - WB) * i / 40; return new THREE.Vector2(wallR(y), y); }), 128), wallMat); wall.renderOrder = 1; group.add(wall);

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
    <div class="sp-hint">Scroll to travel back in time · drag to turn the well</div>
    <button type="button" class="sp-skip">Skip ›</button>
  </section>`);
  root.prepend(el); const q = s => el.querySelector(s);
  const LBL = {}; const lab = (key, html, cls = '') => { let e = LBL[key]; if (!e) { e = LBL[key] = $(`<div class="sp-l ${cls}"></div>`); q('.sp-labels').appendChild(e); } if (e._h !== html) { e.innerHTML = html; e._h = html; } return e; };

  // ---------- state
  const S = { tU: 1, fU: 1, span: .17, tSpan: .17, light: 0, sel: null, era: null, intro: 0, introOn: false, az: 0, azUser: 0, tilt: 210, idle: 0, card: null, skip: false, active: false, threads: [] };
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
    list.forEach((p, i) => { const base = n > 1 ? -1.5 + 3 * i / (n - 1) : 0, col = THREAD_COL[p[0]] || '#e8c27a';
      const m = overlay(u0, u1, -.17, .17, col, 3, u => base * fan(u), u => 4 + (i - (n - 1) / 2) * 9 * fan(u), 1400); m.userData.want = 1; m.userData.thread = { i, n, base, u0, u1, p, col }; S.threads.push(m); });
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

  // ---------- input
  function endIntro() { if (S.introOn) { S.skip = true; } }
  const onWheel = e => { if (!S.active || (e.target.closest && e.target.closest('.sp-card, .pr-deep, .pr-tray'))) return; endIntro(); S.idle = 0; S.tU = Math.max(0, Math.min(UMAX, S.tU - e.deltaY * .00032)); if (S.sel && !S.era) { S.sel = null; refreshChips(); } if (S.card && !S.sel) { const n = nearestStop(S.tU, .02); if (!n || n.id !== S.card) showCard(null); } };
  addEventListener('wheel', onWheel, { passive: true });
  let drag = null; const catcher = q('.sp-catch');
  catcher.addEventListener('pointerdown', e => { endIntro(); drag = { x: e.clientX, y: e.clientY, az: S.azUser, tilt: S.tilt }; catcher.setPointerCapture(e.pointerId); catcher.classList.add('grab'); });
  catcher.addEventListener('pointermove', e => { if (!drag) return; S.azUser = drag.az - (e.clientX - drag.x) * .005; S.tilt = Math.max(110, Math.min(330, drag.tilt + (e.clientY - drag.y) * .6)); S.idle = 0; });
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
  function pose(fu, az, tilt, outP, outT) { const h = hgt(Math.min(fu, 1.05)); const y = h + 390, d = tilt; outP.set(Math.sin(az) * d, y, Math.cos(az) * d); outT.set(0, Math.max(45, h - 230), 0); }
  let lastLabelT = 0;
  function drive(t, dt0) {
    // wall-clock step so slow frames don't stretch the intro or the focus glide
    const now = performance.now() / 1000, dt = Math.min(.25, Math.max(dt0, now - (S.wall || now))); S.wall = now;
    U.uTime.value = t; S.idle += dt;
    // intro: low over the statue in the fog, then rise up the well's axis while the ribbon and arcs draw from 605 BC to today
    if (S.introOn) {
      S.intro += dt * (S.skip ? 4 : 1); const T1 = 1.6, T2 = 7.2, k = S.intro;
      const draw = Math.max(0, Math.min(1, (k - T1) / (T2 - T1 - .6))); U.uDraw.value = Math.min(UMAX, ease(draw) * S.tU + 1e-4) ; U.uAlpha.value = Math.min(1, k / 2.2);
      Object.values(OV).forEach(m => (m.userData.want = .6));
      pose(S.tU, S.azUser + (ang(S.tU) - PH) * 0, S.tilt, camP, camT);
      const low = new THREE.Vector3(Math.sin(S.azUser) * 120, 175, Math.cos(S.azUser) * 120), lowT = new THREE.Vector3(0, 62, 0);
      if (k < T1) { const e = ease(k / T1); cam.position.lerpVectors(from.p, low, e); world.controls.target.lerpVectors(from.t, lowT, e); }
      else { const e = ease(Math.min(1, (k - T1) / (T2 - T1))); cam.position.lerpVectors(low, camP, e); world.controls.target.lerpVectors(lowT, camT, e); }
      S.fU = U.uDraw.value; U.uFocus.value = S.fU; U.uSpan.value = .22;
      if (k >= T2) { S.introOn = false; U.uDraw.value = UMAX; el.classList.remove('intro'); Object.values(OV).forEach(m => (m.userData.want = 0)); }
    } else {
      S.fU += (S.tU - S.fU) * (1 - Math.exp(-dt * 3)); S.span += (S.tSpan - S.span) * (1 - Math.exp(-dt * 2.5));
      U.uFocus.value = S.fU; U.uSpan.value = S.span;
      if (S.idle > 6 && !drag) S.azUser += dt * .025; // very slow turn when idle
      // the focused stretch comes round to the front: walking down the stair turns you with it
      const wantAz = S.azUser + (ang(S.fU) - ang(1)) * .85;
      S.az += (wantAz - S.az) * (1 - Math.exp(-dt * 2.2));
      S.lk = (S.lk || 0) + (S.light - (S.lk || 0)) * (1 - Math.exp(-dt * 2)); // Light all: step back up to the rim to see the whole well
      pose(S.fU + (1 - S.fU) * S.lk, S.az, S.tilt, camP, camT);
      const a = 1 - Math.exp(-dt * 2.4); cam.position.lerp(camP, a); world.controls.target.lerp(camT, a);
    }
    cam.lookAt(world.controls.target);
    // arcs: lit when the focused year sits inside them, or when chosen
    const ay = aOfU(S.fU);
    const per = id => D.periods.find(p => p.id === id);
    const inside = id => { const p = per(id); return ay >= astro(p.from) && ay <= astro(p.to); };
    if (!S.introOn) Object.entries(OV).forEach(([id, m]) => { let w = 0; if (S.sel) { w = (S.sel === id || (S.sel === 'p70' && (id === 'p69' || id === 'p1')) || (S.sel === 'p1290' && id === 'p1335') || (S.sel === 'p2300' && (id === 'p69' || id === 'p1') && .25)) ? 1 : 0; if (S.sel === 'p2300' && (id === 'p69' || id === 'p1')) w = .3; if (S.sel === 'p1260' && id === 'p1260') w = 0; if (S.sel === 'par') w = 0; }
      else { w = inside(id) ? .75 : .1; if (id === 'p1290' || id === 'p1335') w *= .45; } w = Math.max(w, S.light * .35); m.userData.want = w; });
    beads.forEach(m => (m.userData.want = S.sel === 'p1260' ? 1 : 0));
    [...Object.values(OV), ...beads, ...S.threads].forEach(m => { m.userData.on += (m.userData.want - m.userData.on) * (1 - Math.exp(-dt * 3)); m.material.uniforms.uOn.value = m.userData.on; m.material.uniforms.uDraw.value = U.uDraw.value; });
    // markers near the focus
    STOPS.forEach(o => { const near = Math.exp(-Math.pow((o.u - S.fU) / .05, 2)); o.spr.material.opacity = S.introOn ? (o.u < U.uDraw.value ? .5 : 0) : Math.max(near, S.light * .45) * .95; });
    today.material.opacity = (U.uDraw.value >= 1 ? .55 + .35 * Math.sin(t * 2.2) : 0); today.scale.setScalar(16 + 3 * Math.sin(t * 2.2));
    stone.material.opacity = U.uDraw.value >= UMAX - .001 ? .55 + .3 * Math.max(0, (S.fU - .9) * 5) + .2 * S.light : 0;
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
  function place(e, p3, dx = 0, dy = 0) { scr.copy(p3).project(cam); const x = (scr.x * .5 + .5) * innerWidth, y = (-scr.y * .5 + .5) * innerHeight; const vis = scr.z < 1; e.style.transform = `translate(${(x + dx).toFixed(1)}px, ${(y + dy).toFixed(1)}px)`; return vis; }
  function labels() {
    const show = new Set();
    if (!S.introOn) {
      // stops near the focus (reveal as you go)
      STOPS.forEach(o => { const near = Math.abs(o.u - S.fU) < .045 || (S.light && S.light > .5); if (!near || S.sel === 'par') return; const d = A.view(o.id); const e = lab('s' + o.id, `<em>${esc(o.s.date)}</em><b>${esc(o.s.short || d.title)}</b>`, 'stop'); if (place(e, P(o.u, 1.15, 4, v))) show.add('s' + o.id); });
      if ((S.fU > .9 && S.fU < .985) || S.light) { const e = lab('today', `<em>2026</em><b>You are here</b>`, 'here'); if (place(e, P(1, 1.2, 4, v))) show.add('today'); }
      if (S.fU > .97 || S.light) { const e = lab('stone', `<em>Day and hour unknown</em><b>The stone</b>`, 'here'); if (place(e, P(UMAX, 0, 22, v))) show.add('stone'); }
      if (S.sel === 'p1260') BEAD.forEach(([a, b, c, n], i) => { const e = lab('b' + i, `<b style="color:${c}">${n}</b><em>${a}–${b}</em>`, 'bead'); if (place(e, P((uOf(a) + uOf(b)) / 2, -1.3, 6, v))) show.add('b' + i); });
      if (S.sel && S.sel !== 'par' && S.sel !== 'p1260') { const ids = S.sel === 'p70' ? ['p69', 'p1'] : S.sel === 'p1290' ? ['p1290', 'p1335'] : [S.sel]; ids.forEach(id => { const p = D.periods.find(x => x.id === id); const lbl = p.ijLabel ? p.ijLabel[A.st.ij ? 'on' : 'off'] : p.label; const e = lab('p' + id, `<b style="color:${p.color}">${esc(lbl)}</b><em>${esc(A.yr(p.from))} → ${esc(A.yr(p.to))}</em>`, 'per'); if (place(e, P((uOf(p.from) + uOf(p.to)) / 2, -1.4, 6, v))) show.add('p' + id); });
        const ends = S.sel === 'p70' ? ['decree', 'baptism', 'cross', 'stephen'] : S.sel === 'p2300' ? ['decree', 'y1844'] : ['y1798', 'y1844']; ends.forEach(id => { const o = STOPS.find(x => x.id === id); if (!o) return; const e = lab('s' + id, `<em>${esc(o.s.date)}</em><b>${esc(o.s.short)}</b>`, 'stop'); o.spr.material.opacity = .9; if (place(e, P(o.u, 1.15, 4, v))) show.add('s' + id); }); }
      if (S.sel === 'p1260') ['papal', 'y1798'].forEach(id => { const o = STOPS.find(x => x.id === id); const e = lab('s' + id, `<em>${esc(o.s.date)}</em><b>${esc(o.s.short)}</b>`, 'stop'); o.spr.material.opacity = .9; if (place(e, P(o.u, 1.15, 4, v))) show.add('s' + id); });
      S.threads.forEach((m, i) => { const T = m.userData.thread; const u = T.u0 + (.18 + .64 * (T.n > 1 ? T.i / (T.n - 1) : .5)) * (T.u1 - T.u0); const e = lab('th' + i, `<b style="color:${T.col}">${esc(T.p[0])}</b><em>${esc(T.p[1])}</em>`, 'thread'); if (place(e, P(u, T.base, 4 + (T.i - (T.n - 1) / 2) * 9, v), 0, 0)) show.add('th' + i); });
    }
    Object.entries(LBL).forEach(([k, e]) => e.classList.toggle('on', show.has(k)));
  }

  // ---------- lifecycle
  const FOG0 = { d: null };
  function show() {
    S.active = true; group.visible = true; el.classList.add('intro'); FOG0.d = scene.fog.density; gsap.to(scene.fog, { density: .0011, duration: 2.5 });
    from.p.copy(cam.position); from.t.copy(world.controls.target); S.intro = 0; S.wall = 0; S.introOn = true; S.skip = false; S.azUser = Math.atan2(cam.position.x, cam.position.z); S.az = S.azUser;
    const st = A.st.cur; const o = STOPS.find(x => x.id === st); S.tU = o ? o.u : 1; S.fU = 0; U.uDraw.value = 0; U.uAlpha.value = 0; S.idle = 0; if (o) showCard(st); else showCard(null);
  }
  function hide() { S.active = false; group.visible = false; clearThreads(); S.sel = null; S.era = null; el.classList.remove('kings', 'intro'); refreshChips(); showCard(null); if (FOG0.d != null) gsap.to(scene.fog, { density: FOG0.d, duration: 1.2 }); }
  function onGo(id) { if (quiet || !S.active) return; if (id === 'intro') return; const o = STOPS.find(x => x.id === id); if (o) { endIntro(); focusStop(id, o.u); return; } if (id === 'coming') { focusStop('coming', UMAX); return; } if (CHIPS.some(c => c[0] === id)) { if (S.sel !== id) select(id); } }
  function onKey(e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { stepStop(-1); return true; } if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { stepStop(1); return true; } return false; }
  function onIJ() { if (S.card && !S.card.startsWith('par:')) showCard(S.card); }
  const frame = () => ({ x: S.card ? .1 : 0, y: 0 });
  return { el, show, hide, onGo, onKey, onIJ, drive, frame, S, uOf };
}
