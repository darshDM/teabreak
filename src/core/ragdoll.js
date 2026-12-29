// Ragdoll: 11 boxes with cone-twist joints that take over from the pose the person is in, and drive
// the same bones, so the body stays one smooth piece while it tumbles.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { getUp } from './actors.js';
import { hitsS } from './collision.js';
import { PW, RAGS, impactSound, pmat, statics } from './physics.js';
import { BONES } from '../world/figure.js';

const J = Object.fromEntries(BONES.map((b) => [b[0], b.slice(2)]));
// body: [bone it drives, half size, centre in the bind pose, mass]
const RD = {
  pelvis: ['hips', [0.15, 0.09, 0.1], [0, 0.92, 0], 12],
  chest: ['spine', [0.17, 0.19, 0.11], [0, 1.27, 0], 18],
  head: ['head', [0.085, 0.13, 0.1], [0, 1.62, 0], 5],
};
for (const s of ['l', 'r']) {
  const x = J['arm' + s][0],
    lx = J['leg' + s][0];
  RD['arm' + s] = ['arm' + s, [0.045, 0.14, 0.05], [x, 1.265, 0], 3];
  RD['fore' + s] = ['elbow' + s, [0.038, 0.17, 0.045], [x, 0.955, 0], 2];
  RD['thigh' + s] = ['leg' + s, [0.075, 0.2, 0.085], [lx, 0.69, 0], 8];
  RD['shin' + s] = ['knee' + s, [0.055, 0.23, 0.07], [lx, 0.25, 0.01], 5];
}
// joint: [parent body, child body, bone whose origin is the joint, swing, twist]
const JT = [
  ['chest', 'head', 'head', 0.5, 0.4],
  ['pelvis', 'chest', 'spine', 0.45, 0.3],
];
for (const s of ['l', 'r'])
  JT.push(
    ['pelvis', 'thigh' + s, 'leg' + s, 1.5, 0.3],
    ['thigh' + s, 'shin' + s, 'knee' + s, 1.7, 0.1],
    ['chest', 'arm' + s, 'arm' + s, 2.2, 0.6],
    ['arm' + s, 'fore' + s, 'elbow' + s, 1.8, 0.2],
  );
const KICK = { head: 1.25, chest: 1, pelvis: 0.35 }; // how much of the blow each part takes
const p = new THREE.Vector3(),
  q = new THREE.Quaternion(),
  up = new THREE.Vector3(),
  inv = new THREE.Quaternion(),
  o = new THREE.Vector3();

/** Hand the person over to physics, flying along (dx, dz) with force F. */
function ragdoll(a, dx, dz, F, seat) {
  if (!PW || !a.on) return false;
  const W = a.look.wide || 1,
    k = a.size,
    bodies = {},
    push = Math.min(3.2, F / 22),
    rise = seat ? 0.6 : 0.25;
  a.root.updateMatrixWorld(true);
  for (const n in RD) {
    const [bone, he, c, mass] = RD[n],
      B = a.bones[BONES.findIndex((b) => b[0] === bone)],
      b = new CANNON.Body({ mass, material: pmat('body') });
    b.sleepSpeedLimit = 0.2;
    b.sleepTimeLimit = 0.8;
    const w = n === 'chest' || n === 'pelvis' ? W : 1;
    b.addShape(new CANNON.Box(new CANNON.Vec3(he[0] * w * k, he[1] * k, he[2] * k)));
    B.localToWorld(p.set(c[0] - J[bone][0], c[1] - J[bone][1], c[2] - J[bone][2]));
    B.getWorldQuaternion(q);
    b.position.set(p.x, p.y + 0.02, p.z);
    b.quaternion.set(q.x, q.y, q.z, q.w);
    const f = KICK[n] ?? (/^(arm|fore)/.test(n) ? 0.6 : 0.05);
    b.velocity.set(dx * push * f, rise * (f > 0.3 ? 1 : 0.2), dz * push * f);
    b.angularDamping = 0.5;
    b.linearDamping = 0.02;
    b.addEventListener('collide', impactSound);
    PW.addBody(b);
    bodies[n] = b;
  }
  const at = (n, bone) => new CANNON.Vec3(...[0, 1, 2].map((i) => (J[bone][i] - RD[n][2][i]) * k));
  const cons = JT.map(([A, Bn, bone, angle, twistAngle]) => {
    const c = new CANNON.ConeTwistConstraint(bodies[A], bodies[Bn], {
      pivotA: at(A, bone),
      pivotB: at(Bn, bone),
      axisA: new CANNON.Vec3(0, 1, 0),
      axisB: new CANNON.Vec3(0, 1, 0),
      angle,
      twistAngle,
    });
    c.collideConnected = false;
    PW.addConstraint(c);
    return c;
  });
  statics(a.x, a.b, a.z);
  a.st = 'rag';
  a.t = 0;
  a.seat = a.pose = null;
  if (a.stars) a.stars.visible = false;
  if (a.item) a.item.visible = false;
  a.rag = { a, bodies, cons, t: 0 };
  RAGS.push(a.rag);
  return true;
}
/** Copy the physics bodies onto the bones. */
function follow(rg) {
  const a = rg.a,
    P = rg.bodies.pelvis;
  a.x = a.px = P.position.x;
  a.z = a.pz = P.position.z;
  apply(rg);
}
function apply({ a, bodies }) {
  a.root.position.set(a.x, a.b, a.z);
  a.root.rotation.y = a.face;
  a.body.rotation.x = 0;
  const world = {},
    base = a.root.quaternion.clone();
  for (const n in RD) {
    const [bone, , c] = RD[n],
      b = bodies[n];
    world[bone] = new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
    const B = a.bones[BONES.findIndex((r) => r[0] === bone)],
      par = BONES.find((r) => r[0] === bone)[1];
    if (n === 'pelvis') {
      o.set(J.hips[0] - c[0], J.hips[1] - c[1], J.hips[2] - c[2])
        .multiplyScalar(a.size)
        .applyQuaternion(world.hips);
      p.set(b.position.x, b.position.y, b.position.z).add(o).sub(a.root.position);
      B.position.copy(p.applyQuaternion(inv.copy(base).invert()).divideScalar(a.size));
    }
    B.quaternion.copy(world[bone]).premultiply(inv.copy(par ? world[par] : base).invert());
  }
}
function endRag(rg) {
  const a = rg.a,
    P = rg.bodies.pelvis.position,
    c = rg.bodies.chest.quaternion;
  q.set(c.x, c.y, c.z, c.w);
  up.set(0, 1, 0).applyQuaternion(q);
  const back = p.set(0, 0, 1).applyQuaternion(q).y > 0, // lying on their back: sit up facing the feet
    l = Math.hypot(up.x, up.z) || 1,
    hx = up.x / l,
    hz = up.z / l;
  a.yaw = a.face = back ? Math.atan2(-hx, -hz) : Math.atan2(hx, hz);
  a.x = P.x - hx * 0.25;
  a.z = P.z - hz * 0.25;
  if (hitsS(a.x, a.z, a.b)) {
    a.x = P.x;
    a.z = P.z;
  }
  a.px = a.x;
  a.pz = a.z;
  apply(rg);
  for (const n in rg.bodies) PW.removeBody(rg.bodies[n]);
  for (const k of rg.cons) PW.removeConstraint(k);
  RAGS.splice(RAGS.indexOf(rg), 1);
  a.rag = null;
  getUp(a);
}

export { endRag, follow, ragdoll };
