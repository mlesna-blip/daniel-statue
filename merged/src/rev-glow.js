// SPGT-20: Revelation ring backlight. A recessed ember-crimson seam glow sits in the narrow gap directly under the
// Revelation ring (between Daniel 11-12 and Revelation), and a subtler matching glow sits in the recessed gap above it
// (its top lip). Both are procedural, soft-edged (no polygon edges), additive, and live inside the drum's spin group so they
// turn with the rings. Prophecy only; quiet smolder at rest, brighter when Revelation is hovered / selected or its
// Revelation -> Daniel connection group is on.
import * as THREE from 'three';

const D2R = Math.PI / 180, A0 = -12 * D2R, A1 = 338 * D2R; // same arc as the rings (start cap -12..0, slot 338..348)
const SEAM_R = 44.6;   // inside the recess: the gap's back wall ends at R_S - 2.2 = 43.8, the ring faces are at 46
const LIP_R = 44.9;

function arcBand(r, h, yBottom) { // open cylinder arc, uv.y 0 at the bottom .. 1 at the top
  const g = new THREE.CylinderGeometry(r, r, h, 220, 1, true, A0, A1 - A0); g.translate(0, yBottom + h / 2, 0); return g;
}

function seamTexture() { // vertical profile: hot molten core in the gap, soft spill fading onto the lips above and below
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), im = x.createImageData(4, 256);
  for (let j = 0; j < 256; j++) {
    const v = 1 - j / 255;                      // 0 bottom .. 1 top
    const d = (v - .5) / .5;                    // -1 .. 1 across the band
    const core = Math.exp(-Math.pow(d / .34, 2));
    const halo = Math.exp(-Math.pow(d / .78, 2)) * .55;
    const edge = Math.pow(Math.max(0, 1 - Math.abs(d)), 1.6); // exactly 0 at both band edges
    const a = Math.min(1, (core + halo) * edge);
    const hot = Math.pow(core, 1.4);
    const R = 138 + (232 - 138) * hot, G = 24 + (78 - 24) * hot, B = 12 + (34 - 12) * hot; // #8a180c -> #e84e22 core
    for (let i = 0; i < 4; i++) { const k = (j * 4 + i) * 4; im.data[k] = R; im.data[k + 1] = G; im.data[k + 2] = B; im.data[k + 3] = Math.round(a * 255); }
  }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function lipTexture() { // glow rising out of the top gap: brightest at the bottom (against Revelation's top edge), fading upward
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), im = x.createImageData(4, 128);
  for (let j = 0; j < 128; j++) {
    const v = 1 - j / 127;
    const a = Math.exp(-Math.pow(v / .42, 1.7)) * Math.pow(1 - v, 1.2) * Math.min(1, v / .06 + .35);
    const hot = Math.exp(-Math.pow(v / .25, 2));
    const R = 138 + (222 - 138) * hot, G = 24 + (66 - 24) * hot, B = 12 + (30 - 12) * hot;
    for (let i = 0; i < 4; i++) { const k = (j * 4 + i) * 4; im.data[k] = R; im.data[k + 1] = G; im.data[k + 2] = B; im.data[k + 3] = Math.round(Math.min(1, a) * 255); }
  }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const mat = map => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });

export function installRevGlow({ ab, PM, state }) {
  let G = null, builtFor = null, hlRid = null, selRid = null, lvl = 0, boost = 0, last = performance.now();
  const origHL = ab.setHL;
  if (origHL) ab.setHL = function (rg, a0, a1) { hlRid = rg && rg.userData ? rg.userData.rid : null; return origHL.call(this, rg, a0, a1); };

  function build() {
    const b = ab.built; if (!b) return;
    const rev = b.rings.find(r => r.userData.rid === 'rev'); if (!rev) return;
    if (G) G.parent && G.parent.remove(G);
    const y0 = rev.userData.y0, h = rev.userData.h;
    G = new THREE.Group(); G.name = 'revGlow';
    const seam = new THREE.Mesh(arcBand(SEAM_R, 2.4, y0 - 1.2), mat(seamTexture())); seam.renderOrder = 42; seam.name = 'revSeam';
    const lip = new THREE.Mesh(arcBand(LIP_R, 1.5, y0 + h - .12), mat(lipTexture())); lip.renderOrder = 42; lip.name = 'revLip';
    G.add(seam, lip); b.spin.add(G); G.userData = { seam, lip }; builtFor = b;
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
    const { seam, lip } = G.userData;
    seam.material.opacity = seamI; lip.material.opacity = seamI * (.42 + .18 * boost);
    G.visible = seamI > .004 && !(ab.hist && ab.hist.on);
    window.__revGlow = { lvl, boost, seamI, revSel, conn, visible: G.visible };
  }
  requestAnimationFrame(frame);
}
