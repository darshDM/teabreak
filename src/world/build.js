// Builds the whole world once at boot, then flushes boxes into instanced meshes.
import * as THREE from 'three';
import { B } from '../core/batch.js';
import { SCRN } from '../core/builders.js';
import { scene } from '../core/engine.js';
import { instances } from '../core/clump.js';
import { TC } from '../core/math.js';
import { BLOB, CYL, ROUND, SOFT, UB } from '../core/mesh.js';
import { IM, state } from '../core/state.js';
import { SurfaceMaterial, surfaceFor, FAR_SHAPE } from '../core/surface.js';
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
const SHAPES = { box: UB, round: ROUND, soft: SOFT, blob: BLOB, cyl: CYL };
/** Which instanced mesh a box goes to: 32 m chunks outdoors, one per floor inside the tower. */
function chunkKey(e, k) {
  const glow = k === 'b' && !(e[4] < 0.02 && e[1] < 0.08); // paint on the road is lit, not glowing
  const mat = k === 'b' && !glow ? 'l' : k;
  let at;
  if (e.far) at = 'far';
  else if (Math.max(e[3], e[5]) > CHUNK) at = e[4] < 0.15 ? 'flat' : 'big';
  else if (Math.abs(e[0]) < 15.6 && Math.abs(e[2]) < 10.6 && e[1] < 16)
    at = 'f' + Math.floor((e[1] + 0.3) / 4);
  else at = Math.floor(e[0] / CHUNK) + ',' + Math.floor(e[2] / CHUNK);
  return mat + '|' + (e.shape || 'box') + '|' + at;
}
/** Static chunks inside the tower, for core/cull.js. */
const FLOOR_CHUNKS = [],
  LODS = []; // round shapes with a low-poly version for the distance
function flushInstances() {
  const mats = {
    l: new SurfaceMaterial({ color: 0xffffff, box: true }),
    ls: new SurfaceMaterial({ color: 0xffffff }), // smooth shapes: no box edges
    b: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    g: new SurfaceMaterial({ color: 0xffffff, glass: true, box: true, opacity: 0.3 }),
  };
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    Pv = new THREE.Vector3(),
    Sv = new THREE.Vector3(),
    bb = new THREE.Box3(),
    v0 = new THREE.Vector3();
  for (const k in B) {
    const a = B[k];
    if (!a.length) continue;
    const proxy = new ChunkedInstances();
    const buckets = new Map();
    a.forEach((e, i) => {
      const key = chunkKey(e, k);
      let list = buckets.get(key);
      if (!list) buckets.set(key, (list = []));
      list.push(i);
    });
    for (const [key, list] of buckets) {
      const [mat, shape] = key.split('|');
      const im = instances(SHAPES[shape], mats[mat === 'l' && shape !== 'box' ? 'ls' : mat], list.length);
      const { aKind, aLife } = im.geometry.attributes;
      bb.makeEmpty();
      list.forEach((i, j) => {
        const e = a[i];
        Pv.set(e[0], e[1], e[2]);
        Sv.set(e[3] || 0.001, e[4] || 0.001, e[5] || 0.001);
        // rotated shapes give their size before the rotation (drums: diameter, length, diameter)
        Q.setFromEuler(e.rot ? E.set(e.rot[0], e.rot[1], e.rot[2], 'YXZ') : E.set(0, 0, 0));
        M.compose(Pv, Q, Sv);
        im.setMatrixAt(j, M);
        TC.setHex(e[6]);
        im.setColorAt(j, TC);
        aKind.setX(j, e.kind ?? surfaceFor(e[6], e[3], e[4], e[5]));
        if (e.life) aLife.setXYZW(j, ...e.life);
        const r = e.rot ? Sv.length() / 2 : 0;
        bb.expandByPoint(v0.set(e[0] - (r || e[3] / 2), e[1] - (r || e[4] / 2), e[2] - (r || e[5] / 2)));
        bb.expandByPoint(v0.set(e[0] + (r || e[3] / 2), e[1] + (r || e[4] / 2), e[2] + (r || e[5] / 2)));
        proxy.where[i] = [im, j];
      });
      im.geometry.boundingBox = bb.clone();
      im.geometry.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
      if (mat === 'g') im.renderOrder = 2;
      im.castShadow = mat === 'l' && !key.endsWith('flat') && !key.endsWith('far');
      const at = key.split('|')[2];
      if (shape !== 'box') {
        const lo = new THREE.BufferGeometry().copy(FAR_SHAPE[shape]);
        for (const k of ['aKind', 'aLife']) lo.setAttribute(k, im.geometry.attributes[k]);
        lo.boundingSphere = im.geometry.boundingSphere;
        LODS.push({ im, hi: im.geometry, lo, box: bb.clone(), indoor: at[0] === 'f' && at !== 'far' });
      }
      if (at[0] === 'f' && at.length === 2) FLOOR_CHUNKS.push({ im, floor: +at[1], solid: shape === 'box' });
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

export { FLOOR_CHUNKS, LODS, build };
