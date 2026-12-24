import { STATIONS, CHURCHES, RING } from './content.js?v=20261224rev6';
import { LANGS } from './i18n.js?v=20261224rev6';

const DANIEL2 = '../merged/';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const $ = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const ICON = {
  lang: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 2.6 14.6 0 17M12 3.5c-2.6 2.4-2.6 14.6 0 17"/></svg>',
  caret: '<svg class="cr" viewBox="0 0 10 10"><path d="M2 6.5 5 3.5 8 6.5"/></svg>',
};

export function createUI({ LANG, onMode, onStation, onStep, onChurch, onRing }) {
  const root = $(`<div id="ui">
    <header class="title"><div class="eyebrow">The Revelation of Jesus Christ</div><h1>The Revelation Timeline</h1><div class="sub">Revelation 1 : 1 – 3</div></header>
    <nav class="modes">
      <button data-mode="eye" class="on">Eye-Level Explore</button>
      <button data-mode="bird">Bird’s-Eye Timeline</button>
      <a class="sister" href="${DANIEL2}" title="Return to the Daniel 2 site">Daniel 2 ↗</a>
    </nav>
    <div class="bird-legend"><span>Revelation Timeline</span><span class="d">Daniel Timeline</span></div>
    <aside class="card" aria-live="polite"></aside>
    <div class="hover"></div>
    <div class="mode-toast"></div>
    <div class="progress">
      <div class="prow"><button class="nav-b prev" aria-label="Previous era">‹</button>
        <div class="track"><div class="fill"></div>${STATIONS.map((s, i) => `<button class="st" data-i="${i}" style="left:${(i + .5) / STATIONS.length * 100}%"><span class="dot"></span><span class="lbl">${esc(s.name)}</span></button>`).join('')}</div>
        <button class="nav-b next" aria-label="Next era">›</button></div>
      <div class="viewtog"><button data-mode="eye" class="on">Eye-Level Explore</button><button data-mode="bird">Bird’s-Eye Timeline</button></div>
    </div>
    <div class="hint">Scroll to rise or lower the view · Click an era or church wall</div>
  </div>`);
  document.body.appendChild(root);
  const q = s => root.querySelector(s);

  // language dropdown, same clay control as Daniel 2 (bottom-left)
  const ENGLISH_ONLY = true; // hide the language switcher until translations resume
  if (!ENGLISH_ONLY) {
  const vctrl = $(`<div id="vctrl"></div>`); document.body.appendChild(vctrl);
  const dd = $(`<div class="dd dd-lang"><button class="dd-b clayc" title="Language" aria-haspopup="listbox">${ICON.lang}<span class="dd-v">${LANG.toUpperCase()}</span>${ICON.caret}</button><ul class="dd-m" role="listbox">${Object.entries(LANGS).map(([k, n]) => `<li role="option" data-k="${k}" class="${k === LANG ? 'on' : ''}">${n}</li>`).join('')}</ul></div>`);
  vctrl.appendChild(dd);
  dd.querySelector('.dd-b').addEventListener('click', e => { e.stopPropagation(); dd.classList.toggle('open'); });
  dd.querySelector('.dd-m').addEventListener('click', e => { const li = e.target.closest('li'); if (!li) return; const k = li.dataset.k; if (k === LANG) { dd.classList.remove('open'); return; }
    try { localStorage.setItem('dan2-lang', k); } catch (e) { } const u = new URL(location.href); u.searchParams.set('lang', k); location.href = u.toString(); });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.dd')) dd.classList.remove('open'); });
  }
  document.documentElement.lang = LANG;

  root.addEventListener('click', e => {
    const m = e.target.closest('[data-mode]'); if (m) return onMode(m.dataset.mode);
    const s = e.target.closest('.st'); if (s) return onStation(+s.dataset.i);
    if (e.target.closest('.prev')) return onStep(-1);
    if (e.target.closest('.next')) return onStep(1);
  });

  const card = q('.card'); let openPick = null;
  function fill(html) { card.innerHTML = `<button class="x" type="button" title="Close" aria-label="Close">✕</button>` + html; card.querySelector('.x').addEventListener('click', close); card.classList.add('on'); document.body.classList.add('card-open'); card.scrollTop = 0; }
  const navRow = (i) => `<div class="c-nav"><button data-step="-1" ${i <= 0 ? 'disabled' : ''}>‹ Previous era</button><button data-step="1" ${i >= STATIONS.length - 1 ? 'disabled' : ''}>Next era ›</button></div>`;
  function wireSteps() { card.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => onStep(+b.dataset.step))); }

  function openStation(id) {
    const i = STATIONS.findIndex(s => s.id === id), s = STATIONS[i]; if (!s) return; openPick = { type: 'station', id };
    fill(`<div class="c-era">${esc(s.era)}</div><div class="c-date">${esc(s.date)}</div><div class="c-title">${esc(s.name)}</div><div class="rule"></div>
      <div class="refs">${esc(s.refs)}</div><p class="verse">${esc(s.verse)}</p><p class="note">${esc(s.note)}</p>
      ${s.churches ? `<div class="chips">${CHURCHES.map(c => `<button data-church="${c.id}">${esc(c.name)}</button>`).join('')}</div>` : ''}
      ${s.ring ? `<div class="chips">${RING.map(r => `<button data-ring="${r.id}">${esc(r.name)}</button>`).join('')}</div>` : ''}
      <p class="hist"><b>HISTORIANS</b> · <span>${esc(s.hist)}</span></p>
      <div class="dan"><div class="dan-h">Daniel parallel</div><p>${esc(s.daniel)}</p></div>
      <div class="sister-cta"><a href="${DANIEL2}?mode=prophecy">Open the Daniel Prophecy Timeline ↗</a></div>${navRow(i)}`);
    card.querySelectorAll('[data-church]').forEach(b => b.addEventListener('click', () => onChurch(b.dataset.church)));
    card.querySelectorAll('[data-ring]').forEach(b => b.addEventListener('click', () => onRing(b.dataset.ring)));
    wireSteps();
  }
  function openChurch(id) {
    const c = CHURCHES.find(x => x.id === id); if (!c) return; openPick = { type: 'church', id };
    const k = CHURCHES.indexOf(c) + 1;
    fill(`<div class="c-era">The Seven Churches · ${k} of 7</div><div class="c-date">${esc(c.date)}</div><div class="c-title">${esc(c.name)}</div><div class="rule"></div>
      <div class="refs">${esc(c.refs)}</div><p class="verse">${esc(c.verse)}</p><p class="note">${esc(c.note)}</p>
      <p class="hist"><b>HISTORIANS</b> · <span>${esc(c.hist)}</span></p>
      <div class="dan"><div class="dan-h">Daniel parallel</div><p>${esc(c.daniel)}</p></div>
      <div class="c-nav"><button data-church="churches">‹ The Seven Churches</button></div>`);
    card.querySelector('[data-church]').addEventListener('click', () => onStation(STATIONS.findIndex(s => s.church === openPick.id)));
  }
  function openRing(id) {
    const r = RING.find(x => x.id === id); if (!r) return; openPick = { type: 'ring', id };
    const k = RING.indexOf(r) + 1;
    fill(`<div class="c-era">The Sanctuary Ring · ${k} of 9</div><div class="c-date">${esc(r.date)}</div><div class="c-title">${esc(r.name)}</div><div class="rule"></div>
      <div class="refs">${esc(r.refs)}</div><p class="verse">${esc(r.text)}</p>
      <div class="c-nav"><button data-ring="sanctuary">‹ The Sanctuary</button></div>`);
    card.querySelector('[data-ring]').addEventListener('click', () => onStation(STATIONS.findIndex(s => s.ring)));
  }
  function close() { card.classList.remove('on'); document.body.classList.remove('card-open'); openPick = null; }

  const hover = q('.hover');
  function setHover(h, x, y) { if (!h) { hover.classList.remove('on'); return; } hover.textContent = h.label; hover.style.left = x + 'px'; hover.style.top = y + 'px'; hover.classList.add('on'); }

  let toastT = 0;
  function toast(text) { const t = q('.mode-toast'); t.textContent = text; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1600); }

  return {
    root, openStation, openChurch, openRing, close, setHover, toast,
    get openPick() { return openPick; },
    setMode(mode) {
      root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
      q('.hint').textContent = 'Scroll to rise or lower · ‹ › to walk the timeline · Click an era or church wall';
    },
    setStation(i) {
      root.querySelectorAll('.st').forEach((m, k) => { m.classList.toggle('on', k <= i); m.classList.toggle('cur', k === i); });
      q('.track .fill').style.width = ((i + .5) / STATIONS.length * 100) + '%';
      q('.prev').disabled = i <= 0; q('.next').disabled = i >= STATIONS.length - 1;
    },
  };
}
