// v10: light-weight translation layer. data/i18n/<lang>.json maps exact English strings to the translation.
// Every text node and title attribute in the page is translated as it appears (MutationObserver), so the existing
// modules keep writing English and the visitor reads Russian or Spanish. Composite strings are split on " · ".
export const LANGS = { en: 'English', ru: 'Русский', es: 'Español', pt: 'Português', fr: 'Français' };
export function pickLang(params) { let l = params.get('lang') || localStorage.getItem('dan2-lang') || 'en'; return l in LANGS ? l : 'en'; }

// v21: generic fallbacks so refs ("Daniel 2:39", "Dan 2:34–35 · 8:20"), years ("539 BC", "AD 476 –", "605 – 539 BC") and "year — sentence" composites translate without one dictionary entry per variant.
const BK = {
  ru: { Genesis: 'Бытие', Exodus: 'Исход', Leviticus: 'Левит', Lev: 'Лев', Numbers: 'Числа', Num: 'Чис', Isaiah: 'Исаия', Isa: 'Ис', Jeremiah: 'Иеремия', Jer: 'Иер', Ezekiel: 'Иезекииль', Ezek: 'Иез', Daniel: 'Даниил', Dan: 'Дан', Ezra: 'Ездра', Matthew: 'От Матфея', Matt: 'Мф', Luke: 'От Луки', Acts: 'Деяния', Hebrews: 'Евреям', Heb: 'Евр', Revelation: 'Откровение', Rev: 'Откр', Psalm: 'Псалом', Psalms: 'Псалмы', Ps: 'Пс' },
  pt: { Genesis: 'Gênesis', Exodus: 'Êxodo', Leviticus: 'Levítico', Lev: 'Lv', Numbers: 'Números', Num: 'Nm', Isaiah: 'Isaías', Isa: 'Is', Jeremiah: 'Jeremias', Jer: 'Jr', Ezekiel: 'Ezequiel', Ezek: 'Ez', Daniel: 'Daniel', Dan: 'Dn', Ezra: 'Esdras', Matthew: 'Mateus', Matt: 'Mt', Luke: 'Lucas', Acts: 'Atos', Hebrews: 'Hebreus', Heb: 'Hb', Revelation: 'Apocalipse', Rev: 'Ap', Psalm: 'Salmo', Psalms: 'Salmos', Ps: 'Sl' },
  fr: { Genesis: 'Genèse', Exodus: 'Exode', Leviticus: 'Lévitique', Lev: 'Lv', Numbers: 'Nombres', Num: 'Nb', Isaiah: 'Ésaïe', Isa: 'Es', Jeremiah: 'Jérémie', Jer: 'Jr', Ezekiel: 'Ézéchiel', Ezek: 'Ez', Daniel: 'Daniel', Dan: 'Dn', Ezra: 'Esdras', Matthew: 'Matthieu', Matt: 'Mt', Luke: 'Luc', Acts: 'Actes', Hebrews: 'Hébreux', Heb: 'Hé', Revelation: 'Apocalypse', Rev: 'Ap', Psalm: 'Psaume', Psalms: 'Psaumes', Ps: 'Ps', Kings: 'Rois' }, /* eve39 */
  es: { Genesis: 'Génesis', Exodus: 'Éxodo', Leviticus: 'Levítico', Lev: 'Lev', Numbers: 'Números', Num: 'Núm', Isaiah: 'Isaías', Isa: 'Is', Jeremiah: 'Jeremías', Jer: 'Jer', Ezekiel: 'Ezequiel', Ezek: 'Ez', Daniel: 'Daniel', Dan: 'Dan', Ezra: 'Esdras', Matthew: 'Mateo', Matt: 'Mt', Luke: 'Lucas', Acts: 'Hechos', Hebrews: 'Hebreos', Heb: 'Heb', Revelation: 'Apocalipsis', Rev: 'Apoc', Psalm: 'Salmo', Psalms: 'Salmos', Ps: 'Sal' },
};
const YR = { ru: { bc: 'до н. э.', ad: 'н. э.', cf: 'см.' }, es: { bc: 'a. C.', ad: 'd. C.', cf: 'cf.' }, pt: { bc: 'a.C.', ad: 'd.C.', cf: 'cf.' }, fr: { bc: 'av. J.-C.', ad: 'apr. J.-C.', cf: 'cf.' } };
function generic(lang, n) {
  const B = BK[lang], Y = YR[lang]; if (!B) return null;
  // scripture reference(s): only book names, numbers and punctuation
  if (/\d/.test(n) && /^[\dA-Za-z .:,;–—·\-]+$/.test(n)) {
    const words = n.match(/[A-Za-z]{2,}/g) || []; if (words.length && words.every(w => B[w] || w === 'cf')) return n.replace(/\b(?:cf)\b\.?/g, Y.cf).replace(/\b[A-Za-z]{2,}\b/g, w => B[w] || w);
  }
  // years / ranges: "539 BC", "605 – 539 BC", "AD 476", "AD 476 –", "168 BC – AD 476", "AD 800 – 2020"
  if (/^(?:(?:AD\s*)?\d[\d,]*(?:\s*(?:BC|AD))?|[–—-]|c\.|about)(?:\s*(?:(?:AD\s*)?\d[\d,]*(?:\s*(?:BC|AD))?|[–—-]|c\.))*$/.test(n) && /\b(BC|AD)\b/.test(n)) {
    let out = n.replace(/AD\s*(\d[\d,]*)/g, (m, d) => d + ' ' + Y.ad).replace(/(\d[\d,]*)\s*BC/g, (m, d) => d + ' ' + Y.bc);
    return out.replace(/\bAD\b/g, Y.ad);
  }
  return null;
}
export function installI18n(dict) {
  const LANG_ = (window.__LANG || 'en');
  const norm = s => s.replace(/\s+/g, ' ').trim();
  const D = new Map(); for (const k in dict) D.set(norm(k), dict[k]);
  function tr(s) {
    const n = norm(s); if (!n) return null; if (D.has(n)) return D.get(n);
    if (n.includes(' · ')) { const parts = n.split(' · '); let hit = false; const out = parts.map(p => { if (D.has(p)) { hit = true; return D.get(p); } return p; }); if (hit) return out.join(' · '); }
    const m = n.match(/^(.*?)(\s*[:：]\s*)(.+)$/); if (m && D.has(m[1])) return D.get(m[1]) + m[2] + (tr(m[3]) ?? m[3]);
    if (n.includes(' — ')) { const parts = n.split(' — '); let hit = false; const out = parts.map(p => { const t = D.get(p) ?? generic(LANG_, p); if (t != null) { hit = true; return t; } return p; }); if (hit) return out.join(' — '); }
    { const m2 = n.match(/^(.+?)\s*\(cf\.\s*([^)]+)\)$/); if (m2 && LANG_ in YR) { const a = D.get(m2[1]), r = generic(LANG_, m2[2]); if (a != null && r != null) return a + ' (' + YR[LANG_].cf + ' ' + r + ')'; } }
    { const m3 = n.match(/^([✕×✖▶⏵⏸↗←→‹›]+)\s*(.+?)(\s*[↗→])?$/u); if (m3 && m3[2] !== n) { const t = tr(m3[2]); if (t != null) return n.slice(0, n.indexOf(m3[2])) + t + (m3[3] || ''); } }
    { const m4 = n.match(/^(.+?)(\s*↗)$/u); if (m4) { const t = tr(m4[1]); if (t != null) return t + m4[2]; } }
    const g = generic(LANG_, n); if (g != null) return g;
    return null;
  }
  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/;
  function node(n) {
    if (n.nodeType === 3) { if (n.parentNode && SKIP.test(n.parentNode.nodeName)) return; const t = tr(n.nodeValue); if (t != null && t !== norm(n.nodeValue)) { const lead = n.nodeValue.match(/^\s*/)[0], tail = n.nodeValue.match(/\s*$/)[0]; n.nodeValue = lead + t + tail; } return; }
    if (n.nodeType !== 1) return;
    for (const a of ['title', 'aria-label', 'alt', 'placeholder']) { const v = n.getAttribute && n.getAttribute(a); if (v) { const t = tr(v); if (t != null && t !== v) n.setAttribute(a, t); } }
    for (const c of n.childNodes) node(c);
  }
  node(document.body);
  new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') node(m.target); else if (m.type === 'attributes') node(m.target); else m.addedNodes.forEach(node); } })
    .observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['title', 'aria-label', 'alt', 'placeholder'] });
  window.__tr = s => tr(s) ?? s;
}
