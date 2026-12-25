import { STATIONS, CHURCHES, RING } from './content.js?v=20261225rev24';
import { EXHIBITS } from './exhibits.js?v=20261225rev24';
import { LANGS } from './i18n.js?v=20261225rev24';

const DANIEL2 = '../merged/';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const $ = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const ICON = {
  lang: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 2.6 14.6 0 17M12 3.5c-2.6 2.4-2.6 14.6 0 17"/></svg>',
  caret: '<svg class="cr" viewBox="0 0 10 10"><path d="M2 6.5 5 3.5 8 6.5"/></svg>',
  music: '<svg viewBox="0 0 24 24"><path class="spk" d="M4 9h4l5-4v14l-5-4H4z"/><path class="wv mu-w" d="M16 8.5c1.6 1.9 1.6 5.1 0 7M18.6 6c2.9 3.4 2.9 8.6 0 12"/><path class="x mu-x" d="M16.5 9.5l5 5M21.5 9.5l-5 5"/></svg>', // rev11: Daniel 2 audio icon (merged/src/history/history.js .snd)
  narr: '<svg viewBox="0 0 24 24"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/></svg>',
};

export function createUI({ LANG, onMode, onStation, onStep, onChurch, onRing, onPlay, onNarrator, onMusic }) {
  const root = $(`<div id="ui">
    <header class="title"><div class="eyebrow">The Revelation of Jesus Christ</div><h1>The Revelation Timeline</h1><div class="sub">Revelation 1 : 1 – 3</div></header>
    <nav class="modes">
      <button data-mode="eye" class="on">Gallery</button>
      <button data-mode="bird">Timeline</button>
      <a class="sister" href="${DANIEL2}" title="Return to the Daniel 2 site">Daniel 2 ↗</a>
    </nav>
    <div class="bird-legend"><span>Revelation Timeline</span><span class="d">Daniel Timeline</span></div>
    <aside class="card" aria-live="polite"></aside>
    <div class="hover"></div>
    <div class="mode-toast"></div>
    <div class="progress">
      <div class="prow"><button class="nav-b prev" aria-label="Previous era">‹</button>
        <div class="track"><div class="fill"></div>${STATIONS.map((s, i) => `<button class="st${s.bc ? ' bc' : ''}${s.nj ? ' nj' : ''}" data-i="${i}" style="left:${(i + .5) / STATIONS.length * 100}%"><span class="dot"></span><span class="lbl">${esc(s.short || s.name)}</span></button>`).join('')}</div>
        <button class="nav-b next" aria-label="Next era">›</button></div>
      <div class="viewtog"><button data-mode="eye" class="on">Gallery</button><button data-mode="bird">Timeline</button></div>
    </div>
    <div class="hint">Scroll to rise or lower the view · Click an era or church wall</div>
  </div>`);
  document.body.appendChild(root);
  const q = s => root.querySelector(s);

  // rev8: bottom-left control cluster, same layout and clay styling as Daniel 2 Prophecy (merged/src/podium-live.js + v10.js):
  // previous · play/pause · next · narration · language
  const vctrl = $(`<div id="vctrl" class="rv"></div>`); document.body.appendChild(vctrl);
  const mkPv = dir => $(`<button type="button" class="pv pm-pv" data-a="${dir}" title="${dir === 'prev' ? 'Previous era' : 'Next era'} (←/→)" aria-label="${dir === 'prev' ? 'Previous era' : 'Next era'}">${dir === 'prev' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6.5 9 12l5.5 5.5"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6.5 15 12l-5.5 5.5"/></svg>'}</button>`);
  const prevB = mkPv('prev'), nextB = mkPv('next');
  const ppWrap = $(`<span class="pm-ppw"><button class="pp pm-pp" data-a="play" title="Play (Space)" aria-label="Play"><svg viewBox="0 0 40 40"><circle class="ring" cx="20" cy="20" r="18.5"/><path class="i-play" d="M16 12.5 L28 20 L16 27.5Z"/><g class="i-pause"><rect x="14" y="12.5" width="4" height="15" rx="1"/><rect x="22" y="12.5" width="4" height="15" rx="1"/></g></svg></button><div class="pp-state pm-state">Paused</div></span>`);
  const playB = ppWrap.querySelector('.pm-pp'), ppState = ppWrap.querySelector('.pm-state');
  function dropdown(cls, icon, items, cur, pick, title) {
    const el = $(`<div class="dd ${cls}"><button class="dd-b clayc" title="${esc(title)}" aria-label="${esc(title)}" aria-haspopup="listbox">${icon}<span class="dd-v"></span>${ICON.caret}</button><ul class="dd-m" role="listbox"></ul></div>`);
    const render = () => { const c = cur(), it = items(); const f = it.find(x => x[0] === c) || it[0]; el.querySelector('.dd-v').textContent = f[2] || f[1]; el.querySelector('.dd-m').innerHTML = it.map(([k, n]) => `<li role="option" data-k="${esc(k)}" class="${k === c ? 'on' : ''}">${esc(n)}</li>`).join(''); el.classList.toggle('off', c === 'off'); };
    el.querySelector('.dd-b').addEventListener('click', e => { e.stopPropagation(); vctrl.querySelectorAll('.dd.open').forEach(d => d !== el && d.classList.remove('open')); render(); el.classList.toggle('open'); });
    el.querySelector('.dd-m').addEventListener('click', e => { const li = e.target.closest('li'); if (!li) return; e.stopPropagation(); el.classList.remove('open'); pick(li.dataset.k); render(); });
    render(); el.render = render; return el;
  }
  let narrOn = false;
  const narrDD = dropdown('dd-narr', ICON.narr, () => [['off', 'Off'], ['on', 'Narrator']], () => (narrOn ? 'on' : 'off'), k => { narrOn = k === 'on'; onNarrator && onNarrator(narrOn); }, 'Narration');
  const langDD = dropdown('dd-lang', ICON.lang, () => Object.entries(LANGS).map(([k, n]) => [k, n, k.toUpperCase()]), () => LANG, k => {
    if (k === LANG) return; try { localStorage.setItem('rev-lang', k); } catch (e) { } const u = new URL(location.href); u.searchParams.set('lang', k); location.href = u.toString();
  }, 'Language');
  // rev12: Music is a simple one-click On/Off toggle (Daniel 2 speaker icon: sound waves while On, mute cross while Off; no dropdown).
  // Music turns On when the visitor clicks Enter on the loading screen (main.js), and this button toggles it after that.
  let musicOn = false;
  const musicDD = $(`<button type="button" class="dd dd-music clayc dd-b muted" title="Music" aria-label="Music" aria-pressed="false">${ICON.music}</button>`);
  function renderMusic() { musicDD.classList.toggle('muted', !musicOn); musicDD.setAttribute('aria-pressed', musicOn ? 'true' : 'false'); }
  musicDD.addEventListener('click', e => { e.stopPropagation(); musicOn = !musicOn; renderMusic(); onMusic && onMusic(musicOn); });
  // rev12: Daniel 2 layout (merged/style.css eve12): Narrator + Language pills on their own top row, then prev · play/pause · next · Music below
  vctrl.append(narrDD, langDD, prevB, ppWrap, nextB, musicDD);
  prevB.addEventListener('click', () => onStep(-1));
  nextB.addEventListener('click', () => onStep(1));
  playB.addEventListener('click', () => onPlay && onPlay());
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.dd')) vctrl.querySelectorAll('.dd.open').forEach(d => d.classList.remove('open')); });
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
  function openExhibit(id) {
    const k = EXHIBITS.findIndex(x => x.id === id), x = EXHIBITS[k]; if (!x) return; openPick = { type: 'exhibit', id };
    const nav = `<div class="c-nav"><button data-exhibit="${k - 1}" ${k <= 0 ? 'disabled' : ''}>‹ Previous</button><button data-era="${x.station}">Era</button><button data-exhibit="${k + 1}" ${k >= EXHIBITS.length - 1 ? 'disabled' : ''}>Next ›</button></div>`;
    fill(`<div class="c-era">${esc(x.era)}</div><div class="c-date">${esc(x.date)}</div><div class="c-title">${esc(x.title)}</div><div class="rule"></div>
      <div class="refs">${esc(x.refs)}</div><p class="verse">${esc(x.verse)}</p><p class="note">${esc(x.note)}</p>
      <p class="hist"><b>HISTORIANS</b> · <span>${esc(x.hist)}</span></p>${nav}`);
    card.querySelectorAll('[data-exhibit]').forEach(b => b.addEventListener('click', () => { const n = EXHIBITS[+b.dataset.exhibit]; if (n) openExhibit(n.id); }));
    card.querySelector('[data-era]').addEventListener('click', () => onStation(x.station));
  }
  function close() { card.classList.remove('on'); document.body.classList.remove('card-open'); openPick = null; }

  const hover = q('.hover');
  function setHover(h, x, y) { if (!h) { hover.classList.remove('on'); return; } hover.textContent = h.label; hover.style.left = x + 'px'; hover.style.top = y + 'px'; hover.classList.add('on'); }

  let toastT = 0;
  function toast(text, ms = 1600) { const t = q('.mode-toast'); t.textContent = text; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }

  return {
    root, openStation, openChurch, openRing, openExhibit, close, setHover, toast,
    setPlaying(on) { playB.classList.toggle('on', !!on); playB.title = on ? 'Pause (Space)' : 'Play (Space)'; playB.setAttribute('aria-label', on ? 'Pause' : 'Play'); ppState.textContent = on ? 'Playing' : 'Paused'; },
    get narrOn() { return narrOn; },
    setMusic(on) { musicOn = !!on; renderMusic(); },
    get openPick() { return openPick; },
    setMode(mode) {
      root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
      q('.hint').textContent = 'Scroll to rise or lower · ‹ › to walk the timeline · Click an era or church wall';
    },
    setStation(i) {
      root.querySelectorAll('.st').forEach((m, k) => { m.classList.toggle('on', k <= i); m.classList.toggle('cur', k === i); });
      q('.track .fill').style.width = ((i + .5) / STATIONS.length * 100) + '%';
      q('.prev').disabled = i <= 0; q('.next').disabled = i >= STATIONS.length - 1;
      prevB.disabled = i <= 0; nextB.disabled = i >= STATIONS.length - 1;
    },
  };
}
