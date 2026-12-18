// v12: presenter mode. A curated sequence (statue → metals → kingdoms → stone) stepped by keys or a clicker.
import { gsap } from 'gsap';
const T = s => (window.__tr ? window.__tr(s) : s);
function fmtYear(y) { if (y == null || y === '') return ''; const n = +y; if (!Number.isFinite(n)) return String(y); return n < 0 ? `${-n} BC` : n > 0 ? `AD ${n}` : 'AD 1'; }
const SEC = {
  head: ['Daniel 2:32, 38', '“This image’s head was of fine gold.”', 'Babylon — “Thou art this head of gold.” Nebuchadnezzar’s empire, the first and richest.'],
  chest: ['Daniel 2:32, 39', '“…his breast and his arms of silver.”', 'Medo-Persia — “another kingdom inferior to thee,” two arms for two peoples.'],
  belly: ['Daniel 2:32, 39', '“…his belly and his thighs of brass.”', 'Greece — a third kingdom of brass “which shall bear rule over all the earth.”'],
  legs: ['Daniel 2:33, 40', '“His legs of iron.”', 'Rome — “strong as iron,” it breaks and subdues all things.'],
  feet: ['Daniel 2:33, 41–43', '“His feet part of iron and part of clay.”', 'A divided kingdom — “they shall not cleave one to another,” partly strong, partly broken.'],
};
const KING = [ // [event index, kingdom, key line]
  [0, 'Babylon', '605 BC — Nebuchadnezzar wins at Carchemish and rules the known world.'],
  [2, 'Medo-Persia', '539 BC — Cyrus takes Babylon, the very night of Belshazzar’s feast.'],
  [5, 'Greece', '331 BC — Alexander conquers Persia at Gaugamela, in a few short years.'],
  [7, 'Rome', '168 BC — at Pydna the legions break Macedon; Rome rules by iron.'],
  [12, 'The Divided Kingdoms', 'AD 476 — the West falls apart into kingdoms that never fully join again.'],
];
export function createPresenter({ director, history, statue, v7 }) {
  const narr = v7 && v7.narr, events = history.map.events;
  const steps = [{ k: 'assembled', ref: 'Daniel 2:31', verse: '“Thou, O king, sawest, and behold a great image… whose brightness was excellent.”', line: 'The great image of Nebuchadnezzar’s dream.', title: 'The Great Image' }];
  for (const k of ['head', 'chest', 'belly', 'legs', 'feet']) steps.push({ k, sec: k, ref: SEC[k][0], verse: SEC[k][1], line: SEC[k][2], title: { head: 'Head of Gold', chest: 'Breast & Arms of Silver', belly: 'Belly & Thighs of Brass', legs: 'Legs of Iron', feet: 'Feet of Iron & Clay' }[k] });
  for (const [i, name, line] of KING) { const e = events[i]; const m = /^(.*?)\s+—\s+(.*)$/.exec(e.verse || ''); steps.push({ k: 'ev' + i, ev: i, title: name, ref: m ? m[1] : '', verse: m ? m[2] : (e.verse || ''), line }); }
  steps.push({ k: 'stone', stone: true, ref: 'Daniel 2:34–35', verse: '“…a stone was cut out without hands, which smote the image upon his feet… and became a great mountain, and filled the whole earth.”', line: 'A kingdom that shall never be destroyed.', title: 'The Stone' });

  const EXTRA = {
    assembled: 'Daniel stands before the king and declares both the dream and its meaning — God revealing what shall be hereafter.',
    head: '“The God of heaven hath given thee a kingdom, power, and strength, and glory.” (Dan 2:37)',
    chest: 'Cyrus fulfills Isaiah’s naming of him long before; the silver kingdom takes the gold.',
    belly: 'Alexander’s rush matches the brass that “bears rule over all the earth,” then his empire splits.',
    legs: 'Iron Rome crushes; yet the legs already hint at an east–west parting.',
    feet: 'Iron and clay mixed — strong and brittle together. “They shall mingle themselves with the seed of men.”',
    stone: '“A stone… cut out without hands” smites the image; the God of heaven sets up a kingdom that shall never be destroyed. (Dan 2:34, 44)',
  };
  steps.forEach(st => {
    if (st.sec && EXTRA[st.sec]) st.extra = EXTRA[st.sec];
    else if (st.stone) st.extra = EXTRA.stone;
    else if (st.k === 'assembled') st.extra = EXTRA.assembled;
    if (st.ev !== undefined && events[st.ev]) st.year = fmtYear(events[st.ev].year) || events[st.ev].date || '';
    if (st.sec === 'head') st.year = st.year || '605 – 539 BC';
    if (st.sec === 'chest') st.year = st.year || '539 – 331 BC';
    if (st.sec === 'belly') st.year = st.year || '331 – 168 BC';
    if (st.sec === 'legs') st.year = st.year || '168 BC – AD 476';
    if (st.sec === 'feet') st.year = st.year || 'AD 476 –';
  });
  // v16: two opening slides before the statue, the feet timeline after AD 476, Gibbon on the legs, Matthew/Revelation on the stone
  { const V = window.__V16 || {}, PR = V.pres || {}, CL = V.cleave || {};
    if (PR.open1_title) {
      // v17: the opening is one slide (it mirrors the single History crawl)
      steps.unshift({ k: 'open1', open: 1, title: PR.open1_title, ref: PR.open1_ref, verse: PR.open1_verse, line: PR.open1_line, year: '605 BC' });
      const at = steps.findIndex(s => s.k === 'ev12');
      if (at >= 0) steps.splice(at + 1, 0, { k: 'cleave', cleave: true, sec: 'feet', title: CL.title, ref: 'Daniel 2:43', verse: CL.verse, line: PR.cleave_line, year: 'AD 800 – 2020' });
      steps.forEach(st => { if (st.sec === 'legs' && !st.cleave) st.extra = PR.legs_extra; if (st.stone) st.extra = PR.stone_extra; });
    } }

  // eve29: Prophecy timeline main stops follow the statue slides; › turns the Prophecy drum to the next stop (same as clicking its chip)
  { const NOWY = window.__pmNow || Math.max(new Date().getFullYear(), 2027);
    const FB = { '-168': { era: '168 BC · Rome', title: 'The Kingdom of Iron', date: '168 BC', refs: 'Daniel 2:40', text: '“And the fourth kingdom shall be strong as iron: forasmuch as iron breaketh in pieces and subdueth all things.” (Daniel 2:40) At Pydna in 168 BC the legions broke Macedon (Livy 44; Polybius 29).' },
      now: { era: 'Today', title: 'In the Days of These Kings', date: 'AD ' + NOWY, refs: 'Daniel 2:44', text: '“And in the days of these kings shall the God of heaven set up a kingdom, which shall never be destroyed.” (Daniel 2:44)' } };
    const PM = [-605, -539, -331, -168, 31, 70, 538, 1798, 1844, 'now', 2120]; /* eve31: ends on The Stone */
    PM.forEach(y => steps.push({ k: 'pm' + y, pm: y === 'now' ? NOWY : y, pmKey: String(y), title: '', ref: '', verse: '', line: '' }));
    import('./podium-cards.js?v=20261218tripo1').then(C => { for (const st of steps) if (st.pm !== undefined) { const c = (C.STOPS && C.STOPS[st.pmKey]) || (st.pmKey === '2120' && C.ERA && C.ERA.stone) || FB[st.pmKey]; if (!c) continue; st.title = c.title; st.ref = c.refs || ''; st.verse = c.text || ''; st.line = c.era || ''; st.year = c.date || ''; } if (on && steps[i] && steps[i].pm !== undefined) go(i, true); }).catch(() => {}); }
  const el = document.createElement('div'); el.id = 'presenter';
  el.innerHTML = `<div class="pr-black"></div>
    <div class="pr-years" aria-hidden="true"></div>
    <div class="pr-progress"><i></i></div>
    <div class="pr-stage">
      <button class="pr-prev" type="button" aria-label="Previous">‹</button>
      <div class="pr-text">
        <div class="pr-ref"></div>
        <div class="pr-title"></div>
        <div class="pr-verse"></div>
        <div class="pr-line"></div>
        <div class="pr-extra"></div>
        <button class="pr-evbtn" type="button" aria-pressed="false" title="Event card" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h8.5c1.2 0 2.2 1 2.2 2.2v12.6c0 1.2-1 2.2-2.2 2.2H7c-1.2 0-2.2-1-2.2-2.2V5.7C4.8 4.5 5.8 3.5 7 3.5z"/><path d="M8.5 8h7M8.5 11.5h7M8.5 15h5"/></svg><b>Event card</b></button>
        <div class="pr-card" hidden></div>
      </div>
      <button class="pr-next" type="button" aria-label="Next">›</button>
    </div>
    <div class="pr-bar"><span class="pr-n"></span><div class="dd pr-dd"><button class="pr-narr" title="Narration (N)" aria-haspopup="listbox"></button><ul class="dd-m clayf pr-nm" role="listbox"></ul></div><button class="pr-x" title="Exit (Esc)">Esc · Exit</button></div>
    <div class="pr-hint">← → to step · Esc to exit</div>`;
  document.body.appendChild(el);
  const btn = document.createElement('button'); btn.id = 'presenter-btn'; btn.className = 'clayc'; btn.title = 'Presenter mode (P)'; btn.innerHTML = `<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8"/></svg>`;
  document.body.appendChild(btn);
  // v17c: the Presenter button joins the top button row, just left of Reset (History has its own row: left of "Back to the image")
  const place = () => { const hist = document.body.classList.contains('history'); btn.style.display = hist ? 'none' : ''; // eve22: no Presenter button on the History page
    const nav = document.querySelector(hist ? '#hist .h-modes' : '#ui .modes'); if (!nav) return;
    // v17d: Reset removed from the statue row; Presenter goes at the right end there (ref null → insertBefore appends)
    const ref = hist ? nav.querySelector('[data-a=exit]') : null;
    if (btn.parentNode !== nav || btn.nextSibling !== ref) nav.insertBefore(btn, ref); };
  place(); new MutationObserver(place).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  const q = s => el.querySelector(s);
  let on = false, i = 0, auto = true, prevChoice = null, speakT = null, speakTok = 0; // auto mirrors narr.choice !== 'off'
  function clearSpot() {
    if (!statue || !statue.sections) return;
    director.list.forEach(sec => gsap.to(sec.userData, { hl: 0, dim: 0, duration: .9, overwrite: 'auto' }));
    try { const key = director.world && director.world.key; if (key) gsap.to(key, { angle: key.userData._baseA || key.angle, duration: 1.2 }); } catch (e) {}
  }
  function spotSection(id, instant) {
    const sec = statue.sections[id]; if (!sec) return;
    director.list.forEach(s => gsap.to(s.userData, { hl: s.name === id ? 1.55 : 0, dim: s.name === id ? 0 : 1, duration: instant ? 0 : 1.2, overwrite: 'auto' }));
    // Ease camera toward the section without exploding it
    try {
      const home = sec.userData.home; const cy = home.y * (statue.root.scale.y || 1) + statue.root.position.y;
      const cam = director.camera, ctrl = director.controls;
      if (cam && ctrl) {
        gsap.killTweensOf(cam.position); gsap.killTweensOf(ctrl.target); // v20: history.exit() starts a camera glide to the default hero view; it must not fight this one (slide 13 snapped to the default view)
        const goalT = { x: 0, y: cy * .55 + 8, z: 0 };
        const dist = 110 + cy * .35;
        const goalP = { x: cam.position.x * .15, y: cy * .55 + 18, z: dist };
        gsap.to(ctrl.target, { x: goalT.x, y: goalT.y, z: goalT.z, duration: instant ? 0 : 2.2, ease: 'power2.inOut' });
        gsap.to(cam.position, { x: goalP.x, y: goalP.y, z: goalP.z, duration: instant ? 0 : 2.2, ease: 'power2.inOut' });
      }
    } catch (e) {}
  }
  // Narration picker covers every slide (statue sections via bible views, events via current guide, stone via bible)
  // v20: every slide speaks with the SELECTED narrator (historian, daniel, nebuchadnezzar, kids, bible).
  //  - opening: 'po1' · map slides: the matching event clip (0, 2, 5, 7, 12) · statue + stone slides: 'v-<view>' (recorded for every narrator in v20)
  function speakSlide(s) {
    if (!narr || !narr.on) return;
    if (s.pm !== undefined) return; // eve29: Prophecy plays its own stop voice-over when the drum arrives
    const NR = window.__NARR, g = narr.guide || 'historian';
    try { history.spokenAt = null; } catch (e) {} // the History "never repeat the same event" guard must not swallow presenter re-visits
    if (s.open !== undefined) { narr.speak('', 'po' + s.open); return; }
    if (s.ev !== undefined) {
      const lines = NR && NR.guides && NR.guides[g]; const text = (lines && lines[s.ev]) || (NR && NR.bible && NR.bible.events[s.ev] && NR.bible.events[s.ev].text) || '';
      narr.speak(text, s.ev); return;
    }
    const key = s.stone ? 'stone' : s.cleave ? 'feet' : s.sec || 'assembled';
    const x = NR && NR.bible && NR.bible.views[key];
    narr.speak(x ? x.text : '', 'v-' + key, narr.voFile && narr.voFile('v-' + key) ? undefined : 'bible');
  }

  // v15: full guide picker (Historian / Daniel / Neb / KJV / Kids / Off) — not Auto/Off
  const SHORT = { historian: 'Historian', daniel: 'Daniel', nebuchadnezzar: 'Neb', bible: 'KJV', kids: 'Kids', interp: 'Interpretation', off: 'Off' };
  function guideOrder() {
    const o = (narr && narr.order) ? narr.order.slice() : ['historian', 'daniel', 'nebuchadnezzar', 'bible', 'kids'];
    return o.concat(['off']);
  }
  function labelFor(c) {
    try { const n = narr && narr.names && narr.names(); if (n && n[c]) return n[c]; } catch (e) {}
    return SHORT[c] || c;
  }
  try {
    const saved = localStorage.getItem('dan2-pres-narr');
    if (saved === 'off') auto = false;
    else if (saved && saved !== 'auto' && saved !== 'on') { /* legacy guide id */ }
  } catch (e) {}
  const setNarr = () => {
    if (!narr) { q('.pr-narr').textContent = 'Narration'; return; }
    const c = narr.choice || 'off';
    auto = c !== 'off';
    q('.pr-narr').textContent = 'Narrator · ' + labelFor(c);
    q('.pr-narr').classList.toggle('on', auto);
    q('.pr-narr').title = T('Narrator') + ': ' + labelFor(c) + ' (' + T('N to cycle') + ')';
  };
  function cycleNarr() {
    if (!narr) return;
    const ord = guideOrder();
    const cur = narr.choice || 'off';
    let gi = ord.indexOf(cur); if (gi < 0) gi = 0;
    const next = ord[(gi + 1) % ord.length];
    narr.set(next, true);
    auto = next !== 'off';
    try { localStorage.setItem('dan2-pres-narr', next); } catch (e) {}
    setNarr();
    if (auto) speakSlide(steps[i]); else narr.stop();
  };
  // v20: event card button (top-left of the bottom container) opens the History event card (+ "Well attested" / sources) on the map slides
  const evb = q('.pr-evbtn'); const LG = window.__LANG || 'en'; evb.querySelector('b').textContent = { ru: 'Событие', es: 'Evento', pt: 'Evento', fr: 'Événement' }[LG] || 'Event card';
  const histCard = () => document.querySelector('#hist .card');
  const setTop = () => document.documentElement.style.setProperty('--pr-top', Math.max(120, Math.round(q('.pr-text').getBoundingClientRect().top)) + 'px');
  function closeEv() { document.body.classList.remove('pr-card-open'); evb.setAttribute('aria-pressed', 'false'); const c = histCard(); if (c) c.classList.remove('on', 'sheet-on'); const x = document.querySelector('#hist [data-a=evclose]'); if (x && document.querySelector('#hist .evidence.on')) x.click(); }
  function toggleEv() {
    const c = histCard(); if (!c) return; const open = document.body.classList.contains('pr-card-open') && c.classList.contains('on');
    if (open) { closeEv(); return; }
    setTop(); history.pause && history.pause(); window.__sheetClosed = false; document.body.classList.add('pr-card-open'); evb.setAttribute('aria-pressed', 'true'); c.classList.add('on', 'sheet-on');
  }
  evb.addEventListener('click', e => { e.stopPropagation(); toggleEv(); });
  addEventListener('resize', () => { if (on && document.body.classList.contains('pr-card-open')) setTop(); });
  function go(n, instant) {
    i = Math.max(0, Math.min(steps.length - 1, n)); const s = steps[i];
    narr && narr.stop();
    const P = window.__prophecy;
    if (s.pm !== undefined) {
      if (history.active) history.exit(); clearSpot();
      if (!P || !P.active) { const b = document.querySelector('#ui .modes [data-act=prophecy]'); if (b) b.click(); }
      const hold = s, toStop = (n = 0) => { if (!on || steps[i] !== hold || n > 300) return; const L = window.__pmLive, PP = window.__prophecy; if (!L || !PP || !PP.active || L.state.s < .97) return setTimeout(() => toStop(n + 1), 200);
        try { PP.intro.close(); } catch (e) { } if (!hold.framed) { hold.framed = 1; try { gsap.killTweensOf(director.camera.position); gsap.killTweensOf(director.controls.target); } catch (e) { } L.setMode(true); } const c = document.querySelector(`#pm-ui [data-y="${hold.pm}"]`); if (c) c.click(); else L.setYear(hold.pm); };
      toStop();
    } else if (P && P.active) { const hold = s; P.leave(() => { toAssembled(); setTimeout(() => { if (on && steps[i] === hold) scene(hold, instant); }, 60); }); }
    else scene(s, instant);
    finish(s, instant); }
  const toAssembled = () => { const b = document.querySelector('#ui .modes button[data-act=assembled]:not(.pm-back)'); if (b) b.click(); };
  /* eve32: The Stone slide plays the Prophecy AD 31 (crucifixion) music; it fades out when the slide is left or Presenter closes */
  let smA = null, smFade = null; function stoneMusic(on) {
    if (on && on === !!(smA && !smA.paused && !smFade)) return;
    if (on) { if (!(window.__v9 && window.__v9.on)) return; clearInterval(smFade); smFade = null; if (!smA) smA = Object.assign(new Audio('audio/sfx/crucifixion.mp3?v=20261218tripo1'), { preload: 'auto' }); smA.currentTime = 0; smA.volume = .8; smA.play().catch(() => { }); return; }
    if (!smA || smA.paused || smFade) return; const a = smA, v0 = a.volume, t0 = performance.now(); smFade = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / 2500); a.volume = v0 * (1 - k); if (k >= 1) { clearInterval(smFade); smFade = null; a.pause(); } }, 50); }
  function scene(s, instant) {
    if (s.ev !== undefined) {
      if (!history.active) { /* eve32: one smooth glide into the map - no intro arc, no snaps: keep the current camera and let History's own easing carry it to the event */
        const cam = director.camera, ctl = director.controls; try { gsap.killTweensOf(cam.position); gsap.killTweensOf(ctl.target); } catch (e) { }
        const p0 = cam.position.clone(), t0 = ctl.target.clone();
        if (director.state === 'stone') director.reset(true); else director.reset(true); history.enter(true);
        if (!instant) { cam.position.copy(p0); ctl.target.copy(t0); } }
      history.pause(); history.goTo(s.ev, instant);
    } else {
      if (history.active) history.exit();
      if (s.stone) { director.playStone(window.__presStoneT ?? null); clearSpot(); }
      else {
        if (director.state === 'stone') director.reset(true);
        if (director.state === 'exploded') director.assemble();
        if (director.focused) director.unfocus(true);
        if (director.state !== 'assembled' && director.state !== 'focus') director.assemble(instant);
        // Presenter-only: move a spotlight section-to-section down the assembled statue (no slice-out)
        if (s.sec) spotSection(s.sec, instant); else clearSpot();
      }
    }
  }
  function finish(s, instant) {
    stoneMusic(!!s.stone);
    { const px = q('.pr-x'), pmS = s.pm !== undefined; px.dataset.x24 = '1'; px.textContent = pmS ? T('Back') : '✕ ' + T('Exit'); px.classList.toggle('pr-back', pmS); } /* eve31: on the Prophecy slides the exit reads Back, styled like the pages' Back */
    // Speak once after the camera settles (map slides glide slower); cancel any prior pending
    clearTimeout(speakT); speakT = null; closeEv();
    { const tok = ++speakTok; const hold = s;
      speakT = setTimeout(() => { if (!on || steps[i] !== hold || speakTok !== tok) return; speakSlide(hold); }, instant ? 80 : (s.ev !== undefined ? 2600 : 1400)); }
    evb.hidden = s.ev === undefined;
    const t = q('.pr-text'); t.classList.remove('in'); void t.offsetWidth;
    q('.pr-ref').textContent = T(s.ref); q('.pr-title').textContent = T(s.title); q('.pr-verse').textContent = T(s.verse); q('.pr-line').textContent = T(s.line);
    const extra = q('.pr-extra'); const card = q('.pr-card');
    if (s.extra) { extra.textContent = T(s.extra); extra.hidden = false; } else { extra.textContent = ''; extra.hidden = true; }
    if (s.ev !== undefined && events[s.ev]) {
      const ev = events[s.ev]; card.hidden = false;
      card.innerHTML = `<div class="pr-cy">${fmtYear(ev.year) || ev.date || ''}</div><div class="pr-ct">${T(ev.title || ev.name || '')}</div><div class="pr-cb">${(() => { const f = T((ev.blurb || ev.body || ev.text || '').toString()); return f.length > 230 ? f.slice(0, 220).replace(/\s+\S*$/, '') + '…' : f; })()}</div>`;
    } else if (s.cleave) {
      const CI = (window.__V16 && window.__V16.cleaveItems) || []; card.hidden = false;
      card.innerHTML = `<ol class="pr-cl">${CI.map(() => '<li><b></b><span></span></li>').join('')}</ol>`;
      card.querySelectorAll('.pr-cl li').forEach((li, j) => { li.querySelector('b').textContent = CI[j].y; li.querySelector('span').textContent = CI[j].t; });
    } else if (s.open === 1) {
      const B = ((window.__V16 || {}).pres || {}).open1_steps || []; card.hidden = false;
      card.innerHTML = `<ol class="pr-beats pr-steps">${B.map(() => '<li><b></b></li>').join('')}</ol>`;
      card.querySelectorAll('.pr-beats li').forEach((li, j) => { li.querySelector('b').textContent = T(B[j]); });
    } else { card.hidden = true; card.innerHTML = ''; }
    const years = q('.pr-years');
    if (s.year) { years.textContent = s.year; years.classList.add('on'); } else { years.textContent = ''; years.classList.remove('on'); }
    const pct = steps.length <= 1 ? 1 : i / (steps.length - 1);
    q('.pr-progress i').style.width = (pct * 100).toFixed(1) + '%';
    q('.pr-prev').disabled = i <= 0; q('.pr-next').disabled = i >= steps.length - 1;
    t.classList.add('in'); q('.pr-n').textContent = `${i + 1} / ${steps.length}`;
  }
  function open() { if (on) return; on = true; window.__presenter = true; prevChoice = narr ? narr.choice : null; document.body.classList.add('presenting'); el.classList.add('on'); setNarr(); go(0); }
  function close() { if (!on) return; closeEv(); stoneMusic(false); if (window.__prophecy && window.__prophecy.active) window.__prophecy.leave(toAssembled); on = false; window.__presenter = false; el.classList.remove('on', 'black'); document.body.classList.remove('presenting'); narr && narr.stop(); clearTimeout(speakT); clearSpot();
    if (narr && prevChoice && narr.choice !== prevChoice) narr.set(prevChoice, true); if (history.active) history.exit(); if (director.state === 'stone') director.reset(); else if (director.focused) director.unfocus(); }
  btn.addEventListener('click', () => (on ? close() : open()));
  q('.pr-x').addEventListener('click', close);
  q('.pr-prev').addEventListener('click', () => { if (i <= 0) return; el.classList.remove('black'); go(i - 1); });
  q('.pr-next').addEventListener('click', () => { if (i >= steps.length - 1) return; el.classList.remove('black'); go(i + 1); });
  /* eve32: the narrator is a dropdown (same menu style as the pages), not a click-to-cycle toggle; N still cycles */
  const dd = q('.pr-dd'), nm = q('.pr-nm');
  const renderNM = () => { const c = narr ? (narr.choice || 'off') : 'off'; nm.innerHTML = guideOrder().map(g => `<li role="option" data-k="${g}" class="${g === c ? 'on' : ''}"></li>`).join(''); nm.querySelectorAll('li').forEach(li => { li.textContent = labelFor(li.dataset.k); }); };
  q('.pr-narr').addEventListener('click', e => { e.stopPropagation(); if (!narr) return; renderNM(); document.querySelectorAll('.dd.open').forEach(d => d !== dd && d.classList.remove('open')); dd.classList.toggle('open'); });
  nm.addEventListener('click', e => { const li = e.target.closest('li'); if (!li || !narr) return; e.stopPropagation(); dd.classList.remove('open'); const k = li.dataset.k; narr.set(k, true); auto = k !== 'off'; try { localStorage.setItem('dan2-pres-narr', k); } catch (er) { } setNarr(); if (auto) speakSlide(steps[i]); else narr.stop(); });
  addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement && document.activeElement.tagName)) return;
    if (!on) { if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); open(); } return; }
    const k = e.key; let used = true;
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ' || k === 'Enter') { if (i >= steps.length - 1) return; el.classList.remove('black'); go(i + 1); }
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || k === 'Backspace') { if (i <= 0) return; el.classList.remove('black'); go(i - 1); }
    else if (k === 'Home') go(0); else if (k === 'End') go(steps.length - 1);
    else if (k === 'b' || k === 'B' || k === '.') el.classList.toggle('black');
    else if (k === 'n' || k === 'N') q('.pr-narr').click();
    else if (k === 'Escape' || k === 'p' || k === 'P') close();
    else used = false;
    if (used) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  return { open, close, go, steps, get on() { return on; }, get i() { return i; } };
}
