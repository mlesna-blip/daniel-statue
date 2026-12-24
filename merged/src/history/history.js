import * as THREE from 'three';
import { gsap } from 'gsap';
import { createMap } from './map.js?v=20261224launch1';
import { createDrone } from './audio.js?v=20261224launch1';

// Per-era mood: fog tint, ambient tint, key-light temperature. Everything stays dark and fire-lit.
const MOOD = {
  head:  { fog: 0x050302, hemi: 0x4a3a28, key: 0xffd09a, amb: [1, .7, .35] },
  chest: { fog: 0x030304, hemi: 0x3a4050, key: 0xe6e4f0, amb: [.6, .7, 1] },
  belly: { fog: 0x050302, hemi: 0x45382a, key: 0xffc488, amb: [.9, .55, .3] },
  legs:  { fog: 0x030304, hemi: 0x33383f, key: 0xd4d6e0, amb: [.5, .58, .7] },
  feet:  { fog: 0x040302, hemi: 0x3e322c, key: 0xe8b898, amb: [.8, .45, .3] },
};
const NORMAL_FOG = 0x040302;
const INTRO_CAM = { pos: new THREE.Vector3(0, 5, 215), target: new THREE.Vector3(0, 64, 0) };
const PART = { head: 'Head of Gold', chest: 'Chest & Arms of Silver', belly: 'Belly & Thighs of Bronze', legs: 'Legs of Iron', feet: 'Feet of Iron & Clay' };
const CONF = { high: 'Well attested', medium: 'Attested, date debated', debated: 'Debated' };

export async function createHistory({ world, statue, director, params }) {
  const map = await createMap(world, { lite: statue.lite });
  const evidence = await fetch('data/evidence.json?v=20261224launch1').then(r => r.json()).catch(() => ({}));
  const { events } = map; const N = events.length;
  const { hemi, key } = world;
  const base = { hemiC: hemi.color.clone(), hemiI: hemi.intensity, keyC: key.color.clone(), keyI: key.intensity, keyA: key.angle, keyP: key.penumbra, keyTY: key.target.position.y };
  const HS = 1; // statue scale in history mode

  // ---- UI
  const $ = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
  const yearPos = i => i / (N - 1) * 100;
  const root = $(`<div id="hist">
    <header class="title"><div class="eyebrow">Empires in History · Daniel 2</div><h1>The Witness of History</h1><div class="sub">605 BC – AD 476</div></header>
    <nav class="h-modes"><button data-a="free">Free look</button><button data-a="exit" class="ghost">Back</button></nav>
    <div class="h-ctrl"><button data-a="hprev" class="pv" title="Previous stop" aria-label="Previous stop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6.5 9 12l5.5 5.5"/></svg></button><button data-a="play" class="pp" title="Play (Space)" aria-label="Play"><svg viewBox="0 0 40 40"><circle class="ring" cx="20" cy="20" r="18.5"/><path class="i-play" d="M16 12.5 L28 20 L16 27.5Z"/><g class="i-pause"><rect x="14" y="12.5" width="4" height="15" rx="1"/><rect x="22" y="12.5" width="4" height="15" rx="1"/></g></svg></button><button data-a="hnext" class="pv" title="Next stop" aria-label="Next stop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6.5 15 12l-5.5 5.5"/></svg></button><button data-a="sound" class="snd" title="Sound" aria-label="Sound"><svg viewBox="0 0 24 24"><path class="spk" d="M4 9h4l5-4v14l-5-4H4z"/><path class="wv" d="M16 8.5c1.6 1.9 1.6 5.1 0 7M18.6 6c2.9 3.4 2.9 8.6 0 12"/><path class="x" d="M16.5 9.5l5 5M21.5 9.5l-5 5"/></svg></button><div class="pp-state">Paused</div></div>
    <article class="card"><div class="c-relief"><img alt=""></div><div class="c-in"><div class="c-era"></div><div class="c-date"></div><h2 class="c-title"></h2><div class="rule"></div><p class="c-body"></p><div class="c-verse"></div>
      <div class="c-actions"><button data-a="evidence" class="ev-btn">Evidence <span class="conf"></span></button></div></div></article>
    <aside class="evidence"><button data-a="evclose" class="ghost ev-x">Close <kbd>Esc</kbd></button><div class="e-eyebrow">Historical evidence</div><h3 class="e-title"></h3><div class="e-conf"></div><p class="e-sum"></p>
      <div class="e-h">Sources</div><ul class="e-src"></ul><div class="e-h">Accuracy & differing views</div><ul class="e-views"></ul></aside>
    <div class="labels"></div>
    <div class="h-year"><span class="y"></span><span class="t"></span></div>
    <footer class="h-timeline"><div class="track"><div class="fill"></div><div class="head"></div>${events.map((e, i) => `<button class="mark m-${e.metal}" data-i="${i}" style="left:${yearPos(i)}%"><span class="dot"></span><span class="lbl">${e.date.replace(' BC', '').replace('AD ', 'AD')}</span></button>`).join('')}</div>
      <input type="range" min="0" max="${N - 1}" step="0.001" value="0" aria-label="History timeline"></footer>
    </div>`);
  document.body.appendChild(root);
  let api_sync = () => { };
  const sheetBtn = document.createElement('button'); sheetBtn.id = 'ev-sheet-btn'; sheetBtn.className = 'clay-btn'; sheetBtn.innerHTML = '<svg viewBox="0 0 24 24" class="qi" aria-hidden="true"><path d="M7 3.5h8.5c1.2 0 2.2 1 2.2 2.2v12.6c0 1.2-1 2.2-2.2 2.2H7c-1.2 0-2.2-1-2.2-2.2V5.7C4.8 4.5 5.8 3.5 7 3.5z"/><path d="M8.5 8h7M8.5 11.5h7M8.5 15h5"/></svg><b>Event</b>'; sheetBtn.title = 'Open event card'; sheetBtn.type = 'button'; sheetBtn.setAttribute('aria-label', 'Open event card');
  const strip = document.createElement('div'); strip.className = 'ev-strip'; strip.id = 'ev-strip';
  document.body.appendChild(sheetBtn); document.body.appendChild(strip);
  // v14: park Event in the tools stack when available so mobile hit-testing matches the icon column
  const parkEv = () => { const tools = document.getElementById('tools'); if (tools && sheetBtn.parentNode !== tools) tools.appendChild(sheetBtn); };
  parkEv(); setTimeout(parkEv, 0); setTimeout(parkEv, 500);

  const cardEl = root.querySelector('.card');
  if (cardEl && !cardEl.querySelector('.c-x')) {
    const cx = document.createElement('button'); cx.className = 'c-x'; cx.type = 'button'; cx.textContent = '✕ Close';
    cardEl.appendChild(cx);
    const closeCard = () => { cardEl.classList.remove('on', 'sheet-on'); if (sheetBtn) sheetBtn.classList.remove('on'); if (matchMedia('(max-width:600px)').matches) window.__sheetClosed = true; };
    cx.addEventListener('click', e => { e.stopPropagation(); closeCard(); });
    document.addEventListener('pointerdown', e => {
      if (!cardEl.classList.contains('on') && !cardEl.classList.contains('sheet-on')) return;
      // Closing evidence (or clicking inside it) must NOT close the event card
      if (e.target.closest('.card, #ev-sheet-btn, .ev-btn, .h-timeline, .h-ctrl, .pr-evbtn, .evidence, [data-a=evidence], [data-a=evclose], #srcpan, #cleave, #prologue, #btab')) return;
      closeCard();
    });
  }
  // v23: desktop has no stack Event button, so a dismissed card leaves a small clay tab on the left, where the card was; it brings the card back
  const cardBtn = document.createElement('button'); cardBtn.id = 'ev-card-btn'; cardBtn.className = 'clay-btn'; cardBtn.type = 'button'; cardBtn.title = 'Open event card'; cardBtn.setAttribute('aria-label', 'Open event card');
  cardBtn.innerHTML = sheetBtn.querySelector('svg').outerHTML + '<b>Event card</b>'; document.body.appendChild(cardBtn);
  { const c = root.querySelector('.card'); const sync = () => { try { const nd = document.querySelector('#hist .h-ctrl .dd-narr'); const nl = nd && nd.getBoundingClientRect().left; if (nl > 0) document.documentElement.style.setProperty('--ecb-left', Math.round(nl) + 'px'); /* v25: left edge = Narrator button */ } catch (e) { } try { cardBtn.classList.toggle('show', !c.classList.contains('on') && !c.classList.contains('swap') && curEv >= 0); } catch (e) { } }; new MutationObserver(sync).observe(c, { attributes: true, attributeFilter: ['class'] }); api_sync = sync; }
  // eve20: on desktop the event card never reaches down over the Narrator / language pills (bottom-left): its height is capped to end 14px above them, the content scrolls
  { const c = root.querySelector('.card'); const fit = () => { try { if (innerWidth <= 600) { c.style.maxHeight = ''; cardBtn.style.bottom = ''; return; } const nd = document.querySelector('#hist .h-ctrl .dd-narr') || document.querySelector('#hist .h-ctrl'); if (!nd) return; const ntop = nd.getBoundingClientRect().top; if (ntop > 0) cardBtn.style.bottom = Math.round(innerHeight - ntop + 24) + 'px'; /* eve21: the reopen tab sits ~16px clear above the Narrator pill (measured 8px with +16, the tab's box extends below its layout edge) */ const lim = ntop - 18, top = c.getBoundingClientRect().top; if (!(lim > 0) || !(top >= 0)) return; const mh = Math.max(160, Math.floor(lim - top)) + 'px'; if (c.style.maxHeight !== mh) { c.style.maxHeight = mh; c.style.overflowY = 'auto'; c.style.overscrollBehavior = 'contain'; } } catch (e) { } }; setInterval(fit, 300); addEventListener('resize', fit); }
  cardBtn.addEventListener('click', e => { e.stopPropagation(); window.__sheetClosed = false; const c = q('.card'); c.classList.add('on'); cardBtn.classList.remove('show'); });
  sheetBtn.addEventListener('click', () => { window.__sheetClosed = false; const c = q('.card'); c.classList.add('sheet-on'); c.classList.add('on'); });
  // swipe/close: tap outside or Esc already handled; add a close on second tap of strip area
  root.addEventListener('click', e => { if (e.target.classList.contains('card') || e.target.closest('.card .c-in')) return; if (matchMedia('(max-width:600px)').matches) { q('.card').classList.remove('sheet-on'); window.__sheetClosed = true; } });
 const q = s => root.querySelector(s);
  { const NAMES = { head: 'Babylon', chest: 'Medo-Persia', belly: 'Greece', legs: 'Rome', feet: 'Divided' }; const spans = [];
    events.forEach((e, i) => { const l = spans[spans.length - 1]; if (l && l.m === e.metal) l.b = i; else spans.push({ m: e.metal, a: i, b: i }); });
    const bands = document.createElement('div'); bands.className = 'bands';
    spans.forEach((sp, k) => { const a = k ? (yearPos(sp.a) + yearPos(sp.a - 1)) / 2 : -1.5, b = k < spans.length - 1 ? (yearPos(sp.b) + yearPos(sp.b + 1)) / 2 : 101.5;
      const d = document.createElement('div'); d.className = 'band b-' + sp.m; d.dataset.m = sp.m; d.style.left = a + '%'; d.style.width = (b - a) + '%'; d.innerHTML = '<span></span>'; d.querySelector('span').textContent = NAMES[sp.m]; bands.appendChild(d); });
    q('.h-timeline').prepend(bands);
    // v23: a soft pool of light behind the current empire (line, diamonds, beast icon and name); it slides between empires
    const glow = document.createElement('div'); glow.className = 'tl-glow'; glow.innerHTML = '<i class="w"></i><i class="c"></i><i class="k"></i>'; q('.h-timeline').prepend(glow); }
  const labels = {}; for (const id in map.pois) { const el = document.createElement('div'); el.className = 'poi-l ' + map.pois[id].type + (map.pois[id].major ? ' major' : ''); el.textContent = map.pois[id].name; q('.labels').appendChild(el); labels[id] = el; }

  const yIdx = params.has('year') ? events.reduce((bi, e, i) => Math.abs(e.year - +params.get('year')) < Math.abs(events[bi].year - +params.get('year')) ? i : bi, 0) : null;
  const st = { s: params.has('s') ? +params.get('s') : (yIdx ?? 0), free: false, intro: 1, playing: false, active: false, pull: params.has('pull') ? +params.get('pull') : 0 };
  const range = q('input[type=range]');
  const setS = (v, fromUser) => { st.s = Math.max(0, Math.min(N - 1, v)); range.value = st.s; { const pb = q('[data-a=hprev]'), nb = q('[data-a=hnext]'); if (pb) { pb.disabled = Math.round(st.s) <= 0; nb.disabled = Math.round(st.s) >= N - 1; } } /* eve11: chevrons disabled at the ends */ const p = yearPos(st.s) + '%'; q('.fill').style.width = p; q('.head').style.left = p; if (fromUser) { pause(); setFree(false); } };
  range.addEventListener('input', () => setS(+range.value, true));
  root.addEventListener('click', e => {
    const m = e.target.closest('.mark'); if (m) { pause(); setFree(false); gsap.to(st, { s: +m.dataset.i, duration: 2.4, ease: 'power2.inOut', onUpdate: () => setS(st.s) }); return; }
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'play') st.playing ? pause() : play();
    if (a === 'hprev' || a === 'hnext') { /* eve10: ◂ ▸ previous / next History stop */ const i = Math.round(st.s) + (a === 'hnext' ? 1 : -1); if (i >= 0 && i < N) { pause(); setFree(false); gsap.to(st, { s: i, duration: 2.4, ease: 'power2.inOut', overwrite: 'auto', onUpdate: () => setS(st.s) }); } }
    if (a === 'free') setFree(!st.free);
    if (a === 'sound') { const on = drone.toggle(); b.classList.toggle('on', on); b.title = on ? 'Sound on' : 'Sound off'; if (on) drone.setEra(events[Math.round(st.s)].metal); }
    if (a === 'evidence') openEvidence(curEv);
    if (a === 'evclose') closeEvidence();
    if (a === 'exit') exit();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && st.active) closeEvidence(); if (e.code === 'Space' && st.active && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); st.playing ? pause() : play(); } });
  let playTl = null, holdT = null;
  // v10: playback is event-driven. It glides to the next event, then holds there until the narration for that event has
  // finished (never cutting a voice off), then continues on its own. No extra presses needed.
  function play() {
    if (window.__prologue && window.__prologueEnd) window.__prologueEnd(true); // v16: Play during the opening skips it
    setFree(false); closeEvidence(); api._autoplayPending = false; clearTimeout(api._autoplayT); api._autoplayT = null; clearTimeout(api._narrT); api._narrTok++; // cancel pending idle-speak; play/dwell owns narration
    st.playing = true; root.classList.add('playing'); q('[data-a=play]').classList.add('on'); q('.pp-state').textContent = 'Playing'; q('[data-a=play]').title = 'Pause (Space)';
    if (st.s >= N - 1.001) { st.s = 0; setS(0); }
    const from = Math.floor(st.s + 1e-3);
    if (st.s - from > .001) playTl = gsap.to(st, { s: from + 1, duration: 6 * (1 - (st.s - from)), ease: 'none', onUpdate: () => setS(st.s), onComplete: () => dwell(true) });
    else dwell(!api.spokenAt || api.spokenAt !== Math.round(st.s));
  }
  // Single narration owner while playing: dwell schedules speak via _narrTok; ignore repeats for same event.
  const ROAR_CARD = 1300, ROAR_VOICE = 1700; /* eve17: voice 1.7 s after the roar is actually audible */ // eve16 (ms after the beast starts to rise): card appears, then the voiceover starts and the roar tail fades
  function requestSpeak(idx, delay) {
    clearTimeout(api._narrT);
    const tok = ++api._narrTok;
    const wait = delay == null ? 700 : delay;
    api._narrT = setTimeout(() => {
      if (api._narrTok !== tok || !st.active || window.__presenter || window.__prologue) return;
      if (Math.round(st.s) !== idx) return;
      if (api.spokenAt === idx && api.narrBusy && api.narrBusy()) return;
      if (api.spokenAt === idx) return;
      { const now = performance.now(), rp = window.__roarPend, ra = window.__roarAt || -1e9; if (rp && now - rp < 3500 && now - (api._evAt || 0) < 6000) { if (api._narrTok === tok) requestSpeak(idx, 80); return; } /* eve17: roar requested but not audible yet - wait for it */ if (now - ra < ROAR_VOICE && now - (api._evAt || 0) < 8000) api._roarUntil = Math.max(api._roarUntil || 0, ra + ROAR_VOICE); }
      { const left = (api._roarUntil || 0) - performance.now(); if (left > 0) { api._narrT = setTimeout(() => { if (api._narrTok === tok) { window.__roarFade && window.__roarFade(2500); if (api.onEvent && Math.round(st.s) === idx && api.spokenAt !== idx) api.onEvent(idx); } }, left); return; } } /* eve16: roar first, voice after */
      try { console.info('[narr] fire', { idx, tok, playing: st.playing, via: 'requestSpeak' }); } catch (e) {}
      try { (window.__voLogH = window.__voLogH || []).push([Math.round(performance.now()), idx, Math.round(window.__roarAt || 0)]); } catch (e) {}
      if (api.onEvent) api.onEvent(idx);
    }, wait);
  }
  function dwell(speakNow) {
    if (!st.playing) return; const idx = Math.round(st.s), t0 = performance.now(); let quietSince = 0;
    if (speakNow) {
      const battleWait = api.lastBattleAt && performance.now() - api.lastBattleAt < 2500 ? 1400 : 0;
      requestSpeak(idx, Math.max(700, battleWait)); // after camera settles
    }
    const chk = () => {
      if (!st.playing) return; const now = performance.now(), busy = api.narrBusy ? api.narrBusy() : false;
      // Wait until the scheduled speak has actually started before counting "quiet"
      if (speakNow && api.narrOn && api.narrOn() && api.spokenAt !== idx) { quietSince = 0; holdT = setTimeout(chk, 150); return; }
      if (busy) quietSince = 0; else if (!quietSince) quietSince = now;
      const minHold = api.narrOn && api.narrOn() ? 1800 : 3500;
      if (now - t0 > minHold && quietSince && now - quietSince > 900) next(); else holdT = setTimeout(chk, 150);
    };
    clearTimeout(holdT); holdT = setTimeout(chk, 400);
  }
  function next() {
    if (!st.playing) return; const i = Math.round(st.s); if (i >= N - 1) return pause();
    playTl = gsap.to(st, { s: i + 1, duration: 9, ease: 'sine.inOut', /* v26: 7.5 -> 9 s between events */ onUpdate: () => setS(st.s), onComplete: () => dwell(true) });
  }
  function pause() { st.playing = false; clearTimeout(holdT); root.classList.remove('playing'); if (playTl) playTl.kill(); playTl = null; const b = q('[data-a=play]'); b.classList.remove('on'); b.title = 'Play (Space)'; q('.pp-state').textContent = 'Paused'; }
  // free look: same dark mood, a slightly wider pool of light and a cooler, dimmer key so the switch is felt but nothing "lights up"
  function setFree(on) {
    st.free = on; world.controls.enabled = on; q('[data-a=free]').classList.toggle('on', on); root.classList.toggle('free', on);
    const C = world.controls; if (!setFree.orig) setFree.orig = { minD: C.minDistance, maxD: C.maxDistance, maxP: C.maxPolarAngle, minP: C.minPolarAngle }; // eve8: remember the site's orbit limits
    if (on) { pause(); C.minDistance = 15; C.maxDistance = 700; C.maxPolarAngle = Math.PI * .49; }
    else { C.minDistance = setFree.orig.minD; C.maxDistance = setFree.orig.maxD; C.maxPolarAngle = setFree.orig.maxP; C.minPolarAngle = setFree.orig.minP; } // eve8: Free look's clamp (can't go below the horizon) used to stay after leaving History
    gsap.to(map.uniforms.uFree, { value: on ? 1 : 0, duration: 1.2 });
  }

  // ---- evidence panel
  const ev = q('.evidence');
  function openEvidence(idx) {
    const e = events[idx], x = evidence[String(e.year)]; if (!x) return;
    q('.e-title').textContent = `${e.date} · ${e.title}`; q('.e-conf').textContent = CONF[x.confidence] || x.confidence; q('.e-conf').dataset.c = x.confidence; q('.e-sum').textContent = x.summary;
    q('.e-src').innerHTML = ''; x.sources.forEach(s => { const li = document.createElement('li'); li.innerHTML = '<b></b><span></span>'; li.querySelector('b').textContent = s.name; li.querySelector('span').textContent = s.note; q('.e-src').appendChild(li); });
    q('.e-views').innerHTML = ''; (x.views || []).forEach(v => { const li = document.createElement('li'); li.textContent = v; q('.e-views').appendChild(li); });
    ev.classList.add('on'); pause();
  }
  function closeEvidence() { ev.classList.remove('on'); }

  const drone = createDrone();
  map.onBattle = (site, B) => { if (!window.__presenter) drone.battle(); /* v20: no battle/crowd SFX in Presenter */ api.lastBattleAt = performance.now(); api.onBattleSfx && api.onBattleSfx(site, B); };

  // ---- directed camera (lower pitch than v4 to sell the scale)
  const goalP = new THREE.Vector3(), goalT = new THREE.Vector3(), tmp = new THREE.Vector3();
  function directed(s) {
    const i = Math.min(N - 2, Math.floor(s)), f = s - i; const a = events[i].cam, b = events[i + 1].cam;
    const k = THREE.MathUtils.smootherstep(f, .0, 1);
    const far = THREE.MathUtils.lerp(a.dist, b.dist, k) * .92 + Math.sin(k * Math.PI) * Math.min(80, Math.hypot(a.lon - b.lon, a.lat - b.lat) * 4);
    const lon = THREE.MathUtils.lerp(a.lon, b.lon, k), lat = THREE.MathUtils.lerp(a.lat, b.lat, k);
    const pitch = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(a.pitch, b.pitch, k) * .8 + 8), /* eve7: +8 deg so the camera looks over the beast at the name on the raised ring */ yaw = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(a.yaw, b.yaw, k));
    const T = map.local(lon, lat).add(map.group.position); T.y = 3 + map.group.position.y;
    goalT.copy(T); goalP.set(T.x + Math.sin(yaw) * Math.cos(pitch) * far, T.y + Math.sin(pitch) * far, T.z + Math.cos(yaw) * Math.cos(pitch) * far);
    return far;
  }

  let curEv = -1, activeSec = null; const card = q('.card');
  const hex = h => { const c = new THREE.Color(h); return { r: c.r, g: c.g, b: c.b }; };
  function showEvent(idx) {
    if (idx === curEv) return; const prevMetal = curEv >= 0 ? events[curEv].metal : null; curEv = idx; const e = events[idx];
    if (st.active) { try { window.__noteHistoryEmpire && window.__noteHistoryEmpire(e.metal); } catch (er) { } } /* mono2: track unique empires explored (5 = History activity complete) */
    const roarLead = st.active && prevMetal !== e.metal && !!(window.__histRoarWill && window.__histRoarWill(e.metal)); api._evAt = performance.now(); if (roarLead) api._roarUntil = performance.now() + 350 + ROAR_VOICE;
    card.classList.remove('on'); card.classList.add('swap'); if (ev.classList.contains('on')) openEvidence(idx);
    setTimeout(() => {
      q('.c-era').textContent = `${e.era} · ${PART[e.metal]}`;
      q('.c-date').textContent = e.date; try { const st = document.getElementById('ev-strip'); if (st) st.textContent = (e.date || '') + ' · ' + (e.title || ''); } catch (er) {}; q('.c-title').textContent = e.title; const gl = api.guideLine && api.guideLine(idx); q('.c-body').textContent = gl ? gl.text : e.text; q('.c-body').dataset.who = gl ? gl.who : ''; q('.c-verse').textContent = e.verse;
      const img = q('.c-relief img'); img.src = `data/reliefs/relief_${String(idx).padStart(2, '0')}.jpg?v=20261224launch1`; img.alt = `Relief: ${e.title}`;
      const x = evidence[String(e.year)]; q('.ev-btn').style.display = x ? '' : 'none'; q('.conf').textContent = x ? '· ' + (CONF[x.confidence] || '') : '';
      card.dataset.metal = e.metal; api.onCardFill && api.onCardFill(idx, card, e); void card.offsetWidth; card.classList.add('on'); if (matchMedia('(max-width:600px)').matches && !window.__sheetClosed) card.classList.add('sheet-on');
      q('.h-year .y').textContent = e.date; q('.h-year .t').textContent = e.title; root.dataset.metal = e.metal;
    }, (st.active ? 350 : 0) + (roarLead ? ROAR_CARD : 0)); /* eve16: when a beast rises (and roars) the card follows the roar */
    root.querySelectorAll('.mark').forEach((m, k) => { m.classList.toggle('on', k <= idx); m.classList.toggle('cur', k === idx); });
    // statue: ONLY the active empire's metal section lights up; all other sections sink into shadow
    director.list.forEach(sec => {
      gsap.killTweensOf(sec.userData, 'hl,dim');
      gsap.to(sec.userData, { hl: sec.name === e.metal ? 1.4 : 0, dim: sec.name === e.metal ? 0 : 1, duration: 1.2, overwrite: 'auto' });
    });
    const m = MOOD[e.metal]; gsap.to(world.scene.fog.color, { ...hex(m.fog), duration: 2.0, overwrite: 'auto' });
    gsap.to(hemi.color, { ...hex(m.hemi), duration: 2.0, overwrite: 'auto' }); gsap.to(key.color, { ...hex(m.key), duration: 2.0, overwrite: 'auto' });
    gsap.to(map.uniforms.uAmb.value, { x: m.amb[0], y: m.amb[1], z: m.amb[2], duration: 2.0, overwrite: 'auto' });
    drone.setEra(e.metal); if (prevMetal === e.metal) drone.event();
    // Idle (paused) speak only — while playing, dwell/requestSpeak is the sole owner.
    // Skip during enter autoplay window so enter→showEvent and enter→play cannot double-fire.
    if (api.onEvent && st.active && !st.playing && !window.__presenter && !api._autoplayPending) {
      requestSpeak(idx, st.intro < 1 ? 900 : 700);
    }
    root.querySelectorAll('.band').forEach(b => b.classList.toggle('cur', b.dataset.m === e.metal));
    { const b = root.querySelector('.band.cur'), g = root.querySelector('.tl-glow'); if (b && g) { const l = parseFloat(b.style.left), w = parseFloat(b.style.width), gw = Math.max(w + 10, 17); g.style.left = (l + w / 2 - gw / 2) + '%'; g.style.width = gw + '%'; g.dataset.m = e.metal; g.classList.add('on'); } }
    // v6: tight spotlight on the active section (boost lower metals slightly so iron/clay read clearly)
    const curStatue = director.statue || statue;
    const sec = curStatue.sections[e.metal]; activeSec = sec;
    const cy = (sec.userData.home.y) * curStatue.root.scale.y + curStatue.root.position.y;
    const lower = e.metal === 'legs' || e.metal === 'feet';
    gsap.to(key.target.position, { y: cy, duration: 1.8, overwrite: 'auto' });
    gsap.to(key, { intensity: lower ? 9.5 : 8.2, angle: THREE.MathUtils.degToRad(e.metal === 'legs' ? 9.5 : 8), penumbra: 1, duration: 1.8, overwrite: 'auto' });
    if (world.topKey) gsap.to(world.topKey, { intensity: 0, duration: 1.0, overwrite: 'auto' });
    if (prevMetal !== e.metal) st.coT = performance.now();
    if (prevMetal && prevMetal !== e.metal && st.active && st.intro >= 1 && !st.free && !params.has('pull')) {
      gsap.killTweensOf(st, 'pull'); gsap.timeline().to(st, { pull: 1, duration: 2.6, ease: 'power2.inOut' }).to(st, { pull: 0, duration: 3.4, ease: 'power2.inOut' }, '+=2.6'); /* v26: slower rise, a longer linger on the new kingdom (title readable), then a slower descent to the map as the title fades */
    }
  }

  function hideCaps(hide) { try { const st = window.__statue || statue; if (!st) return; st.root && st.root.traverse(o => { if (o.isMesh && /^cap_/.test(o.name || '')) { o.visible = !hide ? true : false; if (hide && o.material) { const m = o.material; if (m.color) m.color.setHex(0x140e0a); if ('emissive' in m) m.emissive.setHex(0x000000); if (m.userData && m.userData.capU && m.userData.capU.uGlow) m.userData.capU.uGlow.value.setRGB(0,0,0); m.envMapIntensity = 0; m.needsUpdate = true; } } }); } catch (e) {} }
  function enter(instant) { if (world.topKey) { gsap.killTweensOf(world.topKey); world.topKey.intensity = 0; }
    gsap.to(map.uniforms.uPlain, { value: 0, duration: 1.4, ease: 'sine.inOut', overwrite: true }); // eve9: the full lit map fades in
    st.active = true; document.body.classList.add('history'); director.historyMode = true; director.ui.hidePanel(); root.classList.add('on'); hideCaps(true);
    window.__sheetClosed = false; st._coIntro = false; curEv = -1; api.spokenAt = null; clearTimeout(api._narrT); api._narrTok++;
    setFree(params.has('free') && instant); setS(st.s);
    gsap.to(hemi, { intensity: .15, duration: 1.5, overwrite: 'auto' });
    if (instant) statue.root.scale.setScalar(HS); else gsap.to(statue.root.scale, { x: HS, y: HS, z: HS, duration: 2.5, ease: 'power2.inOut' });
    if (!instant && !params.has('intro')) { st.intro = 0; world.camera.position.copy(INTRO_CAM.pos); world.controls.target.copy(INTRO_CAM.target); gsap.to(st, { intro: 1, duration: 6.5, ease: 'power2.inOut', delay: .8 }); }
    else if (params.has('intro')) { st.intro = +params.get('intro'); }
    else st.intro = 1;
    api._autoplayPending = false;
    clearTimeout(api._autoplayT);
    if (!params.has('nop') && !(params.has('static') && !params.has('autoplay'))) {
      api._autoplayPending = true; // suppress showEvent idle-speak until play owns narration
      const delayMs = (st.intro >= 1 ? 0.6 : 7.4) * 1000;
      api._autoplayT = setTimeout(() => {
        api._autoplayPending = false; api._autoplayT = null;
        if (!st.active || window.__prologue) return; // v16: the opening owns the start; it calls play() when done
        if (!st.playing && !st.free && !window.__presenter) play();
        else if (!st.playing && !window.__presenter) requestSpeak(Math.round(st.s), 700);
      }, delayMs);
    }
    if (st.free && params.has('free')) { world.camera.position.set(-150, 70, 330); world.controls.target.set(0, 10, 120); }
    else if (st.intro >= 1) { directed(st.s); world.camera.position.copy(goalP); world.controls.target.copy(goalT); }
  }
  function exit() {
    gsap.to(map.uniforms.uPlain, { value: 1, duration: 1.4, ease: 'sine.inOut', overwrite: true }); // eve9: back to the plain dim map
    clearTimeout(api._autoplayT); api._autoplayT = null; api._autoplayPending = false; pause(); closeEvidence(); gsap.killTweensOf(st); st.active = false; st.intro = 1; document.body.classList.remove('history'); director.historyMode = false; root.classList.remove('on'); hideCaps(false); setFree(false); world.controls.enabled = true;
    gsap.killTweensOf(key); gsap.killTweensOf(key.target.position); gsap.killTweensOf(hemi); gsap.killTweensOf(world.topKey);
    director.clearHighlight(false); director.assemble(); drone.mute();
    gsap.to((director.statue || statue).root.scale, { x: 1, y: 1, z: 1, duration: 1.5, overwrite: 'auto' }); activeSec = null;
    director.ui.root.querySelectorAll('.modes button').forEach(b => b.classList.toggle('on', b.dataset.act === 'assembled'));
  }

  const P = new THREE.Vector3(), WIDE_P = new THREE.Vector3(), WIDE_T = new THREE.Vector3(); const bab = map.ll(44.42, 32.54);
  function update(t, dt) {
    // v26: the first event (Carchemish) has no incoming move, so the map never fired its battle; fire it once, ~1.2 s after the camera arrives at event 0
    if (st.active && st.intro >= 1 && st.s < .02 && !window.__presenter) { if (st.b0 == null) st.b0 = performance.now() + 1200; else if (st.b0 > 0 && performance.now() > st.b0) { st.b0 = -1; const e0 = events[0]; if (e0 && e0.battle) map.onBattle(e0.battle, e0); } }
    else if (!st.active || st.s > .5) st.b0 = null;
    // the map always lies at the statue's feet; outside history mode it rests dim, lit around Babylon
    map.quiet = !st.active; const r = map.update(st.s, t);
    if (!st.active) { map.uniforms.uFocus.value.set(bab.x, bab.z); map.uniforms.uFocusR.value = 60; map.uniforms.uDim.value = .16; return; }
    showEvent(Math.round(st.s));
    // v20: the kingdom title (beast icon) window used to start at enter() and expire before the 7s opening glide ended; start it when the glide is done
    if (st.intro >= 1 && !st._coIntro) { st._coIntro = true; st.coT = performance.now(); }
    const far = directed(st.s);
    map.uniforms.uFocus.value.set(goalT.x, goalT.z);
    map.uniforms.uFocusR.value = far * (st.free ? .95 : .75); map.uniforms.uDim.value = st.free ? .2 : .14;
    if (!st.free) {
      if (st.intro < 1) { const k = st.intro; P.lerpVectors(INTRO_CAM.pos, goalP, k); P.y += Math.sin(k * Math.PI) * 30; tmp.lerpVectors(INTRO_CAM.target, goalT, k); world.camera.position.copy(P); world.controls.target.copy(tmp); }
      else {
        if (st.pull > 0) { const k = st.pull; const sy = activeSec ? activeSec.userData.home.y * statue.root.scale.y + statue.root.position.y : 36; WIDE_T.set(goalT.x * .5, sy * .55 + 4, goalT.z * .5); tmp.copy(goalP).sub(goalT).setY(0).normalize(); const span = Math.hypot(goalT.x, goalT.z); const D = Math.min(far * 1.05, 70 + span * .55 + sy * .6); WIDE_P.copy(WIDE_T).addScaledVector(tmp, D); WIDE_P.y = WIDE_T.y + D * .22; goalP.lerp(WIDE_P, k); goalT.lerp(WIDE_T, k); }
        const a = 1 - Math.exp(-dt * (st.pull > 0 ? 2 : 1.7) * (window.__presenter ? .55 : 1)); /* v26: slower camera (was 3 / 2.2) */ world.camera.position.lerp(goalP, a); world.controls.target.lerp(goalT, a); // v20: calmer camera in Presenter (v22: the comment used to sit BEFORE the lerps on this line and commented them out, so the camera never travelled)
        if (params.has('pull')) { world.camera.position.copy(goalP); world.controls.target.copy(goalT); }
      }
    }
    // engraved labels: nearby places softly, active places clearly
    const w = innerWidth, h = innerHeight;
    // v19: every city label is shown again (no declutter); labels keep the v18 minimum opacity of .62
    for (const id in map.pois) {
      const o = map.pois[id], el = labels[id]; P.copy(o.world); P.y += 2.6; const dist = P.distanceTo(world.camera.position); P.project(world.camera);
      const near = dist < (st.free ? 170 : 120), vis = P.z < 1 && Math.abs(P.x) < 1.05 && Math.abs(P.y) < 1.05 && (o.act > .2 || near || o.major && dist < 220);
      el.classList.toggle('act', o.act > .5);
      if (!vis) { el.style.opacity = 0; continue; }
      const x = (P.x * .5 + .5) * w, y = (-P.y * .5 + .5) * h;
      el.style.opacity = Math.min(1, .62 + o.act * .38); el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    }
  }
  function canvasClick() { }
  // v12 presenter: eased jump to one event, no autoplay
  function goTo(i, instant) { pause(); setFree(false); gsap.killTweensOf(st, 's'); if (instant) setS(i); else gsap.to(st, { s: i, duration: window.__presenter ? Math.min(8, 3.6 + Math.abs(st.s - i) * .75) : Math.min(4, 1.6 + Math.abs(st.s - i) * .35), ease: 'power2.inOut', onUpdate: () => setS(st.s) }); }
  const api = { _narrTok: 0, _narrT: null, _autoplayPending: false, _autoplayT: null, goTo, drone, enter, exit, update, map, st, canvasClick, pause, play, refreshCard: () => { const c = curEv; curEv = -1; if (c >= 0) showEvent(c); }, get active() { return st.active; }, get calloutSection() { return st.active ? activeSec : null; }, get calloutAlpha() { if (st.free || st.intro < 1) return 0; if (params.has('co')) return 1; const u = (performance.now() - (st.coT || -1e9)) / 1000; return u < 2.2 ? 0 : u < 2.9 ? (u - 2.2) / .7 : u < 5.0 ? 1 : Math.max(0, 1 - (u - 5.0) / 1.0); /* v26: shows once the camera has risen and stopped, ~3 s on screen, fades as the camera descends */ /* v25: held longer (4.6 -> 6.4 s): the lockup now waits for the camera to settle before it shows */ }, get metal() { return st.active && curEv >= 0 ? events[curEv].metal : null; }, events };
  return api;
}
