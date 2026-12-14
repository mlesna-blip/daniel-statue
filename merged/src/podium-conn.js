// eve19: CONNECTORS v1 - "Symbols to Kingdoms". Warm copper arcs that bow outward (great-circle-like arcs on an invisible sphere
// around the ring stack, lifting toward the camera between the endpoints) from Daniel 7/8 symbols to their kingdom on the main ring.
import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

// ---- easy-to-tune constants
export const CONN = {
  color: 0xe0905a,     // deeper amber / copper
  glowColor: 0xc8703a, // soft glow around the line
  width: 1.6,          // px
  glowWidth: 6.5,      // px
  opacity: .85,
  glowOpacity: .22,
  lift: 7,             // how far the arc bows away from the rings, in world units (toward the camera)
  profile: .75,        // arc shape: lower = fuller, rounder bow; 1 = plain sine
  drawMs: 1400,        // draw-on time
  fadeMs: 700,         // fade-out time
  N: 72,               // samples per arc
};
// symbol (ring, span years) -> kingdom id on the main ring
const LINKS = [
  ['d7', -539, -331, 'persia'], ['d8', -539, -331, 'persia'],          // the bear, the ram -> Medo-Persia
  ['d7', -331, -168, 'greece'], ['d8', -331, -168, 'greece'], ['d8', -331, -168, 'greece', .72], // the leopard, the goat, the four horns -> Greece
];
const D2R = Math.PI / 180;

export function initConnectors(ab, ui) {
  let grp = null, lines = [], k = 0, on = false, built = null, last = performance.now();
  const mkMat = (color, width, opacity) => { const m = new LineMaterial({ color, linewidth: width, transparent: true, opacity: 0, depthWrite: false, depthTest: true, toneMapped: false, fog: false }); m.resolution.set(innerWidth * devicePixelRatio, innerHeight * devicePixelRatio); return m; };
  function build() {
    const b = ab.built; if (!b) return false;
    built = b; grp = new THREE.Group(); grp.name = 'connectors'; b.spin.add(grp); lines = [];
    const ring = id => b.rings.find(r => r.userData.rid === id);
    const base = rg0 => rg0.userData.y0; // ring meshes are placed at absolute y inside their group (the group itself only lifts/staggers)
    const L = ring('L'); const RL = L.userData.R, yLc = base(L) + L.userData.h * .62;
    const CZ = L.parent ? 0 : 0;
    const sphC = new THREE.Vector3(0, 0, 0); // sphere centre on the stack axis (spin-local); y set below
    const ys = b.rings.map(r => base(r) + r.userData.h / 2); sphC.y = (Math.min(...ys) + Math.max(...ys)) / 2;
    const pt = (rg, a) => { const u = rg.userData; return new THREE.Vector3(Math.sin(a) * (u.R + 1.2), base(rg) + u.h / 2, Math.cos(a) * (u.R + 1.2)); };
    LINKS.forEach(([rid, y0, y1, kid, frac]) => {
      const rg = ring(rid); if (!rg) return;
      const aS = ab.phiOf(frac ? y0 + (y1 - y0) * frac : (y0 + y1) / 2) * D2R;
      const kk = ab.KING.find(q => q.id === kid); const aK = (ab.phiOf(kk.y0) + ab.phiOf(kk.y1)) / 2 * D2R;
      const P0 = pt(rg, aS), P1 = new THREE.Vector3(Math.sin(aK) * (RL + 1.2), yLc, Math.cos(aK) * (RL + 1.2));
      // arc: azimuth and height are interpolated between the symbol and the kingdom; the radius lifts away from the ring stack in between
      // (profile of a great-circle arc on an invisible enclosing sphere), so the line floats toward the camera as its own layer
      let da = aK - aS; da = Math.atan2(Math.sin(da), Math.cos(da));
      const R0 = P0.x * P0.x + P0.z * P0.z, R1 = P1.x * P1.x + P1.z * P1.z, r0 = Math.sqrt(R0), r1 = Math.sqrt(R1), pos = [];
      for (let i = 0; i <= CONN.N; i++) {
        const t = i / CONN.N, a = aS + da * t, y = P0.y + (P1.y - P0.y) * t, r = r0 + (r1 - r0) * t + CONN.lift * Math.pow(Math.sin(Math.PI * t), CONN.profile);
        pos.push(Math.sin(a) * r, y, Math.cos(a) * r);
      }
      const g = new LineGeometry(); g.setPositions(pos);
      const glow = new Line2(g, mkMat(CONN.glowColor, CONN.glowWidth, CONN.glowOpacity));
      const core = new Line2(g.clone(), mkMat(CONN.color, CONN.width, CONN.opacity));
      [glow, core].forEach(l => { l.computeLineDistances(); l.renderOrder = 20; l.frustumCulled = false; grp.add(l); });
      core.userData.glow = glow; core.userData.n = CONN.N + 1; lines.push(core);
    });
    grp.visible = false; return true;
  }
  function tick() {
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
    if (built !== ab.built) { grp = null; lines = []; built = null; }
    if (!grp && ab.built && !build()) return;
    if (!grp) return;
    const tgt = on ? 1 : 0; k += (tgt - k) * Math.min(1, dt * 1000 / (tgt ? CONN.drawMs / 3 : CONN.fadeMs / 3));
    if (!tgt && k < .004) k = 0; if (tgt && k > .996) k = 1;
    grp.visible = k > 0 && ab.built && ab.built.root.visible !== false;
    const e = k * k * (3 - 2 * k);
    lines.forEach((c, i) => { const delay = i * .06, kk = THREE.MathUtils.clamp((e - delay) / (1 - delay * lines.length / 2 || 1), 0, 1); const n = Math.max(2, Math.round(c.userData.n * (on ? kk : Math.max(kk, .0) || 1)));
      const cnt = on ? n : c.userData.n; c.geometry.instanceCount = cnt - 1; c.userData.glow.geometry.instanceCount = cnt - 1;
      c.material.opacity = CONN.opacity * e; c.userData.glow.material.opacity = CONN.glowOpacity * e;
      [c.material, c.userData.glow.material].forEach(m => m.resolution.set(innerWidth * devicePixelRatio, innerHeight * devicePixelRatio)); });
  }
  // ---- UI: "Connections" section, left of the years stack, top-aligned with it
  const st = document.createElement('style'); st.textContent = `
#pm-conn{position:fixed;left:190px;top:150px;width:150px;box-sizing:border-box;padding:10px 8px;background:rgba(8,5,3,.72);pointer-events:auto;display:flex;flex-direction:column;gap:6px;opacity:0;transition:opacity .4s;z-index:0}
body.prophecy #pm-conn.on-stage{opacity:1}
body.pm-intro-on #pm-conn{opacity:0!important;pointer-events:none!important}
#pm-conn h4{margin:0 0 4px;font:400 10px Cinzel,serif;letter-spacing:.2em;text-transform:uppercase;color:#c9a565;text-align:center}
#pm-conn button{font:400 10px Cinzel,serif;letter-spacing:.1em;text-transform:uppercase;color:#a8894f;background:transparent;border:0;padding:6px 4px;cursor:pointer;text-align:center;line-height:1.25}
#pm-conn button:hover{color:#c9a565}
#pm-conn button.on{color:#e8c27a;font-weight:700}
@media (max-width:600px),(max-height:450px) and (orientation:landscape){#pm-conn{left:8px;top:auto;bottom:186px;width:auto;flex-direction:row;align-items:center;padding:4px 8px}}`;
  document.head.appendChild(st);
  const box = document.createElement('div'); box.id = 'pm-conn'; box.innerHTML = `<h4>Connections</h4><button type="button" data-c="sym" aria-pressed="false">Symbols to Kingdoms</button>`;
  (ui || document.body).appendChild(box);
  const btn = box.querySelector('button');
  btn.addEventListener('click', () => { on = !on; btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', String(on)); });
  setInterval(() => { const chips = document.querySelector('#pm-ui .chips'); box.classList.toggle('on-stage', !!(chips && !chips.classList.contains('off') && document.body.classList.contains('prophecy'))); }, 250);
  let warned = false; (function loop() { try { tick(); } catch (e) { if (!warned) { warned = true; console.warn('connectors tick', e); } } requestAnimationFrame(loop); })();
  window.__conn = { CONN, get on() { return on; }, set(v) { if (!!v !== on) btn.click(); }, get k() { return k; }, get lines() { return lines; } };
}
