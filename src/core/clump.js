// Clumps: many small shapes drawn with one call per shape. Used for moving things built from lots of
// parts (people, vehicles); the static world uses instances() directly (world/build.js).
import * as THREE from 'three';
import { BLOB, CYL, ROUND, SOFT, UB } from './mesh.js';
import { SurfaceMaterial, surfaceFor } from './surface.js';

const SHAPES = { box: UB, round: ROUND, soft: SOFT, blob: BLOB, cyl: CYL };

/** InstancedMesh with the per-instance attributes the surface shader reads. */
export function instances(shape, material, n) {
  const g = new THREE.BufferGeometry(); // shares the shape's buffers, has its own bounds + attributes
  for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, shape.attributes[k]);
  g.setIndex(shape.index);
  g.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
  g.setAttribute('aLife', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
  const im = new THREE.InstancedMesh(g, material, n);
  im.frustumCulled = true; // three r128 turns this off for instanced meshes; callers set real bounds
  return im;
}

const mats = {};
const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  C = new THREE.Color();
/**
 * Add parts to a group: [shape, x, y, z, w, h, d, colour, kind?, rot?] in the group's space.
 * One draw call per shape. Returns the meshes.
 */
export function clump(parent, parts) {
  const by = {};
  for (const p of parts) (by[p[0]] = by[p[0]] || []).push(p);
  return Object.entries(by).map(([shape, list]) => {
    const mat =
      mats[shape] ||
      (mats[shape] = new SurfaceMaterial({ color: 0xffffff, box: shape === 'box', moving: true }));
    const im = instances(SHAPES[shape], mat, list.length);
    const bb = new THREE.Box3();
    list.forEach((p, i) => {
      const [, x, y, z, w, h, d, c, kind, rot] = p;
      Q.setFromEuler(E.set(...(rot || [0, 0, 0]), 'YXZ'));
      im.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), Q, new THREE.Vector3(w, h, d)));
      im.setColorAt(i, C.setHex(c));
      im.geometry.attributes.aKind.setX(i, kind ?? surfaceFor(c, w, h, d));
      const r = Math.hypot(w, h, d) / 2;
      bb.expandByPoint(new THREE.Vector3(x - r, y - r, z - r)).expandByPoint(
        new THREE.Vector3(x + r, y + r, z + r),
      );
    });
    im.geometry.boundingBox = bb;
    im.geometry.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
    im.castShadow = true;
    parent.add(im);
    return im;
  });
}
