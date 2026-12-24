// eve19: CONNECTORS v1 - "Symbols to Kingdoms". Warm copper arcs that bow outward (great-circle-like arcs on an invisible sphere
// around the ring stack, lifting toward the camera between the endpoints) from Daniel 7/8 symbols to their kingdom on the main ring.
import * as THREE from 'three';

// ---- easy-to-tune constants
// eve20: world-space tubes (width scales with distance like the rings), flatter arcs, ends fade in alpha + brightness toward the endpoints,
// a faint dark underlay so they stay legible inside the light beam, drawn after the beam. Three toggle groups.
export const CONN = {
  color: 0xd88a55,     // copper core (a touch toned down from eve19's 0xe0905a)
  glowColor: 0xc8703a, // soft additive glow
  shade: 0x0c0704,     // dark underlay (keeps the line readable over the bright beam)
  width: .075,         // core tube radius, world units
  glowWidth: .3,       // glow tube radius
  shadeWidth: .17,     // underlay tube radius
  opacity: .78,
  glowOpacity: .13,
  shadeOpacity: .38,
  lift: 4.2,           // how far the arc bows out from the rings, world units (eve19: 7)
  profile: 1,          // 1 = plain sine (flatter shoulders than eve19's .75)
  endA: .35, endB: .55, // alpha / brightness at the very ends (1 at the top of the arc); eve21: ends stay at 35% opacity
  fadeLen: .38,        // fraction of the arc over which the ends ramp up
  drawMs: 1400, fadeMs: 700, N: 96, radial: 6,
};
// endpoints: ['ring', year, where] where = 'mid' (ring centre height), 'ill' (main-ring illustration band), 'king' (main-ring kingdom title), 'cross' (engraved cross), or a kingdom id for the kingdom title centre
const GROUPS = {
  sym: { label: 'Symbols to Kingdoms', col: { color: 0xd8b77a, glow: 0xb8914e } /* eve31: warm gold-beige (bronze moved to Prophetic Timelines) */, links: [
    [['d7', -435], ['L', 'persia']], [['d8', -435], ['L', 'persia']],            // the bear, the ram -> Medo-Persia
    [['d7', -249.5], ['L', 'greece']], [['d8', -249.5], ['L', 'greece']], // leopard, goat (and its four horns: one label) -> Greece
  ] },
  time: { label: 'Prophetic Timelines', col: { color: 0xb07a45, glow: 0x8f5c30 } /* eve31: bronze */, links: [
    [['L', -457, 'ill'], ['w70', -215]],                  // decree of 457 BC (scroll) -> the 70 weeks
    [['L', -457, 'ill'], ['L', 27, 'ill'], 1],            // -> baptism AD 27 (Messiah the Prince, Dan 9:25)
    [['L', -457, 'ill'], ['L', 31, 'cross'], 1],          // -> the cross AD 31 (midst of the week, Dan 9:27)
    [['L', -457, 'ill'], ['L', 34, 'ill'], 1],            // -> AD 34, the seventy weeks end (Dan 9:24)
    [['L', -457, 'ill'], ['L', 1844, 'ill'], 1],          // -> the 2,300 days end AD 1844 (Dan 8:14)
  ] },
  kog: { label: 'The Kingdom of God', col: { color: 0xc49a6c, glow: 0xa07848 } /* eve30: deep sand */, links: [
    [['d7', 2125], ['L', 'stone'], 1],                    // the Son of man receives the kingdom (Dan 7:13-14) -> the stone kingdom (Dan 2:34-35, 44)
    [['w70', 29], ['L', 'stone'], 1],                     // Messiah the Prince (Dan 9:25) -> the stone kingdom
  ] },
  // eve27: Revelation (top ring) -> Daniel. Bronze leaning red (own colours, distinct from copper / gold / terracotta).
  rev: { label: 'Revelation to Daniel', col: { color: 0xb8321c, glow: 0xc2401f } /* eve28: warmer saturated red (was 0xb94d36 / 0xa84a32, a little pink) */, links: [
    [['rev', 154], ['d7', 154]],                          // the dragon (Rev 12:3) -> Dan 7:7, the fourth beast
    [['rev', 1168], ['d7', 1168]],                        // the sea beast, 42 months (Rev 13) -> Dan 7:25, the 538-1798 period (the little horn, Dan 7:4-6 beasts before it)
    [['rev', 1947], ['d8', 1947]],                        // the hour of His judgment (Rev 14:7) -> Dan 8:14, the sanctuary cleansed (1844)
    [['rev', 1947], ['d7', 1947]],                        // -> Dan 7:10, the judgment is set
    [['rev', 2125], ['d7', 2125]],                        // every eye shall see Him (Rev 1:7) -> Dan 7:13, the Son of man
  ] },
};
const D2R = Math.PI / 180, TAU = Math.PI * 2;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function initConnectors(ab, ui) {
  let grp = null, built = null, last = performance.now();
  const G = {}; for (const id in GROUPS) G[id] = { on: false, k: 0, lines: [] };
  const mkMat = (color, opacity, additive) => new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, depthTest: true, toneMapped: false, fog: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  function build() {
    const b = ab.built; if (!b) return false;
    built = b; grp = new THREE.Group(); grp.name = 'connectors'; b.spin.add(grp); for (const id in G) { G[id].lines = []; G[id].tips = []; }
    const ring = id => b.rings.find(r => r.userData.rid === id);
    const L = ring('L'); if (!L) return false;
    const P = ([rid, a, where]) => { const rg = ring(rid); if (!rg) return null; const u = rg.userData; let yr = a, h = u.y0 + u.h / 2;
      if (typeof a === 'string') { const kk = ab.KING.find(q => q.id === a); yr = (kk.y0 + kk.y1) / 2; h = u.y0 + u.h * .62; /* eve21: end at the raised kingdom NAME text */ if (rid === 'L') h = Math.max(h, u.y0 + 12.0 + ((a === 'rome' || a === 'divided') ? 1.1 : 0)); }
      else if (where === 'ill') { /* eve21: start on the illustration itself */ const im = window.__abIll && window.__abIll.slice().sort((p, q) => Math.abs(p.year - a) - Math.abs(q.year - a)).find(q => Math.abs(q.year - a) < 120); if (im) { yr = im.year; h = u.y0 + 2.7 + im.hu / 2; } }
      else if (typeof a === 'number') { const il = window.__abIll && window.__abIll.find(q => Math.abs(q.year - a) < 14); if (il) h = u.y0 + 2.7 + il.hu / 2; }
      else if (where === 'ill') h = u.y0 + 4.2; else if (where === 'cross') h = u.y0 + 7.3;
      // eve21: a symbol on a slim ring starts at its engraved TEXT label (recorded by podium-ab while painting), not the middle of the cell
      const lb = rid !== 'L' && typeof a === 'number' && window.__abLbl && (window.__abLbl[rid] || []).find(c => a >= c.y0 && a < c.y1);
      if (lb) return { a: lb.phi * D2R, r: u.R + 1.2, y: u.y0 + u.h * (1 - lb.v) };
      return { a: ab.phiOf(yr) * D2R, r: u.R + 1.2, y: h }; };
    for (const id in GROUPS) GROUPS[id].links.forEach(([A, B, fwd]) => {
      const p0 = P(A), p1 = P(B); if (!p0 || !p1) return;
      let da = p1.a - p0.a; da = fwd ? ((da % TAU) + TAU) % TAU : Math.atan2(Math.sin(da), Math.cos(da));
      const lift = CONN.lift * (Math.abs(da) > 2.5 ? .8 : 1), pts = [];
      for (let i = 0; i <= CONN.N; i++) { const t = i / CONN.N, a = p0.a + da * t, y = p0.y + (p1.y - p0.y) * t, r = p0.r + (p1.r - p0.r) * t + lift * Math.pow(Math.sin(Math.PI * t), CONN.profile); pts.push(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r)); }
      const curve = new THREE.CatmullRomCurve3(pts), segs = CONN.N, rad = CONN.radial;
      const mk = (radius, color, opacity, additive, order, dark) => { const g = new THREE.TubeGeometry(curve, segs, radius, rad, false); const n = g.attributes.position.count, col = new Float32Array(n * 4);
        for (let v = 0; v < n; v++) { const t = Math.floor(v / (rad + 1)) / segs, s = Math.min(ss(0, CONN.fadeLen, t), ss(1, 1 - CONN.fadeLen, t)); const br = dark ? 1 : CONN.endB + (1 - CONN.endB) * s; col.set([br, br, br, CONN.endA + (1 - CONN.endA) * s], v * 4); }
        g.setAttribute('color', new THREE.BufferAttribute(col, 4)); const m = new THREE.Mesh(g, mkMat(color, opacity, additive)); m.userData.op = opacity; m.userData.full = g.index.count; m.renderOrder = order; m.frustumCulled = false; grp.add(m); return m; };
      const gc = GROUPS[id].col || {}, shade = mk(CONN.shadeWidth, CONN.shade, CONN.shadeOpacity, false, 48, true), glow = mk(CONN.glowWidth, gc.glow || CONN.glowColor, CONN.glowOpacity, true, 49), core = mk(CONN.width, gc.color || CONN.color, CONN.opacity, true, 50);
      /* eve28: open line arrow (a chevron of two short strokes, not a solid triangle) at the TARGET end, in the connector's own colour + glow */
      const tip = pts[pts.length - 1], tang = tip.clone().sub(pts[pts.length - 4]).normalize(), rdir = new THREE.Vector3(tip.x, 0, tip.z).normalize();
      let side = new THREE.Vector3().crossVectors(tang, rdir); if (side.lengthSq() < .05) side.crossVectors(tang, new THREE.Vector3(0, 1, 0)); side.normalize();
      const AL = 2.4, AW = 1.0, /* eve30: arrows ~30% smaller (were 3.4 / 1.45) */ back = tang.clone().multiplyScalar(-AL), arms = [];
      for (const sg of [1, -1]) { const tail = tip.clone().add(back).addScaledVector(side, sg * AW); arms.push(new THREE.CatmullRomCurve3([tail, tip.clone()])); }
      const mkA = (radius, color, opacity, additive, order) => { const gs = arms.map(c => new THREE.TubeGeometry(c, 1, radius, 5, false).toNonIndexed());
        const pos = [], nrm = []; for (const q of gs) { pos.push(...q.attributes.position.array); nrm.push(...q.attributes.normal.array); }
        const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
        const col = new Float32Array(pos.length / 3 * 4).fill(1); gg.setAttribute('color', new THREE.BufferAttribute(col, 4));
        const m = new THREE.Mesh(gg, mkMat(color, opacity, additive)); m.userData.op = opacity; m.userData.full = Infinity; m.userData.arrow = true; m.renderOrder = order; m.frustumCulled = false; m.visible = false; grp.add(m); return m; };
      /* eve30: one arrow per target point within a group - links that end at the same spot (within 1.2 units) share the first link's arrow */
      const tips = G[id].tips = G[id].tips || []; if (tips.some(q => q.distanceTo(tip) < 1.2)) { G[id].lines.push([shade, glow, core]); return; } tips.push(tip.clone());
      const aS = mkA(CONN.shadeWidth, CONN.shade, CONN.shadeOpacity, false, 48), aG = mkA(CONN.glowWidth * .8, gc.glow || CONN.glowColor, CONN.glowOpacity * 1.6, true, 49), aC = mkA(CONN.width, gc.color || CONN.color, CONN.opacity, true, 50);
      G[id].lines.push([shade, glow, core, aS, aG, aC]);
    });
    grp.visible = false; return true;
  }
  function tick() {
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
    if (built !== ab.built) { grp = null; built = null; }
    if (!grp && ab.built && !build()) return;
    if (!grp) return;
    // eve21: connectors belong to Prophecy only - leaving it switches every group off (nothing carries over to History or the other pages)
    if (!document.body.classList.contains('prophecy') || document.body.classList.contains('history')) { let was = false; for (const id in G) { if (G[id].on) was = true; G[id].on = false; G[id].k = 0; } if (was) { csfx(false); box.querySelectorAll('button').forEach(b => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }); } grp.visible = false; return; }
    let any = false;
    for (const id in G) { const g = G[id], tgt = g.on ? 1 : 0; g.k += (tgt - g.k) * Math.min(1, dt * 1000 / (tgt ? CONN.drawMs / 3 : CONN.fadeMs / 3)); if (!tgt && g.k < .004) g.k = 0; if (tgt && g.k > .996) g.k = 1;
      const e = g.k * g.k * (3 - 2 * g.k), n = g.lines.length; if (g.k > 0) any = true;
      g.lines.forEach((ms, i) => { const delay = n > 1 ? i * .06 : 0, kk = THREE.MathUtils.clamp((e - delay) / (1 - delay), 0, 1);
        ms.forEach(m => { m.visible = g.k > 0; const full = m.userData.full, step = CONN.radial * 6; if (!m.userData.arrow) m.geometry.setDrawRange(0, g.on ? Math.max(step, Math.round(full * kk / step) * step) : full); m.material.opacity = m.userData.op * (g.on ? (m.userData.arrow ? ss(.8, 1, kk) : Math.min(1, kk * 1.5)) : e); }); }); /* eve28: the arrow appears as the line reaches its target */ }
    grp.visible = any && ab.built && ab.built.root.visible !== false;
  }
  // ---- UI: "Connections" section, directly under Replay intro (positioned by podium-live)
  const st = document.createElement('style'); st.textContent = `
#pm-conn{position:fixed;left:190px;top:150px;width:150px;box-sizing:border-box;padding:10px 8px;background:rgba(8,5,3,.72);pointer-events:auto;display:flex;flex-direction:column;gap:6px;opacity:0;transition:opacity .4s;z-index:0}
body.prophecy #pm-conn.on-stage{opacity:1}
body.pm-intro-on #pm-conn{opacity:0!important;pointer-events:none!important}
#pm-conn h4{margin:0 0 4px;font:400 12px Cinzel,'Cormorant SC',serif;letter-spacing:.2em;text-transform:uppercase;color:#c9a565;text-align:center}
#pm-conn button{font:400 12px Cinzel,'Cormorant SC',serif;letter-spacing:.1em;text-transform:uppercase;color:#a8894f;background:transparent;border:0;padding:6px 4px;cursor:pointer;text-align:center;line-height:1.25}
#pm-conn button:hover{color:#c9a565}
#pm-conn button.on{color:#e8c27a;font-weight:700}
/* eve30: radios back to the uniform gold (the connector LINES keep their colours) */
@media (max-width:600px),(max-height:450px) and (orientation:landscape){#pm-conn{left:8px;top:auto;bottom:186px;width:auto;flex-direction:row;align-items:center;padding:4px 8px}}`;
  document.head.appendChild(st);
  /* eve30: chosen two-line breaks for the long left-panel items (per language; i18n leaves the pre-translated halves alone) */
  const BRK = { en: { 'The Kingdom of God': ['The Kingdom', 'of God'], 'Revelation to Daniel': ['Revelation', 'to Daniel'], 'Historical (day for year)': ['Historical', '(day for year)'] },
    ru: { 'The Kingdom of God': ['Царство', 'Божие'], 'Revelation to Daniel': ['Откровение', 'и Даниил'], 'Historical (day for year)': ['Историческое', '(день за год)'] },
    es: { 'The Kingdom of God': ['El Reino', 'de Dios'], 'Revelation to Daniel': ['Apocalipsis', 'y Daniel'], 'Historical (day for year)': ['Histórica', '(día por año)'] } };
  const lbl = t => { const b = (BRK[window.__LANG || 'en'] || {})[t]; return b ? `<span class="brk">${b[0]}<br>${b[1]}</span>` : t; }; /* eve31: ONE flex item, so the second line stacks under the first, left-aligned (two spans sat side by side in the flex button) */
  const box = document.createElement('div'); box.id = 'pm-conn'; box.innerHTML = `<h4>Connections</h4>` + Object.entries(GROUPS).map(([id, g]) => `<button type="button" data-c="${id}" aria-pressed="false" style="--c:#${(g.col ? g.col.color : CONN.color).toString(16).padStart(6, '0')}">${lbl(g.label)}</button>`).join('');
  (ui || document.body).appendChild(box);
  const BUILD = new Audio('audio/sfx/connectors-buildup.mp3?v=20261224launch1'); BUILD.preload = 'auto'; /* eve22: file +3.3 dB (40% louder); turning a group OFF plays the build-up reversed */ const UNBUILD = new Audio('audio/sfx/connectors-builddown.mp3?v=20261224launch1'); UNBUILD.preload = 'auto'; /* eve21: build-in sound (Victor's Connectors_buildup, loudness-matched); respects the mute */
  /* eve26: both files now +8.3 dB over the original (eve23: +5.4), i.e. +2.9 dB more at the output; peaks -5.8 / -5.7 dBFS, no limiter needed. eve23: connector sounds. Output = file x element volume 1.0 (was .8) with the files +5.4 dB over eve21 (eve22: +3.3), so about +4 dB more reaches the output than in eve22 with
     peaks still at -8.7 dBFS. The OFF sound used to be the WHOLE build-up reversed, whose first ~1.5 s was the inaudible reverb tail (< -40 dB), so it seemed to do nothing;
     it is now only the audible 1.15 s, reversed. window.__connSfxLog records every call (on/off, volume, duration, whether play() was accepted). */
  /* eve23: each sound has a ready (already loading) clone waiting, so a click starts it at once instead of waiting for a fresh fetch/decode (play() resolved 2.5-7 s late in a slow headless run) */
  const POOL = new Map(), mkClone = src => { const c = src.cloneNode(); c.preload = 'auto'; try { c.load(); } catch (e) { } return c; }; setTimeout(() => [BUILD, UNBUILD].forEach(a => POOL.set(a, mkClone(a))), 800);
  window.__connSfxLog = []; const csfx = on => { const L = { on, t: Math.round(performance.now()), muted: !!(window.__v9 && !window.__v9.on) }; window.__connSfxLog.push(L); if (L.muted) return;
    try { const src = on ? BUILD : UNBUILD, a = (POOL.get(src) || src.cloneNode()); POOL.set(src, mkClone(src)); a.volume = 1; L.vol = a.volume; a.addEventListener('ended', () => (L.ended = Math.round(performance.now()) - L.t)); a.addEventListener('pause', () => (L.paused = Math.round(performance.now()) - L.t)); a.play().then(() => (L.started = Math.round(performance.now()) - L.t, L.dur = a.duration)).catch(e => (L.err = String(e && e.message))); } catch (e) { L.err = String(e); } };
  // ---- eve28: "Schools of interpretation" - a second section under Connections, same gold radio style. It only opens an explanation card;
  // the rings and everything else stay on the default (day-for-year historical) reading.
  const SCH = {
    title: 'Schools of interpretation',
    opts: [['hist', 'Historical' /* eve37: no '(day for year)' under it */], ['pret', 'Preterism'], ['fut', 'Futurism']],
    cards: {
      hist: { era: 'Schools of interpretation · shown on this timeline', title: 'Historical (day for year)', refs: 'Numbers 14:34; Ezekiel 4:6; Daniel 2, 7, 8, 9',
        ps: ['Reads the visions as a continuous outline of history from Daniel’s day to the end: Babylon, Medo-Persia, Greece, Rome, the divided kingdoms of Europe, and finally God’s kingdom, the stone that fills the earth (Dan 2:35, 44).',
          'Takes a prophetic day as a year (Num 14:34; Ezek 4:6), so the 1,260 days are 1,260 years (AD 538–1798), the 2,300 evenings and mornings reach 1844 (Dan 8:14), and the 70 weeks run from 457 BC to AD 34.',
          'The little horn of Daniel 7 rises among the ten kingdoms after Rome and speaks against the Most High for “a time and times and the dividing of time” (Dan 7:25).'],
        hist: 'This way of reading was common among Jewish and early writers (Josephus identified the fourth kingdom with Rome) and among interpreters from the Reformation onward, including Isaac Newton.' },
      pret: { era: 'Schools of interpretation', title: 'Preterism', refs: 'Daniel 2, 7, 8, 9, 11',
        ps: ['Core idea: the visions were fulfilled in the past, mostly in the centuries around the time the book is set or written, above all in the crisis under Antiochus IV.',
          'Daniel 2 and 7: the four kingdoms are usually read as Babylon, Media, Persia and Greece; the ten horns are Seleucid rulers, and the little horn is Antiochus IV Epiphanes (about 175–164 BC).',
          'Daniel 8: the 2,300 evenings and mornings are the roughly three years the Jerusalem temple was desecrated, ending with its rededication in 164 BC.',
          'Daniel 9: the 70 weeks end in the crisis of Antiochus IV around 164 BC; the anointed one who is “cut off” is often taken as the high priest Onias III (171 BC).',
          'Time periods such as “a time, times and half a time” are read as literal years, about 3½ years (167–164 BC).'],
        hist: 'The Greek writer Porphyry (3rd century AD) argued that Daniel described events up to Antiochus IV. Many modern scholars date the book to that period and read it the same way. In 1614 Luis de Alcázar’s commentary on Revelation took the same approach, reading its visions as already fulfilled in the first Christian centuries.',
        crit: ["Daniel names the kingdoms himself: the ram is “the kings of Media and Persia” (8:20), one kingdom with two horns, and the goat is Greece (8:21). Splitting Media and Persia into two kingdoms breaks the angel’s own explanation, and leaves the fourth kingdom after Greece unexplained, the place where Josephus put Rome.", "Daniel 2:44 sets God’s kingdom “in the days of these kings,” after the feet of iron and clay. No such kingdom came when Antiochus IV died in 164 BC, and Jesus still spoke of “the abomination of desolation, spoken of by Daniel” as future in His own day (Matthew 24:15), long after Antiochus.", "The little horn of Daniel 8 grows “exceeding great,” beyond the ram that was “great” and the goat that was “very great” (8:4, 8, 9). Antiochus was a lesser king: Polybius and Livy tell how a Roman envoy drew a circle in the sand around him in 168 BC and made him leave Egypt.", "The numbers do not match the Maccabean crisis: 1 Maccabees gives about three years from the temple’s defilement to its rededication (1:54; 4:52), not 2,300 days, and 490 years from a decree to rebuild Jerusalem do not end in 171 or 164 BC."], /* eve34 */
        foot: 'The timeline shown follows the default reading, the historical day-for-year reading.' },
      fut: { era: 'Schools of interpretation', title: 'Futurism', refs: 'Daniel 2, 7, 9; Revelation 13',
        ps: ['Core idea: much of the prophecy, especially the final events, still lies in the future, often tied to a coming seven-year tribulation.',
          'Daniel 2 and 7: Babylon, Medo-Persia, Greece and Rome; the ten horns become a future ten-kingdom confederacy, a revived Roman empire.',
          'The little horn is a future ruler, often called the Antichrist, who rules for a literal 3½ years.',
          'Daniel 9: the 69 weeks run to the Messiah; then comes a long gap, and the 70th week is a future seven years, split into two halves of 3½ years.',
          'Daniel 8: some read the 2,300 days as fulfilled in Antiochus IV as a foreshadowing, with a further fulfilment still to come.'],
        hist: 'This reading was set out in the late 16th century by the scholar Francisco Ribera and Cardinal Robert Bellarmine, and spread widely in the 19th century.',
        crit: ["The seventy weeks are “determined” as one block of time (9:24): seven weeks, sixty-two weeks and one week, counted one after another. Nothing in the text opens a gap of nearly two thousand years before the last week; every other time period in Scripture runs without a break.", "In Daniel 9:26–27 the one who confirms the covenant is the Messiah just named, and “in the midst of the week” sacrifice ceases. The cross, three and a half years after Jesus’ baptism, and the temple veil torn in two (Matthew 27:51) fit this without moving the week into the future.", "The little horn rises among the ten horns of the fourth beast (7:8, 24), that is, as Rome divides, and the vision runs straight on to the judgment. Daniel 2 says the iron and clay “shall not cleave one to another” (2:43): a divided state, not a revived empire. Historians such as Gibbon trace that division in the West after AD 476.", "The same day-for-year pattern that fits the seventy weeks (Numbers 14:34; Ezekiel 4:6) is set aside for the other periods, which are then read as literal days. Reading the same kind of symbol in two different ways is the weak point of this approach."], /* eve34 */
        foot: 'The timeline shown follows the default reading, the historical day-for-year reading.' },
    },
  };
  const sst = document.createElement('style'); sst.textContent = `
#pm-sch{position:fixed;left:190px;top:300px;width:170px;box-sizing:border-box;pointer-events:auto;display:flex;flex-direction:column;gap:2px;opacity:0;transition:opacity .4s;z-index:0;padding:4px 8px}
body.prophecy #pm-sch.on-stage{opacity:1}
body.pm-intro-on #pm-sch{opacity:0!important;pointer-events:none!important}
#pm-sch h4{font:400 12px 'Cormorant SC',Cinzel,'Cormorant SC',serif;letter-spacing:.22em;text-transform:uppercase;color:#8a7350;text-align:left;margin:0 0 12px;padding:0 0 4px;border-bottom:1px solid rgba(232,194,122,.18)}
#pm-sch button{display:flex;align-items:center;gap:10px;text-align:left;padding:6px 0;border:0;background:transparent;cursor:pointer;font:400 12px Cinzel,'Cormorant SC',serif;letter-spacing:.1em;text-transform:uppercase;color:#c9a565;line-height:1.25}
#pm-sch button:hover,#pm-sch button.on{color:#e8c27a}
#pm-sch button::before{content:'';flex:0 0 12px;width:12px;height:12px;box-sizing:border-box;border-radius:50%;border:1.5px solid #c9a565;background:transparent;transition:background .18s,box-shadow .18s,border-color .18s}
#pm-sch button.on::before{background:#e8c27a;border-color:#f3d48e;box-shadow:inset 0 0 0 2.5px #1a1209,0 0 6px rgba(232,194,122,.45)}
#pm-schcard{position:fixed;top:96px;right:22px;width:min(390px,calc(100vw - 44px));max-height:calc(100vh - 130px);max-height:calc(100dvh - 130px);overflow:auto;z-index:61;padding:20px 22px 18px;color:#f3e6cc;font-family:'Cormorant Garamond',Georgia,serif;
 background:linear-gradient(180deg,rgba(52,34,22,.95),rgba(22,14,9,.94));border:1px solid rgba(232,194,122,.28);border-radius:6px;box-shadow:0 18px 40px rgba(0,0,0,.6);opacity:0;transform:translateY(10px);transition:opacity .35s,transform .45s;pointer-events:none}
#pm-schcard.on{opacity:1;transform:none;pointer-events:auto}
#pm-schcard .x{position:absolute;top:8px;right:10px;background:none;border:0;color:#d6b676;font:400 26px Georgia,serif;cursor:pointer;line-height:1}
#pm-schcard .c-era{font-family:Cinzel,'Cormorant SC',serif;font-size:12.5px;letter-spacing:.24em;text-transform:uppercase;color:#c9a565}
#pm-schcard .c-title{font-family:Cinzel,'Cormorant SC',serif;font-weight:700;font-size:24px;margin:6px 0 0}
#pm-schcard .rule{height:1px;background:linear-gradient(90deg,#e8c27a,transparent);margin:12px 0}
#pm-schcard .refs{font-style:italic;font-size:15.5px;color:#e8c27a;margin-bottom:8px}
#pm-schcard p{font-size:16.5px;line-height:1.42;margin:0 0 9px;color:rgba(243,230,204,.88)}
#pm-schcard p.hist{font-size:14.5px;color:rgba(243,230,204,.7)}
#pm-schcard p.hist b{font-family:Cinzel,'Cormorant SC',serif;font-size:12.5px;letter-spacing:.16em;font-weight:600;color:#e8c27a}
#pm-schcard p.crit-h{margin-top:14px;margin-bottom:6px}
#pm-schcard p.crit{font-size:15.5px;color:rgba(243,230,204,.82)}
#pm-schcard p.note{font-size:15px;color:rgba(232,210,160,.85);border-left:2px solid rgba(232,194,122,.45);padding-left:9px}
@media (max-width:600px),(max-height:450px) and (orientation:landscape){#pm-sch{display:none}}`;
  document.head.appendChild(sst);
  const escS = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const sbox = document.createElement('div'); sbox.id = 'pm-sch'; sbox.innerHTML = `<h4>${SCH.title}</h4>` + SCH.opts.map(([id, l]) => `<button type="button" data-s="${id}" role="radio" aria-checked="${id === 'hist'}">${lbl(l)}</button>`).join('');
  (ui || document.body).appendChild(sbox);
  const scard = document.createElement('div'); scard.id = 'pm-schcard'; (ui || document.body).appendChild(scard);
  let schSel = 'hist';
  const paintSch = () => { window.__pmSchool = schSel; /* eve34: Preterism / Futurism darken the scene (podium-live darkTick) */ sbox.querySelectorAll('button').forEach(b => { const on = b.dataset.s === schSel; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); }); };
  const closeSch = () => { scard.classList.remove('on'); schSel = 'hist'; paintSch(); };
  const openSch = id => { const c = SCH.cards[id]; schSel = id; paintSch();
    scard.innerHTML = `<button class="x" title="Close (Esc)" aria-label="Close">×</button><div class="c-era">${escS(c.era)}</div><div class="c-title">${escS(c.title)}</div><div class="rule"></div><div class="refs">${escS(c.refs)}</div>` +
      c.ps.map(p => `<p>${escS(p)}</p>`).join('') + (c.hist ? `<p class="hist"><b>HISTORIANS</b> · ${escS(c.hist)}</p>` : '') + (c.crit ? `<p class="hist crit-h"><b>WHERE THIS READING FALLS SHORT</b></p>` + c.crit.map(p => `<p class="crit">${escS(p)}</p>`).join('') : '') /* eve34: critical view, from the Bible text and historians */ + (c.foot ? `<p class="note">${escS(c.foot)}</p>` : '');
    scard.querySelector('.x').addEventListener('click', closeSch); scard.classList.add('on'); };
  sbox.querySelectorAll('button').forEach(b => b.addEventListener('click', () => openSch(b.dataset.s)));
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && scard.classList.contains('on')) closeSch(); }, true); /* capture: the Prophecy key handler stops Escape before it bubbles */
  paintSch(); window.__sch = { open: openSch, close: closeSch, get sel() { return schSel; } };
  setInterval(() => { const chips = document.querySelector('#pm-ui .chips'); sbox.classList.toggle('on-stage', box.classList.contains('on-stage'));
    if (window.innerWidth > 600) { const r = box.getBoundingClientRect(); if (r.height) { sbox.style.left = box.style.left || (r.left + 'px'); sbox.style.top = Math.round(r.bottom + 14) + 'px'; sbox.style.width = Math.max(150, r.width) + 'px'; } }
    if (!document.body.classList.contains('prophecy') && scard.classList.contains('on')) closeSch(); }, 250);
  box.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => { const g = G[btn.dataset.c]; g.on = !g.on; csfx(g.on); btn.classList.toggle('on', g.on); btn.setAttribute('aria-pressed', String(g.on)); }));
  setInterval(() => { const chips = document.querySelector('#pm-ui .chips'); box.classList.toggle('on-stage', !!(chips && !chips.classList.contains('off') && document.body.classList.contains('prophecy'))); }, 250);
  let warned = false; (function loop() { try { tick(); } catch (e) { if (!warned) { warned = true; console.warn('connectors tick', e); } } requestAnimationFrame(loop); })();
  window.__conn = { CONN, GROUPS, G, get on() { return Object.values(G).some(g => g.on); }, set(v, id = 'sym') { if (!!v !== G[id].on) box.querySelector(`[data-c=${id}]`).click(); }, get k() { return G.sym.k; }, get lines() { return Object.values(G).flatMap(g => g.lines); } };
}
