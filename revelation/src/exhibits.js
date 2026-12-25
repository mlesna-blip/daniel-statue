import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { yearToZ, ERA_OFFSET } from './content.js?v=20261225rev24';
import { roughStoneMaps } from './surfaces.js?v=20261225rev24';

// ---------------------------------------------------------------- rev16: Seven Seals scroll + Seven Trumpets pylons
// Sources: the Bible (KJV wording) and historians only.
export const EXHIBITS = [
  { id: 'scroll', file: 'models/seal-scroll.glb', kind: 'scroll', station: 0, x: 0, z: -1.7, // rev18: moved back toward the entrance (was -4.45) so the First Horseman's title stand is unobstructed
    width: 5.2, yaw: 0,
    era: 'The Seven Seals · Revelation 5:1–5', date: 'The sealed scroll', title: 'The Sealed Scroll',
    refs: 'Revelation 5:1–5 · 6:1',
    verse: '“And I saw in the right hand of him that sat on the throne a book written within and on the backside, sealed with seven seals.”',
    note: 'No one in heaven, on earth or under the earth “was able to open the book, neither to look thereon.” Then one of the elders says: “Weep not: behold, the Lion of the tribe of Juda, the Root of David, hath prevailed to open the book, and to loose the seven seals thereof.” The seven seals are opened one by one in Revelation 6–8.',
    hist: 'Scrolls sealed with clay or wax seals were the ordinary sealed documents of the Roman world. A Roman will was sealed by its witnesses, and it could be opened only after the testator’s death (Gaius, Institutes 2.119, 181).',
    stand: ['THE SEVEN SEALS', 'THE SEALED SCROLL · REVELATION 5:1'] },
  { id: 'trumpet1', x: -8.45, file: 'models/trumpet-1.glb', kind: 'trumpet', n: 'I', station: 8, side: -1, year: 410, height: 3.9,
    era: 'Trumpet I · AD 395–410 · Revelation 8:7', date: 'Hail and fire · Alaric and the Goths', title: 'First Trumpet · Hail and Fire',
    refs: 'Revelation 8:7',
    verse: '“The first angel sounded, and there followed hail and fire mingled with blood, and they were cast upon the earth: and the third part of trees was burnt up, and all green grass was burnt up.”',
    note: 'The first of the seven angels sounds, and the judgment falls on the earth, the trees and the grass.',
    hist: 'After the death of Theodosius I in AD 395 the empire was divided between his sons Arcadius in the East and Honorius in the West. Alaric led the Visigoths into Italy, and in August AD 410 they sacked Rome (Jordanes, Getica 30; Gibbon, Decline and Fall, ch. 31).',
    bird: 'TRUMPET I · AD 410' },
  { id: 'trumpet2', x: -8.30, file: 'models/trumpet-2.glb', kind: 'trumpet', n: 'II', station: 8, side: -1, year: 439, height: 3.9,
    era: 'Trumpet II · AD 428–476 · Revelation 8:8–9', date: 'A burning mountain · Gaiseric and the Vandals', title: 'Second Trumpet · Burning Mountain',
    refs: 'Revelation 8:8–9',
    verse: '“And the second angel sounded, and as it were a great mountain burning with fire was cast into the sea: and the third part of the sea became blood.”',
    note: '“The third part of the creatures which were in the sea, and had life, died; and the third part of the ships were destroyed.”',
    hist: 'The Vandals under Gaiseric crossed from Spain into Africa in AD 429 and took Carthage in 439. From Carthage their fleet raided the coasts of the Mediterranean, and in 455 they sacked Rome (Procopius, History of the Wars 3.3–5).',
    bird: 'TRUMPET II · AD 439' },
  { id: 'trumpet3', x: -8.45, file: 'models/trumpet-3.glb', kind: 'trumpet', n: 'III', station: 8, side: -1, year: 452, height: 3.9,
    era: 'Trumpet III · AD 451–453 · Revelation 8:10–11', date: 'Star Wormwood · Attila and the Huns', title: 'Third Trumpet · Star Wormwood',
    refs: 'Revelation 8:10–11',
    verse: '“And the third angel sounded, and there fell a great star from heaven, burning as it were a lamp, and it fell upon the third part of the rivers, and upon the fountains of waters; and the name of the star is called Wormwood.”',
    note: '“And many men died of the waters, because they were made bitter.”',
    hist: 'Attila led the Huns into Gaul in AD 451, where a Roman and Visigothic coalition met him at the Catalaunian Plains, and into Italy in 452. He died in 453 (Jordanes, Getica 36–42, 49).',
    bird: 'TRUMPET III · AD 452' },
  { id: 'trumpet4', x: -8.50, file: 'models/trumpet-4.glb', kind: 'trumpet', n: 'IV', station: 8, side: -1, year: 476, height: 3.9,
    era: 'Trumpet IV · AD 476 · Revelation 8:12', date: 'Darkened sun, moon and stars · Odoacer', title: 'Fourth Trumpet · Darkened Heavens',
    refs: 'Revelation 8:12',
    verse: '“And the fourth angel sounded, and the third part of the sun was smitten, and the third part of the moon, and the third part of the stars; so as the third part of them was darkened.”',
    note: '“And the day shone not for a third part of it, and the night likewise.”',
    hist: 'In AD 476 the Germanic commander Odoacer deposed the young emperor Romulus Augustulus at Ravenna, and the line of emperors in the West came to an end (Gibbon, Decline and Fall, ch. 36).',
    bird: 'TRUMPET IV · AD 476' },
  { id: 'trumpet5', file: 'models/trumpet-5.glb', kind: 'trumpet', n: 'V', station: 9, side: 1, year: 1299, height: 3.9,
    era: 'Trumpet V · AD 622 · 1299–1449 · Revelation 9:1–11', date: 'First woe · the Hegira and the rise of the Ottomans', title: 'Fifth Trumpet · First Woe',
    refs: 'Revelation 9:1–11',
    verse: '“And the fifth angel sounded, and I saw a star fall from heaven unto the earth: and to him was given the key of the bottomless pit.”',
    note: 'Smoke rises from the pit and darkens the sun and the air, and locusts come out whose king is “the angel of the bottomless pit.” “One woe is past; and, behold, there come two woes more hereafter” (Revelation 9:12).',
    hist: 'The Hijra, Muhammad’s journey from Mecca to Medina, is dated AD 622, and the Arab conquests that followed spread across Syria, Persia, Egypt and North Africa. The Ottoman dynasty is traditionally dated from about AD 1299; in 1449 Constantine XI became the last Byzantine emperor.',
    bird: 'TRUMPET V · AD 1299' },
  { id: 'trumpet6', file: 'models/trumpet-6.glb', kind: 'trumpet', n: 'VI', station: 11, side: 1, year: 1840, height: 3.9,
    era: 'Trumpet VI · AD 1449–1840 · Revelation 9:13–21', date: 'Second woe · loosed from the great river Euphrates', title: 'Sixth Trumpet · Second Woe',
    refs: 'Revelation 9:13–21',
    verse: '“And the sixth angel sounded, and I heard a voice from the four horns of the golden altar which is before God, saying to the sixth angel which had the trumpet, Loose the four angels which are bound in the great river Euphrates.”',
    note: 'The four angels were “prepared for an hour, and a day, and a month, and a year, for to slay the third part of men” (Revelation 9:15).',
    hist: 'Constantinople fell to the Ottomans under Mehmed II on May 29, 1453. In 1840 the Ottoman appeal to the European powers was settled by the London Convention of July 15, 1840.',
    bird: 'TRUMPET VI · AUG 11, 1840' },
  { id: 'trumpet7', x: -8.45, file: 'models/trumpet-7.glb', kind: 'trumpet', n: 'VII', station: 12, side: -1, year: 1860, z: -186.5, height: 3.9,
    era: 'Trumpet VII · AD 1844 onward · Revelation 11:15–19', date: 'Third woe · the kingdom of our Lord', title: 'Seventh Trumpet · The Kingdom of God',
    refs: 'Revelation 11:15–19 · Daniel 7:9–10 · 8:14',
    verse: '“And the seventh angel sounded; and there were great voices in heaven, saying, The kingdoms of this world are become the kingdoms of our Lord, and of his Christ; and he shall reign for ever and ever.”',
    note: '“The nations were angry, and thy wrath is come, and the time of the dead, that they should be judged.” “And the temple of God was opened in heaven, and there was seen in his temple the ark of his testament” (Revelation 11:18–19).',
    hist: 'The 2,300 days of Daniel 8:14, counted from the decree of 457 BC, reach AD 1844: “Unto two thousand and three hundred days; then shall the sanctuary be cleansed.” Daniel 7:9–10: “the judgment was set, and the books were opened.”',
    bird: 'TRUMPET VII · AD 1844 →' },
];

const RUNNER_Y = 0.20, AISLE_Y = 0.004;
const TRUMPET_X = 8.0;          // side-aisle plates run from |x| 4.8 to the wall at 12.5
const TRUMPET_SPREAD = 3.5;     // Trumpets I–IV fall within ~8 m of corridor; spread them evenly on the clear flank
const INWARD_YAW = 0.30;        // rad, turned slightly toward the central aisle

function labelPlane(w, h, draw, px = 90) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.userData.redraw = () => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height); tex.needsUpdate = true; };
  mesh.userData.redraw(); return mesh;
}
const CINZEL = (s, w = 600) => w + ' ' + s + "px Cinzel, 'Cormorant SC', serif";
function fit(g, text, maxW, size, weight) { let s = size; g.font = CINZEL(s, weight); while (g.measureText(text).width > maxW && s > 8) { s -= 1; g.font = CINZEL(s, weight); } }

// low angled ancient-stone title stand, same profile family as the era lecterns (front lip low, face rising ~38° to the rear)
function titleStand(len, lines) {
  const g = new THREE.Group();
  const s1 = roughStoneMaps();
  const stone = shade => { const ts = [s1.map, s1.normalMap, s1.roughnessMap].map(t => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(len / 3.2, .5); c.needsUpdate = true; return c; });
    return new THREE.MeshStandardMaterial({ map: ts[0], normalMap: ts[1], roughnessMap: ts[2], color: shade, roughness: 1, metalness: .04 }); };
  const D = 0.9, H = 0.42, FH = 0.05, LIP = 0.04, DEG = 38 * Math.PI / 180;
  const zTop = D / 2 - LIP - (H - FH) / Math.tan(DEG);
  const prof = new THREE.Shape();
  prof.moveTo(-D / 2, 0); prof.lineTo(D / 2, 0); prof.lineTo(D / 2, FH); prof.lineTo(D / 2 - LIP, FH);
  prof.lineTo(zTop, H); prof.lineTo(-D / 2, H); prof.lineTo(-D / 2, 0);
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(prof, { depth: len, bevelEnabled: false }), stone(0x5e534a));
  body.rotation.y = -Math.PI / 2; body.position.x = len / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
  const trim = new THREE.MeshStandardMaterial({ color: 0x3a2c1c, roughness: .62, metalness: .55 });
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(len + .1, .026, .05), trim); t1.position.set(0, H + .01, -D / 2 + .025); g.add(t1);
  const zA = D / 2 - LIP, yA = FH, slopeLen = Math.hypot(zA - zTop, H - yA), tilt = Math.atan2(H - yA, zA - zTop);
  const label = labelPlane(len - .5, slopeLen * .84, (c, W, Hh) => {
    c.textAlign = 'center'; c.fillStyle = 'rgba(240,206,140,1)'; fit(c, lines[0], W * .92, Hh * .24, 600); c.fillText(lines[0], W / 2, Hh * .36);
    c.fillStyle = 'rgba(246,236,214,.98)'; fit(c, lines[1], W * .92, Hh * .34, 700); c.fillText(lines[1], W / 2, Hh * .80);
  }, 110);
  label.rotation.x = -(Math.PI / 2 - tilt);
  label.position.set(0, (yA + H) / 2 + Math.cos(tilt) * .01, (zA + zTop) / 2 + Math.sin(tilt) * .01);
  g.add(label); g.userData.depth = D;
  return g;
}

export function mountExhibits(world) {
  const state = { loaded: 0, total: EXHIBITS.filter(e => e.kind !== 'scroll').length, errors: [], items: {} };
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const scene = world.scene;

  // Trumpets I–IV: chronological years are only 1.5–3.5 m apart in corridor Z, so spread them evenly about their mean
  const early = EXHIBITS.filter(e => e.kind === 'trumpet' && e.station === 2 + ERA_OFFSET);
  const meanZ = early.reduce((a, e) => a + yearToZ(e.year), 0) / early.length;

  EXHIBITS.forEach(ex => {
    // rev23: the static entrance scroll, its title stand (z = -0.5) and its three lights are retired;
    // the left-lane traveling Seven Seals scroll (scroll-travel.js) replaces it. The entry stays in EXHIBITS for its card text.
    if (ex.kind === 'scroll') return;
    const pick = { type: 'exhibit', id: ex.id };
    const holder = new THREE.Group();
    let x, z, y, yaw = 0;
    if (ex.kind === 'scroll') {
      x = ex.x; z = ex.z; y = RUNNER_Y; yaw = ex.yaw;
    } else {
      const k = early.indexOf(ex);
      z = ex.z ?? (k >= 0 ? meanZ + ((early.length - 1) / 2 - k) * TRUMPET_SPREAD : yearToZ(ex.year));
      x = ex.x ?? ex.side * TRUMPET_X; y = AISLE_Y; // rev23: optional x override (left trumpets nudged outward for the traveling scroll lane)
      yaw = ex.side * INWARD_YAW; // left flank (-X) turns toward +X, right flank (+X) turns toward -X
    }
    holder.position.set(x, y, z); holder.rotation.y = yaw; scene.add(holder);
    const item = { ex, holder, pick, x, z, y, yaw, loaded: false, lights: [] };
    state.items[ex.id] = item;

    // lighting: warm museum key from above-front (toward the visitor), soft warm rim from behind — no shadow maps, no visible orbs
    const fx = Math.sin(yaw), fz = Math.cos(yaw); // front direction after yaw
    if (ex.kind === 'scroll') {
      const key = new THREE.SpotLight(0xffe0b4, 150, 14, .46, .75, 1.6); key.position.set(x, 7.6, z); key.target = holder; scene.add(key); // rev18: top-centre overhead
      const rim = new THREE.SpotLight(0xffa060, 90, 14, .55, .8, 1.6); rim.position.set(x + 2.2, 4.6, z - 3.2); rim.target = holder; scene.add(rim);
      const fill = new THREE.PointLight(0xd8dcf0, 4, 8, 1.8); fill.position.set(x + .3, 2.8, z + 3.6); scene.add(fill);
      // title stand in front of the scroll, toward the visitor
      const stand = titleStand(4.6, ex.stand); stand.position.set(0, RUNNER_Y, z + 1.2); scene.add(stand);
      stand.traverse(o => { if (o.isMesh) { o.userData.pick = pick; world.pickables.push(o); } });
      item.stand = stand;
      item.lights = [key, rim, fill];
    } else {
      const key = new THREE.SpotLight(0xffe0b4, 120, 13, .34, .7, 1.6); key.position.set(x, 8.4, z); key.target = holder; scene.add(key); // rev18: top-centre overhead
      const rim = new THREE.SpotLight(0xffa060, 60, 12, .5, .8, 1.6); rim.position.set(x - fx * 2.4, 5.0, z - fz * 2.4 + 0.0); rim.target = holder; scene.add(rim);
      // Timeline (bird's-eye) label above the pylon, fading in with elevation like the other bird labels
      const lb = labelPlane(12.5, 2.2, (c, W, H) => { c.textAlign = 'center'; c.fillStyle = 'rgba(246,226,180,.98)'; fit(c, ex.bird, W * .94, H * .52, 700); c.fillText(ex.bird, W / 2, H * .68); });
      lb.rotation.x = -Math.PI / 2; lb.position.set(x, 4.35, z + 2.3); lb.material.opacity = 0; lb.visible = false; lb.userData.birdLabel = true;
      scene.add(lb); world.birdMats.push(lb); item.label = lb;
      item.lights = [key, rim];
    }

    loader.load(ex.file + '?v=20261225rev24', gltf => {
      const root = gltf.scene; root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root); const size = box.getSize(new THREE.Vector3()); const c = box.getCenter(new THREE.Vector3());
      const s = ex.kind === 'scroll' ? ex.width / size.x : ex.height / size.y;
      root.scale.setScalar(s);
      root.position.set(-c.x * s, -box.min.y * s, -c.z * s); // base flush on the surface, centred on the holder
      root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.pick = pick; o.frustumCulled = false; world.pickables.push(o); } });
      holder.add(root);
      if (world.regLight) item.lights.forEach((l, k) => world.regLight(l, ex.station, 'exhibit:' + ex.id, k === 0 ? 'primary' : 'secondary'));
      item.loaded = true; item.size = size.toArray().map(v => +(v * s).toFixed(3)); state.loaded++;
    }, undefined, err => { state.errors.push(ex.id + ': ' + (err && err.message || err)); console.error('Exhibit GLB failed to load', ex.id, err); });
  });
  world.redrawLabels();
  window.__exhibits = state;
  return state;
}
