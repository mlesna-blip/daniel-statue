// v16: content round from the Daniel 2 course notes (Bible and historians only).
// - History opening: a short prologue (Daniel 1:1–2, Jeremiah 25:11, Daniel 2:1–28) over the wide statue shot, before the timeline plays.
//   Text lives in data/narr/<lang>.json → opening. Recorded audio is a TODO (pass 2): if a recording exists for the current narrator
//   (manifest key "o<k>") it plays and the beat advances when it ends; otherwise the beat advances on a reading timer, silently.
// - "They shall not cleave" (Daniel 2:43): a feet-section flyout listing the attempts to reunite Europe. Opened from the Exploded feet
//   callout, the focused feet panel, and the AD 476 History card (Presenter has its own slide).
// - The Stone: Matthew 21:44 and Revelation 11:15 in the stone view and on the Stone panel.
import { gsap } from 'gsap';
import { STONE } from './data.js?v=20261204v16';
const $ = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const T = s => (window.__tr ? window.__tr(s) : s);
const CLEAVE_SVG = '<svg viewBox="0 0 64 48" class="cl-ic" aria-hidden="true"><path d="M5 42h20V20l-6-6H5z"/><path d="M39 42h20V24l-4-6-5 3-5-4-6 5z" class="clay"/><path d="M28 31h3M33 31h3" class="gap"/><path d="M9 26h11M9 32h11M9 37h11"/></svg>';

export function createV16({ director, history, v7, params }) {
  const V = window.__V16 || {}; const NR = window.__NARR || {}; const OP = NR.opening; const narr = v7 && v7.narr;
  const ui = director.ui;

  // ------------------------------------------------------------ stone verses
  const SV = V.stone || { h: '', verses: [] };
  STONE.more = SV.verses.map(v => [v.ref, v.text]);
  const sv = $(`<aside id="stonev" class="clayf" aria-live="polite"><div class="sv-h"></div>${SV.verses.map(() => '<div class="sv-it"><div class="sv-ref"></div><blockquote></blockquote><p></p></div>').join('')}</aside>`);
  sv.querySelector('.sv-h').textContent = SV.h; sv.querySelectorAll('.sv-it').forEach((el, i) => { const v = SV.verses[i]; el.querySelector('.sv-ref').textContent = v.ref; el.querySelector('blockquote').textContent = v.text; el.querySelector('p').textContent = v.note; });
  document.body.appendChild(sv);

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
  // AD 476 (feet) History card: a chip beside Evidence / Sources
  const fill0 = history.onCardFill;
  history.onCardFill = (idx, card, e) => {
    if (fill0) fill0(idx, card, e);
    const acts = card.querySelector('.c-actions'); acts.querySelectorAll('.cleave-chip').forEach(n => n.remove());
    const ev = history.map.events[idx];
    if (ev && ev.metal === 'feet') { const b = $(`<button class="ev-btn cleave-chip" type="button" title="${C.btnTitle || ''}">${CLEAVE_SVG}<span></span></button>`); b.querySelector('span').textContent = C.btn || 'They shall not cleave'; b.onclick = x => { x.stopPropagation(); toggleCleave(); }; acts.appendChild(b); }
  };
  history.refreshCard && history.active && history.refreshCard();

  // ------------------------------------------------------------ History opening (prologue)
  const beats = (OP && OP.beats) || [];
  const pl = $(`<div id="prologue"><div class="pl-card clayf">
    <div class="pl-eyebrow"></div><div class="pl-year"></div><h2 class="pl-title"></h2><div class="pl-ref"></div><blockquote class="pl-kjv"></blockquote><p class="pl-text"></p>
    <div class="pl-nav"><button class="pl-prev" type="button" aria-label="Previous">‹</button><div class="pl-dots">${beats.map((_, i) => `<i data-k="${i}"></i>`).join('')}</div><button class="pl-next" type="button" aria-label="Next">›</button></div>
    <div class="pl-bar"><i></i></div><button class="pl-skip" type="button"></button></div></div>`);
  document.body.appendChild(pl);
  pl.querySelector('.pl-eyebrow').textContent = (OP && OP.eyebrow) || ''; pl.querySelector('.pl-skip').textContent = ((OP && OP.skip) || 'Skip intro') + ' ›';
  let on = false, k = 0, timer = null, audio = null, tok = 0;
  const words = s => (s || '').split(/\s+/).filter(Boolean).length;
  const choice = () => (narr ? narr.choice : 'historian');
  function textFor(b) { const c = choice(); if (c === 'bible') return ''; if (c === 'kids') return b.kids; if (c === 'off') return b.historian; return b[c] || b.historian; }
  function whoFor() { const c = choice(); if (c === 'bible' || c === 'off') return ''; try { const n = narr.names(); return n[c] || ''; } catch (e) { return ''; } }
  function clearPlay() { clearTimeout(timer); timer = null; if (audio) { audio.pause(); audio = null; } }
  function show(i) {
    k = Math.max(0, Math.min(beats.length - 1, i)); const b = beats[k]; clearPlay(); const my = ++tok;
    const card = pl.querySelector('.pl-card'); card.classList.remove('in'); void card.offsetWidth;
    pl.querySelector('.pl-year').textContent = b.year || ''; pl.querySelector('.pl-year').hidden = !b.year;
    pl.querySelector('.pl-title').textContent = b.title; pl.querySelector('.pl-ref').textContent = b.ref; pl.querySelector('.pl-kjv').textContent = b.bible;
    const tx = textFor(b); const pt = pl.querySelector('.pl-text'); pt.textContent = tx; pt.hidden = !tx; pt.dataset.who = whoFor();
    pl.querySelectorAll('.pl-dots i').forEach((d, j) => { d.classList.toggle('on', j <= k); d.classList.toggle('cur', j === k); });
    pl.querySelector('.pl-prev').disabled = k === 0;
    card.classList.add('in');
    if (params.has('static') && params.has('prologue')) return; // frozen for screenshots
    // reading timer (no recording yet): ~2.6 words/s plus a pause, 7–22 s
    const read = Math.max(7000, Math.min(22000, (words(b.bible) + words(tx)) / 2.6 * 1000 + 2200));
    let f = null; try { if (narr && narr.on && narr.voFile) f = narr.voFile('o' + k); } catch (e) { }
    const bar = pl.querySelector('.pl-bar i'); bar.style.transition = 'none'; bar.style.width = '0%'; void bar.offsetWidth;
    if (f) {
      narr.stop(); const a = audio = new Audio(f); a.muted = !!(window.__v9 && !window.__v9.on);
      a.onended = () => { if (my === tok && on) timer = setTimeout(next, 900); };
      a.onerror = () => { if (my === tok && on && audio === a) { audio = null; timer = setTimeout(next, read); } };
      a.play().catch(() => { if (my === tok && on && audio === a) { audio = null; timer = setTimeout(next, read); } });
      timer = setTimeout(() => { if (my === tok && on && (!audio || audio.paused)) next(); }, 60000); // safety: never hang
      bar.style.transition = 'width 1s linear'; const tick = () => { if (my !== tok || !audio) return; if (audio.duration) bar.style.width = (audio.currentTime / audio.duration * 100) + '%'; requestAnimationFrame(tick); }; tick();
    } else {
      timer = setTimeout(next, read); bar.style.transition = `width ${read}ms linear`; bar.style.width = '100%';
    }
  }
  function next() { if (!on) return; if (k < beats.length - 1) show(k + 1); else end(false); }
  function start(i, instant) {
    if (!beats.length) return; on = true; window.__prologue = true; window.__prologueEnd = end; document.body.classList.add('prologue'); pl.classList.add('on');
    try { narr && narr.stop(); } catch (e) { }
    history.pause(); gsap.killTweensOf(history.st, 'intro'); history.st.intro = 0; // hold the wide statue shot
    const go = () => { if (!on) return; if (!window.__ready) return setTimeout(go, 300); show(i || 0); }; // timers start once the scene is up
    if (window.__ready) show(i || 0); else { show(i || 0); clearPlay(); tok++; setTimeout(go, 300); }
  }
  function end(fromPlay) {
    if (!on) return; on = false; tok++; clearPlay(); window.__prologue = false; window.__prologueEnd = null; pl.classList.remove('on'); document.body.classList.remove('prologue');
    if (!history.active) return;
    gsap.to(history.st, { intro: 1, duration: fromPlay ? 2.6 : 5.5, ease: 'power2.inOut' });
    if (!fromPlay) setTimeout(() => { if (history.active && !window.__prologue && !history.st.playing && !history.st.free && !window.__presenter) history.play(); }, 5800);
  }
  function abort() { if (!on) return; on = false; tok++; clearPlay(); window.__prologue = false; window.__prologueEnd = null; pl.classList.remove('on'); document.body.classList.remove('prologue'); }
  pl.querySelector('.pl-next').addEventListener('click', e => { e.stopPropagation(); next(); });
  pl.querySelector('.pl-prev').addEventListener('click', e => { e.stopPropagation(); if (k > 0) show(k - 1); });
  pl.querySelector('.pl-skip').addEventListener('click', e => { e.stopPropagation(); end(false); });
  pl.querySelector('.pl-dots').addEventListener('click', e => { const d = e.target.closest('[data-k]'); if (d) show(+d.dataset.k); });
  addEventListener('keydown', e => {
    if (cl.classList.contains('on') && e.key === 'Escape') { closeCleave(); e.stopImmediatePropagation(); e.preventDefault(); return; }
    if (!on) return;
    if (e.key === 'Escape') { end(false); e.stopImmediatePropagation(); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { next(); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { if (k > 0) show(k - 1); e.preventDefault(); }
  }, true);
  // scrubbing or picking a mark on the timeline leaves the opening
  document.querySelector('#hist .h-timeline') && document.querySelector('#hist .h-timeline').addEventListener('pointerdown', () => end(true));
  if (narr && narr.onChange) narr.onChange(() => { if (on) { const b = beats[k]; const tx = textFor(b); const pt = pl.querySelector('.pl-text'); pt.textContent = tx; pt.hidden = !tx; pt.dataset.who = whoFor(); } });
  const enter0 = history.enter, exit0 = history.exit;
  history.enter = instant => {
    enter0(instant);
    const forced = params.has('prologue');
    const want = beats.length && !window.__presenter && (forced || (!instant && !params.has('year') && !params.has('noprologue') && history.st.s < .5));
    if (want) start(forced ? +params.get('prologue') || 0 : 0, instant);
  };
  history.exit = () => { abort(); exit0(); };

  // ------------------------------------------------------------ per-frame
  function update() {
    const tl = director.tl; const showSv = director.state === 'stone' && tl && !window.__presenter && tl.time() >= 13.2;
    sv.classList.toggle('on', !!showSv);
  }
  return { openCleave, closeCleave, startOpening: start, endOpening: end, update, get openingOn() { return on; } };
}
