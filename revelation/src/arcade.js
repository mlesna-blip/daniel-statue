import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// rev13: weathered Roman arcade sidewalls (Option D, arcaded cloister) instanced along BOTH flanks of the corridor,
// sitting behind the church models. One GLB download, one InstancedMesh (1 draw call) for the whole corridor.
export function mountArcadeWalls({ scene, hideWalls = [], url = 'models/arcade-wall-bay.glb?v=20261224rev19',
  frontX = 12.56, zFrom = 35, zTo = -237, bayLen = 11.0, tint = 0x8c8274 } = {}) {
  const state = { loaded: false, error: null, instances: 0, bays: 0 };
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.load(url, gltf => {
    try {
      let src = null; gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse(o => { if (!src && o.isMesh) src = o; });
      if (!src) throw new Error('arcade GLB has no mesh');
      // meshopt quantization left a node transform (translation ~[0.998, 4.003, 0], scale 5.5): bake it into the geometry
      const geo = src.geometry.clone();
      // normalized int16 (KHR_mesh_quantization) attributes cannot hold the baked world coordinates: expand them to float first
      for (const name of Object.keys(geo.attributes)) {
        const at = geo.attributes[name];
        if (at.array instanceof Float32Array) continue;
        const n = at.count * at.itemSize, f = new Float32Array(n);
        for (let i = 0; i < at.count; i++) for (let c = 0; c < at.itemSize; c++) {
          f[i * at.itemSize + c] = c === 0 ? at.getX(i) : c === 1 ? at.getY(i) : c === 2 ? at.getZ(i) : at.getW(i);
        }
        geo.setAttribute(name, new THREE.BufferAttribute(f, at.itemSize, false));
      }
      geo.applyMatrix4(src.matrixWorld);
      geo.computeBoundingBox(); geo.computeBoundingSphere();
      const bb = geo.boundingBox;
      state.size = bb.getSize(new THREE.Vector3()).toArray().map(v => +v.toFixed(3));
      state.localBox = { min: bb.min.toArray().map(v => +v.toFixed(3)), max: bb.max.toArray().map(v => +v.toFixed(3)) };

      const mat = src.material.clone();
      mat.color = new THREE.Color(tint); // darkened/cooled so the arches sit subtly in the darkness behind the churches
      mat.roughness = 1.0; mat.metalness = 0.0;
      // rev18: sidewalls a little more visible (too dark, but keep it dark): gentle albedo lift of the arcade stone only; no new lights.

      // tile every 11 units, centred on the covered span so both ends are covered
      const span = zFrom - zTo;
      const n = Math.ceil(span / bayLen);
      const zMid = (zFrom + zTo) / 2;
      const count = n * 2;
      const inst = new THREE.InstancedMesh(geo, mat, count);
      inst.name = 'ArcadeWalls';
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
      const frontMinX = bb.min.x; // corridor-facing front of the bay is its -X face
      let k = 0;
      for (let i = 0; i < n; i++) {
        const z = zMid + ((n - 1) / 2 - i) * bayLen;
        // right flank (+X): front faces -X into the corridor; front plane at x = +frontX
        q.identity(); pos.set(frontX - frontMinX, 0, z); m.compose(pos, q, one); inst.setMatrixAt(k++, m);
        // left flank (-X): rotated 180 deg about Y so its -X front faces +X into the corridor; front plane at x = -frontX
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI); pos.set(-frontX + frontMinX, 0, z); m.compose(pos, q, one); inst.setMatrixAt(k++, m);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.receiveShadow = true; inst.castShadow = false;
      inst.frustumCulled = false;
      inst.computeBoundingSphere();
      scene.add(inst);
      hideWalls.forEach(w => { w.visible = false; }); // plain box walls replaced by the arcade (cornice, base, pilasters kept)
      state.loaded = true; state.instances = count; state.bays = n; state.mesh = inst;
      window.__arcade = state;
    } catch (e) { state.error = String(e && e.message || e); console.error('Arcade walls failed', e); }
  }, undefined, err => { state.error = String(err && err.message || err); console.error('Arcade wall GLB failed to load', err); });
  return state;
}
