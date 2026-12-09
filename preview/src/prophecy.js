// Prophecy (draft, branch prophecy-extended): the extended timeline beyond Daniel 2.
// Wide drifting shot of the statue, a non-linear timeline (eras, prophetic-period arcs, dated stops, parallel lanes per chapter),
// and a reading card per stop: Bible text first, then the Adventist reading, the history, dating notes and other Christian readings.
// The "Investigative judgment" switch is a temporary draft control so the two framings of 1844 can be compared.
import * as THREE from 'three';
import { gsap } from 'gsap';
const V = '20261209p1';
export async function createProphecy({ world, director, history, ui, params }) {
  const D = await fetch('data/prophecy.json?v=' + V).then(r => r.json());
  { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'src/prophecy.css?v=' + V; document.head.appendChild(l); }
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const $ = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
  const st = { active: false, cur: 'intro', ij: params.get('ij') !== '0', lanes: new Set(D.lanes.map(l => l.id)), t0: 0 };
  try { const s = localStorage.getItem('dan2-proph-ij'); if (s !== null && !params.has('ij')) st.ij = s === '1'; } catch (e) { }
  // ---------- scale: piecewise year → 0..1 (eras spaced for reading)
  const S = D.scale; const X = y => { if (y <= S[0][0]) return 0; for (let i = 1; i < S.length; i++) if (y <= S[i][0]) { const [y0, f0] = S[i - 1], [y1, f1] = S[i]; return f0 + (f1 - f0) * (y - y0) / (y1 - y0); } return 1; };
  const pct = y => (X(y) * 100).toFixed(3) + '%';
  const stops = D.stops, byId = Object.fromEntries(stops.map(s => [s.id, s]));
  const order = ['intro', ...stops.map(s => s.id)];
  const ICON = k => k && ['lion', 'bear', 'leopard', 'fourth', 'ram', 'goat'].includes(k) ? `data/beasts/line/${k}.png` : null;
  const yr = y => y < 0 ? `${-y} BC` : `AD ${y}`;

  // ---------- DOM
  const btn = $(`<button data-act="prophecy" class="pr-mode" title="The extended timeline: Daniel 2, 7, 8, 9, 11 and 12">Prophecy</button>`);
  const histBtn = ui.root.querySelector('.modes [data-act=history]'); histBtn.after(btn);
  const root = $(`<div id="proph" aria-hidden="true">
    <header class="pr-head"><div class="eyebrow">Daniel 2 · 7 · 8 · 9 · 11 · 12</div><h1>Prophecy</h1><div class="sub">The timeline beyond the statue · one Adventist reading</div></header>
    <div class="pr-draft" title="Temporary draft control"><span class="tag">Draft</span><span class="lbl">Investigative judgment</span><button type="button" class="sw" role="switch"><i></i></button><b class="state"></b></div>
    <aside class="pr-card"><div class="pc-scroll"></div><nav class="pc-nav"><button type="button" class="pc-prev" aria-label="Previous stop">‹</button><span class="pc-n"></span><button type="button" class="pc-next" aria-label="Next stop">›</button></nav></aside>
    <section class="pr-tl">
      <div class="pr-bar"><div class="pr-chips"><span class="pr-chips-l">Lanes</span>${D.lanes.map(l => `<button type="button" data-lane="${l.id}" class="on">${esc(l.name)}</button>`).join('')}</div>
        <div class="pr-tools"><button type="button" class="pr-num">How the numbers work</button><span class="pr-scale">Eras spaced for reading — not to scale</span></div></div>
      <div class="pr-track">
        <svg class="pr-arcs" viewBox="0 0 1000 150" preserveAspectRatio="none"></svg><div class="pr-arcl"></div>
        <div class="pr-eras"></div><div class="pr-axis"></div><div class="pr-lanes"></div>
      </div>
    </section></div>`);
  document.body.appendChild(root);
  const q = s => root.querySelector(s), card = q('.pr-card'), scroll = q('.pc-scroll');

  // eras band
  q('.pr-eras').innerHTML = D.eras.map(e => `<div class="pr-era m-${e.metal}" data-go="${e.id === 'divided' ? 'divided' : e.id === 'kingdom' ? 'coming' : e.id}" style="left:${pct(e.from)};width:calc(${pct(e.to)} - ${pct(e.from)})"><b>${esc(e.name)}</b>${X(e.to) - X(e.from) > .09 ? `<span>${esc(e.dates)}</span>` : ''}</div>`).join('');
  // arcs
  const AH = 150, base = AH - 2;
  function drawArcs() {
    const svg = q('.pr-arcs'), lab = q('.pr-arcl'); svg.innerHTML = ''; lab.innerHTML = '';
    D.periods.forEach(p => {
      const x1 = X(p.from) * 1000, x2 = X(p.to) * 1000, h = p.h, k = 1.33;
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M${x1} ${base} C${x1} ${base - h * k} ${x2} ${base - h * k} ${x2} ${base}`); path.setAttribute('stroke', p.color); path.setAttribute('class', 'arc'); path.dataset.p = p.id; svg.appendChild(path);
      const hit = path.cloneNode(); hit.setAttribute('class', 'arc-hit'); hit.dataset.p = p.id; svg.appendChild(hit);
      const lbl = p.ijLabel ? p.ijLabel[st.ij ? 'on' : 'off'] : p.label;
      lab.appendChild($(`<button type="button" class="pr-al${p.small ? ' small' : ''}" data-p="${p.id}" style="left:${((X(p.from) + X(p.to)) / 2 * 100).toFixed(2)}%;top:${((base - h) / AH * 100).toFixed(2)}%;--c:${p.color}"><b>${esc(lbl)}</b>${p.small ? '' : `<i>${esc(p.sub)}</i>`}</button>`));
    });
  }
  // axis + stops
  q('.pr-axis').innerHTML = `<div class="ax-line"></div>` + stops.map((s, i) => `<button type="button" class="pr-stop r${s.row} m-${(D.eras.find(e => e.id === s.era) || {}).metal}" data-go="${s.id}" style="left:${pct(s.year)}"><span class="dot"></span><span class="t"><em>${esc(s.id === 'coming' ? '?' : yr(s.year))}</em><b>${esc(s.short || s.title)}</b></span></button>`).join('')
;
  // lanes
  function drawLanes() {
    q('.pr-lanes').innerHTML = D.lanes.filter(l => st.lanes.has(l.id)).map(l => `<div class="pr-lane" data-lane="${l.id}"><div class="ln-name"><b>${esc(l.name)}</b><i>${esc(l.sub)}</i></div>${l.cells.filter(c => !c[5] || (c[5] === 'on') === st.ij).map(c => { const ic = ICON(c[4]); return `<button type="button" class="pr-cell${c[4] && !ic ? ' m-' + c[4] : ''}${ic ? ' has-ic' : ''}" data-go="${c[3]}" style="left:${pct(c[0])};width:calc(${pct(c[1])} - ${pct(c[0])})" title="${esc(c[2])}">${ic ? `<img src="${ic}" alt="">` : ''}<span>${esc(c[2])}</span></button>`; }).join('')}</div>`).join('');
    root.classList.toggle('few-lanes', st.lanes.size < 4);
  }
  drawArcs(); drawLanes();
  new ResizeObserver(() => root.style.setProperty('--tlh', q('.pr-tl').offsetHeight + 'px')).observe(q('.pr-tl'));

  // ---------- card
  const verses = vs => (vs || []).map(v => `<blockquote class="pc-v"><p>“${esc(v.text)}”</p><cite>${esc(v.ref)}</cite></blockquote>`).join('');
  const paras = ps => (ps || []).map(p => `<p>${esc(p)}</p>`).join('');
  function view(id) {
    if (id === 'intro') return { ...D.intro, date: 'Start here' };
    if (id === 'numbers') return { ...D.numbers, date: 'Key' };
    if (id.startsWith('p')) { const p = D.periods.find(x => x.id === id); return periodView(p); }
    const s = byId[id]; if (!s) return null; const o = s.ij ? s.ij[st.ij ? 'on' : 'off'] : {}; return { ...s, ...o };
  }
  function periodView(p) {
    const go = { p70: 'stephen', p69: 'baptism', p1: 'cross', p2300: 'y1844', p1260: 'papal', p1290: 'y1798', p1335: 'y1844' }[p.id];
    const m = D.numbers.math.find(r => r[0].replace(/[^0-9]/g, '').startsWith(p.label.replace(/[^0-9]/g, '').slice(0, 2))) || null;
    return { id: p.id, title: p.ijLabel ? p.ijLabel[st.ij ? 'on' : 'off'] : p.label, kicker: `${p.sub} · ${yr(p.from)} → ${yr(p.to)}`, date: 'Time period', reading: [`${p.label.replace(/ ·.*/, '')}: from ${yr(p.from)} to ${yr(p.to)}${p.from < 0 && p.to > 0 ? ' (there is no year zero)' : ''}.`], math: m ? [m] : null, goto: go };
  }
  function render() {
    const id = st.cur, d = view(id); if (!d) return;
    const s = byId[id] || {};
    let h = `<div class="pc-date">${esc(d.date || '')}</div><h2>${esc(d.title)}</h2><div class="pc-kick">${esc(d.kicker || '')}</div><div class="rule"></div>`;
    h += verses(d.verses);
    if (d.reading) h += `<h3>The reading</h3>${paras(d.reading)}`;
    if (id === 'coming' && !st.ij && s.ijExtra) h += `<p class="pc-ij">${esc(s.ijExtra.off)}</p>`;
    if (d.howto) h += `<ul class="pc-how">${d.howto.map(x => `<li>${esc(x)}</li>`).join('')}</ul><button type="button" class="pc-act" data-go="babylon">Start at Babylon ›</button> <button type="button" class="pc-act ghost" data-go="numbers">How the numbers work</button>`;
    if (d.math) h += `<table class="pc-math">${d.math.map(r => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</table>`;
    if (d.parallels && d.parallels.length) h += `<h3>Parallels</h3><div class="pc-par">${d.parallels.map(p => { const ic = ICON(p[3]); return `<div class="pp">${ic ? `<img src="${ic}" alt="">` : p[3] ? `<span class="chip m-${p[3]}"></span>` : '<span class="chip none"></span>'}<b>${esc(p[0])}</b><span>${esc(p[1])}</span><cite>${esc(p[2])}</cite></div>`; }).join('')}</div>`;
    if (d.history && d.history.length) h += `<h3>In history</h3><ul class="pc-hist">${d.history.map(x => `<li><em>${esc(x[0])}</em><span>${esc(x[1])}</span>${x[2] != null ? `<button type="button" class="pc-h" data-ev="${x[2]}" title="Open this event in History">History ›</button>` : ''}</li>`).join('')}</ul>`;
    if (d.note) h += `<div class="pc-note"><b>Dating note</b> ${esc(d.note)}</div>`;
    if (d.others) h += `<details class="pc-oth"><summary>Other Christian readings</summary><p>${esc(d.others)}</p></details>`;
    if (d.goto) h += `<button type="button" class="pc-act" data-go="${d.goto}">Go to ${esc(view(d.goto).title)} ›</button>`;
    if (s.action === 'stone') h += `<button type="button" class="pc-act" data-do="stone">Let the stone fall ›</button>`;
    if (s.action === 'cleave') h += `<button type="button" class="pc-act ghost" data-do="cleave">They shall not cleave</button>`;
    scroll.innerHTML = h; scroll.scrollTop = 0;
    const k = order.indexOf(id); q('.pc-n').textContent = k >= 0 ? `${k} / ${order.length - 1}` : '—';
    q('.pc-prev').disabled = k <= 0; q('.pc-next').disabled = k < 0 || k >= order.length - 1;
    root.querySelectorAll('[data-go]').forEach(b => b.classList.toggle('cur', b.dataset.go === id && !b.closest('.pr-card')));
    root.querySelectorAll('[data-p]').forEach(b => b.classList.toggle('cur', b.dataset.p === id || (!id.startsWith('p') && (s.period === b.dataset.p))));
    card.classList.remove('in'); void card.offsetWidth; card.classList.add('in');
    // statue: the stop's metal glows, the rest sinks back
    const sec = id.startsWith('p') ? null : s.sec; hl(sec == null ? -1 : sec);
  }
  function hl(idx) { director.list.forEach((sec, i) => gsap.to(sec.userData, { hl: i === idx ? 1 : 0, dim: idx >= 0 && idx < 5 && i !== idx ? .7 : 0, duration: .7, overwrite: 'auto' })); }
  function go(id) { if (!id) return; st.cur = id; render(); }
  const step = d => { const k = order.indexOf(st.cur); go(order[Math.max(0, Math.min(order.length - 1, (k < 0 ? 0 : k) + d))]); };

  // ---------- events
  root.addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; }
    const p = e.target.closest('[data-p]'); if (p) { go(p.dataset.p); return; }
    const l = e.target.closest('.pr-chips [data-lane]'); if (l) { const id = l.dataset.lane; st.lanes.has(id) ? st.lanes.delete(id) : st.lanes.add(id); l.classList.toggle('on', st.lanes.has(id)); drawLanes(); render(); return; }
    if (e.target.closest('.pr-num')) { go('numbers'); return; }
    if (e.target.closest('.pc-prev')) { step(-1); return; } if (e.target.closest('.pc-next')) { step(1); return; }
    if (e.target.closest('.pr-draft .sw')) { setIJ(!st.ij); return; }
    const ev = e.target.closest('[data-ev]'); if (ev) { openHistory(+ev.dataset.ev); return; }
    const a = e.target.closest('[data-do]'); if (a) { if (a.dataset.do === 'stone') { exit(); director.playStone(); } else if (window.v16 && v16.openCleave) v16.openCleave(); }
  });
  q('.pr-arcs').addEventListener('click', e => { const p = e.target.closest('[data-p]'); if (p) go(p.dataset.p); });
  addEventListener('keydown', e => { if (!st.active || e.target.closest && e.target.closest('input,textarea')) return; if (e.key === 'ArrowRight') { step(1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); } else if (e.key === 'Escape' && !document.querySelector('#cleave.on')) exit(); }, true);
  function setIJ(on) { st.ij = on; try { localStorage.setItem('dan2-proph-ij', on ? '1' : '0'); } catch (e) { } const sw = q('.pr-draft'); sw.classList.toggle('on', on); q('.pr-draft .sw').setAttribute('aria-checked', on); q('.pr-draft .state').textContent = on ? 'On' : 'Off'; drawArcs(); drawLanes(); render(); }
  // leaving through the main mode buttons
  ui.root.querySelector('.modes').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && st.active && b.dataset.act !== 'prophecy') exit(true); }, true);
  function openHistory(i) { exit(); setTimeout(() => { const hb = ui.root.querySelector('.modes [data-act=history]'); hb && hb.click(); setTimeout(() => { if (window.__prologue && window.v16 && v16.crawl && v16.crawl.skip) v16.crawl.skip(); history.goTo(i); }, 900); }, 50); }

  // ---------- camera: wide shot, slow drift around the statue
  const goalP = new THREE.Vector3(), goalT = new THREE.Vector3(), off = { x: 0, y: 0 };
  function frame(t) {
    const dist = +(params.get('pdist') || 275), ang = .3 * Math.sin((t - st.t0) * .04) + .08; // slow ±17° drift around the statue
    goalP.set(Math.sin(ang) * dist, 52, Math.cos(ang) * dist); goalT.set(0, 50, 0);
  }
  function setOffset(k) { // shift the picture: statue left of the card, above the timeline
    const cam = world.camera, w = innerWidth, h = innerHeight, tl = q('.pr-tl').offsetHeight || 470;
    const gx = w * .135, gy = Math.max(0, (tl - 60) * .5 - 20); off.x += (gx * k - off.x) * .08; off.y += (gy * k - off.y) * .08;
    if (Math.abs(off.x) < .5 && Math.abs(off.y) < .5 && k === 0) { off.x = off.y = 0; cam.clearViewOffset(); return; }
    cam.setViewOffset(w, h, off.x, off.y, w, h);
  }
  function update(t, dt) {
    if (!st.active) { if (off.x || off.y) setOffset(0); return; } frame(t); const a = 1 - Math.exp(-dt * (st.glide > 0 ? .9 : 2.2)); if (st.glide > 0) st.glide -= dt;
    world.camera.position.lerp(goalP, a); world.controls.target.lerp(goalT, a); setOffset(1);
  }
  function enter() {
    if (st.active) return; if (history.active) history.exit(); if (director.state === 'stone' || director.state === 'focus') director.reset(true);
    st.active = true; st.t0 = performance.now() / 1000; st.glide = 2.5; document.body.classList.add('prophecy'); root.classList.add('on'); root.setAttribute('aria-hidden', 'false');
    const map = world.scene.getObjectByName('historyMap'); if (map) { st.mapVis = map.visible; map.visible = false; }
    director.hold = true; director.historyMode = false; world.controls.enabled = false; world.controls.autoRotate = false; ui.hidePanel(); ui.setCaption('');
    ui.root.querySelectorAll('.modes button').forEach(b => b.classList.toggle('on', b === btn));
    window.__clearHL && window.__clearHL(); setIJ(st.ij); go(st.cur || 'intro');
  }
  function exit(silent) {
    if (!st.active) return; st.active = false; document.body.classList.remove('prophecy'); root.classList.remove('on'); root.setAttribute('aria-hidden', 'true'); btn.classList.remove('on');
    const map = world.scene.getObjectByName('historyMap'); if (map && st.mapVis !== undefined) map.visible = st.mapVis;
    director.hold = false; world.controls.enabled = true; hl(-1); if (!silent) { director.assemble(); ui.setMode('assembled'); }
  }
  ui.on('prophecy', () => (st.active ? null : enter()));
  if (params.get('mode') === 'prophecy') { enter(); if (params.get('stop')) go(params.get('stop')); }
  return { enter, exit, update, go, setIJ, st, get active() { return st.active; }, X, D };
}
