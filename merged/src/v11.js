// v11: statue switcher. A small clay statue icon in the tools row opens a dropdown of statue designs.
// mono2: slot V = The Monolith. The 3 hidden statues share one random unlock pool: completing any activity (quiz pass, all 10 star signs, all 5 History empires, all Prophecy stops) unlocks a random hidden statue.
// Launch: three shipping statues. I = The Four Beasts (classic, default, open), II = The Ziggurat (v11o, open), III = The Royal Lamassu (v12, locked until a quiz level is passed).
// Launch4: whisper pill removed; a light beige dot (and, after the quiz unlock, the paused-Play pulse ring) on the statue button marks a design not yet looked at.
// Swapping fades to black, stores the choice and the current view, reloads, and fades back in on the same view.
import { isUnlocked, poolRemaining, doneActivities, noteHistoryEmpire, noteProphecyStop, HIDDEN_POOL } from './statueGLB.js?v=20261222fix1';
const $ = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const ICON = '<svg viewBox="0 0 24 24" class="qi"><circle cx="12" cy="4.2" r="2.1"/><path d="M9.2 7.6h5.6l.6 5.2h-6.8z"/><path d="M9.6 12.8h4.8l-.3 5.4h-4.2z"/><path d="M8 20.6h8"/></svg>';
const LOCK = '<svg viewBox="0 0 24 24" class="lk"><rect x="6" y="11" width="12" height="9" rx="1.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg>';
export function createV11({ statue, director, history }) {
  const T = s => (window.__tr ? window.__tr(s) : s);
  const LOCK_HINT = 'Complete any activity to unlock';
  const SLOTS = [
    { id: 'classic', name: 'The Four Beasts', sub: 'Daniel 7 beasts in armor' },
    { id: 'v11o', name: 'The Ziggurat', sub: 'Temple relief' },
    { id: 'v12', name: 'The Royal Lamassu', sub: 'Babylonian winged guardian', lock: LOCK_HINT },
    { id: 'astral', name: 'The Astral King', sub: 'Sun-disc sovereign', lock: LOCK_HINT },
    { id: 'monolith', name: 'The Monolith', sub: 'Babylonian temple stele', lock: LOCK_HINT },
  ];
  const tools = document.getElementById('tools');
  window.__noteHistoryEmpire = noteHistoryEmpire; window.__noteProphecyStop = noteProphecyStop;
  // mono2: catch-up poll for History (covers an event shown before this module ran); the tracker ignores repeats
  setInterval(() => {
    try { if (history && history.active && history.map && history.map.events) { const e = history.map.events[Math.round(history.st.s)]; if (e) noteHistoryEmpire(e.metal); } } catch (er) { }
  }, 700);
  // mono2: Prophecy timeline - every settled arrival at a stop (step, chip, slider or the Play tour) counts; all stops (22) = Prophecy activity complete
  addEventListener('prophecy:arrive', ev => { try { const y = ev.detail && ev.detail.year; const NOWY = window.__pmNow || Math.max(new Date().getFullYear(), 2027); noteProphecyStop(y, y === NOWY); } catch (er) { } });
  const btn = $(`<button id="statue-btn" class="clay-btn" title="Choose a statue" aria-label="Choose a statue">${ICON}</button>`);
  const menu = $(`<div id="statue-menu" class="clayf" role="menu"><div class="sm-h">Statue</div>${SLOTS.map((s, i) => `<button class="sm-it" data-i="${i}" role="menuitem"><i class="sm-n">${['I', 'II', 'III', 'IV', 'V'][i]}</i><span><b class="sm-nm">${s.name}</b><em class="sm-sub">${s.sub}</em>${s.lock ? `<em class="sm-lock">${s.lock}</em>` : ''}</span><i class="sm-st"></i></button>`).join('')}</div>`);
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
  btn.onclick = e => { e.stopPropagation(); render(); place(); menu.classList.toggle('on'); if (menu.classList.contains('on')) seenAll(); };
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
  // ---------- launch4: beige "new design" dots + unlock dialog ----------
  // dan2-statue-seen: the statue menu has been opened once (clears the start dot). dan2-unlock-new: Royal Lamassu unlocked by the quiz and not yet looked at
  // (beige dot + paused-Play pulse ring on the statue button). The quiz button is dotted while Royal Lamassu is still locked.
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  btn.insertAdjacentHTML('beforeend', '<i class="ndot" aria-hidden="true"></i>');
  const qBtn = document.getElementById('quiz-btn'); if (qBtn) qBtn.insertAdjacentHTML('beforeend', '<i class="ndot" aria-hidden="true"></i>');
  const UNLOCK_IDS = HIDDEN_POOL;
  function hasNewUnlock() {
    return UNLOCK_IDS.some(id => isUnlocked(id) && (ls('dan2-unlock-new-' + id) === '1' || (id === 'v12' && ls('dan2-unlock-new') === '1')) && statue.id !== id);
  }
  function syncDots() {
    const isNew = hasNewUnlock();
    btn.classList.toggle('ndot-on', ls('dan2-statue-seen') !== '1' || isNew);
    btn.classList.toggle('unlock-pulse', isNew);
    if (qBtn) qBtn.classList.toggle('ndot-on', !doneActivities().includes('quiz') && poolRemaining() > 0); // mono2: dotted until the quiz activity is done (or every hidden statue is open)
  }
  function seenAll() { ls('dan2-statue-seen', '1'); ls('dan2-unlock-new', '0'); for (const id of UNLOCK_IDS) ls('dan2-unlock-new-' + id, '0'); syncDots(); }
  function swapTo(id) {
    try { localStorage.setItem('dan2-statue', id); sessionStorage.setItem('dan2-resume', JSON.stringify({ state: history.active ? 'history' : director.state === 'exploded' ? 'exploded' : 'assembled' })); } catch (er) { }
    fade.classList.add('on');
    const s = SLOTS.find(x => x.id === id); if (window.__loadMini) setTimeout(() => window.__loadMini(s ? s.name : ''), 380);
    setTimeout(() => { const u = new URL(location.href); u.searchParams.delete('statue'); location.replace(u.href); }, 750);
  }
  const dlg = $(`<div id="unlock-dlg" role="dialog" aria-modal="true" aria-labelledby="unlock-dlg-t"><div class="ud-tab clayf"><div class="ud-ey">${T('New Statue Unlocked')}</div><div class="ud-orn" aria-hidden="true"><i></i><b></b><i></i></div><h2 id="unlock-dlg-t">${T('The Royal Lamassu')}</h2><p class="ud-p"></p><div class="ud-btns"><button type="button" class="ud-go"></button><button type="button" class="ud-keep">${T('Keep current')}</button></div></div></div>`);
  document.body.appendChild(dlg);
  let dlgTarget = 'v12';
  const UNLOCK_COPY = {
    v12: {
      desc: 'You unlocked The Royal Lamassu — Babylonian winged guardian. You can switch statue designs anytime from the statue button in the bottom-right corner.',
      cta: 'Switch to Royal Lamassu',
    },
    astral: {
      desc: 'You unlocked The Astral King — Sun-disc sovereign. You can switch statue designs anytime from the statue button in the bottom-right corner.',
      cta: 'Switch to The Astral King',
    },
    monolith: {
      desc: 'You unlocked The Monolith — Babylonian temple stele. You can switch statue designs anytime from the statue button in the bottom-right corner.',
      cta: 'Switch to The Monolith',
    },
  };
  function openUnlockDlg(id) {
    const s = SLOTS.find(x => x.id === id) || SLOTS[2];
    const c = UNLOCK_COPY[s.id] || UNLOCK_COPY.v12;
    dlgTarget = s.id;
    dlg.querySelector('#unlock-dlg-t').textContent = T(s.name);
    dlg.querySelector('.ud-p').textContent = T(c.desc);
    dlg.querySelector('.ud-go').textContent = T(c.cta);
    dlg.classList.add('on');
  }
  const closeDlg = () => dlg.classList.remove('on');
  dlg.querySelector('.ud-go').onclick = e => { e.stopPropagation(); seenAll(); closeDlg(); const qz = document.getElementById('quiz'); if (qz) qz.classList.remove('on'); const dt = document.getElementById('dtab'); if (dt) dt.classList.remove('on'); if (statue.id !== dlgTarget) swapTo(dlgTarget); };
  dlg.querySelector('.ud-keep').onclick = e => { e.stopPropagation(); closeDlg(); syncDots(); };
  dlg.addEventListener('pointerdown', e => { if (e.target === dlg) { closeDlg(); syncDots(); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && dlg.classList.contains('on')) closeDlg(); });
  addEventListener('dan2-activity-done', () => { render(); syncDots(); setTimeout(() => toast(`✦ <b>${T('All 5 statues unlocked')}</b>`), 900); });
  addEventListener('dan2-unlock', ev => {
    render();
    const id = (ev.detail && ev.detail.id) || 'v12';
    if (!UNLOCK_IDS.includes(id)) { const s = SLOTS.find(x => x.id === id); toast(`${T('New statue unlocked')} · <b>${T(s ? s.name : '')}</b>`); return; }
    if (id === 'v12') ls('dan2-unlock-new', statue.id === 'v12' ? '0' : '1');
    ls('dan2-unlock-new-' + id, statue.id === id ? '0' : '1');
    syncDots();
    setTimeout(() => openUnlockDlg(id), 900); // let the quiz result / tablet discovery register first
  });
  syncDots();
  // v23: Shift+U toggles every statue open (persisted), for the owner's demos
  addEventListener('keydown', e => {
    if (!e.shiftKey || e.code !== 'KeyU' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest && e.target.closest('input, textarea, [contenteditable]')) return;
    let all = false; try { all = localStorage.getItem('dan2-unlock-all') !== '1'; localStorage.setItem('dan2-unlock-all', all ? '1' : '0'); } catch (er) { }
    render(); syncDots(); toast(T(all ? 'All statues unlocked' : 'Statues locked again'));
  });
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
