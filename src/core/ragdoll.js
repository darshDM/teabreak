// 11-box ragdoll with cone-twist joints, built in the actor's current pose.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { hitsS } from './collision.js';
import { scene } from './engine.js';
import { gb } from './mesh.js';
import { PW, RAGS, impactSound, pmat, statics } from './physics.js';

// ragdoll: 11 boxes + cone-twist joints, built in the actor's current pose
const RD = [
  ['pelvis', [0.2, 0.09, 0.12], [0, 0.93, 0], [0, 0.62, -0.02], 0],
  ['chest', [0.22, 0.2, 0.12], [0, 1.23, 0], [0, 0.92, -0.05], 0],
  ['head', [0.15, 0.15, 0.15], [0, 1.6, 0], [0, 1.3, -0.05], 0],
  ['uL', [0.08, 0.2, 0.1], [-0.1, 0.62, 0], [-0.1, 0.58, 0.2], -1.5708],
  ['uR', [0.08, 0.2, 0.1], [0.1, 0.62, 0], [0.1, 0.58, 0.2], -1.5708],
  ['lL', [0.08, 0.21, 0.1], [-0.1, 0.21, 0], [-0.1, 0.27, 0.42], 0],
  ['lR', [0.08, 0.21, 0.1], [0.1, 0.21, 0], [0.1, 0.27, 0.42], 0],
  ['aL', [0.06, 0.15, 0.07], [-0.28, 1.25, 0], [-0.28, 0.95, -0.05], 0],
  ['aR', [0.06, 0.15, 0.07], [0.28, 1.25, 0], [0.28, 0.95, -0.05], 0],
  ['fL', [0.055, 0.15, 0.065], [-0.28, 0.95, 0], [-0.28, 0.8, 0.14], -1.5708],
  ['fR', [0.055, 0.15, 0.065], [0.28, 0.95, 0], [0.28, 0.8, 0.14], -1.5708],
];
const JT = [
  ['chest', 'head', [0, 0.2, 0], [0, -0.15, 0], 0.5, 0.4],
  ['pelvis', 'chest', [0, 0.09, 0], [0, -0.2, 0], 0.35, 0.3],
  ['pelvis', 'uL', [-0.1, -0.09, 0], [0, 0.2, 0], 1.7, 0.3],
  ['pelvis', 'uR', [0.1, -0.09, 0], [0, 0.2, 0], 1.7, 0.3],
  ['uL', 'lL', [0, -0.2, 0], [0, 0.21, 0], 1.7, 0.1],
  ['uR', 'lR', [0, -0.2, 0], [0, 0.21, 0], 1.7, 0.1],
  ['chest', 'aL', [-0.24, 0.16, 0], [0, 0.15, 0], 2.2, 0.6],
  ['chest', 'aR', [0.24, 0.16, 0], [0, 0.15, 0], 2.2, 0.6],
  ['aL', 'fL', [0, -0.15, 0], [0, 0.15, 0], 1.8, 0.2],
  ['aR', 'fR', [0, -0.15, 0], [0, 0.15, 0], 1.8, 0.2],
];
function partMesh(n, c, o) {
  const g = new THREE.Group();
  scene.add(g);
  const W = o.wide || 1;
  if (n == 'pelvis') {
    gb(g, 0, 0, 0, 0.44 * W, 0.18, 0.24 * W, c.sh);
    gb(g, 0, -0.07, 0, 0.45 * W, 0.05, 0.25 * W, 0x2a2016);
  } else if (n == 'chest') {
    gb(g, 0, 0, 0, 0.44 * W, 0.42, 0.24 * W, c.sh);
    if (!o.noBadge) {
      gb(g, 0, 0.06, 0.121 * W, 0.035, 0.3, 0.012, 0x1d4ed8);
      gb(g, 0, -0.13, 0.125 * W, 0.1, 0.13, 0.012, 0xffffff);
    }
    if (o.tie) gb(g, 0, 0.02, 0.152, 0.08, 0.38, 0.012, 0xb91c1c);
  } else if (n == 'head') {
    gb(g, 0, 0, 0, 0.3, 0.3, 0.3, c.sk);
    if (!o.bald) gb(g, 0, 0.17, 0, 0.32, 0.06, 0.32, c.hr);
    else {
      gb(g, -0.15, 0.05, 0, 0.02, 0.12, 0.3, c.hr);
      gb(g, 0.15, 0.05, 0, 0.02, 0.12, 0.3, c.hr);
    }
    gb(g, 0, 0.05, -0.15, 0.32, 0.24, 0.04, c.hr);
    gb(g, -0.07, 0.02, 0.152, 0.05, 0.04, 0.01, 0x1b1b1b);
    gb(g, 0.07, 0.02, 0.152, 0.05, 0.04, 0.01, 0x1b1b1b);
    if (o.boss) {
      gb(g, 0, -0.07, 0.152, 0.17, 0.035, 0.012, 0x1b1b1b);
      gb(g, 0, 0.03, 0.155, 0.26, 0.05, 0.012, 0x111111);
    }
  } else if (n[0] == 'u') gb(g, 0, 0, 0, 0.16, 0.4, 0.2, c.pa);
  else if (n[0] == 'l') {
    gb(g, 0, 0.02, 0, 0.16, 0.38, 0.2, c.pa);
    gb(g, 0, -0.19, 0.04, 0.17, 0.08, 0.28, 0x1f1f1f);
  } else if (n[0] == 'a') gb(g, 0, 0, 0, 0.12, 0.3, 0.14, c.sh);
  else {
    gb(g, 0, 0.04, 0, 0.11, 0.24, 0.13, c.sh);
    gb(g, 0, -0.1, 0, 0.11, 0.12, 0.13, c.sk);
  }
  return g;
}
function ragdoll(a, dx, dz, J, seat) {
  if (!PW) return false;
  const c = a.colors || {
      sh: 0x3b82f6,
      sk: 0xb57a4a,
      hr: 0x161616,
      pa: 0x2f3542,
    },
    o = a.look || {};
  const qy = new CANNON.Quaternion();
  qy.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), a.yaw);
  const bodies = {},
    meshes = {};
  const cy = Math.cos(a.yaw),
    sy = Math.sin(a.yaw);
  const pushBack = Math.min(3.2, J / 22),
    up = seat ? 0.6 : 0.25;
  for (const [n, he, ps, pseat, rx] of RD) {
    const lp = seat ? pseat : ps,
      rot = seat ? rx : 0;
    const b = new CANNON.Body({
      mass: {
        pelvis: 12,
        chest: 18,
        head: 5,
        uL: 8,
        uR: 8,
        lL: 5,
        lR: 5,
        aL: 3,
        aR: 3,
        fL: 2,
        fR: 2,
      }[n],
      material: pmat('body'),
    });
    b.sleepSpeedLimit = 0.2;
    b.sleepTimeLimit = 0.8;
    b.addShape(
      new CANNON.Box(
        new CANNON.Vec3(he[0] * (o.wide && (n == 'chest' || n == 'pelvis') ? o.wide : 1), he[1], he[2]),
      ),
    );
    b.position.set(a.x + lp[0] * cy + lp[2] * sy, a.b + lp[1] + 0.02, a.z - lp[0] * sy + lp[2] * cy);
    const qx = new CANNON.Quaternion();
    qx.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), rot);
    b.quaternion = qy.mult(qx);
    const f =
      {
        head: 1.25,
        chest: 1,
        pelvis: 0.35,
      }[n] ?? (n[0] == 'a' || n[0] == 'f' ? 0.6 : 0.05);
    b.velocity.set(dx * pushBack * f, up * (f > 0.3 ? 1 : 0.2), dz * pushBack * f);
    b.angularDamping = 0.5;
    b.linearDamping = 0.02;
    b.addEventListener('collide', impactSound);
    PW.addBody(b);
    bodies[n] = b;
    meshes[n] = partMesh(n, c, o);
  }
  const cons = [];
  for (const [A, Bn, pa, pb, ang, tw] of JT) {
    const k = new CANNON.ConeTwistConstraint(bodies[A], bodies[Bn], {
      pivotA: new CANNON.Vec3(...pa),
      pivotB: new CANNON.Vec3(...pb),
      axisA: new CANNON.Vec3(0, 1, 0),
      axisB: new CANNON.Vec3(0, 1, 0),
      angle: ang,
      twistAngle: tw,
    });
    k.collideConnected = false;
    PW.addConstraint(k);
    cons.push(k);
  }
  statics(a.x, a.b, a.z);
  a.root.visible = false;
  a.st = 'rag';
  a.t = 0;
  const rg = {
    a,
    bodies,
    meshes,
    cons,
    t: 0,
  };
  a.rag = rg;
  RAGS.push(rg);
  return true;
}
function endRag(rg) {
  const a = rg.a,
    pv = rg.bodies.pelvis.position,
    ch = rg.bodies.chest;
  const up = ch.quaternion.vmult(new CANNON.Vec3(0, 1, 0)),
    fw = ch.quaternion.vmult(new CANNON.Vec3(0, 0, 1));
  let hx = up.x,
    hz = up.z;
  const hl = Math.hypot(hx, hz) || 1;
  hx /= hl;
  hz /= hl;
  const back = fw.y > 0;
  a.yaw = back ? Math.atan2(-hx, -hz) : Math.atan2(hx, hz);
  a.upSign = back ? -1 : 1;
  a.x = pv.x - hx * 0.9;
  a.z = pv.z - hz * 0.9;
  if (hitsS(a.x, a.z, a.b)) {
    a.x = pv.x;
    a.z = pv.z;
  }
  for (const n in rg.bodies) {
    PW.removeBody(rg.bodies[n]);
    scene.remove(rg.meshes[n]);
  }
  for (const k of rg.cons) PW.removeConstraint(k);
  RAGS.splice(RAGS.indexOf(rg), 1);
  a.rag = null;
  a.root.visible = true;
  a.st = 'up';
  a.t = 0;
  a.body.rotation.x = 1.5 * a.upSign;
  a.vx = a.vz = 0;
}

export { endRag, ragdoll };
