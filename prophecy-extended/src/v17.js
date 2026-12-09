// v17: (1) History resumes after a reading window closes (only if autoplay was running when it opened).
//      (2) Dream fog: soft, dark, drifting smoke. It rolls in thick when History starts, then thins and settles to the map's edges
//          as the opening crawl brings the camera in; a brief sweep at each kingdom change; a light still haze behind the
//          pieces in Exploded; on first landing the statue comes out of the mist. Fewer, simpler puffs on phones;
//          prefers-reduced-motion freezes the drift. Off with ?nofog (or window.__fogOff = 1).
import * as THREE from 'three';

export function createV17({ world, director, history, params }) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;

  // ------------------------------------------------------------ 1. resume History after a reading window
  const POPS = ['#srcpan', '#cleave', '#hist .evidence', '#codex', '#btab', '#tale', '#quiz', '#dtab', '#talelist'].map(s => document.querySelector(s)).filter(Boolean);
  let armed = false, wasOpen = false, inputPlaying = false, inputAt = 0, resumeT = null, playT = 0;
  const log = (...a) => { try { console.info('[v17]', ...a); } catch (e) { } (window.__v17log = window.__v17log || []).push(a.join(' ')); };
  const note = e => { inputPlaying = !!(history.active && history.st.playing) && !(e.target && e.target.closest && e.target.closest('[data-a=play]')) && e.code !== 'Space'; inputAt = performance.now(); }; // (pressing pause is not 'was playing')
  addEventListener('pointerdown', note, true); addEventListener('keydown', note, true);
  const openOne = () => POPS.find(el => el.classList.contains('on'));
  function check() {
    const o = openOne(), open = !!o;
    if (open && !wasOpen) {
      const now = performance.now(); // playing now, a frame ago (a script paused it while opening), or at the click/key that opened it
      const was = history.active && (history.st.playing || now - pausedPlayingAt < 80 || (inputPlaying && now - inputAt < 900));
      clearTimeout(resumeT); armed = !!was;
      if (history.active && history.st.playing) history.pause();
      log('window opened', o.id || o.className.split(' ')[0], 'armed=' + armed);
    } else if (!open && wasOpen) {
      if (armed) {
        clearTimeout(resumeT);
        resumeT = setTimeout(() => {
          if (openOne()) return; // another window opened meanwhile: stay armed
          armed = false;
          if (history.active && !history.st.playing && !history.st.free && !window.__prologue && !window.__presenter) { log('window closed: autoplay resumes'); history.play(); }
          else log('window closed: no resume', JSON.stringify({ active: history.active, playing: history.st.playing, free: history.st.free }));
        }, 450);
      } else log('window closed: autoplay was not running, stays paused');
    }
    wasOpen = open;
  }
  let pausedPlayingAt = 0; const pause0 = history.pause; history.pause = (...a) => { if (history.st.playing) pausedPlayingAt = performance.now(); return pause0(...a); }; // windows that pause by script
  const mo = new MutationObserver(check); POPS.forEach(el => mo.observe(el, { attributes: true, attributeFilter: ['class'] }));
  const exit0 = history.exit; history.exit = () => { armed = false; clearTimeout(resumeT); exit0(); };

  // ------------------------------------------------------------ 2. dream fog
  const off = () => params.has('nofog') || window.__fogOff;
  const N = mobile ? 12 : 26, NS = mobile ? 4 : 7, OCT = mobile ? 3 : 4;
  const VS = `attribute vec3 iPos; attribute vec2 iSA; attribute float iSeed; varying vec2 vUv; varying float vA; varying float vSeed; varying float vVz; varying float vSize;
    void main(){ vUv = uv; vSize = iSA.x; vSeed = iSeed; vec4 mv = viewMatrix * vec4(iPos, 1.); float z = -mv.z; vVz = mv.z;
      mv.xy += position.xy * iSA.x; vA = iSA.y * smoothstep(1.5, 70., z) * (1. - smoothstep(900., 1400., z));
      gl_Position = projectionMatrix * mv; }`;
  // v17b: soft particles. The scene depth is copied (blitFramebuffer, WebGL2) right before the fog draws; each fog pixel fades with its
  // distance in front of the nearest surface, so a puff that meets the ground, the map relief, the lion or the statue melts into it
  // instead of being cut on a hard depth-test line. The radial mask reaches 0 well inside the quad (no rectangle edges).
  const FS = `uniform float uTime, uOp, uSoft, uNear, uFar, uFade, uBlurPx, uSettle; uniform vec3 uDark, uLite; uniform highp sampler2D uDepth; varying vec2 vUv; varying float vA; varying float vSeed; varying float vVz; varying float vSize;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < ${OCT}; i++){ s += a * n2(p); p = p * 2.03 + 11.7; a *= .5; } return s; }
    float viewZ(float d){ return (uNear * uFar) / ((uFar - uNear) * d - uFar); }
    void main(){ vec2 c = vUv - .5; float r = length(c) * 2.; if (r > .96) discard;
      vec2 q = vUv * 2.3 + vSeed * 17.;
      float n = fbm(q + vec2(uTime * .018, -uTime * .011) + .6 * fbm(q * 1.7 - uTime * .015));
      float body = pow(smoothstep(.96, .08, r), 1.25);
      float bodyS = pow(smoothstep(1., .0, r), 1.7); body = mix(body, bodyS, uSettle); // v17c: settled fog: wider, more feathered puff edge
      float a = body * mix(smoothstep(.28, .78, n * .95 + (1. - r) * .42), smoothstep(.12, .92, n * .8 + (1. - r) * .5), uSettle);
      float soft = 1.;
      // v17c: soft against geometry, three ways. (1) the puff is a slab, not a card: its thickness R follows its size, and the fog is the
      // part of that slab in front of the surface (a ridge no longer cuts it along a depth edge; it stands inside the fog); (2) that
      // factor is averaged over 13 depth taps in a ~14 px disc, so even a depth discontinuity (ridge against sky) becomes a wide gradient;
      // (3) a ~1/200 dither breaks up banding in the dark ramps.
      if (uSoft > .5) { float fd = -vVz, R = max(uFade, vSize * .55);
        R = mix(uFade * .38, R * 1.35, uSettle); float back = mix(.0, .85, uSettle); // opening keeps the v17b feel; settled fog is much thicker
        vec2 px = 1. / vec2(textureSize(uDepth, 0)); float rad = uBlurPx * uSettle; float acc = 0., wsum = 0.;
        for (int i = 0; i < 13; i++) { float fi = float(i); float ang = fi * 2.39996 + vSeed * 6.28; float rr = i == 0 ? 0. : sqrt(fi / 12.) * rad;
          vec2 o = vec2(cos(ang), sin(ang)) * rr * px; float sd = -viewZ(texture2D(uDepth, gl_FragCoord.xy * px + o).x);
          float gap = sd - (fd - R); float k = smoothstep(-back * R, (2. - back) * R, gap); acc += k * k * (3. - 2. * k); wsum += 1.; }
        soft = acc / wsum; }
      vec3 col = mix(uDark, uLite, smoothstep(.35, .9, n) * (1. - r * .6));
      float al = a * vA * uOp * soft;
      // p3: the sin-hash dither above degenerates into a structured pattern on some GPUs (a 1 px-tall checkerboard: horizontal
      // scanlines whose phase flips every ~39 px, seen as a grid of fine lines on the clouds). Interleaved gradient noise is a
      // well-distributed, pattern-free dither; static, so it does not shimmer.
      float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
      al *= 1. + (ign - .5) * .06; col += (ign - .5) * .0045;
      gl_FragColor = vec4(col, al); }`;
  function layer(n) {
    const g = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(1, 1); g.setIndex(q.index); g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const pos = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), sa = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2), sd = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    pos.setUsage(THREE.DynamicDrawUsage); sa.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < n; i++) sd.array[i] = Math.random();
    g.setAttribute('iPos', pos); g.setAttribute('iSA', sa); g.setAttribute('iSeed', sd); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, depthTest: true, fog: false,
      uniforms: { uTime: { value: 0 }, uOp: { value: 0 }, uDark: { value: new THREE.Color(.02, .014, .011) }, uLite: { value: new THREE.Color(.18, .128, .092) },
        uSoft: { value: 0 }, uNear: { value: .5 }, uFar: { value: 6000 }, uFade: { value: mobile ? 48 : 70 }, uBlurPx: { value: mobile ? 12 : 26 }, uSettle: { value: 0 }, uDepth: { value: null } } });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; world.scene.add(mesh); return { mesh, pos, sa, n };
  }
  const L = layer(N), S = layer(NS); S.mesh.renderOrder = 7;
  // ---- soft-particle depth: one depth copy per frame, taken in onBeforeRender of the first visible fog layer (after all opaque
  //      geometry and the map have drawn). WebGL2 only; otherwise the layers keep the plain depth test (no crash, just harder edges).
  const renderer = world.renderer, gl = renderer.getContext(), softOK = renderer.capabilities.isWebGL2 && !params.has('nosoft');
  let depthRT = null, copiedFrame = -1, softFailed = false;
  if (softOK) {
    const dt = new THREE.DepthTexture(2, 2); dt.type = THREE.UnsignedIntType;
    depthRT = new THREE.WebGLRenderTarget(2, 2, { depthTexture: dt, depthBuffer: true });
    L.mesh.material.uniforms.uDepth.value = S.mesh.material.uniforms.uDepth.value = dt;
  }
  const size = new THREE.Vector2();
  function copyDepth() {
    if (!softOK || softFailed) return;
    const frame = renderer.info.render.frame; if (frame === copiedFrame) return; copiedFrame = frame;
    try {
      const src = renderer.getRenderTarget(); if (!src) return;
      renderer.getDrawingBufferSize(size);
      if (depthRT.width !== src.width || depthRT.height !== src.height) depthRT.setSize(src.width, src.height);
      renderer.setRenderTarget(depthRT); renderer.setRenderTarget(src); // make sure both framebuffers exist
      const props = renderer.properties, srcFB = props.get(src).__webglFramebuffer, dstFB = props.get(depthRT).__webglFramebuffer;
      if (!srcFB || !dstFB || Array.isArray(srcFB) || Array.isArray(dstFB)) throw new Error('no fb');
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, srcFB);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, dstFB); const sc = gl.isEnabled(gl.SCISSOR_TEST); if (sc) gl.disable(gl.SCISSOR_TEST);
      while (gl.getError()) {}
      gl.blitFramebuffer(0, 0, src.width, src.height, 0, 0, depthRT.width, depthRT.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      const err = gl.getError(); if (sc) gl.enable(gl.SCISSOR_TEST);
      renderer.setRenderTarget(null); renderer.setRenderTarget(src); // raw bindings above desync three's cache: force a real rebind
      if (err) throw new Error('blit ' + err);
      const on = params.has('hardfog') ? 0 : 1;
      for (const X of [L, S]) { const u = X.mesh.material.uniforms; u.uSoft.value = on; u.uNear.value = world.camera.near; u.uFar.value = world.camera.far; }
      L.mesh.material.depthTest = !on; S.mesh.material.depthTest = !on;
    } catch (e) { softFailed = true; console.warn('[v17] soft fog off:', e && e.message); for (const X of [L, S]) X.mesh.material.uniforms.uSoft.value = 0; L.mesh.material.depthTest = true; }
  }
  L.mesh.onBeforeRender = copyDepth; S.mesh.onBeforeRender = copyDepth;
  const rnd = (a, b) => a + Math.random() * (b - a);
  // map footprint (centre + half extents) for the edge ring
  let MC = new THREE.Vector3(0, 0, 130), MR = [160, 110];
  try { const b = new THREE.Box3().setFromObject(history.map.group); if (isFinite(b.min.x)) { b.getCenter(MC); MR = [(b.max.x - b.min.x) / 2, (b.max.z - b.min.z) / 2]; } } catch (e) { }
  const P = []; // per-puff layouts
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2 + rnd(-.2, .2), e = rnd(1.0, 1.28);
    const behind = i % 5 === 0;
    P.push({
      // History, thick: a bank between the distant camera and the statue, and around it
      thick: new THREE.Vector3(rnd(-170, 170), rnd(10, 95), rnd(-60, 190)), ts: rnd(80, 150), ta: rnd(.55, 1),
      // History, settled: a ring on the map's edges (some behind the statue)
      edge: behind ? new THREE.Vector3(rnd(-200, 200), rnd(6, 40), rnd(-150, -70)) : new THREE.Vector3(MC.x + Math.cos(a) * MR[0] * e * .84, rnd(2, 26), MC.z + Math.sin(a) * MR[1] * e * .84), es: rnd(125, 225), ea: rnd(.4, .78), // v17c: bigger puffs, drifting a bit into the map
      // landing: wrapped round the statue, then off to the edges
      land: new THREE.Vector3(Math.cos(a) * rnd(26, 70), rnd(6, 120), Math.sin(a) * rnd(20, 60) + 10), ls: rnd(55, 100), la: rnd(.6, 1),
      // Exploded: a light, still haze behind the pieces
      haze: new THREE.Vector3(rnd(-120, 120), rnd(20, 150), rnd(-150, -50)), hs: rnd(100, 170), ha: rnd(.35, .65),
      // Prophecy (draft): the History-intro mood, but kept off the statue: a low ground bank, a wall behind, a bank to the right
      pro: i % 3 === 0 ? new THREE.Vector3(rnd(-220, 220), rnd(0, 22), rnd(-20, 140)) : i % 3 === 1 ? new THREE.Vector3(rnd(-240, 240), rnd(30, 190), rnd(-200, -60)) : new THREE.Vector3(rnd(40, 240), rnd(10, 160), rnd(-80, 120)), ps: rnd(110, 200), pa: rnd(.45, .85),
      cur: new THREE.Vector3(Math.cos(a) * 60, 40, Math.sin(a) * 60), cs: 100, ca: 0,
      ph: rnd(0, 6.28), sp: rnd(.05, .12), dr: rnd(3, 9),
    });
  }
  // v18: keep the settled smoke off Greece (Athens / Pella) so that part of the map stays readable
  try { const ps = history.map.pois, gs = ['athens', 'pella'].map(k => ps[k] && ps[k].world).filter(Boolean);
    if (gs.length) { const G = gs.reduce((a, v) => a.add(v), new THREE.Vector3()).multiplyScalar(1 / gs.length);
      for (const p of P) { const dx = p.edge.x - G.x, dz = p.edge.z - G.z, d = Math.hypot(dx, dz) || 1, R = 46 + p.es * .3;
        if (d < R) { const k = R / d; p.edge.x = G.x + dx * k; p.edge.z = G.z + dz * k; p.ea *= .7; } }
      window.__v18greece = G.toArray().map(v => +v.toFixed(1)); } } catch (e) { }
  const T = new THREE.Vector3(), D = new THREE.Vector3();
  let readyAt = 0, landing = !(params.get('mode') === 'history') && !params.has('state') && !params.has('present') && !params.has('static');
  let op = 0, settle = 0, lastMetal = null, lastActive = false, sweep = null, ft = 0;
  function startSweep() {
    if (off()) return; const cam = world.camera, tg = world.controls.target; const dist = cam.position.distanceTo(tg);
    const fwd = D.copy(tg).sub(cam.position).normalize(), side = new THREE.Vector3().crossVectors(fwd, cam.up).normalize(), up = new THREE.Vector3().crossVectors(side, fwd);
    const wind = Math.random() < .5 ? -1 : 1;
    sweep = { t0: performance.now(), dur: reduce ? 2.2 : 3.8, items: [] };
    for (let i = 0; i < NS; i++) {
      const at = cam.position.clone().addScaledVector(fwd, dist * rnd(.45, .7)).addScaledVector(side, (i / (NS - 1) - .5) * dist * 1.1 - wind * dist * .2).addScaledVector(up, rnd(-.2, .16) * dist);
      sweep.items.push({ p: at, v: side.clone().multiplyScalar(wind * dist * rnd(.3, .45)), s: dist * rnd(.55, .9), a: rnd(.7, 1) });
    }
  }
  function mode() {
    if (history.active) return 'history';
    if (window.prophecy && window.prophecy.active) return 'prophecy';
    if (director.state === 'stone') return 'none';
    if (director.base === 'exploded' && (director.state === 'exploded' || director.state === 'focus')) return 'haze';
    return 'land';
  }
  let lastNow = performance.now(), enterAt = 0;
  function update(t, dt0) {
    const nowMs = performance.now(), dt = Math.min(.25, (nowMs - lastNow) / 1000); lastNow = nowMs; // wall-clock dt: slow frames must not slow the fog
    if (history.active && history.st.playing) playT = nowMs;
    if (!readyAt && window.__ready) readyAt = nowMs;
    const tm = reduce ? 0 : t; L.mesh.material.uniforms.uTime.value = S.mesh.material.uniforms.uTime.value = tm;
    const m = mode(); let k = 0, gA = 0;
    if (m === 'history') {
      // thick when History opens; thins and settles out to the edges as the camera comes in
      const it = history.st.intro; k = Math.min(1, Math.max(0, (it - .06) / .8)); k = k * k * (3 - 2 * k);
      if (!lastActive) { op = Math.min(op, .15); enterAt = nowMs; } ft = (nowMs - enterAt) / 1000; // fades in on entry
      gA = Math.min(1, ft / 2.2) * (1 - .3 * k);
    } else if (m === 'land') {
      const since = readyAt ? (performance.now() - readyAt) / 1000 : 0;
      k = landing ? Math.min(1, Math.max(0, (since - 1.2) / 7)) : 1; k = k * k * (3 - 2 * k);
      gA = landing ? .9 - .55 * k : .32;
      if (landing && since > 9) landing = false;
    } else if (m === 'haze') { gA = .72; }
    else if (m === 'prophecy') { gA = .85; }
    lastActive = history.active;
    if (off()) gA = 0;
    op += (gA - op) * Math.min(1, dt * 1.4); L.mesh.material.uniforms.uOp.value = op;
    { const want = m === 'history' ? k : m === 'haze' ? .6 : m === 'prophecy' ? .35 : k * .5; settle += (want - settle) * Math.min(1, dt * 1.2); // v17c: 0 = opening look, 1 = settled (softer) fog
      L.mesh.material.uniforms.uSettle.value = S.mesh.material.uniforms.uSettle.value = settle; }
    const rate = Math.min(1, dt * (m === 'history' ? 1.1 : .8));
    for (let i = 0; i < N; i++) {
      const p = P[i]; let s, a;
      if (m === 'history') { T.lerpVectors(p.thick, p.edge, k); s = p.ts + (p.es - p.ts) * k; a = p.ta + (p.ea - p.ta) * k; }
      else if (m === 'land') { T.lerpVectors(p.land, p.edge, k); s = p.ls + (p.es - p.ls) * k; a = p.la + (p.ea - p.la) * k; }
      else if (m === 'haze') { T.copy(p.haze); s = p.hs; a = p.ha; }
      else if (m === 'prophecy') { T.copy(p.pro); s = p.ps; a = p.pa; }
      else { T.copy(p.cur); s = p.cs; a = 0; }
      if (!reduce) { const w = m === 'haze' ? .25 : 1; T.x += Math.sin(t * p.sp + p.ph) * p.dr * w; T.y += Math.sin(t * p.sp * .7 + p.ph * 2) * p.dr * .25 * w; T.z += Math.cos(t * p.sp * .8 + p.ph) * p.dr * w; }
      p.cur.lerp(T, rate); p.cs += (s - p.cs) * rate; p.ca += (a - p.ca) * rate;
      L.pos.array.set([p.cur.x, p.cur.y, p.cur.z], i * 3); L.sa.array[i * 2] = p.cs; L.sa.array[i * 2 + 1] = p.ca;
    }
    L.pos.needsUpdate = L.sa.needsUpdate = true;
    // kingdom change in History: a brief sweep of smoke across the view
    const metal = history.active ? history.metal : null;
    if (history.active && metal && lastMetal && metal !== lastMetal && history.st.intro >= 1 && !window.__prologue) startSweep();
    lastMetal = metal;
    if (sweep) {
      const u = window.__sweepHold != null ? window.__sweepHold : (performance.now() - sweep.t0) / 1000 / sweep.dur; if (u >= 1 || !history.active) sweep = null;
      else { const env = Math.pow(Math.sin(Math.PI * u), 2); S.mesh.material.uniforms.uOp.value = env;
        sweep.items.forEach((it, i) => { const p = it.p.clone().addScaledVector(it.v, reduce ? 0 : u); S.pos.array.set([p.x, p.y, p.z], i * 3); S.sa.array[i * 2] = it.s; S.sa.array[i * 2 + 1] = it.a; });
        S.pos.needsUpdate = S.sa.needsUpdate = true; }
    }
    if (!sweep) S.mesh.material.uniforms.uOp.value = 0;
    L.mesh.visible = L.mesh.material.uniforms.uOp.value > .003; S.mesh.visible = !!sweep;
  }
  return { update, sweep: startSweep, get state() { return { mode: mode(), op: +op.toFixed(3), sweep: !!sweep, armed }; } };
}
