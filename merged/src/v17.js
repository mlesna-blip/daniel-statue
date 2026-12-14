// v17: (1) History resumes after a reading window closes (only if autoplay was running when it opened).
//      (2) [eve20: removed] Dream fog: soft, dark, drifting smoke. It rolls in thick when History starts, then thins and settles to the map's edges
//          as the opening crawl brings the camera in; a brief sweep at each kingdom change; a light still haze behind the
//          pieces in Exploded; on first landing the statue comes out of the mist. Fewer, simpler puffs on phones;
//          prefers-reduced-motion freezes the drift. Off with ?nofog (or window.__fogOff = 1).
import * as THREE from 'three';

export function createV17({ world, director, history, params }) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;

  // ------------------------------------------------------------ 1. resume History after a reading window
  const POPS = ['#srcpan', '#cleave', '#hist .evidence', '#codex', '#btab', '#tale', '#quiz', '#dtab', '#talelist'].map(s => document.querySelector(s)).filter(Boolean);
  let armed = false, wasOpen = false, inputPlaying = false, inputAt = 0, resumeT = null, playT = 0;
  const log = (...a) => { try { console.info('[v17]', ...a); } catch (e) { } (window.__v17log = window.__v17log || []).push(a.join(' ')); };
  const note = e => { inputPlaying = !!(history.active && history.st.playing) && !(e.target && e.target.closest && e.target.closest('[data-a=play]')) && e.code !== 'Space'; inputAt = performance.now(); }; // (pressing pause is not 'was playing')
  addEventListener('pointerdown', note, true); addEventListener('keydown', note, true);
  const openOne = () => POPS.find(el => el.classList.contains('on'));
  function check() {
    const o = openOne(), open = !!o;
    if (open && !wasOpen) {
      const now = performance.now(); // playing now, a frame ago (a script paused it while opening), or at the click/key that opened it
      const was = history.active && (history.st.playing || now - pausedPlayingAt < 80 || (inputPlaying && now - inputAt < 900));
      clearTimeout(resumeT); armed = !!was;
      if (history.active && history.st.playing) history.pause();
      log('window opened', o.id || o.className.split(' ')[0], 'armed=' + armed);
    } else if (!open && wasOpen) {
      if (armed) {
        clearTimeout(resumeT);
        resumeT = setTimeout(() => {
          if (openOne()) return; // another window opened meanwhile: stay armed
          armed = false;
          if (history.active && !history.st.playing && !history.st.free && !window.__prologue && !window.__presenter) { log('window closed: autoplay resumes'); history.play(); }
          else log('window closed: no resume', JSON.stringify({ active: history.active, playing: history.st.playing, free: history.st.free }));
        }, 450);
      } else log('window closed: autoplay was not running, stays paused');
    }
    wasOpen = open;
  }
  let pausedPlayingAt = 0; const pause0 = history.pause; history.pause = (...a) => { if (history.st.playing) pausedPlayingAt = performance.now(); return pause0(...a); }; // windows that pause by script
  const mo = new MutationObserver(check); POPS.forEach(el => mo.observe(el, { attributes: true, attributeFilter: ['class'] }));
  const exit0 = history.exit; history.exit = () => { armed = false; clearTimeout(resumeT); exit0(); };

  // ------------------------------------------------------------ 2. (eve20) the dream fog / smoke is removed from the site - nothing is created or updated
  return { update() { }, sweep() { }, get state() { return { mode: 'off', op: 0, sweep: false, armed }; } };
}
