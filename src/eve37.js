// eve37: one close control (round dark ✕, top-right) on every card and modal, thin bronze scrollbars, History controls in the shared
// clay-pill style, darker clay-pill type, Replay intro sized to the Connections rule, smaller Connections / Schools items,
// and on phones a drawer for Prophecy's left column (Replay intro, Connections, Schools).
const X = ':is(#quiz, #codex, #credits, #hist, #srcpan, #tale, #cleave, #btab, #dtab, #ui)';
const CSS = `
/* 5: ✕ top-right everywhere (same round dark button; only the corner changes) */
${X} button.x24, ${X} .ghost.x24 { left: auto !important; right: 10px !important; }
#pm-card .x, #pm-schcard .x, #stonev .sv-x, #pm-drw .x { position: absolute; top: 10px !important; right: 10px !important; left: auto !important; width: 34px; height: 34px; display: flex; align-items: center; justify-content: center;
  padding: 0; border-radius: 50%; border: 1px solid rgba(232,194,122,.45); background: rgba(12,8,5,.72); color: #f0d6a4; font: 400 15px/1 system-ui, sans-serif; z-index: 6; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,.5); }
#pm-card .x:hover, #pm-schcard .x:hover, #stonev .sv-x:hover, #pm-drw .x:hover { border-color: #e8c27a; color: #fff; background: rgba(40,24,12,.9); }
@media (pointer: coarse) { #pm-card .x, #pm-schcard .x, #stonev .sv-x, #pm-drw .x { width: 40px; height: 40px; font-size: 17px; } }
/* headings keep clear of the ✕ */
.dt-h, .dt-sub, .cx-eyebrow, .cx-title, .qz-h, .qz-top, .tls-h, .sp-eyebrow, .sp-title, .e-eyebrow, .e-title, .p-part, .p-kingdom, #cleave .cl-h, #cleave h2, #cleave h3, .cr-in > h2, .cr-in > h3,
#pm-card .c-era, #pm-card .c-title, #pm-schcard h3, #pm-schcard h4, #pm-schcard .sc-h, .sv-h, #hist .card .c-era, #hist .card .c-title, #hist .card h2, #hist .card h3 { padding-right: 48px !important; box-sizing: border-box; }
@media (pointer: coarse) { .dt-h, .dt-sub, .cx-eyebrow, .cx-title, .qz-h, .qz-top, .tls-h, .sp-eyebrow, .sp-title, .e-eyebrow, .e-title, .p-part, .p-kingdom, #pm-card .c-era, #pm-card .c-title, .sv-h, #hist .card .c-era, #hist .card .c-title { padding-right: 54px !important; } }

/* 2: the Stone card in the shared card treatment */
#stonev { padding: 20px 22px 18px !important; color: #f3e6cc; border: 1px solid rgba(232,194,122,.28); border-radius: 6px 9px 5px 8px/8px 5px 9px 6px;
  box-shadow: inset 0 0 0 1px rgba(232,194,122,.16), inset 0 0 26px rgba(0,0,0,.55), 0 18px 40px rgba(0,0,0,.6) !important; max-height: calc(100vh - 140px);max-height: calc(100dvh - 140px); overflow-y: auto; overflow-x: hidden; }
#stonev .sv-h { font-family: Cinzel, 'Cormorant SC', serif; font-size: 12.5px; letter-spacing: .24em; text-transform: uppercase; color: #e8c27a; line-height: 1.5; min-height: 34px; display: flex; align-items: center;
  margin: 0 0 8px; padding-bottom: 10px; border-bottom: 1px solid rgba(232,194,122,.25); }
#stonev .sv-it { padding: 12px 0 6px; }
#stonev .sv-ref { font-size: 12px; letter-spacing: .2em; color: #e8c27a; }
#stonev .sv-it blockquote { margin: 6px 0; font-size: 17px; line-height: 1.4; color: #f3e6cc; }
#stonev .sv-it p { font-size: 15px; line-height: 1.45; color: rgba(243,230,204,.72); }

/* 6: thin dark/bronze scrollbars at the card's outer edge */
#hist .card, #hist .evidence, #pm-card, #pm-schcard, #ui .panel, #srcpan, #tale, #talelist, #quiz, #codex, #cleave, #credits, #credits .cr-in, #dtab, #btab, #stonev, #pm-drw {
  scrollbar-width: thin; scrollbar-color: rgba(200,160,100,.5) transparent; }
:is(#hist .card, #hist .evidence, #pm-card, #pm-schcard, #ui .panel, #srcpan, #tale, #talelist, #quiz, #codex, #cleave, #credits, #credits .cr-in, #dtab, #btab, #stonev, #pm-drw)::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
:is(#hist .card, #hist .evidence, #pm-card, #pm-schcard, #ui .panel, #srcpan, #tale, #talelist, #quiz, #codex, #cleave, #credits, #credits .cr-in, #dtab, #btab, #stonev, #pm-drw)::-webkit-scrollbar-thumb { background: rgba(200,160,100,.5); border-radius: 3px; }
#hist .card, #pm-card, #pm-schcard { overflow-x: hidden !important; }

/* 4: History's Narrator / Language pills and audio button = the Statue / Prophecy ones */
body #hist .h-ctrl .dd-b, body #hist .h-ctrl.v9 .dd-b, body #hist .h-ctrl.v9 .dd-b.clayc { color: #140a04 !important; text-shadow: 0 1px 0 rgba(255,226,180,.45) !important; }
body #hist .h-ctrl .dd-b svg { stroke: #140a04 !important; }
body #hist .h-ctrl.v9 .snd { opacity: 1 !important; }
body #hist .h-ctrl.v9 .snd svg { width: 22px !important; height: 22px !important; fill: none !important; stroke: #140a04 !important; stroke-width: 2.1 !important; }
body #hist .h-ctrl.v9 .snd svg .spk { fill: #140a04 !important; stroke: none !important; }
body #hist .h-ctrl.v9 .snd .x, body #hist .h-ctrl.v9 .snd .wv { display: inline !important; }
body #hist .h-ctrl.v9 .snd .x { opacity: 1; } body #hist .h-ctrl.v9 .snd .wv { opacity: 0; } body #hist .h-ctrl.v9 .snd.on .x { opacity: 0; } body #hist .h-ctrl.v9 .snd.on .wv { opacity: 1; }

/* 10: clay pills — darker, slightly bolder text and icons everywhere */
.dd-b, #tools .clay-btn span, #ev-card-btn, .qz-lv b, #quiz .qz-lv b { color: #140a04 !important; font-weight: 800 !important; }
.dd-b svg, #tools .clay-btn .qi, #presenter-btn svg, #ev-card-btn .qi { stroke: #140a04 !important; stroke-width: 2.2 !important; }
#tools .clay-btn i { color: #140a04 !important; }
.snd svg { stroke: #140a04 !important; stroke-width: 2.2 !important; } .snd svg .spk { fill: #140a04 !important; stroke: none !important; }
#vctrl .pm-pv, #hist .h-ctrl.v9 .pv { color: #140a04 !important; } #vctrl .pm-pv svg, #hist .h-ctrl.v9 .pv svg { stroke: #140a04 !important; stroke-width: 2.9 !important; }
#hist .pp svg, #hist .pp .i-pause, #hist .pp .i-play { fill: #140a04; }

/* 9: Connections / Schools items a touch smaller, same line spacing */
#pm-conn button, #pm-sch button { font-size: 11px !important; line-height: 15px !important; }

/* 7: Replay intro on one line (its width is set from the Connections rule by script) */
@media (min-width: 601px) and (min-height: 451px) { #pm-ui .chips .pm-replay { white-space: nowrap !important; box-sizing: border-box; align-self: flex-start; } }

/* 13: phones — Replay intro, Connections and Schools live in a drawer (closed by default) */
#pm-drw-btn, #pm-drw { display: none; }
@media (max-width: 600px) {
  body.prophecy:not(.pm-intro-on) #pm-drw-btn.live { display: inline-flex; }
  #pm-drw-btn { position: fixed; left: 8px; top: var(--e36-top, 140px); z-index: 31; height: 36px; align-items: center; gap: 7px; padding: 0 12px; border-radius: 4px;
    border: 1px solid rgba(232,194,122,.4); background: rgba(8,5,3,.82); color: #e8c27a; font: 400 11px Cinzel, 'Cormorant SC', serif; letter-spacing: .14em; text-transform: uppercase; cursor: pointer; }
  #pm-drw-btn svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
  #pm-drw-btn[aria-expanded="true"] { border-color: #e8c27a; background: rgba(40,24,12,.92); }
  body.e37-drw #pm-drw { display: block; position: fixed; left: 8px; top: var(--e37-top, 186px); width: 196px; height: var(--e37-h, 300px); z-index: 1; box-sizing: border-box;
    background-image: var(--clay-noise), linear-gradient(180deg, rgba(52,34,22,.95), rgba(22,14,9,.95)); background-size: 160px 160px, 100% 100%; border: 1px solid rgba(232,194,122,.28); border-radius: 6px;
    box-shadow: 0 12px 30px rgba(0,0,0,.6); pointer-events: auto; }
  body.prophecy #pm-ui .chips, body.prophecy #pm-conn, body.prophecy #pm-sch { z-index: 2 !important; }
  body.prophecy:not(.e37-drw) #pm-ui .chips .pm-replay, body.prophecy:not(.e37-drw) #pm-conn, body.prophecy:not(.e37-drw) #pm-sch { visibility: hidden !important; pointer-events: none !important; }
  body.e37-drw #pm-ui .chips .pm-replay { left: 18px !important; top: calc(var(--e37-top, 186px) + 56px) !important; width: 176px !important; max-width: none !important; white-space: nowrap; }
  body.e37-drw #pm-conn { left: 18px !important; top: calc(var(--e37-top, 186px) + 102px) !important; width: 176px !important; }
  body.e37-drw #pm-sch { left: 18px !important; top: var(--e37-sch, 340px) !important; width: 176px !important; }
  body.e37-drw #pm-conn, body.e37-drw #pm-sch, body.e37-drw #pm-ui .chips .pm-replay { background: none !important; }
  #pm-drw .dh { position: absolute; left: 12px; top: 14px; font: 400 11px Cinzel, 'Cormorant SC', serif; letter-spacing: .2em; text-transform: uppercase; color: #8a7350; }
}

/* eve40: Presenter icon in the top mode row sits on a dark background — light idle stroke like the neighboring nav text */
#ui .modes #presenter-btn svg, #hist .h-modes #presenter-btn svg { stroke: currentColor !important; stroke-width: 1.7 !important; }
#ui .modes #presenter-btn:hover svg, #hist .h-modes #presenter-btn:hover svg { stroke: var(--gold, #e8c27a) !important; }

/* eve41: Stone mountain card — top edge aligned with the Statue info panel (top 92px) instead of vertically centred */
@media (min-width: 601px) and (min-height: 451px) {
  #stonev { top: 92px !important; transform: translateX(16px) !important; max-height: calc(100vh - 92px - 130px) !important;max-height: calc(100dvh - 92px - 130px) !important; }
  #stonev.on { transform: none !important; }
}
/* eve41: Schools card ✕ — same ring/size/offset as the other cards' ✕, overriding #pm-ui button (later Prophecy stylesheets) */
#pm-schcard button.x { position: absolute !important; top: 10px !important; right: 10px !important; left: auto !important; width: 34px !important; height: 34px !important; min-width: 0 !important;
  display: flex !important; align-items: center !important; justify-content: center !important; padding: 0 !important; margin: 0 !important; border-radius: 50% !important;
  border: 1px solid rgba(232,194,122,.45) !important; background: rgba(12,8,5,.72) !important; color: #f0d6a4 !important; font: 400 15px/1 system-ui, sans-serif !important;
  letter-spacing: 0 !important; text-transform: none !important; z-index: 6 !important; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,.5) !important; }
#pm-schcard button.x:hover { border-color: #e8c27a !important; color: #fff !important; background: rgba(40,24,12,.9) !important; }
@media (pointer: coarse) { #pm-schcard button.x { width: 40px !important; height: 40px !important; font-size: 17px !important; } }
`;
export function installEve37() {
  const st = document.createElement('style'); st.id = 'eve37-css'; st.textContent = CSS; document.head.appendChild(st);
  const tr = s => { try { return (window.__tr && window.__tr(s)) || s; } catch (e) { return s; } };
  const body = document.body, root = document.documentElement;
  // 7: desktop — Replay intro spans exactly the Connections header rule
  const wide = matchMedia('(min-width:601px) and (min-height:451px)');
  const fitReplay = () => { const rp = document.querySelector('#pm-ui .chips .pm-replay'), h4 = document.querySelector('#pm-conn h4');
    if (!rp) return; if (!wide.matches || !h4 || !body.classList.contains('prophecy')) { if (rp.dataset.e37) { rp.style.width = rp.style.marginLeft = ''; delete rp.dataset.e37; } return; }
    const hr = h4.getBoundingClientRect(); if (hr.width < 40) return; const par = rp.parentElement.getBoundingClientRect(), pcs = getComputedStyle(rp.parentElement);
    const w = Math.round(hr.width), ml = Math.round(hr.left - (par.left + parseFloat(pcs.paddingLeft || 0) + rp.parentElement.clientLeft));
    if (rp.style.width !== w + 'px') rp.style.width = w + 'px'; if (rp.style.marginLeft !== ml + 'px') rp.style.marginLeft = ml + 'px'; rp.dataset.e37 = '1';
    // still one line if a translation is long: tighten the tracking, then the size
    rp.style.letterSpacing = rp.style.fontSize = ''; if (rp.scrollWidth > rp.clientWidth + 1) { rp.style.letterSpacing = '.04em'; if (rp.scrollWidth > rp.clientWidth + 1) rp.style.fontSize = '11px'; } };
  // 13: phones — drawer
  const narrow = matchMedia('(max-width:600px)');
  const btn = document.createElement('button'); btn.id = 'pm-drw-btn'; btn.type = 'button'; btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg><span></span>';
  const drw = document.createElement('div'); drw.id = 'pm-drw'; drw.innerHTML = '<div class="dh"></div><button class="x" type="button">✕</button>';
  const setOpen = on => { body.classList.toggle('e37-drw', on); btn.setAttribute('aria-expanded', on ? 'true' : 'false'); if (on) layout(); };
  btn.addEventListener('click', e => { e.stopPropagation(); setOpen(!body.classList.contains('e37-drw')); });
  drw.querySelector('.x').addEventListener('click', e => { e.stopPropagation(); setOpen(false); });
  addEventListener('pointerdown', e => { if (!body.classList.contains('e37-drw')) return; const t = e.target;
    if (t.closest && t.closest('#pm-drw, #pm-drw-btn, #pm-conn, #pm-sch, .pm-replay, #pm-schcard, #pm-card')) return; setOpen(false); }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape' && body.classList.contains('e37-drw')) setOpen(false); });
  // Replay intro inside the drawer closes it (the intro takes over the screen)
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.pm-replay') && body.classList.contains('e37-drw')) setOpen(false); });
  const layout = () => { const top = parseFloat(getComputedStyle(root).getPropertyValue('--e36-top')) || 140; const t0 = top + 44;
    root.style.setProperty('--e37-top', t0 + 'px');
    const cn = document.getElementById('pm-conn'); let sb = t0 + 102; if (cn) { const r = cn.getBoundingClientRect(); if (r.height) sb = r.bottom + 10; }
    root.style.setProperty('--e37-sch', Math.round(sb) + 'px');
    const sc = document.getElementById('pm-sch'); let end = sb + 160; if (sc) { const r = sc.getBoundingClientRect(); if (r.height) end = r.bottom; }
    root.style.setProperty('--e37-h', Math.round(end - t0 + 12) + 'px'); };
  const tick = () => { fitReplay();
    if (!btn.isConnected) { const ui = document.getElementById('pm-ui'); if (ui) { body.appendChild(btn); ui.appendChild(drw); } }
    btn.querySelector('span').textContent = tr('Connections'); drw.querySelector('.dh').textContent = ''; { const c = tr('Close'); const x = drw.querySelector('.x'); if (x.title !== c) { x.title = c; x.setAttribute('aria-label', c); } }
    const live = narrow.matches && body.classList.contains('prophecy') && !!document.getElementById('pm-conn'); btn.classList.toggle('live', live);
    if (!live && body.classList.contains('e37-drw')) setOpen(false); if (body.classList.contains('e37-drw')) layout(); };
  setInterval(tick, 250); tick();
  // the round ✕ on the Schools card gets the same label as the others
  setInterval(() => { const x = document.querySelector('#pm-schcard .x'); if (x && x.textContent !== '✕') x.textContent = '✕'; }, 1000);
  window.__eve37 = { setOpen, fitReplay };
}
