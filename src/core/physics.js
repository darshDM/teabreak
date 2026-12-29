// cannon-es world: static colliders streamed in near activity, props that fly when hit.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { impactEntity } from './damage.js';
import { PROPLIST, PST, cols, forColsNear } from './builders.js';
import { scene } from './engine.js';
import { BLOB, CYL, ROUND, SOFT, UB, gb, matc } from './mesh.js';
import { endRag, follow } from './ragdoll.js';
import { state } from './state.js';
import { glassM } from '../player/hands.js';
import { P } from '../player/player.js';
import { updThrown } from '../player/throwing.js';
import { H } from '../world/palette.js';
import { atlasTex } from '../world/screens.js';

// ---------- physics: flying props + ragdolls (cannon.js) ----------
const ZM = new THREE.Matrix4().makeScale(0, 0, 0);
let PW = null;
const DYN = [],
  RAGS = [],
  ADDED = new Set(),
  PADDED = new Set(),
  FLOORS = new Set();
let lastThud = 0;
const PMAT = {};
function pmat(kind) {
  if (!PW) return null;
  if (PMAT[kind]) return PMAT[kind];
  const m = new CANNON.Material(kind);
  const t = {
    glass: [0.35, 0.28],
    cig: [0.7, 0.08],
    body: [0.8, 0.02],
    chair: [0.45, 0.12],
    plant: [0.6, 0.06],
    monitor: [0.4, 0.1],
    paper: [0.9, 0.02],
    bin: [0.5, 0.15],
    keyboard: [0.5, 0.08],
    tiffin: [0.35, 0.3],
    bottle: [0.35, 0.35],
    shard: [0.4, 0.15],
  }[kind] || [0.5, 0.12];
  PW.addContactMaterial(
    new CANNON.ContactMaterial(m, PW.defaultMaterial, {
      friction: t[0],
      restitution: t[1],
    }),
  );
  return (PMAT[kind] = m);
}
function physInit() {
  PW = new CANNON.World();
  PW.gravity.set(0, -9.81, 0);
  PW.broadphase = new CANNON.SAPBroadphase(PW);
  PW.allowSleep = true;
  PW.solver.iterations = 10;
  PW.defaultContactMaterial.friction = 0.5;
  PW.defaultContactMaterial.restitution = 0.1;
  PW.defaultMaterial = PW.defaultMaterial || new CANNON.Material('default');
  const g = new CANNON.Body({
    mass: 0,
    material: PW.defaultMaterial,
  });
  g.addShape(new CANNON.Plane());
  g.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
  PW.addBody(g);
  // you: a kinematic body that shoves loose props, debris and ragdolls out of the way
  ME = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC, material: pmat('body') });
  for (const y of [0.32, 0.8, 1.35]) ME.addShape(new CANNON.Sphere(0.29), new CANNON.Vec3(0, y, 0));
  ME.collisionFilterGroup = YOU;
  PW.addBody(ME);
}
const YOU = 8; // collision group of the player's body (things you throw ignore it)
let ME = null;
let BYCI = null;
/** Run into a loose static prop (its collider index): it comes alive and slides away. */
function shove(ci, dx, dz, speed) {
  if (!PW) return false;
  if (!BYCI) BYCI = new Map(PROPLIST.flatMap((r) => (r.hp ? [] : r.cis.map((ci) => [ci, r]))));
  const r = BYCI.get(ci);
  if (!r || r.dead || r.sitter) return false;
  const d = makeDyn(r);
  if (!d) return false;
  d.body.wakeUp();
  d.body.velocity.set(dx * speed * 0.9, 0.5, dz * speed * 0.9);
  d.body.angularVelocity.set(dz * speed * 0.35, (Math.random() - 0.5) * 2, -dx * speed * 0.35);
  return true;
}
function sbox(c) {
  const b = new CANNON.Body({
    mass: 0,
    material: PW.defaultMaterial,
  });
  b.addShape(
    new CANNON.Box(
      new CANNON.Vec3(
        Math.max(0.01, (c[1] - c[0]) / 2),
        Math.max(0.01, (c[3] - c[2]) / 2),
        Math.max(0.01, (c[5] - c[4]) / 2),
      ),
    ),
  );
  b.position.set((c[0] + c[1]) / 2, (c[2] + c[3]) / 2, (c[4] + c[5]) / 2);
  PW.addBody(b);
  return b;
}
// cannon bodies created for entries of cols (so an entity can remove its collider when it breaks)
const SBODY = new Map();
/** Remove collider ci from player/walker collision and from the physics world. */
function disableCollider(ci) {
  const c = cols[ci];
  if (!c) return;
  c[2] = -99;
  c[3] = -98;
  const b = SBODY.get(ci);
  if (b && PW) PW.removeBody(b);
  SBODY.delete(ci);
  ADDED.delete(ci);
}
function statics(x, y, z) {
  if (!PW) return;
  const lv = Math.round(y / H);
  if (lv > 0 && !FLOORS.has(lv)) {
    FLOORS.add(lv);
    sbox([-15, 11, lv * H - 0.25, lv * H, -10, 10]);
    sbox([11, 15, lv * H - 0.25, lv * H, -10, -6]);
    sbox([11, 15, lv * H - 0.25, lv * H, 9.6, 10]);
  }
  const near = (c) => {
    if (c[3] < y - 2 || c[2] > y + 3) return false;
    const dx = Math.max(c[0] - x, 0, x - c[1]),
      dz = Math.max(c[4] - z, 0, z - c[5]);
    return dx * dx + dz * dz < 30;
  };
  forColsNear(x - 5.5, x + 5.5, z - 5.5, z + 5.5, (c, i) => {
    if (c.dyn || ADDED.has(i) || c[2] < -50) return;
    if (near(c)) {
      ADDED.add(i);
      const b = sbox(c);
      SBODY.set(i, b);
      if (c.owner) b.entity = c.owner;
    }
  });
  PST.forEach((c, i) => {
    if (!PADDED.has(i) && near(c)) {
      PADDED.add(i);
      sbox(c);
    }
  });
}
function impactSound(e) {
  const v = Math.abs(e.contact.getImpactVelocityAlongNormal());
  if (e.body && e.body.entity && v > 2.5) impactEntity(e.body.entity, v, e.target || null);
  const now = performance.now();
  if (v < 1.6 || now - lastThud < 70 || !state.AC2) return;
  lastThud = now;
  try {
    const n = state.AC2.sampleRate * 0.12,
      bf = state.AC2.createBuffer(1, n, state.AC2.sampleRate),
      d = bf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
    const s2 = state.AC2.createBufferSource(),
      f = state.AC2.createBiquadFilter(),
      g = state.AC2.createGain();
    s2.buffer = bf;
    f.type = 'lowpass';
    f.frequency.value = 300 + v * 120;
    g.gain.value = Math.min(0.35, v * 0.05);
    s2.connect(f);
    f.connect(g);
    g.connect(state.AC2.destination);
    s2.start();
  } catch (_) {}
}
/** Props that have meshes of their own (dented, flying or lying about) instead of static boxes. */
const MESHED = new Set();
/** The box fists and bullets go for, wherever the thing is now: [low corner, high corner]. */
function hitBox(r) {
  const a = r.dyn && r.dyn.body.aabb;
  return a ? [a.lowerBound.toArray(), a.upperBound.toArray()] : [r.lo, r.hi];
}
const SHAPE = { box: UB, round: ROUND, soft: SOFT, blob: BLOB, cyl: CYL };
/** One mesh from a model part (see core/clump.js for the format). Drawn through core/autobatch.js. */
function part(g, [shape, x, y, z, w, h, d, c, kind, rot]) {
  const m = gb(g, x, y, z, w || 0.002, h || 0.002, d || 0.002, c);
  if (shape !== 'box') m.geometry = SHAPE[shape];
  m.material = matc(c, false, kind, shape !== 'box');
  if (rot) m.rotation.set(rot[0], rot[1], rot[2], 'YXZ');
  return m;
}
/** Stop drawing one static box. */
function hide(e) {
  e.gone = true;
  if (!e.im) return;
  e.im.setMatrixAt(e.ij, ZM);
  e.im.instanceMatrix.needsUpdate = true;
}
/** Swap the static copy of a prop for meshes of its own (once). The group's origin is the prop's centre. */
function meshOf(r) {
  if (r.mesh) return r.mesh;
  MESHED.add(r);
  const g = (r.mesh = new THREE.Group());
  scene.add(g);
  g.position.set(r.x, r.y, r.z);
  for (const [k, e] of r.parts) {
    const m = part(g, [
      e.shape || 'box',
      e[0] - r.x,
      e[1] - r.y,
      e[2] - r.z,
      e[3],
      e[4],
      e[5],
      e[6],
      e.kind,
      e.rot,
    ]);
    if (k === 'b') m.material = matc(e[6], true);
    if (k === 'g') m.material = glassM;
    hide(e);
  }
  for (const s of r.signs || []) {
    s.position.sub(g.position);
    s.visible = true;
    g.add(s);
  }
  if (state.SCRG && r.s1 > r.s0) {
    const pa = state.SCRG.attributes.position;
    for (let i = r.s0; i < r.s1; i++)
      for (let v = 0; v < 4; v++) {
        const j = i * 4 + v;
        pa.setXYZ(j, pa.getX(j) - r.x, pa.getY(j) - r.y, pa.getZ(j) - r.z);
      }
    const sub = new THREE.BufferGeometry();
    const pos = [],
      uv = [],
      idx = [];
    const ua = state.SCRG.attributes.uv;
    for (let i = r.s0; i < r.s1; i++) {
      for (let v = 0; v < 4; v++) {
        const j = i * 4 + v;
        pos.push(pa.getX(j), pa.getY(j), pa.getZ(j));
        uv.push(ua.getX(j), ua.getY(j));
        pa.setXYZ(j, 0, -999, 0);
      }
      const o = (i - r.s0) * 4;
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    sub.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    sub.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    sub.setIndex(idx);
    pa.needsUpdate = true;
    g.add(
      new THREE.Mesh(
        sub,
        new THREE.MeshBasicMaterial({
          map: atlasTex,
          side: THREE.DoubleSide,
        }),
      ),
    );
  }
  return g;
}
// fist momentum transfer: v = (1+e)·m_fist·v_fist/(m_fist+m_obj); impulse applied where the punch lands
const STRIKE = {
  punch: [1.6, 8.5],
  slap: [0.9, 7],
  shot: [0.5, 24],
  shove: [6, 3],
};
function strikeImpulse(kind, m) {
  const [mf, vf] = STRIKE[kind] || STRIKE.punch;
  return m * ((1.4 * mf * vf) / (mf + m));
}
/** Give a prop a body of its own: from now on it moves. */
function makeDyn(r) {
  if (r.dyn) return r.dyn;
  if (!PW || r.dead) return null;
  for (const ci of r.cis) disableCollider(ci);
  const mesh = meshOf(r);
  const body = new CANNON.Body({ mass: r.mass, material: pmat(r.kind) });
  body.addShape(
    new CANNON.Box(new CANNON.Vec3(...[0, 1, 2].map((j) => Math.max(0.012, (r.mx[j] - r.mn[j]) / 2)))),
  );
  body.position.set(r.x, r.y + 0.002, r.z);
  body.linearDamping = 0.01;
  body.angularDamping = r.hpMax ? 0.25 : 0.05;
  body.sleepSpeedLimit = 0.15;
  body.sleepTimeLimit = 0.6;
  body.addEventListener('collide', impactSound);
  PW.addBody(body);
  statics(r.x, r.b, r.z);
  const d = { body, mesh, r };
  r.dyn = d;
  DYN.push(d);
  if (DYN.length > 40) {
    const old = DYN.shift();
    PW.removeBody(old.body);
    old.r.dyn = null;
    old.r.dead = 1;
  }
  return d;
}
/** Take a prop's body away (it broke up, or its block is unloaded). */
function dropDyn(r) {
  const i = r.dyn ? DYN.indexOf(r.dyn) : -1;
  if (i < 0) return;
  PW.removeBody(r.dyn.body);
  DYN.splice(i, 1);
  r.dyn = null;
}
function launchProp(r, dir, kind, scale = 1) {
  const d = makeDyn(r);
  if (!d) return;
  const b = d.body;
  b.wakeUp();
  const ey = new CANNON.Vec3(P.x, P.y + 1.6, P.z),
    c = b.position,
    dist = Math.hypot(c.x - ey.x, c.y - ey.y, c.z - ey.z);
  const hp = new CANNON.Vec3(ey.x + dir[0] * dist, ey.y + dir[1] * dist, ey.z + dir[2] * dist);
  const he = b.shapes[0].halfExtents,
    lim = Math.max(he.x, he.y, he.z);
  hp.x = c.x + Math.max(-lim, Math.min(lim, hp.x - c.x));
  hp.y = c.y + Math.max(-lim, Math.min(lim, hp.y - c.y));
  hp.z = c.z + Math.max(-lim, Math.min(lim, hp.z - c.z));
  // big things are cartoon-light: a punch still sends a car rocking across the road
  const J =
    b.mass > 30 ? b.mass * (kind === 'shot' ? 1.3 : 1.9) * scale : strikeImpulse(kind, b.mass) * scale;
  b.applyImpulse(new CANNON.Vec3(dir[0] * J, dir[1] * J + J * (b.mass > 30 ? 0.7 : 0.08), dir[2] * J), hp);
}

let PGRID = null;
/** Props came or went (world/stream.js): look-ups are built again when next needed. */
function propsChanged() {
  PGRID = BYCI = null;
}
function propGrid() {
  PGRID = new Map();
  PROPLIST.forEach((r) => {
    const k = Math.round(r.b / H) + '|' + Math.floor(r.x / 2) + '|' + Math.floor(r.z / 2);
    (PGRID.get(k) || PGRID.set(k, []).get(k)).push(r);
  });
}
function wakeNear(q, rad) {
  if (!PGRID) propGrid();
  const lv = Math.round((q.y - 0.3) / H),
    gx = Math.floor(q.x / 2),
    gz = Math.floor(q.z / 2);
  for (let a = -1; a <= 1; a++)
    for (let b2 = -1; b2 <= 1; b2++) {
      const L2 = PGRID.get(lv + '|' + (gx + a) + '|' + (gz + b2));
      if (!L2) continue;
      for (const r of L2) {
        if (r.dyn || r.dead || r.hp) continue; // heavy things stand their ground
        if (
          q.x > r.mn[0] - rad &&
          q.x < r.mx[0] + rad &&
          q.y > r.mn[1] - rad &&
          q.y < r.mx[1] + rad &&
          q.z > r.mn[2] - rad &&
          q.z < r.mx[2] + rad
        )
          makeDyn(r);
      }
    }
}
let physT = 0;
function stepPhys(dt) {
  if (!PW) return;
  if (ME) {
    ME.position.set(P.x, P.y, P.z);
    ME.velocity.set(P.vx, 0, P.vz);
    ME.collisionResponse = !P.sit;
  }
  PW.step(1 / 60, dt, 4);
  for (const d of DYN.slice()) {
    const b = d.body;
    if (b.sleepState !== 2 && b.velocity.lengthSquared() > 0.6) {
      const he = b.shapes[0].halfExtents;
      wakeNear(b.position, Math.max(he.x, he.y, he.z) + 0.05);
    }
  }
  for (const rg of RAGS)
    for (const n in rg.bodies) {
      const b = rg.bodies[n];
      if (b.velocity.lengthSquared() > 1) wakeNear(b.position, 0.22);
    }
  updThrown(dt);
  physT += dt;
  const refresh = physT > 0.5;
  if (refresh) physT = 0;
  for (const d of DYN) {
    d.mesh.position.copy(d.body.position);
    d.mesh.quaternion.copy(d.body.quaternion);
    if (refresh && d.body.sleepState !== 2) statics(d.body.position.x, d.body.position.y, d.body.position.z);
  }
  for (const rg of RAGS.slice()) {
    rg.t += dt;
    follow(rg);
    const pv = rg.bodies.pelvis;
    if (refresh) statics(pv.position.x, pv.position.y, pv.position.z);
    if (rg.a.npc) {
      const hp = rg.bodies.head.position;
      rg.a.npc.tag.position.set(hp.x, hp.y + 0.45, hp.z);
    }
    if ((rg.t > (rg.a.boss ? 4 : 5) && pv.velocity.length() < 0.35) || rg.t > 9) endRag(rg);
  }
}

// ---------- throwing: glass shatters + chai splash, cigarette keeps smouldering ----------

export {
  DYN,
  MESHED,
  PW,
  RAGS,
  YOU,
  disableCollider,
  dropDyn,
  hide,
  hitBox,
  impactSound,
  launchProp,
  makeDyn,
  meshOf,
  part,
  physInit,
  pmat,
  propsChanged,
  shove,
  statics,
  stepPhys,
};
