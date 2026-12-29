// Debris: pooled physics chunks and shards, sparks, spills and paper. Used by entities when they
// break (ctx.debris.*). Everything here despawns on its own and is capped so phones stay smooth.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { scene } from './engine.js';
import { BLOB, CYL, ROUND, SOFT, UB } from './mesh.js';

const UNIT = new Set([UB, ROUND, SOFT, CYL, BLOB]);
import { emit } from './particles.js';
import { PW, pmat, statics } from './physics.js';
import { WET } from '../legacy/cleaner.js';
import { SurfaceMaterial } from './surface.js';

const MAX = 110; // live debris bodies at once (oldest are recycled)
const LIVE = [];
const shardMat = new THREE.MeshBasicMaterial({
  color: 0xeaf7ff,
  transparent: true,
  opacity: 0.8,
  side: THREE.DoubleSide,
});
const MC = {};
const solid = (c) => MC[c] || (MC[c] = new SurfaceMaterial({ color: c, box: true }));
const _p = new THREE.Vector3(),
  _q = new THREE.Quaternion(),
  _s = new THREE.Vector3();

function add(mesh, body, life) {
  mesh.castShadow = false;
  scene.add(mesh);
  if (body) PW.addBody(body);
  LIVE.push({ mesh, body, t: 0, life });
  while (LIVE.length > MAX) kill(LIVE.shift());
}
function kill(d) {
  scene.remove(d.mesh);
  if (d.body && PW) PW.removeBody(d.body);
}

function body(half, mass, kind, pos, vel, spin) {
  const b = new CANNON.Body({ mass, material: pmat(kind) });
  b.addShape(
    new CANNON.Box(
      new CANNON.Vec3(Math.max(0.004, half.x), Math.max(0.004, half.y), Math.max(0.004, half.z)),
    ),
  );
  b.position.set(pos.x, pos.y, pos.z);
  if (vel) b.velocity.set(vel[0], vel[1], vel[2]);
  if (spin) b.angularVelocity.set(spin[0], spin[1], spin[2]);
  b.linearDamping = 0.05;
  b.angularDamping = 0.2;
  b.sleepSpeedLimit = 0.12;
  b.sleepTimeLimit = 0.6;
  return b;
}
const rnd = (a) => (Math.random() - 0.5) * a;

/**
 * Glass (or any thin sheet) bursting into shards.
 * @param {{x:number,y:number,z:number}} c centre of the pane
 * @param {number} w width along the pane, h height
 * @param {number} yaw pane facing (normal = +z rotated by yaw)
 * @param {{count?:number, dir?:number[], power?:number, color?:number}} [o]
 */
function shatter(c, w, h, yaw, o = {}) {
  if (!PW) return;
  statics(c.x, c.y - h / 2, c.z);
  const n = o.count ?? Math.min(36, Math.round(10 + w * h * 3));
  const ca = Math.cos(yaw),
    sa = Math.sin(yaw),
    dir = o.dir || [sa, 0, ca],
    pw = o.power ?? 3;
  const mat = o.color
    ? new THREE.MeshBasicMaterial({ color: o.color, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
    : shardMat;
  for (let i = 0; i < n; i++) {
    const u = rnd(w * 0.95),
      v = rnd(h * 0.95);
    const pos = { x: c.x + ca * u, y: c.y + v, z: c.z - sa * u };
    const sx = 0.05 + Math.random() * 0.18,
      sy = 0.05 + Math.random() * 0.2,
      sz = 0.006;
    const m = new THREE.Mesh(UB, mat);
    m.scale.set(sx * 2, sy * 2, sz * 2);
    m.rotation.y = yaw;
    const s = pw * (0.4 + Math.random() * 0.8);
    const b = body(
      new THREE.Vector3(sx, sy, sz),
      0.05,
      'shard',
      pos,
      [dir[0] * s + rnd(1.5), dir[1] * s + Math.random() * 1.5, dir[2] * s + rnd(1.5)],
      [rnd(14), rnd(14), rnd(14)],
    );
    b.quaternion.setFromEuler(0, yaw, 0);
    m.position.set(pos.x, pos.y, pos.z);
    add(m, b, 18 + Math.random() * 8);
  }
  for (let i = 0; i < 18; i++)
    emit(
      c.x + rnd(w),
      c.y + rnd(h),
      c.z + rnd(0.2),
      rnd(1.5),
      Math.random(),
      rnd(1.5),
      0.012,
      0,
      0.6,
      0.9,
      1,
      [0.9, 0.97, 1],
      1,
      c.y - h / 2,
    );
}

/**
 * Break an entity's group apart: every unit shape in it becomes a physics chunk flying away from the hit.
 * Other meshes (signs, screens) are simply hidden. Max `cap` chunks, smallest ones are dropped.
 */
function explode(group, o = {}) {
  if (!PW) return;
  group.updateMatrixWorld(true);
  const boxes = [];
  group.traverse((m) => {
    if (m.isMesh) boxes.push(m);
  });
  const dir = o.dir || [0, 0, 0],
    pw = o.power ?? 3,
    cap = o.cap ?? 26,
    keep = o.keep || (() => false);
  const parts = boxes
    .filter((m) => !keep(m))
    .map((m) => {
      m.matrixWorld.decompose(_p, _q, _s);
      return { m, p: _p.clone(), q: _q.clone(), s: _s.clone(), vol: Math.abs(_s.x * _s.y * _s.z) };
    })
    .sort((a, b) => b.vol - a.vol);
  const c = new THREE.Vector3();
  new THREE.Box3().setFromObject(group).getCenter(c);
  statics(c.x, c.y, c.z);
  parts.forEach((pt, i) => {
    pt.m.visible = false;
    if (i >= cap || !UNIT.has(pt.m.geometry)) return;
    const mesh = new THREE.Mesh(pt.m.geometry, pt.m.material);
    mesh.scale.copy(pt.s);
    mesh.position.copy(pt.p);
    mesh.quaternion.copy(pt.q);
    const away = new THREE.Vector3().subVectors(pt.p, c).normalize();
    const s = pw * (0.5 + Math.random() * 0.7);
    const mass = Math.min(25, Math.max(0.05, pt.vol * 300));
    const b = body(
      new THREE.Vector3(pt.s.x / 2, pt.s.y / 2, pt.s.z / 2),
      mass,
      o.kind || 'chair',
      pt.p,
      [
        dir[0] * s + away.x * s * 0.6 + rnd(1),
        dir[1] * s + Math.abs(away.y) * s * 0.4 + 1 + Math.random() * 1.5,
        dir[2] * s + away.z * s * 0.6 + rnd(1),
      ],
      [rnd(8), rnd(8), rnd(8)],
    );
    b.quaternion.set(pt.q.x, pt.q.y, pt.q.z, pt.q.w);
    add(mesh, b, 25 + Math.random() * 10);
  });
}

/** Small solid chunks (wood, plastic, metal bits) bursting from a point. */
function chunks(x, y, z, n = 8, color = 0x9aa0a6, o = {}) {
  if (!PW) return;
  statics(x, y, z);
  const pw = o.power ?? 3,
    dir = o.dir || [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const sx = 0.03 + Math.random() * (o.size ?? 0.08),
      sy = 0.02 + Math.random() * (o.size ?? 0.06),
      sz = 0.03 + Math.random() * (o.size ?? 0.08);
    const m = new THREE.Mesh(UB, solid(Array.isArray(color) ? color[i % color.length] : color));
    m.scale.set(sx * 2, sy * 2, sz * 2);
    m.position.set(x, y, z);
    const s = pw * (0.4 + Math.random());
    add(
      m,
      body(
        new THREE.Vector3(sx, sy, sz),
        0.08,
        o.kind || 'chair',
        { x, y, z },
        [dir[0] * s + rnd(2.5), 1 + Math.random() * 2.5 + dir[1] * s, dir[2] * s + rnd(2.5)],
        [rnd(12), rnd(12), rnd(12)],
      ),
      20,
    );
  }
}

/** Orange electric sparks. */
function sparks(x, y, z, n = 14) {
  for (let i = 0; i < n; i++)
    emit(
      x,
      y,
      z,
      rnd(3),
      0.5 + Math.random() * 2,
      rnd(3),
      0.012,
      0,
      0.3 + Math.random() * 0.4,
      1,
      1,
      [1, 0.6, 0.15],
      1,
    );
}

/** Grey smoke puffs (broken machine). */
function smoke(x, y, z, n = 6) {
  for (let i = 0; i < n; i++)
    emit(
      x + rnd(0.2),
      y,
      z + rnd(0.2),
      rnd(0.1),
      0.25 + Math.random() * 0.2,
      rnd(0.1),
      0.08,
      0.35,
      2.5,
      0.45,
      0.45,
    );
}

/**
 * A liquid spill: droplets + a puddle on the floor at height `floorY`. Slippery puddles make the
 * player slip like the mopped lobby floor.
 */
function spill(x, floorY, z, o = {}) {
  const color = o.color ?? 0x9bd3f5,
    r = o.radius ?? 0.6;
  const c = new THREE.Color(color);
  for (let i = 0; i < 24; i++) {
    const a = Math.random() * 6.28,
      sp = 0.4 + Math.random() * 1.4;
    emit(
      x,
      floorY + (o.height ?? 0.8),
      z,
      Math.cos(a) * sp,
      0.5 + Math.random(),
      Math.sin(a) * sp,
      0.014,
      0,
      1.5,
      0.9,
      1,
      [c.r, c.g, c.b],
      1,
      floorY + 0.01,
    );
  }
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(r, 20),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o.opacity ?? 0.45, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.scale.set(1, 0.7, 1);
  m.position.set(x, floorY + 0.045, z);
  scene.add(m);
  if (o.slippery !== false) {
    WET.push({ m, t: 0, x, z, y: floorY, r: r * 0.85 }); // slip check: same floor, inside the puddle
    if (WET.length > 40) scene.remove(WET.shift().m);
  } else LIVE.push({ mesh: m, body: null, t: 0, life: 60 });
}

/** A sheet of paper fluttering out (printer, files, boss's desk). */
function paper(x, y, z, vel = [0, 1, 0]) {
  if (!PW) return;
  const m = new THREE.Mesh(UB, solid(0xfafafa));
  m.scale.set(0.21, 0.003, 0.297);
  const b = body(new THREE.Vector3(0.105, 0.0015, 0.148), 0.005, 'paper', { x, y, z }, vel, [
    rnd(6),
    rnd(6),
    rnd(6),
  ]);
  b.linearDamping = 0.75;
  b.angularDamping = 0.6;
  statics(x, y, z);
  m.position.set(x, y, z);
  add(m, b, 40);
}

function updDebris(dt) {
  for (let i = LIVE.length - 1; i >= 0; i--) {
    const d = LIVE[i];
    d.t += dt;
    if (d.body) {
      d.mesh.position.copy(d.body.position);
      d.mesh.quaternion.copy(d.body.quaternion);
    }
    if (d.t > d.life) {
      kill(d);
      LIVE.splice(i, 1);
    }
  }
}

export const debris = { shatter, explode, chunks, sparks, smoke, spill, paper, count: () => LIVE.length };
export { updDebris };
