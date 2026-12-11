// Builds the whole world once at boot, then flushes boxes into instanced meshes.
import * as THREE from 'three';
import { B, SCRN } from '../core/builders.js';
import { scene } from '../core/engine.js';
import { TC } from '../core/math.js';
import { IM, state } from '../core/state.js';
import { atlasTex, drawAtlas } from './screens.js';
import { buildYourDesk } from './your-desk.js';
import { buildCampus } from './zones/campus.js';
import { buildJunction } from './zones/junction.js';
import { buildStreet } from './zones/main-street.js';
import { buildMarket } from './zones/market-lane.js';
import { buildPark } from './zones/society-park.js';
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
// Static boxes are drawn as instanced meshes, one per 32 m chunk and material, each with real bounds
// so the renderer skips chunks behind the camera (phones!). Old code still addresses a box by its
// global index in B.l / B.b / B.g (props, people): IM.l etc. are proxies that map index -> chunk.
const CHUNK = 32;
class ChunkedInstances {
  constructor() {
    this.where = []; // global index -> [mesh, local index]
    this.meshes = [];
    const dirty = (this.dirty = new Set());
    this.instanceMatrix = {
      set needsUpdate(v) {
        if (v) for (const m of dirty) m.instanceMatrix.needsUpdate = true;
        dirty.clear();
      },
    };
  }
  setMatrixAt(i, M) {
    const w = this.where[i];
    if (!w) return;
    w[0].setMatrixAt(w[1], M);
    this.dirty.add(w[0]);
  }
  getMatrixAt(i, M) {
    const w = this.where[i];
    if (w) w[0].getMatrixAt(w[1], M);
    return M;
  }
}
function flushInstances() {
  const geo = new THREE.BoxGeometry(1, 1, 1),
    mats = {
      l: new THREE.MeshLambertMaterial({ color: 0xffffff }),
      b: new THREE.MeshBasicMaterial({ color: 0xffffff }),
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
    Sv = new THREE.Vector3(),
    bb = new THREE.Box3(),
    v0 = new THREE.Vector3(),
    v1 = new THREE.Vector3();
  for (const k in B) {
    const a = B[k];
    if (!a.length) continue;
    const proxy = new ChunkedInstances();
    const buckets = new Map();
    a.forEach((e, i) => {
      const key =
        Math.max(e[3], e[5]) > CHUNK ? 'big' : Math.floor(e[0] / CHUNK) + ',' + Math.floor(e[2] / CHUNK);
      let list = buckets.get(key);
      if (!list) buckets.set(key, (list = []));
      list.push(i);
    });
    for (const list of buckets.values()) {
      // own geometry object (sharing the buffers) so each chunk can carry its own bounding sphere
      const g = new THREE.BufferGeometry();
      for (const n of ['position', 'normal', 'uv']) g.setAttribute(n, geo.attributes[n]);
      g.setIndex(geo.index);
      const im = new THREE.InstancedMesh(g, mats[k], list.length);
      bb.makeEmpty();
      list.forEach((i, j) => {
        const e = a[i];
        Pv.set(e[0], e[1], e[2]);
        Sv.set(e[3] || 0.001, e[4] || 0.001, e[5] || 0.001);
        M.compose(Pv, Q, Sv);
        im.setMatrixAt(j, M);
        TC.setHex(e[6]);
        im.setColorAt(j, TC);
        bb.expandByPoint(v0.set(e[0] - e[3] / 2, e[1] - e[4] / 2, e[2] - e[5] / 2));
        bb.expandByPoint(v1.set(e[0] + e[3] / 2, e[1] + e[4] / 2, e[2] + e[5] / 2));
        proxy.where[i] = [im, j];
      });
      g.boundingBox = bb.clone();
      g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
      im.frustumCulled = true;
      if (k == 'g') im.renderOrder = 2;
      if (k == 'l') {
        im.castShadow = true;
        im.receiveShadow = true;
      }
      scene.add(im);
      proxy.meshes.push(im);
    }
    IM[k] = proxy;
  }
}
function build() {
  buildStreet();
  buildMarket();
  buildCampus();
  buildPark();
  buildJunction();
  buildTowerShell();
  buildStairsAndLift();
  buildOffices();
  buildYourDesk();
  flushScreens();
  flushInstances();
}

// ---------- your screen ----------

export { build };
