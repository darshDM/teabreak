// Draws the many small unit-shape meshes made by gb / gr / gc (entities, hands, debris, loose props) with
// one instanced call per shape. The meshes stay ordinary scene objects that code can move, recolour, hide
// and ray-pick: this pass copies them into shared instance buffers each frame and moves the originals to
// a layer the camera does not draw. Anything it cannot batch (textures, glass, glow) is drawn as usual.
import * as THREE from 'three';
import { instances } from './clump.js';
import { cam, scene } from './engine.js';
import { BLOB, CYL, ROUND, SOFT, UB } from './mesh.js';
import { SurfaceMaterial } from './surface.js';

export const BATCHED = 5; // layer of meshes drawn through a batch (ray-picking must enable it)
const SHADOW = 8; // metres outside the view that can still throw a shadow into it
const smooth = new SurfaceMaterial({ color: 0xffffff, moving: true }),
  boxy = new SurfaceMaterial({ color: 0xffffff, moving: true, box: true }),
  glow = new THREE.MeshBasicMaterial({ color: 0xffffff });
const white = new THREE.Color();
function make(shape, mat, size, hand) {
  const im = instances(shape, mat, size);
  im.setColorAt(0, white);
  im.frustumCulled = false; // members are culled one by one below
  im.castShadow = mat !== glow && !hand;
  im.count = 0;
  im.userData.noReflect = !!hand;
  im.userData.batch = true;
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.instanceColor.setUsage(THREE.DynamicDrawUsage);
  scene.add(im);
  return { im, n: 0, size };
}
const set = (hand, size) => {
  const m = new Map();
  for (const [shape, s] of [
    [UB, size],
    [ROUND, size / 4],
    [CYL, size / 4],
    [SOFT, size / 4],
    [BLOB, size / 8],
  ])
    m.set(shape, {
      lit: make(shape, shape === UB ? boxy : smooth, s, hand),
      glow: shape === UB ? make(shape, glow, size / 4, hand) : null,
    });
  return m;
};
let world = null,
  hands = null;
const fr = new THREE.Frustum(),
  pv = new THREE.Matrix4();

function add(m, sets) {
  const mat = m.material,
    s = sets.get(m.geometry);
  let b = null;
  if (s && !mat.transparent && mat.visible)
    if (mat.type === 'SurfaceMaterial') {
      if (!(mat.emissive.r + mat.emissive.g + mat.emissive.b) && mat.side === THREE.FrontSide) b = s.lit;
    } else if (mat.isMeshBasicMaterial && !mat.map && mat.fog && mat.side === THREE.FrontSide) b = s.glow;
  if (!b || b.n >= b.size) {
    if (m.layers.mask !== 1) m.layers.set(0);
    return;
  }
  if (m.layers.mask === 1) m.layers.set(BATCHED);
  const e = m.matrixWorld.elements;
  if (sets === world) {
    const r = Math.hypot(e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]) / 2 + SHADOW;
    for (const p of fr.planes)
      if (p.normal.x * e[12] + p.normal.y * e[13] + p.normal.z * e[14] + p.constant < -r) return;
  }
  const i = b.n++;
  b.im.instanceMatrix.array.set(e, i * 16);
  mat.color.toArray(b.im.instanceColor.array, i * 3);
  if (b.im.material !== glow) b.im.geometry.attributes.aKind.array[i] = mat.uniforms.uKind.value;
}
function walk(o, sets) {
  if (!o.visible) return;
  if (o.isMesh && !o.isInstancedMesh) add(o, sets);
  for (const c of o.children) walk(c, sets);
}
/** Call once per frame, right before rendering. */
export function updBatches() {
  if (!world) {
    world = set(false, 2048);
    hands = set(true, 256);
  }
  scene.autoUpdate = false; // done here, once
  scene.updateMatrixWorld();
  fr.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  for (const o of scene.children) if (!o.isInstancedMesh) walk(o, o.userData.noReflect ? hands : world);
  for (const sets of [world, hands])
    for (const s of sets.values())
      for (const b of [s.lit, s.glow]) {
        if (!b) continue;
        const { im } = b;
        im.count = b.n;
        im.visible = b.n > 0;
        for (const [a, k] of [
          [im.instanceMatrix, 16],
          [im.instanceColor, 3],
          [im.geometry.attributes.aKind, 1],
        ]) {
          a.updateRange.count = b.n * k;
          a.needsUpdate = b.n > 0;
        }
        b.n = 0;
      }
}
