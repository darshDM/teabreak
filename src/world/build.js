// Builds the whole world once at boot, then flushes boxes into instanced meshes.
import * as THREE from 'three';
import { B } from '../core/batch.js';
import { SCRN } from '../core/builders.js';
import { scene } from '../core/engine.js';
import { instances } from '../core/clump.js';
import { TC } from '../core/math.js';
import { BLOB, CYL, ROUND, SOFT, UB } from '../core/mesh.js';
import { state } from '../core/state.js';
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
// so the renderer skips what is behind the camera and core/cull.js what is too far away.
const CHUNK = 32;
const SHAPES = { box: UB, round: ROUND, soft: SOFT, blob: BLOB, cyl: CYL };
/** Which instanced mesh a box goes to: 32 m chunks outdoors, one per floor inside the tower. */
function chunkKey(e, k, whole) {
  const glow = k === 'b' && !(e[4] < 0.02 && e[1] < 0.08); // paint on the road is lit, not glowing
  const mat = k === 'b' && !glow ? 'l' : k;
  let at;
  if (e.far) at = e.far;
  else if (
    !whole &&
    Math.abs(e[0]) < 15.6 &&
    Math.abs(e[2]) < 10.6 &&
    e[1] < 16 &&
    Math.max(e[3], e[5]) <= CHUNK
  )
    at = 'f' + Math.floor((e[1] + 0.3) / 4);
  else {
    const size = Math.max(e[3], e[4], e[5]);
    at = whole ? 'block' : size > CHUNK ? 'big' : Math.floor(e[0] / CHUNK) + ',' + Math.floor(e[2] / CHUNK);
    if (e[4] < 0.15 && size > 1)
      at += ' flat'; // paving, paint: no shadow
    else if (size < 1) at += ' small'; // knick-knacks: only drawn near you
  }
  return mat + '|' + (e.shape || 'box') + '|' + at;
}
/** Static chunks inside the tower, for core/cull.js. */
const FAR = [], // skyline and grass: move along with the player (core/cull.js)
  FLOOR_CHUNKS = [],
  LODS = [], // round shapes with a low-poly version for the distance
  CHUNKS = []; // outdoor chunks { im, box, small } shown by distance
let mats = null;
const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  Pv = new THREE.Vector3(),
  Sv = new THREE.Vector3(),
  v0 = new THREE.Vector3();
/** Turn a batch of boxes into instanced meshes in the scene. whole: not split into 32 m chunks. Returns them. */
function flushInstances(batch, whole) {
  mats = mats || {
    l: new SurfaceMaterial({ color: 0xffffff, box: true }),
    ls: new SurfaceMaterial({ color: 0xffffff }), // smooth shapes: no box edges
    far: new SurfaceMaterial({ color: 0xffffff, box: true, moving: true }),
    b: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    g: new SurfaceMaterial({ color: 0xffffff, glass: true, box: true, opacity: 0.3 }),
  };
  const buckets = new Map(),
    made = [];
  for (const k of ['l', 'b', 'g'])
    for (const e of batch[k]) {
      if (e.gone) continue;
      const key = chunkKey(e, k, whole);
      let list = buckets.get(key);
      if (!list) buckets.set(key, (list = []));
      list.push(e);
    }
  for (const [key, list] of buckets) {
    const [mat, shape, at] = key.split('|'),
      far = at === 'sky' || at === 'ground';
    const im = instances(
      SHAPES[shape],
      mats[at === 'sky' ? 'far' : mat === 'l' && shape !== 'box' ? 'ls' : mat],
      list.length,
    );
    const { aKind } = im.geometry.attributes,
      box = new THREE.Box3();
    list.forEach((e, j) => {
      Pv.set(e[0], e[1], e[2]);
      Sv.set(e[3] || 0.001, e[4] || 0.001, e[5] || 0.001);
      // rotated shapes give their size before the rotation (drums: diameter, length, diameter)
      Q.setFromEuler(e.rot ? E.set(e.rot[0], e.rot[1], e.rot[2], 'YXZ') : E.set(0, 0, 0));
      im.setMatrixAt(j, M.compose(Pv, Q, Sv));
      im.setColorAt(j, TC.setHex(e[6]));
      aKind.setX(j, e.kind ?? surfaceFor(e[6], e[3], e[4], e[5]));
      const r = e.rot ? Sv.length() / 2 : 0;
      for (const s of [-1, 1])
        box.expandByPoint(
          v0.set(e[0] + s * (r || e[3] / 2), e[1] + s * (r || e[4] / 2), e[2] + s * (r || e[5] / 2)),
        );
      e.im = im;
      e.ij = j;
    });
    im.geometry.boundingBox = box;
    im.geometry.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    if (mat === 'g') im.renderOrder = 2;
    im.castShadow = mat === 'l' && !far && !at.endsWith('flat');
    const floor = /^f(\d)$/.exec(at);
    if (shape !== 'box') {
      const lo = new THREE.BufferGeometry(); // shares the shape's buffers
      for (const k of ['position', 'normal', 'uv']) lo.setAttribute(k, FAR_SHAPE[shape].attributes[k]);
      lo.setIndex(FAR_SHAPE[shape].index);
      lo.setAttribute('aKind', aKind);
      lo.boundingSphere = im.geometry.boundingSphere;
      LODS.push({ im, hi: im.geometry, lo, box, indoor: !!floor });
    }
    if (floor) FLOOR_CHUNKS.push({ im, floor: +floor[1], solid: shape === 'box' });
    else if (!far) CHUNKS.push({ im, box, small: at.endsWith('small') });
    if (far) {
      im.frustumCulled = false;
      FAR.push(im);
    }
    scene.add(im);
    made.push(im);
  }
  return made;
}
/** Undo flushInstances(). The unit shapes are shared by everyone, so only this chunk's own data goes. */
function dropInstances(meshes) {
  for (const im of meshes) {
    scene.remove(im);
    for (const list of [LODS, CHUNKS]) {
      const i = list.findIndex((c) => c.im === im);
      if (i >= 0) {
        if (list[i].lo) free(list[i].lo);
        free(list[i].hi || im.geometry);
        list.splice(i, 1);
      }
    }
    im.dispose();
  }
}
function free(g) {
  for (const k of ['position', 'normal', 'uv']) g.deleteAttribute(k);
  g.setIndex(null);
  g.dispose();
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
  flushInstances(B);
}

// ---------- your screen ----------

export { CHUNKS, FAR, FLOOR_CHUNKS, LODS, build, dropInstances, flushInstances };
