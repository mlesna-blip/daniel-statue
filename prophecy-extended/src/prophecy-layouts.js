// Prophecy draft, round 2: alternative layouts that share data/prophecy.json with the Timeline.
//   journey — a guided walk: one stop at a time, one large verse, years counting between stops, "Go deeper" for the full card
//   visions — pick an era; Daniel 2, 7, 8, 11 and Revelation show their symbol for it side by side (icons light, verses open)
//   numbers — the time spans made tangible: 70 week-tiles on a dial, the 2,300 years with the 490 "cut off", the 3½ "times"
import { gsap } from 'gsap';
export async function createLayouts(A) {
  const { esc, $, root, D, byId } = A;
  const first = t => { const m = String(t || '').match(/^.*?[.!?](\s|$)/); return m ? m[0].trim() : String(t || ''); };
  const verseOf = id => { const d = A.view(id); return d && d.verses && d.verses[0]; };
  const METAL = { babylon: 'gold', persia: 'silver', greece: 'bronze', rome: 'iron', divided: 'clay', kingdom: 'stone' };
  const iconOf = id => { const s = byId[id]; if (!s || !s.parallels) return null; const p = s.parallels.find(p => A.ICON(p[3])); return p ? A.ICON(p[3]) : null; };
  // astronomical-year helpers: counts start in autumn (Adventist reckoning), no year zero when shown
  const showYear = a => a >= 1 ? `AD ${Math.floor(a)}` : `${1 - Math.floor(a)} BC`;

  // =========================================================== JOURNEY
  function journey() {
    const el = $(`<section class="lay lay-journey">
      <div class="jr-glyph"><img alt=""></div>
      <div class="jr-stage">
        <div class="jr-kick"></div>
        <div class="jr-year"><span class="n"></span></div>
        <div class="jr-gap"></div>
        <h2 class="jr-title"></h2>
        <blockquote class="jr-verse"><p></p><cite></cite></blockquote>
        <p class="jr-line"></p>
        <div class="jr-acts"><button type="button" class="jr-deep" data-deep="">Go deeper</button><button type="button" class="jr-prev" aria-label="Back">‹</button><button type="button" class="jr-next">Next stop ›</button></div>
      </div>
      <nav class="jr-thread">${A.order.map((id, i) => { const s = byId[id]; return `<button type="button" data-go="${id}" class="jt" style="--i:${i}"><span class="d m-${s ? METAL[s.era] : 'none'}"></span><span class="l">${esc(s ? (s.short || s.title) : 'Start')}</span></button>`; }).join('')}<div class="jt-line"><i></i></div></nav>
      <div class="jr-hint">Scroll or use ← → to travel through time</div>
    </section>`);
    root.appendChild(el); const q = s => el.querySelector(s);
    let prevYear = null, yearT = null, wheelAt = 0;
    const yearOf = id => { const s = byId[id]; return s && s.id !== 'coming' ? s.year : null; };
    function onGo(id) {
      const d = A.view(id); if (!d) return; const s = byId[id];
      el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
      q('.jr-kick').textContent = s ? `${s.date} · ${d.kicker || ''}` : (d.kicker || '');
      const y = yearOf(id), yn = q('.jr-year .n'); if (yearT) cancelAnimationFrame(yearT);
      if (y == null) { yn.textContent = id === 'coming' ? 'Day and hour unknown' : (id === 'intro' ? 'Daniel 2 → Revelation' : d.date || ''); yn.parentElement.classList.toggle('small', true); }
      else { yn.parentElement.classList.remove('small'); const from = prevYear == null ? y : prevYear, o = { v: from };
        { const dur = Math.min(2.2, .6 + Math.abs(y - from) / 900) * 1000, t0 = performance.now(), v0 = o.v; const tick = () => { const k = Math.min(1, (performance.now() - t0) / dur), e = 1 - (1 - k) * (1 - k), r = Math.round(v0 + (y - v0) * e); yn.textContent = r === 0 ? 'AD 1' : A.yr(r); yearT = k < 1 ? requestAnimationFrame(tick) : null; }; tick(); } }
      const gap = q('.jr-gap'); if (y != null && prevYear != null && y !== prevYear) { const n = Math.abs(y - prevYear) - (y > 0 && prevYear < 0 || y < 0 && prevYear > 0 ? 1 : 0); gap.textContent = `${y > prevYear ? '+' : '−'} ${n.toLocaleString('en-US')} years`; gap.classList.add('on'); } else gap.classList.remove('on');
      if (y != null) prevYear = y;
      q('.jr-title').textContent = d.title;
      const v = d.verses && d.verses[0]; q('.jr-verse').hidden = !v; if (v) { q('.jr-verse p').textContent = `“${v.text}”`; q('.jr-verse cite').textContent = v.ref; }
      q('.jr-line').textContent = d.reading ? first(d.reading[0]) + (d.reading[0].length > first(d.reading[0]).length + 4 ? '' : '') : '';
      q('.jr-verse').classList.toggle('long', !!v && v.text.length > 260);
      const ic = iconOf(id), g = q('.jr-glyph'); g.classList.toggle('on', !!ic); if (ic) g.querySelector('img').src = ic;
      const k = A.order.indexOf(id); el.querySelectorAll('.jt').forEach((b, i) => { b.classList.toggle('cur', i === k); b.classList.toggle('past', i < k); });
      q('.jt-line i').style.width = (k / (A.order.length - 1) * 100) + '%';
      q('.jr-prev').disabled = k <= 0; q('.jr-next').disabled = k >= A.order.length - 1; q('.jr-next').textContent = k <= 0 ? 'Begin the journey ›' : 'Next stop ›';
    }
    el.addEventListener('click', e => { if (e.target.closest('.jr-next')) A.step(1); else if (e.target.closest('.jr-prev')) A.step(-1); });
    addEventListener('wheel', e => { if (!A.st.active || A.st.layout !== 'journey' || (e.target.closest && e.target.closest('.pr-deep'))) return; const now = performance.now(); if (now - wheelAt < 900 || Math.abs(e.deltaY) < 8) return; wheelAt = now; A.step(e.deltaY > 0 ? 1 : -1); }, { passive: true });
    return { el, onGo, show() { prevYear = null; }, frame: () => ({ x: .25, y: -.02 }) };
  }

  // =========================================================== VISIONS
  function visions() {
    const ERAS = [['babylon', 'Babylon', '605–539 BC', ['babylon']], ['persia', 'Medo-Persia', '539–331 BC', ['persia']], ['greece', 'Greece', '331–168 BC', ['greece']], ['rome', 'Rome', '168 BC – AD 476', ['rome']], ['divided', 'Divided · Papal Rome', 'AD 476 – 1798', ['divided', 'papal']], ['kingdom', 'The Kingdom', 'Day and hour unknown', ['coming']]];
    const el = $(`<section class="lay lay-visions">
      <div class="vs-top"><div class="vs-l">Choose an era — every vision covers it</div><nav class="vs-eras">${ERAS.map(([k, n]) => `<button type="button" data-era="${k}" class="coin" title="${esc(n)}"><span class="m-${METAL[k]}"></span><b>${esc(n)}</b></button>`).join('')}</nav></div>
      <div class="vs-head"><div class="vs-dates"></div><h2></h2><p class="vs-sum"></p></div>
      <div class="vs-cards"></div>
      <div class="vs-acts"><button type="button" class="vs-deep" data-deep="">Full reading</button><span class="vs-note">Tap a vision to read its verse</span></div>
    </section>`);
    root.appendChild(el); const q = s => el.querySelector(s); let cur = null;
    function pick(k, fromGo) {
      const E = ERAS.find(e => e[0] === k); if (!E) return; const changed = cur !== k; cur = k;
      el.querySelectorAll('.coin').forEach(b => b.classList.toggle('on', b.dataset.era === k));
      const ids = E[3], s0 = A.view(ids[0]); q('.vs-dates').textContent = E[2]; q('.vs-head h2').textContent = E[1];
      q('.vs-sum').textContent = `${s0.kicker}. ${first(s0.reading && s0.reading[0])}`; q('.vs-deep').dataset.deep = ids[ids.length - 1];
      if (changed) {
        const seen = new Set(), cards = [];
        ids.forEach(id => (A.view(id).parallels || []).forEach(p => { const key = p[0] + p[1]; if (seen.has(key) || cards.length >= 6) return; seen.add(key); cards.push([id, p]); }));
        q('.vs-cards').innerHTML = cards.map(([id, p], i) => { const ic = A.ICON(p[3]); const metal = !ic && p[3] ? p[3] : null; const num = (p[0].match(/\d+/) || [''])[0];
          return `<article class="vc${ic ? ' has-ic' : ''}" style="--d:${i * 90}ms" data-id="${id}"><div class="vc-sym">${ic ? `<img src="${ic}" alt="">` : metal ? `<span class="disc m-${metal}"></span>` : `<span class="num">${esc(num || p[0][0])}</span>`}</div>
            <div class="vc-ch">${esc(p[0])}</div><h3>${esc(p[1])}</h3>${p[4] ? `<blockquote><p>“${esc(p[4].text)}”</p><cite>${esc(p[4].ref)}</cite></blockquote>` : `<cite class="vc-ref">${esc(p[2])}</cite>`}</article>`; }).join('');
        q('.vs-cards').dataset.n = cards.length; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
      }
      if (!fromGo && !ids.includes(A.st.cur)) A.go(ids[0]);
    }
    const eraOf = id => { const s = byId[id]; if (!s) return 'babylon'; return s.era === 'kingdom' ? 'kingdom' : s.era; };
    el.addEventListener('click', e => { const c = e.target.closest('.coin'); if (c) { pick(c.dataset.era); return; } const v = e.target.closest('.vc'); if (v) { const was = v.classList.contains('open'); el.querySelectorAll('.vc.open').forEach(x => x.classList.remove('open')); if (!was) v.classList.add('open'); } });
    const step = d => { const i = ERAS.findIndex(e => e[0] === cur); pick(ERAS[Math.max(0, Math.min(ERAS.length - 1, i + d))][0]); };
    return { el, onGo: id => pick(eraOf(id), true), show() { cur = null; if (!byId[A.st.cur]) A.go('babylon'); else pick(eraOf(A.st.cur), true); },
      onKey: e => { if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { step(1); return true; } if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { step(-1); return true; } return false; }, onIJ() { const k = cur; cur = null; pick(k, true); },
      frame: () => ({ x: .3, y: -.01 }), cam: c => ({ dist: Math.max(c.dist, 225), ty: 50 + (c.ty - 50) * .5 }) };
  }

  // =========================================================== NUMBERS
  function numbers() {
    const NS = 'http://www.w3.org/2000/svg';
    const PIECES = {
      w70: { tab: '70 weeks', title: 'Seventy weeks', ref: 'Daniel 9:24–27', max: 490, unit: 'years', segs: 70, per: 7, toYear: p => showYear(-455.25 + p),
        groups: [[0, 7, 'g7'], [7, 69, 'g62'], [69, 70, 'g1']],
        ms: [[0, 'decree', 'The count begins', 'The decree to restore and build Jerusalem'], [49, null, '7 weeks · 49 years', 'The street and the wall built again “in troublous times” (Daniel 9:25)'], [483, 'baptism', '69 weeks · 483 years', '“Unto the Messiah the Prince”'], [486.5, 'cross', 'In the midst of the week', '“Messiah be cut off, but not for himself”'], [490, 'stephen', '70 weeks · 490 years', 'The time “determined upon thy people” ends']] },
      d2300: { tab: '2,300 days', title: 'Two thousand three hundred days', ref: 'Daniel 8:14', max: 2300, unit: 'years', segs: 23, per: 100, toYear: p => showYear(-455.25 + p), cut: 490,
        ms: [[0, 'decree', 'One starting point', '457 BC starts both the 2,300 and the 70 weeks'], [490, 'stephen', '490 years cut off', '“Seventy weeks are determined” — literally “cut off” (Daniel 9:24)'], [2300, 'y1844', null, null]] },
      t1260: { tab: '1,260 years', title: 'A time, times and half a time', ref: 'Daniel 7:25 · Revelation 12:6, 14', max: 1260, unit: 'years', toYear: p => `AD ${Math.floor(538 + p)}`,
        ms: [[0, 'papal', 'The little horn rules', 'AD 538: the Ostrogoths leave Rome'], [1260, 'y1798', '1,260 years end', 'AD 1798: the pope is taken captive']] },
    };
    const el = $(`<section class="lay lay-numbers">
      <nav class="nm-tabs">${Object.entries(PIECES).map(([k, p]) => `<button type="button" data-piece="${k}">${esc(p.tab)}</button>`).join('')}</nav>
      <div class="nm-stage"><svg class="nm-dial" viewBox="0 0 600 600"></svg><div class="nm-times"></div>
        <div class="nm-center"><div class="nm-y"></div><div class="nm-c"></div><div class="nm-k"></div></div></div>
      <aside class="nm-side"><div class="nm-ref"></div><h2></h2><div class="nm-ms"><div class="nm-mt"></div><blockquote><p></p><cite></cite></blockquote><p class="nm-md"></p><button type="button" class="nm-open">Read this stop ›</button></div>
        <div class="nm-ctl"><button type="button" class="nm-play">▶ Play</button><input type="range" min="0" max="490" step="0.5" value="0" aria-label="Scrub the years"><span class="nm-hint">Drag the dial or the slider</span></div>
        <details class="nm-key"><summary>Why days become years</summary><div class="nm-keyb"></div></details></aside>
    </section>`);
    root.appendChild(el); const q = s => el.querySelector(s), svg = q('.nm-dial'), range = q('input[type=range]');
    let key = 'w70', P = PIECES.w70, prog = 0, msShown = -1, play = null;
    const arc = (r0, r1, a0, a1) => { const p = (r, a) => [300 + r * Math.cos(a), 300 + r * Math.sin(a)], L = a1 - a0 > Math.PI ? 1 : 0, [x0, y0] = p(r1, a0), [x1, y1] = p(r1, a1), [x2, y2] = p(r0, a1), [x3, y3] = p(r0, a0);
      return `M${x0} ${y0} A${r1} ${r1} 0 ${L} 1 ${x1} ${y1} L${x2} ${y2} A${r0} ${r0} 0 ${L} 0 ${x3} ${y3}Z`; };
    const ang = f => -Math.PI / 2 + f * Math.PI * 2;
    function build() {
      svg.innerHTML = ''; q('.nm-times').innerHTML = ''; el.dataset.piece = key;
      const add = (tag, at, parent = svg) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); parent.appendChild(n); return n; };
      add('circle', { cx: 300, cy: 300, r: 286, class: 'halo' }); add('circle', { cx: 300, cy: 300, r: 196, class: 'inner' });
      if (P.segs) {
        const g = add('g', { class: 'tiles' }), gap = key === 'w70' ? .006 : .004;
        for (let i = 0; i < P.segs; i++) {
          const f0 = i / P.segs, f1 = (i + 1) / P.segs, grp = P.groups ? (P.groups.find(x => i >= x[0] && i < x[1]) || [])[2] : '';
          const lift = P.cut && (i + 1) * P.per <= P.cut + 1e-6 ? 1 : 0;
          if (key === 'w70' && i === 69) { const m = (f0 + f1) / 2; add('path', { d: arc(212, 268, ang(f0 + gap), ang(m - gap / 2)), class: 'tile g1', 'data-a': i * 7, 'data-b': i * 7 + 3.5 }, g); add('path', { d: arc(212, 268, ang(m + gap / 2), ang(f1 - gap)), class: 'tile g1', 'data-a': i * 7 + 3.5, 'data-b': i * 7 + 7 }, g); continue; }
          add('path', { d: arc(212 + lift * 22, 268 + lift * 22, ang(f0 + gap), ang(f1 - gap)), class: `tile ${grp || ''}${lift ? ' cut' : ''}`, 'data-a': i * P.per, 'data-b': (i + 1) * P.per }, g);
        }
        if (P.cut) { const f = P.cut / P.max - (P.cut % P.per) / P.max; add('path', { d: arc(212 + 22, 268 + 22, ang(f + .004), ang(P.cut / P.max - .002)), class: 'tile cut part', 'data-a': f * P.max, 'data-b': P.cut }, svg.querySelector('.tiles')); }
        // milestone ticks
        P.ms.forEach(m => { const a = ang(m[0] / P.max); add('line', { x1: 300 + 200 * Math.cos(a), y1: 300 + 200 * Math.sin(a), x2: 300 + 206 * Math.cos(a), y2: 300 + 206 * Math.sin(a), class: 'mtick' }); });
        add('circle', { r: 13, class: 'knob', cx: 300, cy: 300 - 240 });
      } else {
        // 1,260: one time, two times, half a time — 3½ discs that fill
        q('.nm-times').innerHTML = [['a time', 360, 1], ['times', 360, 1], ['', 360, 1], ['half a time', 180, .5]].map(([l, n, f], i) => `<div class="tm${f < 1 ? ' half' : ''}" data-i="${i}"><div class="disc"><i></i></div><b>${l}</b><span>${n} days</span></div>`).join('');
      }
      range.max = P.max; range.step = P.max > 1000 ? 1 : .5; q('.nm-ref').textContent = P.ref; q('.nm-side h2').textContent = P.title;
      q('.nm-keyb').innerHTML = `<p>${esc(D.numbers.reading[0])}</p><p>${esc(D.numbers.reading[1])}</p>`;
      el.querySelectorAll('[data-piece]').forEach(b => b.classList.toggle('on', b.dataset.piece === key)); msShown = -1; set(prog = 0, true);
    }
    function set(p, quiet) {
      prog = Math.max(0, Math.min(P.max, p)); range.value = prog;
      if (P.segs) {
        svg.querySelectorAll('.tile').forEach(t => { const a = +t.dataset.a, b = +t.dataset.b; const f = Math.max(0, Math.min(1, (prog - a) / (b - a))); t.style.setProperty('--f', f); t.classList.toggle('lit', f >= .999); t.classList.toggle('part', f > 0 && f < .999); });
        const a = ang(prog / P.max), kb = svg.querySelector('.knob'); kb.setAttribute('cx', 300 + 240 * Math.cos(a)); kb.setAttribute('cy', 300 + 240 * Math.sin(a));
      } else {
        el.querySelectorAll('.tm').forEach((t, i) => { const f = Math.max(0, Math.min(1, (prog - i * 360) / (i === 3 ? 180 : 360))); t.style.setProperty('--f', f); t.classList.toggle('lit', f >= .999); });
      }
      q('.nm-y').textContent = P.toYear(prog);
      const wk = key === 'w70' ? `Week ${Math.min(70, Math.floor(prog / 7) + (prog >= 490 ? 0 : 1))} of 70` : key === 'd2300' ? `Day ${Math.floor(prog).toLocaleString('en-US')} of 2,300` : `Day ${Math.floor(prog).toLocaleString('en-US')} of 1,260`;
      q('.nm-c').textContent = wk; q('.nm-k').textContent = `${Math.floor(prog).toLocaleString('en-US')} ${prog === 1 ? 'year' : 'years'} — one day for each year`;
      let mi = 0; P.ms.forEach((m, i) => { if (prog >= m[0] - .01) mi = i; }); if (mi !== msShown) showMs(mi, quiet);
    }
    function showMs(i, quiet) {
      msShown = i; const m = P.ms[i], d = m[1] ? A.view(m[1]) : null, v = d && d.verses && d.verses[0];
      const box = q('.nm-ms'); box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
      q('.nm-mt').textContent = m[2] || (d && d.title) || ''; q('.nm-md').textContent = m[3] || (d && first(d.reading && d.reading[0])) || '';
      const vv = key === 'w70' && i === 1 ? verseOf('decree') : v; q('.nm-ms blockquote').hidden = !vv; if (vv) { q('.nm-ms blockquote p').textContent = `“${vv.text}”`; q('.nm-ms cite').textContent = vv.ref; }
      q('.nm-open').hidden = !m[1]; q('.nm-open').dataset.id = m[1] || '';
      if (m[1] && !quiet && A.st.cur !== m[1]) { skipGo = true; A.go(m[1]); skipGo = false; }
    }
    let skipGo = false, drag = false;
    const fromEvent = e => { const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 600 - 300, y = (e.clientY - r.top) / r.height * 600 - 300; let f = (Math.atan2(y, x) + Math.PI / 2) / (Math.PI * 2); if (f < 0) f += 1; if (prog > P.max * .9 && f < .1) f = 1; if (prog < P.max * .1 && f > .9) f = 0; return f * P.max; };
    svg.addEventListener('pointerdown', e => { if (!P.segs) return; drag = true; svg.setPointerCapture(e.pointerId); stop(); set(fromEvent(e)); });
    svg.addEventListener('pointermove', e => { if (drag) set(fromEvent(e)); }); svg.addEventListener('pointerup', () => (drag = false));
    range.addEventListener('input', () => { stop(); set(+range.value); });
    function stop() { if (play) { play.kill(); play = null; q('.nm-play').textContent = '▶ Play'; } }
    el.addEventListener('click', e => {
      const t = e.target.closest('[data-piece]'); if (t) { stop(); key = t.dataset.piece; P = PIECES[key]; build(); return; }
      if (e.target.closest('.nm-play')) { if (play) { stop(); return; } const o = { v: prog >= P.max ? 0 : prog }; q('.nm-play').textContent = '❚❚ Pause'; play = gsap.to(o, { v: P.max, duration: 11 * (1 - o.v / P.max) + .5, ease: 'none', onUpdate: () => set(o.v), onComplete: stop }); return; }
      const o = e.target.closest('.nm-open'); if (o && o.dataset.id) { A.go(o.dataset.id); A.openDeep(o.dataset.id); }
    });
    return { el, show() { build(); }, hide: stop, onIJ() { const i = msShown; msShown = -1; showMs(i, true); }, onGo(id) { if (skipGo) return; },
      frame: () => ({ x: .31, y: -.01 }), cam: () => ({ dist: 215, ty: 52 }) };
  }

  return { journey: journey(), visions: visions(), numbers: numbers() };
}
