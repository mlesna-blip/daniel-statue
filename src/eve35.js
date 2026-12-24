import { CAMS } from './transitions.js?v=20261224launch1';
// eve35: secondary landing-page pills (Separate / Assemble, Stone, Reset statue), fade-through-black reset from The Stone,
// and a dynamic bottom scroll fade on overflowing cards.
export function installEve35({ director, ui }) {
  const cl = document.body.classList;
  const st = document.createElement('style');
  st.textContent = `
#statue-pills{position:fixed;left:30px;bottom:121px;/* launch3: gap to the audio/narrator controls below tripled (was 87px) */z-index:7;display:flex;flex-direction:column;align-items:flex-start;gap:8px;pointer-events:none;opacity:1;transition:opacity .3s}
#statue-pills.hidden{opacity:0;pointer-events:none!important}
#statue-pills.hidden button{pointer-events:none!important}
#statue-pills button{pointer-events:auto;display:inline-flex;align-items:center;justify-content:center;min-width:112px;height:32px;padding:0 16px;font:400 11px Cinzel,'Cormorant SC',serif;letter-spacing:.14em;text-transform:uppercase;
  color:var(--ink,#f3e6cc);background:rgba(12,8,6,.35);border:1px solid var(--line,rgba(232,194,122,.35));border-radius:16px;cursor:pointer;transition:background .25s,border-color .25s,color .25s;white-space:nowrap}
#statue-pills button:hover{background:rgba(232,194,122,.16);border-color:var(--gold,#e8c27a);color:#fff}
#statue-pills button.on{background:rgba(232,194,122,.18);border-color:var(--gold,#e8c27a);color:#f3d48e}
#statue-pills button[hidden]{display:none}
#fade-black{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:200;transition:opacity .4s ease}
#fade-black.on{opacity:1;pointer-events:auto;transition:opacity .4s ease}
#fade-black.out{transition:opacity .5s ease}
.sf-wrap{position:relative}
.sf-fade{position:fixed;left:0;top:0;width:0;height:52px;pointer-events:none;opacity:0;border-radius:0 0 6px 6px;background:linear-gradient(180deg,rgba(22,14,9,0),rgba(22,14,9,.92) 78%)}
.sf-wrap.sf-on>.sf-fade{opacity:1}
@media (max-width:820px){#statue-pills{left:12px;bottom:116px}}
@media (max-width:600px),(max-height:450px) and (orientation:landscape){#statue-pills{left:10px;bottom:98px;gap:6px}#statue-pills button{min-width:0;height:28px;padding:0 12px;font-size:11.5px}}
`;
  document.head.appendChild(st);

  // ---------- secondary pills
  const box = document.createElement('div'); box.id = 'statue-pills';
  box.innerHTML = '<button type="button" class="sp-sep">Separate</button><button type="button" class="sp-stone">The Stone</button><button type="button" class="sp-reset" hidden>Reset statue</button>';
  document.body.appendChild(box);
  const bSep = box.querySelector('.sp-sep'), bStone = box.querySelector('.sp-stone'), bReset = box.querySelector('.sp-reset');
  const fade = document.createElement('div'); fade.id = 'fade-black'; document.body.appendChild(fade);
  let fading = false;
  const onLanding = () => !cl.contains('history') && !cl.contains('prophecy') && !cl.contains('presenting') && !cl.contains('prologue');
  const stoneDone = () => director.state === 'stone' && director.tl && director.tl.progress() >= 1;
  function sync() {
    const s = director.state, land = onLanding();
    box.classList.toggle('hidden', !land);
    const done = stoneDone();
    bReset.hidden = !done;
    bSep.hidden = s === 'stone'; bStone.hidden = s === 'stone';
    const ex = s === 'exploded'; bSep.textContent = ex ? 'Assemble' : 'Separate'; bSep.classList.toggle('on', ex);
  }
  // eve36: the Stone sequence on the Statue page plays Presenter's Stone music (crucifixion.mp3), looped; respects the mute toggle;
  // fades out on reset (Reset statue / The Statue tab) or when leaving for History, Prophecy or Presenter
  let sm = null, smV = 0; const SM_VOL = .8;
  setInterval(() => { const want = director.state === 'stone' && onLanding() && !(window.__v9 && !window.__v9.on) ? SM_VOL : 0;
    if (want && !sm) { sm = Object.assign(new Audio('audio/sfx/crucifixion.mp3?v=20261224launch1'), { loop: true, preload: 'auto' }); sm.volume = 0; smV = 0; sm.play().catch(() => { }); }
    if (!sm) return; if (want && sm.paused) sm.play().catch(() => { });
    smV += (want - smV) * (want ? .08 : .14); if (!want && smV < .01) { sm.pause(); sm = null; smV = 0; return; } sm.volume = Math.max(0, Math.min(1, smV)); }, 50);
  window.__stoneMusic = () => sm;
  setInterval(sync, 200); sync();
  bSep.addEventListener('click', () => { if (fading) return; if (director.state === 'exploded') director.assemble(); else if (director.state !== 'stone') director.explode(); sync(); });
  bStone.addEventListener('click', () => { if (fading || director.state === 'stone') return; director.playStone(); sync(); });
  function resetFromStone() {
    if (fading || director.state !== 'stone') return;
    fading = true; fade.classList.remove('out'); fade.classList.add('on');
    setTimeout(() => {
      /* eve37: while the screen is black the camera jumps to just outside the resting view, so the zoom back in is short and gentle (it used to start from the Stone sequence's far-out camera) */
      try { const H = CAMS.hero, cam = director.camera, ct = director.controls.target; cam.position.set(H.target[0] + (H.pos[0] - H.target[0]) * 1.18, H.target[1] + (H.pos[1] - H.target[1]) * 1.18, H.target[2] + (H.pos[2] - H.target[2]) * 1.18); ct.set(H.target[0], H.target[1], H.target[2]); director.controls.update && director.controls.update(); } catch (e) { }
      try { director.reset(); } catch (e) { }
      try { const a = window.__stoneA; if (a && !a.paused) { a.pause(); a.currentTime = 0; } } catch (e) { }
      try { if (director.tl) { director.tl.kill(); director.tl = null; } } catch (e) { }
      sync();
      setTimeout(() => { fade.classList.add('out'); fade.classList.remove('on'); setTimeout(() => { fade.classList.remove('out'); fading = false; }, 520); }, 60);
    }, 430);
  }
  bReset.addEventListener('click', resetFromStone);
  // top-nav Statue while in 'stone' (or Exploded): route through the same fade; otherwise the existing assemble handler runs
  const nav = document.querySelector('#ui .modes');
  nav && nav.addEventListener('click', e => { const b = e.target.closest('button[data-act=assembled]'); if (!b || b.classList.contains('pm-back')) return; if (director.state === 'stone') { e.stopImmediatePropagation(); e.preventDefault(); resetFromStone(); } }, true);
  window.__eve35 = { resetFromStone, sync };

  // ---------- scroll fade
  // eve37: the fade lives OUTSIDE the scrolling card (a fixed overlay in <body>, placed over the card's bottom edge every frame), so it can never
  // change the card's scrollHeight or trigger a layout feedback loop (the eve35 in-card version made some History cards flicker and show a needless scrollbar)
  const SEL = '#hist .card, #pm-card, #pm-schcard, #ui .panel';
  const fades = new Map();
  const zOf = el => { let z = 0; for (let p = el; p && p !== document.body; p = p.parentElement) { const v = parseInt(getComputedStyle(p).zIndex, 10); if (!isNaN(v)) z = v; } return z; };
  const opOf = el => { let o = 1; for (let p = el; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= +cs.opacity; } return o; };
  // launch: event-driven instead of a forced-layout pass every frame. The fades are recomputed (once per animation frame at most) only when
  // something that can change them happens: scrolling, resizing, DOM/class/style changes, transitions/animations, pointer & key input.
  let queued = false, followUntil = 0, followRAF = 0;
  function frame() { queued = false; update(); }
  function schedule() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  function follow() { // keep in sync while CSS transitions / animations run (they change opacity/position without DOM mutations)
    followUntil = performance.now() + 1400;
    if (followRAF) return;
    const step = () => { update(); followRAF = performance.now() < followUntil ? requestAnimationFrame(step) : 0; }; followRAF = requestAnimationFrame(step);
  }
  function update() {
    document.querySelectorAll(SEL).forEach(el => { let f = fades.get(el); if (!f) { f = document.createElement('div'); f.className = 'sf-fade'; f.setAttribute('aria-hidden', 'true'); document.body.appendChild(f); fades.set(el, f); f._z = -1; }
      const over = el.scrollHeight > el.clientHeight + 2, notBottom = el.scrollTop + el.clientHeight < el.scrollHeight - 4;
      const op = over && notBottom ? opOf(el) : 0; f.style.opacity = op > .02 ? String(op) : '0'; if (!(op > .02)) return;
      const r = el.getBoundingClientRect(); f.style.left = (r.left + el.clientLeft + 1) + 'px'; f.style.width = Math.max(0, el.clientWidth - 2) + 'px'; f.style.top = (r.top + el.clientTop + el.clientHeight - 52) + 'px';
      if (f._z < 0 || (performance.now() - (f._zt || 0)) > 1000) { f._zt = performance.now(); f._z = zOf(el); f.style.zIndex = String(f._z); } });
  }
  const evs = ['scroll', 'resize', 'transitionrun', 'transitionend', 'transitioncancel', 'animationstart', 'animationend', 'animationcancel', 'pointerdown', 'pointerup', 'click', 'keydown', 'keyup', 'wheel', 'load'];
  for (const ev of evs) addEventListener(ev, /^(transition|animation)/.test(ev) && !/end|cancel/.test(ev) ? follow : schedule, { capture: true, passive: true });
  new MutationObserver(ms => { if (ms.some(m => !(m.target.nodeType === 1 && m.target.classList.contains('sf-fade')) && !(m.type === 'childList' && [...m.addedNodes, ...m.removedNodes].every(n => n.nodeType === 1 && n.classList.contains('sf-fade'))))) schedule(); }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true, attributeFilter: ['class', 'style', 'hidden', 'open'] });
  if (window.ResizeObserver) { const ro = new ResizeObserver(schedule); ro.observe(document.body); document.querySelectorAll(SEL).forEach(el => ro.observe(el)); }
  // safety net: a cheap re-check twice a second catches anything the events miss (no layout reads unless a card exists)
  setInterval(schedule, 500);
  schedule();
}
