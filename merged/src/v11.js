// v11: statue switcher. A small clay statue icon in the tools row opens a dropdown of statue designs.
// Launch: three shipping statues. I = The Four Beasts (classic, default, open), II = The Ziggurat (v11o, open), III = The Royal Lamassu (v12, locked until a quiz level is passed).
// A one-time whisper pill beside the statue icon points to the 3 styles after the visitor has explored a little.
// Swapping fades to black, stores the choice and the current view, reloads, and fades back in on the same view.
import { isUnlocked } from './statueGLB.js?v=20261221launch3';
const $ = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const ICON = '<svg viewBox="0 0 24 24" class="qi"><circle cx="12" cy="4.2" r="2.1"/><path d="M9.2 7.6h5.6l.6 5.2h-6.8z"/><path d="M9.6 12.8h4.8l-.3 5.4h-4.2z"/><path d="M8 20.6h8"/></svg>';
const LOCK = '<svg viewBox="0 0 24 24" class="lk"><rect x="6" y="11" width="12" height="9" rx="1.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg>';
export function createV11({ statue, director, history }) {
  const T = s => (window.__tr ? window.__tr(s) : s);
  const SLOTS = [
    { id: 'classic', name: 'The Four Beasts', sub: 'Daniel 7 beasts in armor' },
    { id: 'v11o', name: 'The Ziggurat', sub: 'Temple relief' },
    { id: 'v12', name: 'The Royal Lamassu', sub: 'Babylonian winged guardian', lock: 'Pass a quiz level to unlock' },
  ];
  const tools = document.getElementById('tools');
  const btn = $(`<button id="statue-btn" class="clay-btn" title="Choose a statue" aria-label="Choose a statue">${ICON}</button>`);
  const menu = $(`<div id="statue-menu" class="clayf" role="menu"><div class="sm-h">Statue</div>${SLOTS.map((s, i) => `<button class="sm-it" data-i="${i}" role="menuitem"><i class="sm-n">${['I', 'II', 'III'][i]}</i><span><b class="sm-nm">${s.name}</b><em class="sm-sub">${s.sub}</em>${s.lock ? `<em class="sm-lock">${s.lock}</em>` : ''}</span><i class="sm-st"></i></button>`).join('')}</div>`);
  (tools || document.body).prepend(btn); document.body.appendChild(menu);
  function render() {
    menu.querySelectorAll('.sm-it').forEach(el => {
      const s = SLOTS[+el.dataset.i], open = s.id && isUnlocked(s.id), cur = s.id === statue.id;
      el.classList.toggle('cur', cur); el.classList.toggle('locked', !open); el.disabled = !open;
      el.querySelector('.sm-st').innerHTML = cur ? '✦' : open ? '' : LOCK;
      const lk = el.querySelector('.sm-lock'); if (lk) lk.style.display = open ? 'none' : '';
      const sub = el.querySelector('.sm-sub'); if (sub && s.lock) sub.style.display = open ? '' : 'none';
      if (s.lock) el.querySelector('.sm-nm').textContent = open ? s.name : 'Hidden statue'; // v23: locked designs stay hidden until earned
      el.title = open ? '' : s.lock || '';
    });
  }
  render();
  const place = () => { const r = btn.getBoundingClientRect(); menu.style.right = Math.max(8, innerWidth - r.right) + 'px'; menu.style.bottom = (innerHeight - r.top + 10) + 'px'; };
  btn.onclick = e => { e.stopPropagation(); render(); place(); menu.classList.toggle('on'); if (menu.classList.contains('on')) whisperSeen(); };
  addEventListener('resize', () => menu.classList.contains('on') && place());
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#statue-menu, #statue-btn')) menu.classList.remove('on'); });
  addEventListener('keydown', e => { if (e.key === 'Escape') menu.classList.remove('on'); });
  const fade = document.getElementById('swapfade') || document.body.appendChild($('<div id="swapfade"></div>'));
  menu.addEventListener('click', e => {
    const el = e.target.closest('.sm-it'); if (!el || el.disabled) return; const id = SLOTS[+el.dataset.i].id;
    if (id === statue.id) { menu.classList.remove('on'); return; }
    try { localStorage.setItem('dan2-statue', id); sessionStorage.setItem('dan2-resume', JSON.stringify({ state: history.active ? 'history' : director.state === 'exploded' ? 'exploded' : 'assembled' })); } catch (er) { }
    menu.classList.remove('on'); fade.classList.add('on');
    if (window.__loadMini) setTimeout(() => window.__loadMini(SLOTS[+el.dataset.i].name), 380);  // v11o: small tablet loader over the fade
    setTimeout(() => { const u = new URL(location.href); u.searchParams.delete('statue'); location.replace(u.href); }, 750);
  });
  const toast = html => { const t = $(`<div class="sm-toast clayf">${html}</div>`); document.body.appendChild(t); setTimeout(() => t.classList.add('on'), 30); setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 800); }, 4200); };
  addEventListener('dan2-unlock', ev => {
    render(); btn.classList.remove('pulse'); void btn.offsetWidth; btn.classList.add('pulse');
    const s = SLOTS.find(x => x.id === (ev.detail && ev.detail.id)) || SLOTS.find(x => x.lock) || SLOTS[0];
    toast(`${T('New statue unlocked')} · <b>${T(s.name)}</b>`);
  });
  // v23: Shift+U toggles every statue open (persisted), for the owner's demos
  addEventListener('keydown', e => {
    if (!e.shiftKey || e.code !== 'KeyU' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest && e.target.closest('input, textarea, [contenteditable]')) return;
    let all = false; try { all = localStorage.getItem('dan2-unlock-all') !== '1'; localStorage.setItem('dan2-unlock-all', all ? '1' : '0'); } catch (er) { }
    render(); toast(T(all ? 'All statues unlocked' : 'Statues locked again'));
  });
  // ---------- launch: post-exploration whisper pill ("3 statue styles · Switch look"), shown once, never on first landing
  const WK = 'dan2-statue-whisper';
  const whisperDone = () => { try { return localStorage.getItem(WK) === '1'; } catch (e) { return false; } };
  const pill = $(`<div id="statue-whisper" role="note"><button type="button" class="sw-t"><span>3 statue styles</span> · <span>Switch look</span></button><button type="button" class="sw-x" aria-label="Dismiss" title="Dismiss">×</button></div>`);
  document.body.appendChild(pill);
  const wst = document.createElement('style');
  wst.textContent = '#statue-whisper{position:fixed;z-index:29;display:flex;align-items:center;gap:4px;padding:7px 6px 7px 14px;background:linear-gradient(180deg,rgba(24,16,10,.94),rgba(12,8,5,.94));border:1px solid rgba(214,170,96,.55);border-radius:18px;box-shadow:0 6px 22px rgba(0,0,0,.55),0 0 14px rgba(214,160,80,.12);opacity:0;transform:translateX(8px);pointer-events:none;transition:opacity .6s ease,transform .6s ease;white-space:nowrap}'
    + '#statue-whisper.on{opacity:1;transform:none;pointer-events:auto}'
    + "#statue-whisper button{background:none;border:0;padding:0;cursor:pointer;color:#e8c88a;font:500 11.5px Cinzel,'Cormorant SC',serif;letter-spacing:.14em;text-transform:uppercase}"
    + '#statue-whisper .sw-t:hover{color:#ffe2a8}'
    + '#statue-whisper .sw-x{width:22px;height:22px;border-radius:50%;font:400 16px/1 system-ui,sans-serif;letter-spacing:0;opacity:.6;text-transform:none}'
    + '#statue-whisper .sw-x:hover{opacity:1;color:#ffe2a8}'
    + 'body.history #statue-whisper,body.prophecy #statue-whisper,body.presenting #statue-whisper,body.prologue #statue-whisper{display:none!important}';
  document.head.appendChild(wst);
  let seen = whisperDone(), beenAway = false, shown = false; const t0 = performance.now();
  function whisperSeen() { if (!seen) { seen = true; try { localStorage.setItem(WK, '1'); } catch (e) { } } pill.classList.remove('on'); }
  const onLanding = () => { const c = document.body.classList; return !c.contains('history') && !c.contains('prophecy') && !c.contains('presenting'); };
  const placePill = () => { const r = btn.getBoundingClientRect(); if (!r.width) return; pill.style.right = Math.max(8, innerWidth - r.left + 12) + 'px'; pill.style.top = (r.top + r.height / 2 - pill.offsetHeight / 2) + 'px'; };
  function whisperTick() {
    if (seen) return;
    if (!onLanding()) { beenAway = true; pill.classList.remove('on'); return; }
    if (!btn.getClientRects().length) { pill.classList.remove('on'); return; }
    if (!shown && (beenAway || performance.now() - t0 >= 30000)) { shown = true; placePill(); pill.classList.add('on'); }
    else if (shown) { if (!pill.classList.contains('on')) { placePill(); pill.classList.add('on'); } else placePill(); }
  }
  if (!seen) { const wi = setInterval(() => { whisperTick(); if (seen) clearInterval(wi); }, 500); }
  pill.querySelector('.sw-t').onclick = e => { e.stopPropagation(); whisperSeen(); render(); place(); menu.classList.add('on'); };
  pill.querySelector('.sw-x').onclick = e => { e.stopPropagation(); whisperSeen(); };
  menu.addEventListener('click', () => whisperSeen());
  addEventListener('resize', () => pill.classList.contains('on') && placePill());
  return { render, slots: SLOTS };
}
// call after the scene is ready: restores the view kept across a swap and fades back in
export function resumeAfterSwap({ director, history }) {
  let r = null; try { r = JSON.parse(sessionStorage.getItem('dan2-resume') || 'null'); sessionStorage.removeItem('dan2-resume'); } catch (e) { }
  const fade = document.getElementById('swapfade') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'swapfade' }));
  if (!r) return;
  fade.classList.add('on', 'instant'); void fade.offsetWidth; fade.classList.remove('instant');
  if (r.state === 'exploded') director.explode(true); else if (r.state === 'history') history.enter(true);
  setTimeout(() => fade.classList.remove('on'), 350);
}
