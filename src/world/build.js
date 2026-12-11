// Builds the whole world once at boot, then flushes boxes into instanced meshes.
import * as THREE from 'three';
import { B, SCRN } from '../core/builders.js';
import { scene } from '../core/engine.js';
import { TC } from '../core/math.js';
import { IM, state } from '../core/state.js';
import { atlasTex, drawAtlas } from './screens.js';
import { buildYourDesk } from './your-desk.js';
import { buildStreet } from './zones/main-street.js';
import { buildOffices, buildStairsAndLift, buildTowerShell } from './zones/office-tower.js';

function flushScreens() {
  // ----- monitor screens (one draw call from the atlas) -----
  const pos = [],
    uv = [],
    idx = [],
    e = 0.003;
  SCRN.forEach((s, i) => {
    const rx = s.nz,
      rz = -s.nx,
      cx = s.cell % 4,
      cy = s.cell >> 2,
      u0 = cx / 4 + e,
      u1 = (cx + 1) / 4 - e,
      v1 = 1 - cy / 4 - e,
      v0 = 1 - (cy + 1) / 4 + e,
      hw = s.w / 2,
      hh = s.h / 2;
    pos.push(
      s.x - rx * hw,
      s.y - hh,
      s.z - rz * hw,
      s.x + rx * hw,
      s.y - hh,
      s.z + rz * hw,
      s.x + rx * hw,
      s.y + hh,
      s.z + rz * hw,
      s.x - rx * hw,
      s.y + hh,
      s.z - rz * hw,
    );
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    const o = i * 4;
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  sg.setIndex(idx);
  scene.add(
    new THREE.Mesh(
      sg,
      new THREE.MeshBasicMaterial({
        map: atlasTex,
        side: THREE.DoubleSide,
      }),
    ),
  );
  state.SCRG = sg;
  drawAtlas(0, false);
}
function flushInstances() {
  // ----- flush instanced boxes -----
  const geo = new THREE.BoxGeometry(1, 1, 1),
    mats = {
      l: new THREE.MeshLambertMaterial({
        color: 0xffffff,
      }),
      b: new THREE.MeshBasicMaterial({
        color: 0xffffff,
      }),
      g: new THREE.MeshLambertMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
      }),
    };
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    Pv = new THREE.Vector3(),
    Sv = new THREE.Vector3();
  for (const k in B) {
    const a = B[k];
    if (!a.length) continue;
    const im = new THREE.InstancedMesh(geo, mats[k], a.length);
    a.forEach((e2, i) => {
      Pv.set(e2[0], e2[1], e2[2]);
      Sv.set(e2[3] || 0.001, e2[4] || 0.001, e2[5] || 0.001);
      M.compose(Pv, Q, Sv);
      im.setMatrixAt(i, M);
      TC.setHex(e2[6]);
      im.setColorAt(i, TC);
    });
    im.frustumCulled = false;
    if (k == 'g') im.renderOrder = 2;
    if (k == 'l') {
      im.castShadow = true;
      im.receiveShadow = true;
    }
    scene.add(im);
    IM[k] = im;
  }
}
function build() {
  buildStreet();
  buildTowerShell();
  buildStairsAndLift();
  buildOffices();
  buildYourDesk();
  flushScreens();
  flushInstances();
}

// ---------- your screen ----------

export { build };
