// Launch: Revelation ring top-down ember/crimson glow. The old bottom seam cylinder (the thin red line under the ring) is gone.
// Instead the Revelation ring's own materials carry a top-down ember gradient: brightest warm ember-crimson along the upper lip / rim,
// smoothly fading to zero well before the bottom edge (no red at the bottom), plus a grazing-angle fresnel so the carved reliefs and the
// bevelled upper rim catch warm ember light. A very soft halo above the upper bevel stays. Lives inside the drum's spin group.
// Prophecy only; quiet smolder at rest, brighter when Revelation is hovered / selected or its Revelation -> Daniel connection group is on.
import * as THREE from 'three';

const D2R = Math.PI / 180, A0 = -12 * D2R, A1 = 338 * D2R; // same arc as the rings (start cap -12..0, slot 338..348)
const LIP_R = 44.9;
const REV = { uRevI: { value: 0 }, uRevY0: { value: 0 }, uRevH: { value: 4.4 } };

function arcBand(r, h, yBottom) { // open cylinder arc, uv.y 0 at the bottom .. 1 at the top
  const g = new THREE.CylinderGeometry(r, r, h, 220, 1, true, A0, A1 - A0); g.translate(0, yBottom + h / 2, 0); return g;
}

function lipTexture() { // soft halo above the top bevel: brightest just against Revelation's top edge, fading upward, zero at both ends
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), im = x.createImageData(4, 128);
  for (let j = 0; j < 128; j++) {
    const v = 1 - j / 127;
    const a = Math.exp(-Math.pow(v / .5, 1.6)) * Math.pow(1 - v, 1.4) * Math.min(1, v / .08);
    const hot = Math.exp(-Math.pow(v / .28, 2));
    const R = 156 + (226 - 156) * hot, G = 26 + (64 - 26) * hot, B = 8 + (22 - 8) * hot; /* launch6: warm deep red / ember-garnet */
    for (let i = 0; i < 4; i++) { const k = (j * 4 + i) * 4; im.data[k] = R; im.data[k + 1] = G; im.data[k + 2] = B; im.data[k + 3] = Math.round(Math.min(1, a) * 255); }
  }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const mat = map => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });

const SHADER_BODY = [
  '{',
  '  float revT = clamp((vRevY - uRevY0) / max(uRevH, .001), 0., 1.);',
  '  float revG = .14 + .86 * pow(revT, 1.35); /* launch4: top-down crimson reaches almost the whole ring height; soft wash even near the bottom */',
  '  float revTop = smoothstep(.80, 1.0, revT);',
  '  float revNdV = abs(dot(normalize(normal), normalize(vViewPosition)));',
  '  float revFr = pow(1. - revNdV, 2.2);',
  '  vec3 revDeep = vec3(.42, .050, .014), revHot = vec3(.88, .18, .05); /* launch6: warm deep red / ember-garnet (G above B, no cool crimson/pink) */',
  '  vec3 revCol = mix(revDeep, revHot, clamp(revG * .7 + revTop * .5, 0., 1.));',
  '  float revK = revG * (.62 + .85 * revFr) + revTop * .55;',
  '  totalEmissiveRadiance += revCol * revK * uRevI;',
  '  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.22, .58, .36) + vec3(.05, .005, .0), revG * .6 * min(1., uRevI));',
  '}',
].join('\n');

// top-down ember gradient on the ring's own surface. vRevY = vertex height inside the drum (spin-group space).
function patchRevMaterial(m, base) { // base = mesh origin height inside the drum (spin-group space)
  if (!m || !m.isMeshStandardMaterial) return;
  if (m.userData.revGlow) { m.userData.revGlow.uRevB.value = base; return; }
  const U = { uRevB: { value: base } }; m.userData.revGlow = U; const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    Object.assign(sh.uniforms, REV, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vRevY; uniform float uRevB;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRevY = transformed.y + uRevB;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vRevY; uniform float uRevI, uRevY0, uRevH;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + SHADER_BODY);
  };
  const ck = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => ''; m.customProgramCacheKey = () => ck() + '|revglow'; m.needsUpdate = true;
}

export function installRevGlow({ ab, PM, state }) {
  let G = null, builtFor = null, hlRid = null, selRid = null, lvl = 0, boost = 0, last = performance.now(), patched = null;
  const origHL = ab.setHL;
  if (origHL) ab.setHL = function (rg, a0, a1) { hlRid = rg && rg.userData ? rg.userData.rid : null; return origHL.call(this, rg, a0, a1); };

  function build() {
    const b = ab.built; if (!b) return;
    const rev = b.rings.find(r => r.userData.rid === 'rev'); if (!rev) return;
    if (G) G.parent && G.parent.remove(G);
    const y0 = rev.userData.y0, h = rev.userData.h;
    REV.uRevY0.value = y0; REV.uRevH.value = h;
    if (patched !== rev) {
      const own = new Set(); rev.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => own.add(m)); });
      // materials shared with other rings (e.g. the cap material) must not be patched, or every ring would glow
      b.spin.traverse(o => { if (!o.isMesh) return; let p = o, inRev = false; while (p) { if (p === rev) inRev = true; p = p.parent; } if (inRev) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => own.delete(m)); });
      b.spin.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(b.spin.matrixWorld).invert(); const sp = new THREE.Vector3();
      rev.traverse(o => {
        if (!o.isMesh) return;
        o.getWorldPosition(sp).applyMatrix4(inv);
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (own.has(m)) patchRevMaterial(m, sp.y); });
      });
      patched = rev; window.__revGlowMats = own.size;
    }
    G = new THREE.Group(); G.name = 'revGlow';
    const lip = new THREE.Mesh(arcBand(LIP_R, 1.8, y0 + h - .1), mat(lipTexture())); lip.renderOrder = 42; lip.name = 'revLip';
    G.add(lip); b.spin.add(G); G.userData = { lip }; builtFor = b;
  }

  function frame() {
    requestAnimationFrame(frame);
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
    const b = ab.built; if (!b) return;
    if (builtFor !== b || !G || G.parent !== b.spin) build();
    if (!G) return;
    const prop = document.body.classList.contains('prophecy') && PM.active;
    const s = Math.max(0, Math.min(1, (state.s - .55) / .4)); const rise = s * s * (3 - 2 * s);
    const want = prop ? rise : 0;
    selRid = window.__pmSel && window.__pmSel.rid || null;
    const revSel = prop && (selRid === 'rev' || hlRid === 'rev');
    const cg = window.__conn && window.__conn.G && window.__conn.G.rev; const conn = cg ? Math.max(0, Math.min(1, cg.k || (cg.on ? 1 : 0))) : 0;
    const bT = Math.max(revSel ? 1 : 0, conn);
    boost += (bT - boost) * Math.min(1, dt * 3.2);
    lvl += (want - lvl) * Math.min(1, dt * 2.4);
    const t = now / 1000, breath = 1 + .07 * Math.sin(t * 1.15) + .03 * Math.sin(t * 2.7 + 1.3);
    const base = .42, seamI = lvl * (base + (1.25 - base) * boost) * (breath * (1 - boost) + boost);
    const vis = seamI > .004 && !(ab.hist && ab.hist.on);
    REV.uRevI.value = vis ? seamI * 1.15 : 0;
    const { lip } = G.userData;
    lip.material.opacity = seamI * (.30 + .16 * boost);
    G.visible = vis;
    window.__revGlow = { lvl, boost, seamI, revSel, conn, visible: G.visible, ringGlow: REV.uRevI.value };
  }
  requestAnimationFrame(frame);
}
