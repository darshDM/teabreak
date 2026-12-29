// Visibility pass on top of frustum culling: skips what is on another floor of the tower while you are
// indoors, and what is too small to see at its distance. Runs a few times a second.
import * as THREE from 'three';
import { cam, scene } from './engine.js';
import { INSTANCES } from './registry.js';
import { Q } from './gfx.js';
import { present } from './actors.js';
import { ACTORS } from './state.js';
import { P } from '../player/player.js';
import { CHUNKS, FAR, FLOOR_CHUNKS, LODS } from '../world/build.js';

const inTower = (x, y, z) => Math.abs(x) < 15.2 && Math.abs(z) < 10.2 && y < 15.8;
const REACH = 60; // metres of view distance per metre of radius
const _b = new THREE.Box3(),
  _s = new THREE.Sphere(),
  sizes = new WeakMap();
function radius(o) {
  let r = sizes.get(o);
  if (r === undefined) {
    if (o.geometry) {
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      r = o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z);
    } else r = _b.setFromObject(o).getBoundingSphere(_s).radius;
    sizes.set(o, r);
  }
  return r;
}
/** Hide or show without fighting code that hides things for its own reasons. */
function show(o, v) {
  if (!v && o.visible) {
    o.visible = false;
    o.userData.culled = true;
  } else if (v && o.userData.culled) {
    o.visible = true;
    o.userData.culled = false;
  }
}
let t = 0,
  signs = null;
/** Signs came or went. */
export function cullChanged() {
  signs = null;
}
export function updCull(dt) {
  for (const im of FAR) im.position.set(cam.position.x, 0, cam.position.z);
  if ((t -= dt) > 0) return;
  t = 0.2;
  const c = cam.position,
    inside = inTower(P.x, P.y, P.z),
    onStairs = inside && P.x > 10.4, // you can see the neighbouring floors from here
    floor = Math.floor((P.y + 0.4) / 4);
  const seen = (x, y, z, r) => {
    if (Math.hypot(x - c.x, y - c.y, z - c.z) > Math.max(16, r * REACH)) return false;
    return !(inside && inTower(x, y, z)) || Math.abs(Math.floor((y + 0.4) / 4) - floor) <= (onStairs ? 1 : 0);
  };
  for (const e of INSTANCES) {
    const p = e.group.position;
    if (e.def.kind !== 'person') show(e.group, seen(p.x, p.y, p.z, radius(e.group)));
  }
  const near = Q.detail ? 26 : 16;
  for (const l of LODS)
    l.im.geometry = l.box.distanceToPoint(c) > near || (l.indoor && !inside) ? l.lo : l.hi;
  const [fine, crowd] = Q.detail ? [11, 55] : [6, 36];
  for (const a of ACTORS) {
    const d = Math.hypot(a.x - c.x, a.z - c.z);
    present(a, a.st === 'rag' || (d < crowd && seen(a.x, a.b, a.z, 0.95)), d < fine, d < Q.reach);
  }
  for (const f of FLOOR_CHUNKS) {
    const d = Math.abs(f.floor - floor);
    show(f.im, !inside || onStairs || d === 0 || (d === 1 && f.solid)); // d 1: the slab above you
  }
  const [all, small] = Q.detail ? [190, 65] : [140, 42];
  for (const k of CHUNKS) show(k.im, k.box.distanceToPoint(c) < (k.small ? small : all));
  if (!signs)
    signs = scene.children.filter(
      (o) => o.isMesh && !o.isInstancedMesh && o.frustumCulled && !o.userData.noReflect && radius(o) < 4,
    );
  for (const o of signs)
    if (o.parent === scene) show(o, seen(o.position.x, o.position.y, o.position.z, radius(o) * 1.4));
}
