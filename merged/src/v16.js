// v17: the opening is one film-style crawl (see below), new divided-kingdoms icon.
// v16: content round from the Daniel 2 course notes (Bible and historians only).
// - History opening: a short prologue (Daniel 1:1–2, Jeremiah 25:11, Daniel 2:1–28) over the wide statue shot, before the timeline plays.
//   Text lives in data/narr/<lang>.json → opening. Recorded audio is a TODO (pass 2): if a recording exists for the current narrator
//   (manifest key "o<k>") it plays and the beat advances when it ends; otherwise the beat advances on a reading timer, silently.
// - "They shall not cleave" (Daniel 2:43): a feet-section flyout listing the attempts to reunite Europe. Opened from the Exploded feet
//   callout, the focused feet panel, and the AD 476 History card (Presenter has its own slide).
// - The Stone: Matthew 21:44 and Revelation 11:15 in the stone view and on the Stone panel.
import { gsap } from 'gsap';
import { STONE } from './data.js?v=20261224launch1';
const $ = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const T = s => (window.__tr ? window.__tr(s) : s);
// v17: the divided kingdoms as the western Roman world broken into ten fragments (Dan 2:41–43); built by notes17/icon.py
export const CLEAVE_SVG = '<svg viewBox="0 0 64 48" class="cl-ic dk-ic" aria-hidden="true"><path d="M8.8 36.8 L15.3 27.4 L9.4 26.8 L8.5 27.4 L8.8 28.2 L9.0 31.5 L8.0 34.3 L8.9 35.5Z"/><path d="M15.8 17.5 L19.1 18.8 L21.0 21.9 L20.9 22.7 L30.4 16.3 L30.9 8.8 L30.6 8.9 L29.3 11.6 L26.4 12.6 L24.7 14.4 L20.6 15.5 L20.1 17.3Z"/><path d="M10.4 37.7 L12.5 38.7 L13.3 39.6 L14.7 38.7 L18.3 38.7 L20.0 37.3 L21.2 35.7 L20.5 34.2 L22.6 30.8 L24.0 30.1 L20.4 26.1 L20.2 27.6 L17.4 27.5Z"/><path d="M25.7 29.3 L26.2 29.0 L26.2 26.5 L30.1 26.0 L33.6 25.1 L35.7 23.8 L31.1 18.0 L21.4 24.5Z"/><path d="M34.5 7.5 L43.9 16.0 L48.4 12.6 L47.4 9.7 L46.1 7.2 L43.4 6.6 L39.5 7.2 L36.4 7.0Z"/><path d="M40.8 22.9 L37.5 24.3 L37.2 24.8 L39.4 27.0 L42.2 29.2 L45.1 31.0 L48.1 33.2 L48.0 33.9 L49.9 32.8 L43.1 27.2 L40.8 25.6ZM47.9 35.2 L47.8 35.6 L48.0 35.3Z"/><path d="M32.2 16.5 L37.1 22.5 L42.0 20.4 L42.8 17.4 L32.7 8.3Z"/><path d="M44.6 17.7 L43.7 20.8 L49.6 26.5 L51.5 27.6 L52.6 27.7 L53.7 24.3 L56.0 22.2 L55.4 19.8 L52.4 17.0 L49.0 14.4Z"/><path d="M14.6 12.9 L16.3 12.5 L23.7 11.5 L24.3 8.9 L22.0 7.7 L21.0 5.5 L18.0 2.0 L14.6 2.3 L14.4 3.3 L17.2 4.5 L17.2 7.7 L15.2 8.1 L15.7 9.9 L14.6 10.5 L17.1 11.1Z"/><path d="M11.7 42.0 L11.4 42.8 L12.3 43.7 L17.2 44.5 L25.2 44.1 L31.6 45.2 L37.2 46.0 L39.3 45.4 L38.1 41.7 L39.2 39.4 L37.5 38.8 L33.1 39.4 L26.8 39.8 L20.5 42.1 L16.9 42.9 L12.6 41.7Z"/><path class="isl" d="M35.8 27.6 L35.8 30.0 L37.2 30.3 L37.1 27.6Z"/><path class="isl" d="M35.5 31.5 L35.5 35.2 L37.1 35.0 L37.4 31.7Z"/><path class="isl" d="M41.9 37.1 L42.0 37.8 L45.9 39.4 L46.6 36.9Z"/><circle cx="10.0" cy="32.9" r=".8" class="dot"/><circle cx="25.5" cy="15.9" r=".8" class="dot"/><circle cx="17.7" cy="32.5" r=".8" class="dot"/><circle cx="30.1" cy="20.9" r=".8" class="dot"/><circle cx="43.2" cy="11.1" r=".8" class="dot"/><circle cx="42.6" cy="28.2" r=".8" class="dot"/><circle cx="34.8" cy="12.4" r=".8" class="dot"/><circle cx="50.1" cy="21.5" r=".8" class="dot"/><circle cx="19.4" cy="6.6" r=".8" class="dot"/><circle cx="28.6" cy="42.4" r=".8" class="dot"/></svg>';

export function createV16({ director, history, v7, params }) {
  const V = window.__V16 || {}; const NR = window.__NARR || {}; const OP = NR.opening; const narr = v7 && v7.narr;
  const ui = director.ui;

  // ------------------------------------------------------------ stone verses
  const SV = V.stone || { h: '', verses: [] };
  STONE.more = SV.verses.map(v => [v.ref, v.text]);
  const sv = $(`<aside id="stonev" class="clayf" aria-live="polite"><button class="sv-x" type="button">✕</button><div class="sv-h"></div>${SV.verses.map(() => '<div class="sv-it"><div class="sv-ref"></div><blockquote></blockquote><p></p></div>').join('')}</aside>`);
  sv.querySelector('.sv-h').textContent = SV.h; sv.querySelectorAll('.sv-it').forEach((el, i) => { const v = SV.verses[i]; el.querySelector('.sv-ref').textContent = v.ref; el.querySelector('blockquote').textContent = v.text; el.querySelector('p').textContent = v.note; });
  document.body.appendChild(sv);
  /* eve37: the Stone card can be closed (round ✕, top-right); it stays closed until the Stone sequence runs again */
  let svClosed = false; { const x = sv.querySelector('.sv-x'); const t = (window.__tr && window.__tr('Close')) || 'Close'; x.setAttribute('aria-label', t); x.title = t; x.addEventListener('click', e => { e.stopPropagation(); svClosed = true; sv.classList.remove('on'); }); }

  // ------------------------------------------------------------ feet timeline flyout
  const C = V.cleave || {}; const CI = V.cleaveItems || [];
  const cl = $(`<aside id="cleave" class="clayf" role="dialog" aria-modal="false"><button class="ghost cl-x" type="button">Close <kbd>Esc</kbd></button>
    <div class="cl-eyebrow"></div><h3 class="cl-title"></h3><blockquote class="cl-verse"></blockquote><p class="cl-lead"></p>
    <ol class="cl-list">${CI.map(() => '<li><div class="cl-y"></div><div class="cl-b"><b></b><p></p><i></i></div></li>').join('')}</ol><p class="cl-note"></p></aside>`);
  cl.querySelector('.cl-eyebrow').textContent = C.eyebrow || ''; cl.querySelector('.cl-title').textContent = C.title || ''; cl.querySelector('.cl-verse').textContent = C.verse || '';
  cl.querySelector('.cl-lead').textContent = C.lead || ''; cl.querySelector('.cl-note').textContent = C.note || '';
  cl.querySelectorAll('.cl-list li').forEach((li, i) => { const x = CI[i]; li.querySelector('.cl-y').textContent = x.y; li.querySelector('b').textContent = x.t; li.querySelector('p').textContent = x.d; li.querySelector('i').textContent = x.s; });
  document.body.appendChild(cl);
  const openCleave = () => { cl.classList.add('on'); cl.scrollTop = 0; if (history.active && history.st.playing) history.pause(); };
  const closeCleave = () => cl.classList.remove('on');
  const toggleCleave = () => (cl.classList.contains('on') ? closeCleave() : openCleave());
  cl.querySelector('.cl-x').addEventListener('click', e => { e.stopPropagation(); closeCleave(); });
  document.addEventListener('click', e => { const t = e.target.closest('[data-cleave]'); if (t) { e.stopPropagation(); toggleCleave(); } }, true);
  document.addEventListener('pointerdown', e => { if (!cl.classList.contains('on')) return; if (e.target.closest('#cleave, [data-cleave], .cleave-chip, [data-act=cleave]')) return; closeCleave(); }, true);
  ui.on('cleave', toggleCleave);
  // the exploded / hover callout for the feet gets the timeline icon in place of a beast
  const coFeet = document.querySelector('#callouts .co-feet .co-icon.none');
  if (coFeet) { const b = $(`<button class="co-icon co-cleave" type="button" data-cleave="1" title="${C.btnTitle || ''}">${CLEAVE_SVG}</button>`); coFeet.replaceWith(b); }
  // v24: the Divided Kingdoms band on the History timeline gets the same broken-map icon (it was the only empire without one)
  { const bf = document.querySelector('#hist .h-timeline .band.b-feet .band-ic.none'); if (bf) { const ic = $(`<i class="band-ic band-ic-feet" aria-hidden="true">${CLEAVE_SVG}</i>`); bf.replaceWith(ic); } }
  // AD 476 (feet) History card: a chip beside Evidence / Sources
  const fill0 = history.onCardFill;
  history.onCardFill = (idx, card, e) => {
    if (fill0) fill0(idx, card, e);
    const acts = card.querySelector('.c-actions'); acts.querySelectorAll('.cleave-chip').forEach(n => n.remove());
    const ev = history.map.events[idx];
    if (ev && ev.metal === 'feet') { const b = $(`<button class="ev-btn cleave-chip" type="button" title="${C.btnTitle || ''}">${CLEAVE_SVG}<span></span></button>`); b.querySelector('span').textContent = C.btn || 'They shall not cleave'; b.onclick = x => { x.stopPropagation(); toggleCleave(); }; acts.appendChild(b); }
  };
  history.refreshCard && history.active && history.refreshCard();

  // ------------------------------------------------------------ History opening (v17: one crawl)
  // One text block scrolls up the middle of the screen like a film prologue while the camera creeps in from the distant
  // statue shot to the map framing where History begins. Narration (the current narrator's recording, key "o-intro") drives the scroll:
  // each paragraph is mapped to its stretch of the recording (data/narr/<lang>.json → opening.audio.<guide>.marks).
  // Without a recording the scroll runs on a reading timer.
  const CR = (OP && OP.crawl) || {};
  const pl = $(`<div id="prologue" aria-live="polite"><div class="pl-view"><div class="pl-roll">
    <div class="pl-eyebrow"></div><h2 class="pl-title"></h2><div class="pl-ref"></div><div class="pl-paras"></div><div class="pl-end" aria-hidden="true">𒀭</div>
    </div></div><div class="pl-ui"><div class="pl-bar"><i></i></div><button class="pl-skip" type="button"></button></div></div>`);
  document.body.appendChild(pl);
  const roll = pl.querySelector('.pl-roll'), bar = pl.querySelector('.pl-bar i');
  pl.querySelector('.pl-eyebrow').textContent = (OP && OP.eyebrow) || ''; pl.querySelector('.pl-title').textContent = (OP && OP.title) || '';
  pl.querySelector('.pl-ref').textContent = (OP && OP.ref) || ''; pl.querySelector('.pl-skip').textContent = ((OP && OP.skip) || 'Skip intro') + ' ›';
  const LEAD = 2.4, OUT = 3.2; // seconds before the voice starts / after it ends
  let on = false, tok = 0, audio = null, raf = 0, t0 = 0, sp0 = 0, tl = null, frozen = null, camTw = null;
  const words = s => (s || '').split(/\s+/).filter(Boolean).length;
  const choice = () => (narr ? narr.choice : 'historian');
  const paras = () => { const c = choice(); return (CR[c] && CR[c].length ? CR[c] : null) || CR.historian || []; }; // v19b: every narrator (historian, daniel, nebuchadnezzar, kids, bible) has its own crawl text and recording
  const recFor = () => { const c = choice(); const A = OP && OP.audio && OP.audio[c]; if (!A || !narr || !narr.on || !narr.voFile) return null; let f = null; try { f = narr.voFile(A.key); } catch (e) { } return f ? { f, A } : null; };
  function build() {
    const P = paras(); const box = pl.querySelector('.pl-paras'); box.innerHTML = ''; P.forEach(t => { const p = document.createElement('p'); p.textContent = t; box.appendChild(p); });
    const who = (() => { const c = choice(); if (c === 'bible' || c === 'off') return ''; try { return narr.names()[c] || ''; } catch (e) { return ''; } })(); box.dataset.who = who;
    // timing: recording marks when we have them, else ~2.5 words/s plus a breath per paragraph
    const rec = recFor(); let marks, dur;
    if (rec && rec.A.marks && rec.A.marks.length === P.length) { marks = rec.A.marks.slice(); dur = rec.A.dur; }
    else { marks = []; let s = 0; P.forEach(t => { marks.push(s); s += Math.max(4, words(t) / 2.5 + .9); }); dur = s; }
    tl = { P, marks, dur, rec, total: LEAD + dur + OUT };
  }
  function layout() { // reading point (px inside the roll) for a speech time
    const ps = [...pl.querySelectorAll('.pl-paras p')]; const vh = pl.querySelector('.pl-view').clientHeight;
    tl.tops = ps.map(p => p.offsetTop); tl.hs = ps.map(p => p.offsetHeight); tl.vh = vh; tl.H = roll.offsetHeight;
    tl.anchor = vh * (innerWidth < 700 ? .5 : .56);
  }
  // v17c: one smooth curve through the paragraph marks (monotone cubic Hermite) instead of a straight line per paragraph:
  // the scroll speed no longer jumps at each paragraph boundary.
  function buildCurve() {
    const { marks, dur, tops, hs } = tl; const xs = marks.slice(), ys = tops.slice(); xs.push(dur); ys.push(tops[tops.length - 1] + hs[hs.length - 1]);
    const n = xs.length, d = []; for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / Math.max(.1, xs[i + 1] - xs[i]));
    const m = new Array(n); m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], h = Math.hypot(a, b); if (h > 3) { m[i] = 3 / h * a * d[i]; m[i + 1] = 3 / h * b * d[i]; } }
    tl.curve = { xs, ys, m };
  }
  function curveAt(s) {
    const { xs, ys, m } = tl.curve; let j = 0; while (j < xs.length - 2 && s >= xs[j + 1]) j++;
    const h = Math.max(.1, xs[j + 1] - xs[j]), u = Math.min(1, Math.max(0, (s - xs[j]) / h)), u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[j] + (u3 - 2 * u2 + u) * h * m[j] + (-2 * u3 + 3 * u2) * ys[j + 1] + (u3 - u2) * h * m[j + 1];
  }
  function readPoint(ts) { // ts: seconds from crawl start
    const { dur, tops, vh } = tl; const r0 = tops[0] || 0;
    if (ts < LEAD) { const k = ts / LEAD; return r0 - vh * .62 * (1 - k * (2 - k)); } // ease out from below
    const s = ts - LEAD;
    if (s >= dur) { const k = Math.min(1, (s - dur) / OUT); const k2 = k * k * (3 - 2 * k); const last = tops.length - 1; return tops[last] + hs0(last) + k2 * vh * .5; }
    return curveAt(s);
  }
  const hs0 = i => tl.hs[i];
  function paint(ts) {
    const y = tl.anchor - readPoint(ts); roll.style.transform = `translate3d(0, ${y.toFixed(3)}px, 0)`; // sub-pixel: no 0.1 px stepping
    const bw = (Math.min(1, ts / tl.total) * 100).toFixed(2) + '%'; if (bw !== lastBw) { bar.style.width = bw; lastBw = bw; }
    const fo = (ts > tl.total - 1.2 ? Math.max(0, (tl.total - ts) / 1.2) : 1).toFixed(3); if (fo !== lastFo) { roll.style.opacity = fo; lastFo = fo; }
    // the camera rides the same clock: a slow dolly from the distant statue shot to the History framing
    if (history.active && camFrom != null) { const k = Math.min(1, ts / tl.total), e = (1 - Math.cos(Math.PI * k)) / 2; history.st.intro = camFrom + (1 - camFrom) * e; }
  }
  let lastTs = 0, endedAt = 0, lastBw = '', lastFo = '';
  // v17c: smooth clock. Media currentTime only changes every few frames (and can step), so the crawl runs on the wall clock and
  // is kept in step with the recording by gently changing its rate (never by snapping its position).
  let clk = 0, clkAt = 0, rate = 1, aSeen = -1, aSeenAt = 0;
  function target() { // where the crawl should be, from the recording if it plays, else the wall clock
    const wall = (performance.now() - t0) / 1000; if (!audio) return wall;
    if (audio.ended) { if (!endedAt) endedAt = performance.now(); return LEAD + tl.dur + (performance.now() - endedAt) / 1000; }
    if (audio.currentTime > 0) { const k = tl.rec.A.dur && isFinite(audio.duration) ? tl.dur / audio.duration : 1;
      const ct = audio.currentTime, nowMs = performance.now();
      if (ct !== aSeen) { aSeen = ct; aSeenAt = nowMs; }
      const ahead = audio.paused ? 0 : Math.min(.5, (nowMs - aSeenAt) / 1000); // carry it forward between currentTime updates
      return LEAD + (ct + ahead * (audio.playbackRate || 1)) * k; }
    return Math.min(wall, LEAD);
  }
  function now() {
    const tMs = performance.now(), dt = clkAt ? Math.min(.1, (tMs - clkAt) / 1000) : 0; clkAt = tMs;
    const tg = target(); const err = tg - clk;
    if (Math.abs(err) > 1.5) { clk = tg; rate = 1; } // a real discontinuity (restart, seek): jump once
    else { const want = 1 + Math.max(-.12, Math.min(.12, err * .6)); rate += (want - rate) * Math.min(1, dt * 2.5); clk += dt * rate; }
    return clk;
  }
  function loop(my) {
    if (my !== tok || !on) return; const ts = lastTs = Math.max(lastTs, now());
    paint(ts); if (ts >= tl.total) return end(false);
    raf = requestAnimationFrame(() => loop(my));
  }
  let camFrom = null; // intro value the dolly starts from (0 at the distant shot)
  function camTo(total, from) { if (camTw) camTw.kill(); gsap.killTweensOf(history.st, 'intro'); glideTok++; camFrom = 0; history.st.intro = from; }
  function stopAudio() { if (audio) { audio.onended = audio.onerror = null; audio.pause(); audio = null; } }
  function run(fromFrac) {
    const my = ++tok; stopAudio(); cancelAnimationFrame(raf); build(); layout(); buildCurve(); lastTs = 0; endedAt = 0; frozen = null;
    const start = (fromFrac || 0) * tl.total; t0 = performance.now() - start * 1000; clk = start; clkAt = 0; rate = 1; aSeen = -1;
    if (params.has('static') && params.has('prologue')) { // frozen frame for screenshots
      frozen = start; paint(start); history.st.intro = (1 - Math.cos(Math.PI * start / tl.total)) / 2; return; }
    camTo(Math.max(1, tl.total - start), start ? (1 - Math.cos(Math.PI * start / tl.total)) / 2 : 0);
    if (tl.rec && start < LEAD + tl.dur - 1) {
      const a = audio = new Audio(tl.rec.f); a.preload = 'auto'; a.muted = !!(window.__v9 && !window.__v9.on);
      const fail = () => { if (audio === a) { audio = null; t0 = performance.now() - lastTs * 1000; } }; // keep going on the timer
      a.onerror = fail;
      const go = () => { if (my !== tok || !on || audio !== a) return; if (start > LEAD) a.currentTime = Math.max(0, (start - LEAD) * (a.duration && tl.rec.A.dur ? a.duration / tl.rec.A.dur : 1)); a.play().catch(fail); };
      setTimeout(go, Math.max(0, (LEAD - start) * 1000));
      // if the recording's real length differs from the stored one, re-time the camera
      a.addEventListener('loadedmetadata', () => { if (my === tok && on && isFinite(a.duration) && Math.abs(a.duration - tl.rec.A.dur) > .4) { const total = LEAD + a.duration + OUT; tl.marks = tl.marks.map(m => m * a.duration / tl.rec.A.dur); tl.dur = a.duration; tl.total = total; buildCurve(); camTo(Math.max(1, total - (performance.now() - t0) / 1000), history.st.intro); } });
    }
    loop(my);
  }
  function start(frac) {
    if (!(CR.historian && CR.historian.length)) return; on = true; window.__prologue = true; window.__prologueEnd = end; document.body.classList.add('prologue'); pl.classList.add('on');
    try { narr && narr.stop(); } catch (e) { }
    history.pause(); gsap.killTweensOf(history.st, 'intro'); glideTok++; history.st.intro = 0; // hold the distant statue shot
    const go = () => { if (!on) return; if (!window.__ready) return setTimeout(go, 300); run(frac); }; // the clock starts once the scene is up
    build(); requestAnimationFrame(() => { if (!on) return; layout(); buildCurve(); paint(0); }); go();
  }
  let glideTok = 0;
  function end(fromPlay) {
    if (!on) return; on = false; tok++; cancelAnimationFrame(raf); stopAudio(); window.__prologue = false; window.__prologueEnd = null; pl.classList.remove('on'); document.body.classList.remove('prologue');
    if (camTw) { camTw.kill(); camTw = null; } camFrom = null;
    if (!history.active) return;
    const autoplay = () => setTimeout(() => { if (history.active && !window.__prologue && !history.st.playing && !history.st.free && !window.__presenter) history.play(); }, 700);
    const rest = 1 - history.st.intro, d = rest < .02 ? 0 : (fromPlay ? 2.6 : Math.max(1.6, 4.5 * rest));
    if (d) { // wall-clock glide (a GSAP tween crawls when frames are slow, because of lag smoothing)
      const a = history.st.intro, t0 = performance.now(), my = ++glideTok;
      const step = () => { if (my !== glideTok) return; const k = Math.min(1, (performance.now() - t0) / (d * 1000)), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        history.st.intro = a + (1 - a) * e; if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    } else history.st.intro = 1;
    if (!fromPlay) setTimeout(autoplay, d * 1000); // wall clock (the camera finishes its glide meanwhile)
  }
  function abort() { if (!on) return; on = false; tok++; cancelAnimationFrame(raf); stopAudio(); camFrom = null; if (camTw) { camTw.kill(); camTw = null; } window.__prologue = false; window.__prologueEnd = null; pl.classList.remove('on'); document.body.classList.remove('prologue'); }
  pl.querySelector('.pl-skip').addEventListener('click', e => { e.stopPropagation(); end(false); });
  addEventListener('keydown', e => {
    if (cl.classList.contains('on') && e.key === 'Escape') { closeCleave(); e.stopImmediatePropagation(); e.preventDefault(); return; }
    if (!on) return;
    if (e.key === 'Escape') { end(false); e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  addEventListener('resize', () => { if (on && tl) { layout(); buildCurve(); if (frozen != null) paint(frozen); } });
  // scrubbing or picking a mark on the timeline leaves the opening
  document.querySelector('#hist .h-timeline') && document.querySelector('#hist .h-timeline').addEventListener('pointerdown', () => end(true));
  if (narr && narr.onChange) narr.onChange(() => { if (on) run(0); }); // new narrator: the crawl restarts in that voice
  const enter0 = history.enter, exit0 = history.exit;
  history.enter = instant => {
    enter0(instant);
    const forced = params.has('prologue');
    let seen = false; try { seen = localStorage.getItem('dan2-history-intro') === '1'; } catch (e) { } // eve10: the History intro auto-plays on the first visit only; afterwards it runs only from 'Replay intro'
    const want = CR.historian && !window.__presenter && (forced || (!seen && !instant && !params.has('year') && !params.has('noprologue') && history.st.s < .5));
    if (want) { try { localStorage.setItem('dan2-history-intro', '1'); } catch (e) { } }
    if (want) start(forced ? Math.min(.999, Math.max(0, +params.get('prologue') || 0)) : 0);
  };
  history.exit = () => { abort(); exit0(); };
  // v21: "Replay intro" in the History button row: reruns the crawl, the narration and the camera dolly from the distant shot
  function replay() {
    if (!history.active || window.__presenter) return;
    try { closeCleave(); } catch (e) { }
    if (on) abort();
    history.goTo(0, true); history.st.intro = 0; start(0);
  }
  { const nav = document.querySelector('#hist .h-modes'); if (nav) {
    const rb = document.createElement('button'); rb.type = 'button'; rb.dataset.a = 'replay'; rb.className = 'h-replay'; rb.title = 'Replay intro'; rb.setAttribute('aria-label', 'Replay intro');
    rb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4.5v4.6h4.6"/></svg><span>Replay intro</span>';
    rb.addEventListener('click', e => { e.stopPropagation(); replay(); }); nav.insertBefore(rb, nav.firstChild); } }
  window.__replayIntro = replay;

  // ------------------------------------------------------------ per-frame
  function update() {
    const tl = director.tl; const showSv = director.state === 'stone' && tl && !window.__presenter && tl.time() >= 13.2;
    if (director.state !== 'stone') svClosed = false;
    sv.classList.toggle('on', !!showSv && !svClosed);
  }
  return { replay, openCleave, closeCleave, startOpening: start, endOpening: end, update, get openingOn() { return on; }, get crawl() { return on && tl ? { total: tl.total, dur: tl.dur, rec: !!(tl.rec && audio), t: frozen != null ? frozen : (performance.now() - t0) / 1000, audioT: audio ? audio.currentTime : null } : null; } };
}
