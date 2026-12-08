// v18: small UI helpers for the round-18 layout (styles in style.css, block "v18").
//  - "Paused" / "Playing" sits under the play button (the controls wrap, so its offset is measured, not guessed)
//  - phones get a short "Back" label on the History exit button (data-short, shown by CSS at <= 500px)
export function createV18({ history }) {
  const T = s => (window.__tr ? window.__tr(s) : s);
  const root = document.getElementById('hist'); if (!root) return {};
  const pp = root.querySelector('.h-ctrl .pp'), st = root.querySelector('.h-ctrl .pp-state'), ex = root.querySelector('.h-modes [data-a=exit]');
  const place = () => { if (!pp || !st || !pp.offsetWidth) return; st.style.left = pp.offsetLeft + 'px'; st.style.width = pp.offsetWidth + 'px'; st.style.top = (pp.offsetTop + pp.offsetHeight + 5) + 'px'; st.style.bottom = 'auto'; };
  const label = () => { if (ex) ex.dataset.short = '‹ ' + T('Back'); };
  addEventListener('resize', place); setInterval(() => { if (history.active) place(); }, 1000); setTimeout(place, 0); label(); setTimeout(label, 1500);
  return { place };
}
