// v11 (preview only): stone-strike sound. The hit transient sits 0.115 s into data/audio/stone-hit.mp3, so playback starts 0.115 s before the impact (timeline t=3.0 in transitions.js playStone).
const STONE_HIT = 0.115, VOL = 0.8; const t0 = performance.now();
const wait = () => { if (window.director && window.director.playStone) wrap(); else if (performance.now() - t0 < 300000) setTimeout(wait, 300); };
function wrap() {
  const D = window.director, orig = D.playStone; if (orig.__stone) return; const a = new Audio('data/audio/stone-hit.mp3?v=20261212am1'); a.preload = 'auto';
  D.playStone = function (seek = null) { const tl = orig.call(this, seek); if (tl && seek === null) tl.call(() => { if (window.__v9 && window.__v9.on === false) return; const c = a.cloneNode(); c.volume = VOL; c.play().catch(() => { }); }, [], Math.max(0, 3 - STONE_HIT)); return tl; }; D.playStone.__stone = true;
}
wait();
