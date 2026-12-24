import * as THREE from 'three';
import { gsap } from 'gsap';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { LANGS } from './i18n.js?v=20261224launch1';
import { completeActivity } from './statueGLB.js?v=20261224launch1';
// v10: corner controls everywhere (sound, narration dropdown, language), Bible readings for each view, recorded battle
// sound ducked under narration, primary sources and staged event cards, Quiz, Tales of Daniel (furnace, tree, den and the
// writing on the wall), and the camera turning to a beast when it is clicked.
const $ = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ICON = {
  narr: '<svg viewBox="0 0 24 24"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/></svg>',
  lang: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 2.6 14.6 0 17M12 3.5c-2.6 2.4-2.6 14.6 0 17"/></svg>',
  caret: '<svg class="cr" viewBox="0 0 10 10"><path d="M2 6.5 5 3.5 8 6.5"/></svg>',
  quiz: '<svg viewBox="0 0 24 24" class="qi"><path d="M9 9.2a3 3 0 1 1 4.2 2.8c-.8.4-1.2 1-1.2 1.9v.6"/><circle cx="12" cy="17.6" r=".9"/></svg>',
  tales: '<svg viewBox="0 0 24 24" class="qi" aria-hidden="true"><path d="M12 2.8c1.8 2.6 5.2 4.8 5.2 8.6A5.2 5.2 0 0 1 12 16.6 5.2 5.2 0 0 1 6.8 11.4C6.8 7.6 10.2 5.4 12 2.8z"/><path d="M12 8.5c.9 1.2 2.2 2.1 2.2 3.6A2.2 2.2 0 0 1 12 14.3a2.2 2.2 0 0 1-2.2-2.2c0-1.5 1.3-2.4 2.2-3.6z"/><path d="M9.2 18.2h5.6M10.2 20.2h3.6"/></svg>',
};
const TALE_POS = { furnace: [-330, 0, -480], den: [-520, 0, -200], tree: [430, 0, -660] }; // v13: den far from the tree (west of Babylon) // v12: Hunyuan furnace/tree come back closer; low-poly den stays far // v11 fb: pushed far back so the low-poly only reads as silhouettes
const TALE_AT = { 1: ['furnace', 'tree'], 2: ['wall', 'den'] };

export async function createV10({ world, director, history, v7, statue, params }) {
  if (params.has('static')) gsap.ticker.lagSmoothing(0); // headless test renders: let tweens run in real time
  const NR = window.__NARR, LANG = window.__LANG || 'en', narr = v7.narr, T = s => (window.__tr ? window.__tr(s) : s);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const [SRC, QUIZ] = await Promise.all([fetch('data/sources.json?v=20261224launch1').then(r => r.json()), fetch('data/quiz.json?v=20261224launch1').then(r => r.json())]); const QLEVELS = QUIZ.levels || [{ id: 'all', name: 'Quiz', pass: 7, questions: QUIZ }];
  try { if (QLEVELS.some(l => (+localStorage.getItem('dan2-quiz-best-' + l.id) || 0) >= (l.pass || 7))) completeActivity('quiz', true); } catch (e) { } // v23/mono2: an earlier pass counts as the quiz activity (silently; migration keeps its old Royal Lamassu reward)
  const hist = document.getElementById('hist'), hctrl = hist.querySelector('.h-ctrl');
  const pauseHist = () => history.active && history.st.playing && history.pause();

  // ---------------------------------------------------------------- dropdowns + corner controls
  function dropdown(cls, icon, items, cur, pick, title) {
    const el = $(`<div class="dd ${cls}"><button class="dd-b clayc" title="${esc(title)}" aria-haspopup="listbox">${icon}<span class="dd-v"></span>${ICON.caret}</button><ul class="dd-m clayf" role="listbox"></ul></div>`);
    const b = el.querySelector('.dd-b'), m = el.querySelector('.dd-m');
    const render = () => { const c = cur(), it = items(); el.querySelector('.dd-v').textContent = (it.find(x => x[0] === c) || it[0])[2] || (it.find(x => x[0] === c) || it[0])[1]; m.innerHTML = it.map(([k, n]) => `<li role="option" data-k="${esc(k)}" class="${k === c ? 'on' : ''}">${esc(n)}</li>`).join(''); el.classList.toggle('off', c === 'off'); };
    b.addEventListener('click', e => { e.stopPropagation(); document.querySelectorAll('.dd.open').forEach(d => d !== el && d.classList.remove('open')); render(); el.classList.toggle('open'); });
    m.addEventListener('click', e => { const li = e.target.closest('li'); if (!li) return; e.stopPropagation(); el.classList.remove('open'); pick(li.dataset.k); render(); });
    render(); el.render = render; return el;
  }
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.dd')) document.querySelectorAll('.dd.open').forEach(d => d.classList.remove('open')); });
  addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.dd.open').forEach(d => d.classList.remove('open')); });
  const short = { historian: NR?.names?.historian, daniel: NR?.names?.daniel, nebuchadnezzar: NR?.names?.nebuchadnezzar, bible: { en: 'KJV Bible', ru: 'Библия', es: 'Biblia', pt: 'Bíblia', fr: 'Bible' }[LANG], kids: NR?.names?.kids, interp: T('Interpretation'), off: { en: 'Off', ru: 'Выкл.', es: 'Apagado', pt: 'Desligado', fr: 'Arrêté' }[LANG] || T('Off') };
  const narrDD = dropdown('dd-narr', ICON.narr, () => { const n = narr.names(); return [['off', n.off, short.off], ...narr.order.map(g => [g, n[g], short[g]])]; }, () => narr.choice, k => { narr.set(k); if (!history.active && !document.body.classList.contains('prophecy') && k !== 'off') readView(true); }, T('Narration'));
  narr.onChange(() => narrDD.render());
  const langDD = dropdown('dd-lang', ICON.lang, () => Object.entries(LANGS).map(([k, n]) => [k, n, k.toUpperCase()]), () => LANG, k => {
    if (k === LANG) return; try { localStorage.setItem('dan2-lang', k); } catch (e) { }
    const u = new URL(location.href); u.searchParams.set('lang', k); if (history.active) { u.searchParams.set('mode', 'history'); u.searchParams.set('s', Math.round(history.st.s)); } location.href = u.toString();
  }, 'Language');
  const snd = hctrl.querySelector('.snd');
  const vctrl = $(`<div id="vctrl"></div>`); document.body.appendChild(vctrl);
  let lastNarrOrder = narr.order.join(',');
  function placeCtrls() { const ord = narr.order.join(','); if (ord !== lastNarrOrder) { lastNarrOrder = ord; narrDD.render(); } const host = history.active ? hctrl : vctrl; narrDD.style.display = ''; narrDD.classList.toggle('in-hist', !!history.active); if (snd.parentNode !== host || narrDD.parentNode !== host || langDD.parentNode !== host) { host.appendChild(snd); host.appendChild(narrDD); host.appendChild(langDD); } }
  placeCtrls(); document.documentElement.lang = LANG;

  // ---------------------------------------------------------------- Bible reading in Assembled / Exploded / focus / Stone
  let viewKey = null, viewArmed = false; const armView = () => (viewArmed = true); addEventListener('pointerdown', armView, { once: true, capture: true }); addEventListener('keydown', armView, { once: true, capture: true }); /* launch2: keyboard activation of Enter counts too */
  /* launch2: called synchronously from the loading screen's Enter click, so the landing intro voiceover starts inside the user gesture
     (browsers block audio started later from a frame/timer). Only on the landing Statue view, only if narration + sound are on. */
  window.__enterIntro = () => { viewArmed = true; if (history.active || document.body.classList.contains('prophecy') || window.__presenter) return; if (curView() !== 'assembled') return; if (!narr.on || (window.__v9 && !window.__v9.on)) return; readView(); lastMode = 'assembled'; };
  const curView = () => director.state === 'focus' && director.focused ? director.focused.name : director.state === 'stone' ? 'stone' : director.base === 'exploded' || director.state === 'exploded' ? 'exploded' : 'assembled';
  let openingRead = false; /* eve37: the opening (Assembled) reading plays once per visit; reassembling or coming back from History / Prophecy does not repeat it (a narrator change or a section click still reads) */
  function readView(force) { if (document.body.classList.contains('prophecy')) return; const k = curView(), x = NR && NR.bible.views[k]; if (!x || !narr.on) return; if (k === 'assembled') { if (openingRead && !force) return; openingRead = true; } const who = ['bible', 'kids', 'historian'].includes(narr.guide) ? narr.guide : 'bible'; /* eve36: each Statue-page narrator plays its own track (was KJV for all) */ narr.speak(x.text, 'v-' + k, who); showVerse(x); viewKey = k; }
  const verseEl = $(`<div id="vverse" class="clayf"><div class="vv-ref"></div><div class="vv-t"></div></div>`); document.body.appendChild(verseEl);
  function showVerse(x) { return; /* v11 fb: no Bible text overlay in assembled/exploded, voiceover only */ if (director.state === 'stone') return; verseEl.querySelector('.vv-ref').textContent = x.ref; verseEl.querySelector('.vv-t').textContent = x.text; verseEl.classList.add('on'); clearTimeout(showVerse._t); showVerse._t = setTimeout(() => verseEl.classList.remove('on'), 9000 + x.text.length * 45); }

  // ---------------------------------------------------------------- recorded battle, ducked under the voice
  const battles = []; let bk = 0;
  // v23: the major battles also get a 13 s cut of 'Medieval battle 1500 AD' (klavo1985, Freesound 349382, CC0), mixed in under the existing clip:
  // 2 s fade-in / 3 s fade-out baked into the file (-25 LUFS) and a lower play level (.4 vs .62), so it sits around the music bed, never over the battle clip.
  // Carchemish 605 BC, Jerusalem 587/586 BC, Gaugamela 331 BC, Pydna 168 BC, the Temple burns AD 70 (539 BC Babylon fell 'without battle' and AD 476 was a deposition, so they keep the normal clip only).
  // v26: the medieval clip (battle_med2.mp3, -15.2 LUFS, ~3.5 dB louder than the normal clip, peak -3.9 dBFS, played at 1.45x the normal level) REPLACES the normal clip on
  // an irregular set of battles. Every battle event: 605 Carchemish M, 586 Jerusalem N, 539 Babylon N, 334 Granicus M, 333 Issus N,
  // 331 Gaugamela M, 168 Pydna M, 63 Pompey N, 30 Alexandria M, AD 70 Jerusalem N, AD 476 Ravenna N.
  const MED = new Set([-605, -586, -334, -331, -168, -30]); /* eve34: 586 BC Jerusalem gets the medieval clip, as the Prophecy 586 BC stop does */
  const HIST_SFX = { '-539': ['audio/sfx/stop-539.mp3', 1.7], 70: ['audio/sfx/stop-ad70.mp3', 1.75] }; /* eve34: Prophecy stop sounds on the same History events (writing on the wall at 539 BC, the temple burning AD 70), level-matched to the battle clips (~-30 LUFS in play, ducked under the voice) */
  const addBattle = (src, lvl, med) => { const a = new Audio(src); a.volume = 0; a.play().catch(() => { }); a.v = 0; a.lvl = lvl * .6 * .75; /* eve10: battle sounds -40% */ /* eve18: battle/war SFX a further -25% */ a.med = !!med; battles.push(a); window.__battleLog && window.__battleLog.push({ src, at: performance.now(), a }); a.onended = () => battles.splice(battles.indexOf(a), 1); };
  history.onBattleSfx = (site, B) => { if (window.__presenter) return; /* v20: no battle/crowd SFX in Presenter */ if (!window.__v9 || !window.__v9.on) return; if (B && HIST_SFX[B.year]) { const h = HIST_SFX[B.year]; addBattle(h[0] + '?v=20261224launch1', h[1]); return; } if (B && MED.has(B.year)) addBattle('data/audio/battle_med2.mp3?v=20261224launch1', 1.45, true); else addBattle(`data/audio/battle_${bk++ % 2}.mp3`, 1); };

  // ---------------------------------------------------------------- sources + staged cards + tale glints
  const srcPan = $(`<aside id="srcpan" class="clayf"><button class="ghost sp-x">Close <kbd>Esc</kbd></button><div class="sp-eyebrow">Primary sources</div><h3 class="sp-title"></h3><div class="sp-list"></div></aside>`); document.body.appendChild(srcPan);
  function openSources(idx) {
    const ids = SRC.events[String(idx)] || []; const e = history.events[idx]; srcPan.querySelector('.sp-title').textContent = `${e.date} · ${e.title}`;
    srcPan.querySelector('.sp-list').innerHTML = ids.map(id => { const x = SRC.items[id]; const seal = `<div class="sp-seal sp-${x.kind === 'scripture' ? 'scr' : 'his'}">${x.kind === 'scripture' ? '<svg viewBox="0 0 48 48"><path d="M10 9h24c3 0 5 2 5 5v25H15c-3 0-5-2-5-5z"/><path d="M10 34c0-3 2-5 5-5h24M16 15h16M16 20h16M16 25h11"/></svg>' : '<svg viewBox="0 0 48 48"><path d="M8 40h32M10 36h28M12 14h24M14 14v22M21 14v22M27 14v22M34 14v22M8 14l16-7 16 7"/></svg>'}<span>${esc(T(x.kind === 'scripture' ? 'Scripture' : 'Historian'))}</span></div>`;
      return `<figure class="sp-it${x.img ? '' : ' sp-txt'}">${x.img ? `<img src="${x.img}" alt="${esc(x.name)}" loading="lazy">` : seal}<figcaption><b>${esc(x.name)}</b><i>${esc(x.where)}</i><blockquote>${esc(x.quote)}</blockquote><p>${esc(x.note)}</p><div class="sp-links">${x.museum ? `<a href="${x.museum}" target="_blank" rel="noopener">${esc(T('Museum page'))} ↗</a>` : ''}${x.link ? `<a href="${x.link}" target="_blank" rel="noopener">${esc(x.linkLabel || T('Read the text'))} ↗</a>` : ''}${x.file ? `<a href="${x.file}" target="_blank" rel="noopener" class="cr">${esc(x.credit)}</a>` : ''}</div></figcaption></figure>`; }).join('');
    srcPan.classList.add('on'); pauseHist();
  }
  srcPan.addEventListener('click', e => { if (e.target.closest('.sp-x')) srcPan.classList.remove('on'); });
  history.onCardFill = (idx, card) => {
    const acts = card.querySelector('.c-actions'); acts.querySelectorAll('.src-btn, .tale-chip').forEach(n => n.remove());
    if (SRC.events[String(idx)]) { const b = $(`<button class="ev-btn src-btn">${esc(T('Sources'))} <span class="conf">· ${SRC.events[String(idx)].length}</span></button>`); b.onclick = ev => { ev.stopPropagation(); openSources(idx); }; acts.appendChild(b); }
    (TALE_AT[idx] || []).forEach(k => { const t = NR.tales[k]; const c = $(`<button class="tale-chip" title="${esc(T('A tale of this time'))}"><i>✦</i>${esc(t.title)}</button>`); c.onclick = ev => { ev.stopPropagation(); openTale(k, true); }; acts.appendChild(c); });
    card.classList.remove('swap');
  };
  if (srcPan) history.refreshCard && history.refreshCard();

  // ---------------------------------------------------------------- tools stack: Codex, Tablet, Quiz, Tales
  const tools = document.getElementById('tools');
  const qBtn = $(`<button id="quiz-btn" class="clay-btn" title="Test what you know">${ICON.quiz}<b>Quiz</b><span><em>–</em></span></button>`);
  const tBtn = $(`<button id="tales-btn" class="clay-btn" title="Tales of Daniel">${ICON.tales}<b>Tales</b><span><em>0</em> / 4</span></button>`);
  tools.appendChild(qBtn); tools.appendChild(tBtn); tools.classList.add('v10');
  const share = document.getElementById('share'); if (share) tools.prepend(share);

  // ---------------------------------------------------------------- quiz
  const qz = $(`<div id="quiz"><div class="qz-tab clayf">
    <div class="qz-pick"><div class="qz-h">${esc(T('Interpret the dream'))}</div>
      <p class="qz-pick-l">${esc(T('Choose a level · score 7 of 8 to pass'))}</p>
      <button data-lv="young" class="clayc qz-lv"><b>${esc(T('Young Explorer'))}</b><span>${esc(T('Clearer questions · a gentle start'))}</span></button>
      <button data-lv="scholar" class="clayc qz-lv"><b>${esc(T('Scholar'))}</b><span>${esc(T('Closer reading · denser details'))}</span></button>
      <button data-lv="prophecy" class="clayc qz-lv"><b>${esc(T('Prophecy'))}</b><span>${esc(T('Daniel 7–9 · times, weeks and kingdoms'))}</span></button>
    </div>
    <div class="qz-play" hidden>
      <div class="qz-top"><span class="qz-h"></span><span class="qz-n"></span></div>
      <div class="qz-ill"><img alt=""></div><h3 class="qz-q"></h3><div class="qz-a"></div>
      <div class="qz-fb"></div><div class="qz-nav"><button class="qz-next clayc" disabled>${esc(T('Next'))}</button></div>
    </div>
    <button class="qz-x">Close · Esc</button></div></div>`);
  document.body.appendChild(qz);
  let order = [], qi = 0, score = 0, answered = false, curLv = null, QZ = [];
  function bestKey(id) { return 'dan2-quiz-best-' + id; }
  function renderBest() {
    const ys = +localStorage.getItem(bestKey('young')) || 0, ss = +localStorage.getItem(bestKey('scholar')) || 0, ps = +localStorage.getItem(bestKey('prophecy')) || 0; /* eve36: Prophecy level */
    const best = Math.max(ys, ss, ps); qBtn.querySelector('span').innerHTML = best ? `<em>${best}</em> / 8` : `<em>–</em>`;
  }
  function openPick() { qz.querySelector('.qz-pick').hidden = false; qz.querySelector('.qz-play').hidden = true; qz.classList.remove('done', 'answered'); qz.classList.add('on'); pauseHist(); }
  function startQuiz(lv) {
    curLv = QLEVELS.find(l => l.id === lv) || QLEVELS[0]; QZ = curLv.questions; order = shuffle(QZ.map((_, i) => i)).slice(0, curLv.draw || 8); qi = 0; // v16: the Scholar pool is larger than one run score = 0;
    qz.querySelector('.qz-pick').hidden = true; qz.querySelector('.qz-play').hidden = false;
    const ph = qz.querySelector('.qz-play .qz-h'); if (ph) ph.textContent = T(curLv.name); showQ();
  }
  function showQ() {
    const x = QZ[order[qi]]; answered = false; qz.classList.remove('done', 'answered');
    qz.querySelector('.qz-n').textContent = `${qi + 1} / ${order.length}`; qz.querySelector('.qz-ill img').src = x.img; qz.querySelector('.qz-q').textContent = x.q;
    const a = qz.querySelector('.qz-a'); a.innerHTML = ''; const opts = shuffle(x.a.map((t, i) => [t, i]));
    opts.forEach(([t, i]) => { const b = $(`<button data-i="${i}">${esc(t)}</button>`); a.appendChild(b); });
    qz.querySelector('.qz-fb').innerHTML = ''; qz.querySelector('.qz-next').disabled = true; qz.querySelector('.qz-next').textContent = T(qi < order.length - 1 ? 'Next' : 'See result');
  }
  qz.querySelectorAll('[data-lv]').forEach(btn => {
    btn.type = 'button';
    btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); startQuiz(btn.dataset.lv); });
  });
  qz.addEventListener('click', e => {
    if (e.target.closest('[data-lv]')) return; // handled above
    if (e.target.closest('.qz-x') || e.target === qz) { qz.classList.remove('on'); return; }
    if (e.target.closest('.qz-tab') && !e.target.closest('.qz-a, .qz-next, .qz-x')) return; // don't dismiss on tablet chrome
    const b = e.target.closest('.qz-a button'); const x = QZ[order[qi]];
    if (b && !answered && x) {
      answered = true; const ok = b.dataset.i === '0'; if (ok) score++; b.classList.add(ok ? 'ok' : 'no');
      const right = qz.querySelector('.qz-a [data-i="0"]'); if (right) right.classList.add('ok');
      qz.classList.add('answered'); qz.querySelector('.qz-fb').innerHTML = `<b>${ok ? T('Correct') : T('Not quite')}</b> ${esc(x.why || '')}<i>${esc(x.ref || '')}</i>`;
      qz.querySelector('.qz-next').disabled = false;
    }
    if (e.target.closest('.qz-next')) {
      if (!answered && !qz.classList.contains('done')) return;
      if (qz.classList.contains('done')) return openPick();
      if (qi < order.length - 1) { qi++; showQ(); } else finish();
    }
  });
  function finish() {
    qz.classList.add('done'); qz.classList.remove('answered');
    const pass = score >= (curLv.pass || 7);
    if (pass) completeActivity('quiz'); // mono2: passing any quiz level (first time) unlocks a random hidden statue
    try { const k = bestKey(curLv.id); if (score > (+localStorage.getItem(k) || 0)) localStorage.setItem(k, String(score)); } catch (e) { }
    renderBest();
    qz.querySelector('.qz-n').textContent = pass ? T('Passed') : T('Try again');
    qz.querySelector('.qz-ill img').src = 'data/quiz/stone.webp';
    qz.querySelector('.qz-q').textContent = `${score} / ${order.length}`;
    qz.querySelector('.qz-a').innerHTML = ''; qz.querySelector('.qz-fb').innerHTML = pass
      ? `<b>${T('Well done')}</b> ${esc(T('You passed this level.'))}`
      : `<b>${T('Keep studying')}</b> ${esc(T('Score 7 of 8 to pass.'))}`;
    qz.querySelector('.qz-next').disabled = false; qz.querySelector('.qz-next').textContent = T('Choose level');
  }
  qBtn.onclick = e => { e.stopPropagation(); if (qz.classList.contains('on')) qz.classList.remove('on'); else openPick(); }; renderBest();

  // ---------------------------------------------------------------- Tales of Daniel: low-poly places near the wall
  const TK = 'dan2-tales'; let seen = new Set(); try { seen = new Set(JSON.parse(localStorage.getItem(TK) || '[]')); } catch (e) { }
  const renderTales = () => (tBtn.querySelector('span').innerHTML = `<em>${seen.size}</em> / 4`); renderTales();
  const fogless = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,200,130,1)'); g.addColorStop(.35, 'rgba(255,130,50,.45)'); g.addColorStop(1, 'rgba(120,40,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const glow = (s, o = .5) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: o, fog: false })); m.scale.setScalar(s); m.userData.o = o; return m; };
  const brick = fogless(0x1a1410), dark = fogless(0x120c09), stoneM = fogless(0x2c2621), bark = fogless(0x22170f, { flatShading: true }), leaf = fogless(0x1d2016, { flatShading: true }), barkLit = fogless(0x3a2818, { flatShading: true, emissive: 0x1c120a, fog: false }), leafLit = fogless(0x33402a, { flatShading: true, emissive: 0x2c3a18, fog: false }), bandM = new THREE.MeshStandardMaterial({ color: 0x6b5035, metalness: .8, roughness: .5, envMap: world.envMap, envMapIntensity: .5 });
  const TALES = {};
  function mk(k, g, focusY, glows) { g.position.set(...TALE_POS[k]); world.scene.add(g); g.traverse(o => { if (o.isMesh) { o.userData.tale = k; o.castShadow = false; o.receiveShadow = true; } }); TALES[k] = { g, focusY, glows, h: 0 }; }
  { // the furnace (Dan 3): stepped brick kiln with a domed top and a glowing mouth
    const g = new THREE.Group(); const base = new THREE.Mesh(new THREE.BoxGeometry(40, 5, 34), brick); base.position.y = 2.5; g.add(base);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(15, 17, 22, 9), brick); body.position.y = 16; g.add(body);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(15, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), brick); dome.position.y = 27; g.add(dome);
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 10, 6), brick); ch.position.set(4, 44, -3); g.add(ch);
    const mouth = new THREE.Mesh(new THREE.PlaneGeometry(9, 11), new THREE.MeshBasicMaterial({ color: 0xc45a22, transparent: true, opacity: .28, fog: false })); mouth.position.set(0, 10.5, 16.6); g.add(mouth); mouth.userData.flick = 1;
    const arch = new THREE.Mesh(new THREE.CircleGeometry(4.5, 10, 0, Math.PI), mouth.material); arch.position.set(0, 16, 16.6); g.add(arch);
    // v13b: four figures in the mouth — three men + a distinct 4th (taller, brighter outline)
    const figM = new THREE.MeshBasicMaterial({ color: 0x0a0604, transparent: true, opacity: .92, fog: false, depthWrite: false });
    const figGlow = new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: .55, fog: false, depthWrite: false, blending: THREE.AdditiveBlending });
    const men = new THREE.Group(); men.position.set(0, 9.2, 16.2); men.userData.keepFigs = true;
    [[-2.4, 0, 1], [0, 0, 0], [2.4, 0, 1]].forEach(([x, y, z], i) => {
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(.55, 2.2, 3, 6), figM); body.position.set(x, 1.6, z); men.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(.42, 6, 5), figM); head.position.set(x, 3.2, z); men.add(head);
    });
    // 4th figure — taller, luminous outline ("like the Son of God")
    const fourth = new THREE.Group(); fourth.position.set(0, 0.4, -0.6);
    const fBody = new THREE.Mesh(new THREE.CapsuleGeometry(.7, 3.4, 3, 6), figM); fBody.position.y = 2.2; fourth.add(fBody);
    const fHead = new THREE.Mesh(new THREE.SphereGeometry(.5, 6, 5), figM); fHead.position.y = 4.4; fourth.add(fHead);
    const halo = new THREE.Mesh(new THREE.CapsuleGeometry(.95, 3.8, 3, 8), figGlow); halo.position.y = 2.3; fourth.add(halo);
    const hGlow = glow(8, .35); hGlow.position.set(0, 3.5, .5); fourth.add(hGlow); men.add(fourth);
    g.add(men);
    const gl = glow(34, .32); gl.position.set(0, 12, 20); g.add(gl); const gl2 = glow(14, .25); gl2.position.set(4, 51, -3); g.add(gl2);
    g.rotation.y = .45; mk('furnace', g, 18, [gl, gl2, mouth, hGlow]);
  }
  { // the great tree (Dan 4): broad canopy, the stump bound with a band of iron and brass
    const g = new THREE.Group(); const trunk = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 6.5, 40, 7), bark); trunk.position.y = 20; g.add(trunk);
    for (const [x, y, z, r] of [[0, 52, 0, 22], [-15, 44, 5, 15], [15, 46, -4, 16], [3, 64, -2, 14], [-6, 40, -12, 12], [10, 38, 12, 11]]) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), leaf); c.position.set(x, y, z); c.rotation.set(x, y, z); c.scale.y = .72; g.add(c); }
    for (const y of [7, 9.2]) { const b = new THREE.Mesh(new THREE.TorusGeometry(6.1, .55, 6, 14), bandM); b.rotation.x = Math.PI / 2; b.position.y = y; g.add(b); }
    for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.6, 1.8, 14, 5), bark); const a = i / 5 * 6.28; r.position.set(Math.cos(a) * 6, 1.2, Math.sin(a) * 6); r.rotation.set(Math.sin(a) * 1.3, 0, -Math.cos(a) * 1.3); g.add(r); }
    const gl = glow(30, .18); gl.position.set(0, 9, 4); g.add(gl); const gc = glow(120, .2); gc.position.set(0, 50, 6); g.add(gc); const gc2 = glow(60, .16); gc2.position.set(0, 66, 4); g.add(gc2);
    g.traverse(o => { if (o.isMesh && o.material === leaf) o.material = leafLit; else if (o.isMesh && o.material === bark) o.material = barkLit; }); const tl = new THREE.PointLight(0xffc27a, 2.4, 240, 0); tl.position.set(0, 30, 60); g.add(tl); mk('tree', g, 34, [gl, gc, gc2]);
  }
  { // the lions' den (Dan 6): a stone-lined pit, a sealing stone, two pairs of eyes in the dark
    const g = new THREE.Group(); const pit = new THREE.Mesh(new THREE.CircleGeometry(13, 14), dark); pit.rotation.x = -Math.PI / 2; pit.position.y = .3; g.add(pit);
    const ring = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), stoneM, 22); const d = new THREE.Object3D();
    for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; d.position.set(Math.cos(a) * 15, 2 + (i % 3) * .4, Math.sin(a) * 15); d.rotation.set(0, -a, 0); d.scale.set(3.5, 4 + (i % 4) * .6, 5); d.updateMatrix(); ring.setMatrixAt(i, d.matrix); } g.add(ring);
    const seal = new THREE.Mesh(new THREE.BoxGeometry(9, 3, 6), stoneM); seal.position.set(14, 4.4, 8); seal.rotation.y = .6; g.add(seal);
    const eyes = [];
    for (const [x, z] of [[-4, 2], [5, -3]]) for (const dx of [-.9, .9]) { const e = glow(2.2, .55); e.position.set(x + dx, 3.2, z); g.add(e); eyes.push(e); }
    const gl = glow(36, .12); gl.position.set(0, 4, 0); g.add(gl); mk('den', g, 6, [gl, ...eyes]); TALES.den.eyes = eyes;
  }
  { // the writing on the wall (Dan 5): faint Aramaic letters glowing on the curtain wall
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); x.fillStyle = 'rgba(255,190,120,1)'; x.shadowColor = 'rgba(255,120,40,1)'; x.shadowBlur = 24; x.font = '700 120px "Noto Serif Hebrew", "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText('מנא מנא תקל ופרסין', 512, 132);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const a = -.2, R = 960, p = new THREE.Mesh(new THREE.PlaneGeometry(96, 24), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); p.position.set(Math.sin(a) * R, 21, -Math.cos(a) * R); p.lookAt(0, 21, 0);
    const g = new THREE.Group(); g.add(p); world.scene.add(g); p.userData.tale = 'wall'; const gl = glow(70, .12); gl.position.copy(p.position).multiplyScalar(.985); g.add(gl);
    TALES.wall = { g, focusY: 21, glows: [gl], plate: p, h: 0, center: p.position.clone() };
  }
  for (const k of ['furnace', 'tree', 'den']) { TALES[k].center = TALES[k].g.position.clone(); TALES[k].center.y = TALES[k].focusY; }
  const pickables = []; for (const k in TALES) TALES[k].g.traverse(o => { if (o.isMesh && o.userData.tale) pickables.push(o); });
  // v17: distant props (furnace, tree, den) are toned like Babylon's wall line behind them: near-black silhouettes, warmed
  // at the foot by the city glow, with only a trace of their own lighting. They no longer take the (lighter) scene fog.
  function toneProp(mt) {
    if (!mt || mt.userData.tone17) return; mt.userData.tone17 = 1;
    mt.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vPY17;').replace('#include <project_vertex>', '#include <project_vertex>\nvPY17 = (modelMatrix * vec4(transformed, 1.)).y;');
      sh.uniforms.uBase17 = { value: 0 };
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPY17; uniform float uBase17;').replace('#include <fog_fragment>', `{
        float h17 = vPY17 - uBase17; // height above the ground the prop stands on
        vec3 sil = mix(vec3(.052, .023, .009), vec3(.005, .0035, .0025), smoothstep(0., 30., vPY17));
        gl_FragColor.rgb = sil + min(gl_FragColor.rgb, vec3(1.)) * vec3(.2, .13, .075);
        // v17c: grounded. The old warm foot (sil at y = 0) made a lighter band at the base; sink the bottom into a dark contact shade that
        // matches the dark earth, and let the silhouette tone return a little above it.
        vec3 earth = vec3(.0075, .0048, .0032);
        float contact = 1. - smoothstep(-.5, 5., h17);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, earth, contact * .82);
        gl_FragColor.rgb *= 1. - .3 * (1. - smoothstep(-.5, 1.6, h17)); }`);
      mt.userData.uBase17 = sh.uniforms.uBase17;
    };
    mt.customProgramCacheKey = () => 'prop17'; mt.needsUpdate = true;
  }
  // v13: tales as dark silhouettes + a small dim firepit beside each (furnace/tree/den)
  for (const k of ['furnace', 'tree', 'den']) {
    const t = TALES[k]; if (!t) continue;
    t.g.traverse(o => { if (o.isPointLight) o.intensity *= .15; if (!o.isMesh || !o.material) return; const m = o.material;
      if (m.color) m.color.multiplyScalar(.22); if ('emissiveIntensity' in m) m.emissiveIntensity = 0; if ('envMapIntensity' in m) m.envMapIntensity = .05; toneProp(m); });
    (t.glows || []).forEach(g => { if (g.material) g.material.opacity = Math.min(g.material.opacity || .2, .025); if (g.userData) g.userData.o = .025; }); // v17: their additive halos read as grey haze
    const pit = new THREE.Group(); const bowl = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 1.4, 8), fogless(0x1a120c)); bowl.position.y = .7; pit.add(bowl);
    const flame = glow(9, .14); flame.position.y = 3.2; pit.add(flame);
    const pl = new THREE.PointLight(0xff7a2a, .55, 40, 1.5); pl.position.y = 3.5; pit.add(pl);
    const side = k === 'den' ? 1 : -1; pit.position.set(side * 28, 0, 18); t.g.add(pit); t.firepit = pit;
  }

  // v12: Hunyuan GLBs for the furnace and the tree, loaded lazily (tales opened / list opened / camera drawn near / Babylon era in History).
  // The low-poly versions stay as stand-ins until each model arrives. Fog is thinned on them and warm emissive keeps them glowing in the dark.
  const HQ = { furnace: { f: 'tale_furnace', h: 50, rot: .5, emi: 0xff8a3a, ei: .16, fogK: .45 }, tree: { f: 'tale_tree', h: 86, rot: -.4, emi: 0xffc27a, ei: .3, fogK: .35 } };
  const hqLoader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); let hqStarted = false;
  function loadHQ() {
    if (hqStarted || new URLSearchParams(location.search).has('lowtales')) return; hqStarted = true;
    for (const k in HQ) { const o = HQ[k];
      hqLoader.loadAsync(`models/tales/${o.f}.glb?v=20261027c`).then(gl => {
        const m = gl.scene, box = new THREE.Box3().setFromObject(m), sz = box.getSize(new THREE.Vector3()), sc = o.h / sz.y; m.scale.setScalar(sc);
        box.setFromObject(m); const c = box.getCenter(new THREE.Vector3()); m.position.set(-c.x, -box.min.y, -c.z);
        const piv = new THREE.Group(); piv.add(m); piv.rotation.y = o.rot - TALES[k].g.rotation.y;
        m.traverse(x => { if (!x.isMesh) return; x.userData.tale = k; x.castShadow = false; x.receiveShadow = true; pickables.push(x);
          const mt = x.material; mt.envMapIntensity = .08; mt.emissive = new THREE.Color(o.emi); mt.emissiveMap = mt.map; mt.emissiveIntensity = Math.min(o.ei, .06); mt.color && mt.color.multiplyScalar(.35);
          toneProp(mt); }); // v17: wall-line silhouette tone (was a thinner, lighter fog that read grey)
        TALES[k].g.children.forEach(ch => {
          if (ch.userData && ch.userData.keepFigs) return; // keep our 3+1 figures
          if (ch.isMesh && !ch.userData.flick) ch.visible = false;
          if (ch.userData && ch.userData.flick) ch.visible = false;
        });
        TALES[k].g.add(piv); TALES[k].hq = piv; setTimeout(() => groundProp(k), 0); TALES[k].focusY = k === 'tree' ? 40 : 22; TALES[k].center.y = TALES[k].focusY;
        if (k === 'tree') { const l = new THREE.PointLight(0xffc27a, .12, 220, 0); l.position.set(0, 50, 70); TALES[k].g.add(l); TALES[k].hqLight = l; }
        if (k === 'furnace') {
          // Dim the HQ glow so the kiln blends with the ground (less red/boxy)
          m.traverse(x => { if (!x.isMesh || !x.material) return; const mt = x.material;
            if (mt.emissive) mt.emissive.multiplyScalar(.35); mt.emissiveIntensity = Math.min(mt.emissiveIntensity || 0, .03);
            if (mt.color) mt.color.multiplyScalar(.55); });
          const l = new THREE.PointLight(0xff7a2a, .12, 90, 1.2); l.position.set(0, 10, 24); TALES[k].g.add(l); TALES[k].hqLight = l;
          // Re-show 4 figures in front of the HQ mouth (HQ model only has 2)
          const figs = TALES[k].g.children.find(c => c.userData && c.userData.keepFigs);
          if (figs) { figs.visible = true; figs.traverse(o => { if (o.isMesh) o.visible = true; }); figs.position.z = Math.max(figs.position.z, 18); }
        }
      }).catch(e => { console.warn('tale hq', k, e); (TALES[k].stand || []).forEach(o => (o.visible = true)); /* eve22: model failed - fall back to the low-poly stand-in */ });
    }
  }
  window.__loadTalesHQ = loadHQ;
  // eve22: the old low-poly furnace / tree stand-ins (blobby icosahedron canopy) used to show until the HQ models were lazily requested
  // (only when the tales list opened, Babylon was shown in History or the camera came near), so on some visits the OLD tree design was
  // what you saw. Now the stand-ins stay hidden and the HQ models load shortly after start-up on every visit.
  if (!new URLSearchParams(location.search).has('lowtales')) for (const k in HQ) { const st = TALES[k].stand = []; TALES[k].g.children.forEach(ch => { if (ch.isMesh && !(ch.userData && ch.userData.keepFigs)) { ch.visible = false; st.push(ch); } }); }
  setTimeout(loadHQ, 1500);

  // v17c: ground the distant props. Each gets (1) a soft dark contact-shadow / blend skirt on the ground around its foot,
  // (2) the base of the model sunk a touch into the surface, (3) the contact-shade uniform set to the ground height there.
  // v17c: ground the distant props (furnace, tree, lions' den). The old warm foot in toneProp made a lighter band where each model meets
  // the ground. Now: (1) the bottom of the model is darkened toward the colour of the dark earth (contact shade), (2) a soft dark
  // contact-shadow / blend skirt lies on the ground around the foot, (3) the model is sunk a touch into the surface.
  // Grounding is additive-safe: it runs once per group (low-poly group, then the HQ group when it arrives) and never moves a group twice.
  const skirtTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(.4, 'rgba(0,0,0,.78)'); g.addColorStop(.72, 'rgba(0,0,0,.34)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const SINK = { furnace: 1.1, tree: 1.4, den: .5 };
  function groundProp(k) {
    const t = TALES[k]; if (!t) return;
    const vis = o => { let q = o; while (q) { if (!q.visible) return false; q = q.parent; } return true; };
    t.sunkSet = t.sunkSet || new Set();
    // model groups = children of t.g that hold the prop meshes (not the firepit, not skirts)
    const groups = t.g.children.filter(ch => { if (ch === t.firepit || ch.userData.skirt17) return false; let has = false; ch.traverse(o => { if (o.isMesh && o.userData.tale === k && vis(o)) has = true; }); return has; });
    const fresh = groups.filter(g => !t.sunkSet.has(g));
    if (!fresh.length && t.skirt) return;
    const sink = SINK[k];
    fresh.forEach(g => { g.position.y -= sink; t.sunkSet.add(g); });
    const meshes = []; groups.forEach(g => g.traverse(o => { if (o.isMesh && o.userData.tale === k && vis(o)) meshes.push(o); }));
    const bb = new THREE.Box3(); meshes.forEach(m => bb.expandByObject(m)); if (!isFinite(bb.min.x)) return;
    const c = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3());
    const gy = world.groundAt ? world.groundAt(c.x, c.z) : 0;
    if (!t.skirt) {
      const k2 = k === 'den' ? 1.9 : 1.55;
      const skirt = new THREE.Mesh(new THREE.PlaneGeometry(size.x * k2, size.z * k2), new THREE.MeshBasicMaterial({ map: skirtTex, transparent: true, depthWrite: false, fog: false, opacity: k === 'den' ? .95 : .85 }));
      skirt.rotation.x = -Math.PI / 2; skirt.renderOrder = 2; skirt.userData.skirt17 = 1;
      const wp = new THREE.Vector3(c.x, gy + .05, c.z + size.z * .06); t.g.worldToLocal(wp); skirt.position.copy(wp); t.g.add(skirt); t.skirt = skirt;
    }
    t.g.traverse(o => { const u = o.material && o.material.userData && o.material.userData.uBase17; if (u) u.value = gy; });
  }
  const groundAll = () => ['furnace', 'tree', 'den'].forEach(groundProp);
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pickTale(e) { const pmWall = document.body.classList.contains('prophecy'); /* eve33: on Prophecy only the writing on the wall can be clicked (eve28 had disabled all four) */ /* eve28: on Prophecy the tree / furnace / lions' den / writing on the wall can't be hovered or clicked (like the statue slices, eve23a) */ ndc.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); ray.setFromCamera(ndc, world.camera); const h = ray.intersectObjects(pmWall ? pickables.filter(o => o.userData.tale === 'wall') : pickables, false)[0]; return h ? h.object.userData.tale : null; }
  const tip = $(`<div id="taletip"></div>`); document.body.appendChild(tip);
  let hoverTale = null;
  // launch: tale hover raycast at most once per animation frame
  let tlPend = null, tlRAF = 0;
  world.renderer.domElement.addEventListener('pointermove', ev => { tlPend = { clientX: ev.clientX, clientY: ev.clientY }; if (!tlRAF) tlRAF = requestAnimationFrame(() => { tlRAF = 0; const p = tlPend; tlPend = null; if (p) onTaleMove(p); }); });
  function onTaleMove(e) {
    if (history.active || director.state === 'stone') { hoverTale = null; tip.classList.remove('on'); return; }
    hoverTale = pickTale(e); if (hoverTale) { world.renderer.domElement.style.cursor = 'pointer'; tip.textContent = NR.tales[hoverTale].title; tip.style.transform = `translate(${e.clientX + 14}px, ${e.clientY + 10}px)`; tip.classList.add('on'); } else tip.classList.remove('on');
  }

  // overlay tablet
  const tale = $(`<aside id="tale" class="clayf"><img class="tl-img" alt=""><div class="tl-in"><div class="tl-ref"></div><h3 class="tl-title"></h3><blockquote class="tl-kjv"></blockquote><p class="tl-text"></p></div><button class="hsign tl-sign" title=""><svg viewBox="-50 -50 100 100" class="dg"><g>${[0, 45, 90, 135].map(a => `<path transform="rotate(${a})" d="M-12 -46 L12 -46 L2 -34 L1.4 44 L-1.4 44 L-2 -34Z"/>`).join('')}</g></svg></button><button class="ghost tl-x">Close <kbd>Esc</kbd></button></aside>`); document.body.appendChild(tale);
  const tlist = $(`<aside id="talelist" class="clayf"><div class="tls-h">Tales of Daniel</div>${['furnace', 'tree', 'wall', 'den'].map(k => `<button data-tale="${k}"><img src="data/tales/${k}.webp" alt=""><span><b>${esc(NR.tales[k].title)}</b><i>${esc(NR.bible.tales[k].ref)}</i></span></button>`).join('')}</aside>`); document.body.appendChild(tlist);
  tBtn.onclick = e => { e.stopPropagation(); tlist.classList.toggle('on'); };
  tlist.addEventListener('click', e => { const b = e.target.closest('[data-tale]'); if (b) { tlist.classList.remove('on'); openTale(b.dataset.tale); } });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#talelist, #tales-btn')) tlist.classList.remove('on'); });
  let openK = null, camBack = null;
  function openTale(k, noCam) { loadHQ();
    const _t = TALES[k]; if (_t && _t.hqLight) _t.hqLight.intensity = .55;
    const t = NR.tales[k], kj = NR.bible.tales[k]; openK = k; seen.add(k); try { localStorage.setItem(TK, JSON.stringify([...seen])); } catch (e) { } renderTales();
    const g = narr.guide, line = t[g === 'bible' ? 'historian' : g] || t.historian;
    tale.querySelector('.tl-img').src = `data/tales/${k}.webp`; tale.querySelector('.tl-ref').textContent = kj.ref; tale.querySelector('.tl-title').textContent = t.title; tale.querySelector('.tl-kjv').textContent = kj.text; tale.querySelector('.tl-text').textContent = line;
    tale.dataset.who = narr.names()[g === 'bible' ? 'historian' : g] || ''; const sg = tale.querySelector('.tl-sign'); sg.dataset.sign = k; sg.classList.toggle('got', false);
    tale.classList.remove('on'); void tale.offsetWidth; tale.classList.add('on'); pauseHist();
    if (narr.on) narr.speak(g === 'bible' ? kj.text : line, 't-' + k);
    if (!noCam && !history.active) focusTale(k);
    if (k === 'wall' && (!window.__v9 || window.__v9.on)) { const a = new Audio('audio/sfx/stop-539.mp3?v=20261224launch1'); a.volume = .56; a.play().catch(() => { }); window.__wallSfx = a; } /* eve33: writing-on-the-wall sound when its story opens (History and Prophecy) */
  }
  function closeTale() { if (window.__wallSfx) { const a = window.__wallSfx; window.__wallSfx = null; const v0 = a.volume, t0 = performance.now(); const iv = setInterval(() => { const q = (performance.now() - t0) / 800; a.volume = Math.max(0, v0 * (1 - q)); if (q >= 1) { clearInterval(iv); a.pause(); } }, 30); } /* eve33 */ if (!openK) return; const was = openK; openK = null; tale.classList.remove('on'); narr.stop(); release();
    const t = TALES[was]; if (t) { t.h = 0; if (t.hqLight) t.hqLight.intensity = .3; (t.glows || []).forEach(g => { if (g.material) g.material.opacity = Math.min(g.userData?.o ?? .08, .1); }); } }
  tale.addEventListener('click', e => { if (e.target.closest('.tl-x')) closeTale(); });
  document.addEventListener('pointerdown', e => { if (openK && !e.target.closest('#tale, #talelist, #tales-btn, .tale-chip, #vctrl, .h-ctrl') && e.target === world.renderer.domElement && !pickTale(e)) closeTale(); });
  // camera: turn to it from where we stand, with only a slight push in; the model sits left of centre, the tablet right
  const tmp = new THREE.Vector3();
  function hold(on) { director.hold = on; director.controls.autoRotate = false; }
  function saveCam() { if (!camBack) camBack = { p: world.camera.position.clone(), t: world.controls.target.clone() }; }
  function release() { hold(false); if (camBack && !history.active && director.state !== 'stone') { gsap.to(world.camera.position, { x: camBack.p.x, y: camBack.p.y, z: camBack.p.z, duration: 2.2, ease: 'power2.inOut' }); gsap.to(world.controls.target, { x: camBack.t.x, y: camBack.t.y, z: camBack.t.z, duration: 2.2, ease: 'power2.inOut' }); } camBack = null; }
  function focusTale(k) {
    const c = TALES[k].center; saveCam(); hold(true); gsap.killTweensOf(world.camera.position); gsap.killTweensOf(world.controls.target);
    // from a distance, a little closer than now, and swung sideways so the statue never stands between camera and tale
    const cam = world.camera.position.clone(), u = cam.clone().sub(c).setY(0), dist = u.length(); u.normalize();
    const lat = new THREE.Vector3(Math.sign(c.x) || 1, 0, 0), D = TALES[k].hq || HQ[k] ? 300 : 560; // v11: stay far back, the low-poly tales only ever read small in the distance
    const clear = P => { const d = c.clone().sub(P).setY(0), L = d.length(); d.normalize(); const t = Math.max(0, Math.min(L, -P.clone().setY(0).dot(d))); return P.clone().setY(0).addScaledVector(d, t).length(); };
    // v11: always look in from the front of the plain (where the visitor stands), far back, statue kept off the sight line
    let P = c.clone().addScaledVector(new THREE.Vector3(-c.x * .35, 0, -c.z).normalize(), D); if (clear(P) < 70) { for (let w = .25; w <= 3; w += .25) { P = c.clone().addScaledVector(u.clone().addScaledVector(lat, w).normalize(), D); if (clear(P) > 70) break; } }
    P.y = 46 + TALES[k].focusY * .5; const fw = c.clone().sub(P).setY(0).normalize(); const Tg = c.clone().addScaledVector(new THREE.Vector3(-fw.z, 0, fw.x), D * .2); Tg.y = c.y + 2; // tale sits left of the overlay
    gsap.to(world.camera.position, { x: P.x, y: P.y, z: P.z, duration: 2.6, ease: 'power2.inOut' }); gsap.to(world.controls.target, { x: Tg.x, y: Tg.y, z: Tg.z, duration: 2.6, ease: 'power2.inOut' });
  }

  // ---------------------------------------------------------------- beast focus (Assembled / Exploded)
  let beastOpen = false;
  function focusBeast(id) {
    const B = window.beasts; if (!B || history.active || director.state === 'stone') return; const it = B.items[id]; if (!it) return;
    saveCam(); hold(true); beastOpen = true; gsap.killTweensOf(world.camera.position); gsap.killTweensOf(world.controls.target);
    const c = it.holder.position.clone(); c.y += 8 + (it.lift || 0); const away = world.camera.position.clone().sub(c).setY(0).normalize();
    const D = it.len * 2.3, a0 = Math.atan2(away.x, away.z), o = { a: a0 };
    const at = a => tmp.set(c.x + Math.sin(a) * D, c.y + D * .32, c.z + Math.cos(a) * D);
    at(a0 - .25 * Math.sign(c.x || 1)); gsap.to(world.camera.position, { x: tmp.x, y: tmp.y, z: tmp.z, duration: 1.8, ease: 'power2.inOut' });
    gsap.to(world.controls.target, { x: c.x, y: c.y, z: c.z, duration: 1.8, ease: 'power2.inOut', onComplete: () => { o.a = a0 - .25 * Math.sign(c.x || 1); gsap.to(o, { a: o.a + .55 * Math.sign(c.x || 1), duration: 14, ease: 'sine.inOut', onUpdate: () => { if (!beastOpen) return; at(o.a); world.camera.position.copy(tmp); } }); } });
  }

  addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (qz.classList.contains('on')) qz.classList.remove('on'); else if (srcPan.classList.contains('on')) srcPan.classList.remove('on'); else if (openK) closeTale(); tlist.classList.remove('on'); });
  // ---------------------------------------------------------------- per-frame
  let lastMode = null, wasBeast = false;
  return {
    focusBeast, openTale, closeTale, pickTale,
    click(e) { if (history.active || director.state === 'stone') return false; const k = pickTale(e); if (k) { openTale(k); return true; } return false; },
    update(t, dt) {
      groundAll(); // v17c: once (per model) — contact skirt, sink, base shade
      if (!hqStarted && (tlist.classList.contains('on') || (history.active && history.metal === 'head') || ['furnace', 'tree'].some(k => world.camera.position.distanceTo(TALES[k].center) < 520))) loadHQ();
      placeCtrls();
      const mode = history.active ? 'history' : curView();
      if (mode !== lastMode) {
        if (lastMode === 'history' || mode === 'history') { narr.stop(); verseEl.classList.remove('on'); }
        else if (viewArmed && narr.on && !openK && !window.__presenter) readView(); // v24: Presenter owns narration (History → Stone went through a one-frame 'assembled', so the Stone clip was started here AND by Presenter)
        if (director.state === 'stone') verseEl.classList.remove('on');
        lastMode = mode;
      }
      // beast flyout closed: give the camera back
      const bOpen = !!v7.beastOpenSec; if (wasBeast && !bOpen && beastOpen) { beastOpen = false; if (!openK) release(); } wasBeast = bOpen;
      // battle volume: present, but ducked whenever a voice is speaking
      const speaking = narr.busy(), on = window.__v9 && window.__v9.on;
      for (const a of battles) { const goal = (!on ? 0 : speaking ? (a.med ? .42 : .16) : .62) * (a.lvl ?? 1); /* v26: the medieval clip is ducked much less under the voice */ a.v += (goal - a.v) * Math.min(1, dt * 3); a.volume = Math.max(0, Math.min(1, a.v)); }
      // tales: furnace/tree/den stay dark silhouettes even when opened (v13b); wall may still glint. Firepits keep a tiny flicker.
      const cur = history.active ? Math.round(history.st.s) : -1, glintFor = TALE_AT[cur] || [];
      for (const k in TALES) {
        const x = TALES[k], stayDark = k === 'furnace' || k === 'tree' || k === 'den';
        const want = stayDark ? 0 : ((hoverTale === k || openK === k) ? 1 : glintFor.includes(k) ? .6 : 0);
        x.h += (want - x.h) * Math.min(1, dt * 3);
        const fl = stayDark ? (.9 + .05 * Math.sin(t * 1.7 + k.length)) : (.82 + .12 * Math.sin(t * 2.1 + k.length) + .06 * Math.sin(t * 5.3 + k.length * 2));
        (x.glows || []).forEach(gm => { const m = gm.material; const base = stayDark ? Math.min(gm.userData.o ?? .025, .025) : (gm.userData.o ?? .5);
          if (gm.isSprite) m.opacity = base * fl * (1 + x.h * 1.6); else m.opacity = .45 * fl * (1 + x.h * .6); });
        if (x.plate) x.plate.material.opacity = (.22 + .1 * Math.sin(t * .7)) * (1 + x.h * 1.8);
        if (x.eyes) { const blink = (Math.sin(t * .9) > .97 || Math.sin(t * 1.3 + 2) > .985) ? .1 : 1; x.eyes.forEach(e => (e.material.opacity = .35 * blink)); }
        if (x.firepit) { const f = x.firepit.children.find(c => c.isSprite); if (f) f.material.opacity = .1 + .04 * Math.sin(t * 3 + k.length); }
      }
    },
  };
}
