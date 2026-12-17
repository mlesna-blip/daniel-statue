// eve35: secondary landing-page pills (Separate / Assemble, Stone, Reset statue), fade-through-black reset from The Stone,
// and a dynamic bottom scroll fade on overflowing cards.
export function installEve35({ director, ui }) {
  const cl = document.body.classList;
  const st = document.createElement('style');
  st.textContent = `
#statue-pills{position:fixed;left:30px;bottom:87px;z-index:7;display:flex;flex-direction:column;align-items:flex-start;gap:8px;pointer-events:none;opacity:1;transition:opacity .3s}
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
.sf-fade{position:absolute;left:1px;right:1px;bottom:1px;height:52px;pointer-events:none;opacity:0;transition:opacity .35s ease;z-index:3;border-radius:0 0 6px 6px;background:linear-gradient(180deg,rgba(22,14,9,0),rgba(22,14,9,.92) 78%)}
.sf-wrap.sf-on>.sf-fade{opacity:1}
@media (max-width:820px){#statue-pills{left:12px;bottom:76px}}
@media (max-width:600px),(max-height:450px) and (orientation:landscape){#statue-pills{left:10px;bottom:64px;gap:6px}#statue-pills button{min-width:0;height:28px;padding:0 12px;font-size:11.5px}}
`;
  document.head.appendChild(st);

  // ---------- secondary pills
  const box = document.createElement('div'); box.id = 'statue-pills';
  box.innerHTML = '<button type="button" class="sp-sep">Separate</button><button type="button" class="sp-stone">Stone</button><button type="button" class="sp-reset" hidden>Reset statue</button>';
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
    if (want && !sm) { sm = Object.assign(new Audio('audio/sfx/crucifixion.mp3?v=20261216eve36b'), { loop: true, preload: 'auto' }); sm.volume = 0; smV = 0; sm.play().catch(() => { }); }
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
  const SEL = '#hist .card, #pm-card, #pm-schcard, #ui .panel';
  const wraps = new WeakMap();
  function ensure(el) {
    if (wraps.has(el)) return;
    const f = document.createElement('div'); f.className = 'sf-fade'; f.setAttribute('aria-hidden', 'true');
    el.appendChild(f); wraps.set(el, f);
    el.addEventListener('scroll', () => check(el), { passive: true });
    new MutationObserver(ms => { if (ms.every(m => m.target === f)) return; if (f.parentElement !== el) el.appendChild(f); check(el); }).observe(el, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style'] });
    new ResizeObserver(() => check(el)).observe(el);
  }
  function check(el) { const f = wraps.get(el); if (!f) return;
    if (f.parentElement !== el) el.appendChild(f);
    f.style.top = (el.scrollTop + el.clientHeight - 52) + 'px'; f.style.left = '1px'; f.style.right = 'auto'; f.style.width = Math.max(0, el.clientWidth - 2) + 'px'; f.style.bottom = 'auto';
    const over = el.scrollHeight > el.clientHeight + 2, notBottom = el.scrollTop + el.clientHeight < el.scrollHeight - 4;
    const shown = el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    f.style.opacity = over && notBottom && shown ? '1' : '0'; }
  function scan() { document.querySelectorAll(SEL).forEach(el => { ensure(el); check(el); }); }
  setInterval(scan, 400); addEventListener('resize', scan); scan();
}
