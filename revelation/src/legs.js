import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { BC_STOPS } from './content.js?v=20261225rev24';

// rev24: BC timeline extension behind AD 31 (z > 0): the Daniel 2 statue (605 BC), the four Daniel 7 beasts and the
// 457 BC Artaxerxes stele. Daniel 2 models are referenced from ../merged/models/ (not duplicated in git).
// Visitors walking back from Era I approach from -Z, so every monument and its angled title marker faces -Z.
const V = '20261225rev24';
const MODELS = {
  statue: { url: '../merged/models/statue_classic_lod.glb', height: 27 },
  lion: { url: '../merged/models/beasts/lion.glb', height: 6.2, yaw: -Math.PI / 2 }, // lion is modelled side-on (faces -X)
  bear: { url: '../merged/models/beasts/bear.glb', height: 5.8 },
  leopard: { url: '../merged/models/beasts/leopard.glb', height: 5.8 },
  beast4: { url: '../merged/models/beasts/beast4.glb', height: 6.0 },
  stele: { url: 'models/stele-artaxerxes-457bc.glb', height: 8.2 },
};

export function mountBCLeg(world, { T = s => s } = {}) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const state = { loaded: 0, total: BC_STOPS.length, errors: [], items: {} };
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x2a231d, roughness: .78, metalness: .08 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1c1713, roughness: .6, metalness: .2 });

  function plinth(w, d, h) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, .26, d + 1.2), stoneMat); b.position.y = .13; b.receiveShadow = true; b.castShadow = true; g.add(b);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), baseMat); m.position.y = .26 + h / 2; m.castShadow = true; m.receiveShadow = true; g.add(m);
    const top = new THREE.Mesh(new THREE.BoxGeometry(w + .3, .12, d + .3), stoneMat); top.position.y = .26 + h + .06; top.receiveShadow = true; g.add(top);
    g.userData.top = .26 + h + .12;
    return g;
  }

  for (const st of BC_STOPS) {
    const a = world.bcAnchors[st.id]; if (!a) { state.errors.push('no anchor ' + st.id); continue; }
    const def = MODELS[st.model];
    const item = { id: st.id, loaded: false, grp: a.grp };
    state.items[st.id] = item;

    // angled dark-stone museum title marker on the Era-I side (-Z) of the monument, face turned toward visitors coming from Era I
    const beast = ['lion', 'bear', 'leopard', 'beast4'].includes(st.model);
    const title = st.model === 'statue' ? '605 BC  ·  BABYLON' : st.model === 'stele' ? '457 BC  ·  ARTAXERXES I' : st.date.split(' · ').slice(0, 2).join('  ·  ').toUpperCase();
    const lectern = world.makeLectern(st.model === 'statue' ? 11 : beast ? 6.4 : 8.4, (g, W, H) => {
      g.textAlign = 'center'; g.fillStyle = 'rgba(240,206,140,1)'; g.font = world.F_CINZEL ? world.F_CINZEL(H * .21, 600) : '600 ' + (H * .21) + 'px Cinzel, serif';
      g.fillText(T(title), W / 2, H * .33);
      g.fillStyle = 'rgba(246,236,214,.98)'; world.fitText(g, T(st.name).toUpperCase(), W * .94, H * .36, s2 => '700 ' + s2 + "px Cinzel, 'Cormorant SC', serif"); g.fillText(T(st.name).toUpperCase(), W / 2, H * .78);
    });
    lectern.rotation.y = Math.PI;
    const lz = st.model === 'statue' ? -13.5 : beast ? -6.2 : -7.2;
    lectern.position.set(0, st.x ? -0.004 + 0.0 : 0, lz);
    a.grp.add(lectern);
    lectern.traverse(o => { if (o.isMesh) { o.userData.pick = a.pick; world.pickables.push(o); } });
    item.lectern = lectern;

    loader.load(def.url + '?v=' + V, gltf => {
      try {
        const m = gltf.scene;
        const pivot = new THREE.Group();
        pivot.rotation.y = Math.PI + (def.yaw || 0); // face -Z (toward Era I)
        pivot.add(m);
        pivot.updateMatrixWorld(true);
        let box = new THREE.Box3().setFromObject(pivot);
        const size = box.getSize(new THREE.Vector3());
        const s = def.height / Math.max(1e-6, size.y);
        pivot.scale.setScalar(s);
        pivot.updateMatrixWorld(true);
        box = new THREE.Box3().setFromObject(pivot);
        const c = box.getCenter(new THREE.Vector3());
        pivot.position.set(-c.x, -box.min.y, -c.z);
        const foot = box.getSize(new THREE.Vector3());
        const pl = plinth(Math.max(foot.x, 2.2) + (st.model === 'statue' ? 2.4 : 1.0), Math.max(foot.z, 2.0) + (st.model === 'statue' ? 2.4 : 1.0), st.model === 'statue' ? 1.6 : st.model === 'stele' ? .9 : .7);
        a.grp.add(pl);
        pivot.position.y += pl.userData.top;
        a.grp.add(pivot);
        a.grp.updateMatrixWorld(true);
        a.grp.traverse(o => {
          if (!o.isMesh) return;
          o.castShadow = true; o.receiveShadow = true;
          if (!o.userData.pick) o.userData.pick = a.pick;
          if (!world.pickables.includes(o)) world.pickables.push(o);
        });
        item.loaded = true; item.height = def.height; item.top = pl.userData.top + def.height;
        item.size = foot.toArray().map(v => +v.toFixed(2));
        state.loaded++;
      } catch (e) { state.errors.push(st.id + ': ' + (e && e.message)); console.error('BC monument failed', st.id, e); }
    }, undefined, err => { state.errors.push(st.id + ': ' + (err && err.message || err)); console.error('BC monument GLB failed to load', st.id, err); });
  }
  return state;
}
