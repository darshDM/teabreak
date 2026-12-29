// People on the footpaths and traffic on the roads. Both live in a ring around the player: whoever gets
// left behind turns up again further ahead, on the nearest roads, so the streets are busy wherever you go.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { addActor } from '../core/actors.js';
import { horn } from '../core/audio.js';
import { clump } from '../core/clump.js';
import { scene } from '../core/engine.js';
import { Q } from '../core/gfx.js';
import { KINDS } from '../core/kinds.js';
import { R, pick } from '../core/math.js';
import { PW, dropDyn, makeDyn, part, pmat } from '../core/physics.js';
import { ragdoll } from '../core/ragdoll.js';
import { P } from '../player/player.js';
import { pop, toast } from '../ui/hud.js';
import { GRID, light, nearRoad } from './city.js';
import { clothes } from './people.js';
import { autoModel, carModel, scooterModel, wheelParts } from './vehicles.js';

/** Everyone who moves along a street: walkers (actors, kind 'walk') and vehicles (kind 'car'). */
const LIFE = [];
const PATH = 5.3, // footpath lane, metres from the road's centre line
  STOP = GRID.half + 3.4; // stop line, metres before the centre of a crossing
const other = (ax) => (ax === 'x' ? 'z' : 'x');
/** Heading of someone going along axis ax in direction dir (0 looks +z). */
const heading = (ax, dir) => (ax === 'x' ? (dir * Math.PI) / 2 : dir > 0 ? 0 : Math.PI);
/** Signed distance to the centre of the next crossing ahead (just behind counts until `past` metres). */
function toCrossing(a, past = 0) {
  const o = a.ax === 'x' ? GRID.x : GRID.z,
    step = a.ax === 'x' ? GRID.dx : GRID.dz,
    u = (a[a.ax] - o) * a.dir + past;
  return step - (((u % step) + step) % step) - past;
}

/** o: { x, z, dir, ax?, sp?, bag?, x0?, x1? }. With x0..x1 they pace up and down there; without, they roam. */
function walker(o) {
  const c = clothes(o),
    ax = o.ax || 'x';
  if (o.bag) c.bag = o.bag;
  const a = addActor({
    x: o.x,
    z: o.z,
    yaw: heading(ax, o.dir),
    colors: c,
    look: { noBadge: R() < 0.6, bag: o.bag, habit: R() < 0.4 ? 'phone' : null },
  });
  Object.assign(a, {
    kind: 'walk',
    ax,
    dir: o.dir,
    sp: (o.sp || 1.3) * (0.88 + R() * 0.24),
    x0: o.x0,
    x1: o.x1,
  });
  LIFE.push(a);
  return a;
}
/** Put a roaming walker on a footpath near the player, out of their sight or far enough not to be noticed. */
function rejoin(a) {
  const ax =
      R() < (Math.abs(nearRoad('x', P.z) - P.z) < Math.abs(nearRoad('z', P.x) - P.x) ? 0.75 : 0.3)
        ? 'x'
        : 'z',
    side = R() < 0.5 ? -1 : 1,
    way = R() < 0.5 ? -1 : 1,
    far = 38 + R() * 24;
  a.ax = ax;
  a[other(ax)] = nearRoad(ax, P[other(ax)]) + side * (PATH + (R() - 0.5) * 0.9);
  a[ax] = P[ax] + way * far;
  a.dir = R() < 0.7 ? -way : way; // mostly coming your way
  a.yaw = a.face = heading(ax, a.dir);
  a.v = a.sp;
  a.px = a.x;
  a.pz = a.z;
}

const BODY = { car: [4.1, 1.5, 1.76], auto: [2.6, 1.88, 1.34], bike: [1.5, 1.25, 0.6] }; // length, height, width
const OUCH = [
  'Arre meri gaadi!!',
  'Oye! Paagal hai kya?',
  'Insurance khatam hai bhai!',
  'Naya paint tha yaar!',
];
/** o: { t: 'auto' | 'car' | 'bike', dir, sp, ax?, c? }. Starts somewhere in the ring around the player. */
function vehicle(o) {
  const g = new THREE.Group(),
    body = new THREE.Group(); // leans when braking; the wheels stay on the road
  scene.add(g);
  g.add(body);
  const m = o.t == 'auto' ? autoModel() : o.t == 'car' ? carModel(o.c) : scooterModel(o.c);
  const shell = clump(body, m.parts);
  const wheels = m.wheels.map(([x, y, z, rad, w]) => {
    const h = new THREE.Group();
    h.position.set(x, y, z);
    clump(h, wheelParts(rad, w));
    g.add(h);
    return { h, rad };
  });
  const a = {
    g,
    body,
    wheels,
    kind: 'car',
    t: o.t,
    ax: o.ax || 'x',
    x: o.x || 0,
    z: o.z || 0,
    dir: o.dir,
    sp: o.sp,
  };
  Object.assign(a, {
    v: o.sp,
    len: m.len,
    honk: 0,
    stun: 0,
    dive: 0,
    sway: [0, 0],
    loose: null,
    parts: m.parts,
  });
  if (m.rider) {
    a.rider = addActor({
      x: 0,
      z: 0,
      colors: { ...clothes(), cap: o.helmet || 0xe23b3b },
      look: { noBadge: 1, helmet: o.t == 'bike', kurta: 0 },
    });
    a.saddle = m.rider;
    mount(a);
  }
  const kind = o.t == 'bike' ? 'scooter' : o.t,
    [, H] = BODY[o.t];
  a.r = { kind, ...KINDS[kind], b: 0, cis: [], parts: [], lo: [0, 0, 0], hi: [0, H, 0], vehicle: a };
  a.r.hpMax = a.r.hp;
  /** The shell as separate parts that can be dented and blown off (made at the first hit). */
  a.solid = () => {
    if (a.loose) return a.loose;
    a.loose = new THREE.Group();
    for (const p of m.parts) part(a.loose, p);
    for (const im of shell) im.visible = false;
    body.add(a.loose);
    return a.loose;
  };
  a.onHit = () => {
    a.stun = 2.6;
    if (R() < 0.7) pop(a.rider && a.rider.ride ? a.rider : { x: a.x, b: 0.2, z: a.z }, pick(OUCH));
    if (R() < 0.6) horn();
  };
  /** Off the road for good: the rider comes off and the vehicle gets a body of its own. */
  a.eject = (dir) => {
    const u = a.rider;
    if (u && u.ride && u.on) {
      scene.attach(u.root);
      u.mount = u.ride = null;
      u.x = u.px = a.x;
      u.z = u.pz = a.z;
      u.yaw = u.face = heading(a.ax, a.dir);
      u.root.rotation.set(0, u.face, 0);
      ragdoll(u, dir[0], dir[2], 46, true);
    }
    const { r } = a;
    [r.x, r.y, r.z] = [a.x, H / 2, a.z];
    r.mn = r.lo.slice();
    r.mx = r.hi.slice();
    r.mesh = new THREE.Group();
    scene.add(r.mesh);
    r.mesh.position.set(r.x, r.y, r.z);
    r.mesh.attach(g);
    body.position.y = 0;
    body.rotation.set(0, 0, 0);
    a.wreck = 0.001;
    bumper(a, false);
    return makeDyn(r);
  };
  a.repair = () => {
    const { r } = a;
    dropDyn(r);
    scene.add(g);
    if (r.mesh) scene.remove(r.mesh);
    if (a.loose) body.remove(a.loose);
    for (const im of shell) im.visible = true;
    a.loose = r.mesh = null;
    Object.assign(r, KINDS[kind], { hpMax: KINDS[kind].hp, dead: 0, half: 0, rock: null });
    a.wreck = a.stun = 0;
    if (a.rider) mount(a);
  };
  LIFE.push(a);
  place(a, (R() * 2 - 1) * 85);
  return a;
}
function mount(a) {
  const u = a.rider;
  if (u.root.parent) u.root.parent.remove(u.root);
  Object.assign(u, {
    on: false,
    st: 'ok',
    hp: u.hpMax,
    mount: a.body,
    ride: a.saddle,
    b: 0,
    t: 0,
    fade: null,
  });
  u.root.position.set(a.saddle.x, 0, 0);
  u.root.rotation.set(0, Math.PI / 2, 0);
  u.body.rotation.x = 0;
}
/** Put a vehicle on the nearest road along its axis, d metres from the player. */
function place(a, d) {
  const o = other(a.ax);
  // keep left: eastbound on the north side, southbound on the east side
  a[o] = nearRoad(a.ax, P[o]) + GRID.lane * (a.ax === 'x' ? -a.dir : a.dir);
  a[a.ax] = P[a.ax] + d;
  for (
    let n = 0;
    n < 6 && LIFE.some((b) => b !== a && b.kind === 'car' && Math.hypot(b.x - a.x, b.z - a.z) < 7);
    n++
  )
    a[a.ax] += Math.sign(d || 1) * 8;
  a.v = a.sp;
}
/** Close to the player a vehicle also pushes loose things and people lying about out of its way. */
function bumper(a, on) {
  if (!PW || !!a.kb === on) return;
  if (!on) {
    PW.removeBody(a.kb);
    a.kb = null;
    return;
  }
  const [L, H, W] = BODY[a.t];
  a.kb = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC, material: pmat('car') });
  a.kb.addShape(
    new CANNON.Box(new CANNON.Vec3(a.ax === 'x' ? L / 2 : W / 2, H / 2 - 0.12, a.ax === 'x' ? W / 2 : L / 2)),
  );
  PW.addBody(a.kb);
}

/** Gunshots and explosions: walkers near (x, z) bolt away from it for a few seconds. */
function scare(x, z, r = 22) {
  for (const a of LIFE) {
    if (a.kind != 'walk' || a.st !== 'ok' || Math.hypot(a.x - x, a.z - z) > r) continue;
    if (!(a.panic > 0) && R() < 0.5) pop(a, pick(PANIC));
    a.panic = 5 + R() * 3;
    a.dir = (a.ax === 'x' ? a.x >= x : a.z >= z) ? 1 : -1;
  }
}
const PANIC = ['Bhaagooo!', 'Arre baap re!', 'Police! Police!', 'Mummyyy!', 'Yeh kya ho raha hai?!'];
const HONK = ['Peep peep! Side do bhaiya!', 'Paaaam! Road pe kya kar rahe ho?', 'Honk! Dekh ke chalo!'];
const inView = (x, z) => (x - P.x) * -Math.sin(P.yaw) + (z - P.z) * -Math.cos(P.yaw) > 0;

function updWalker(a, dt) {
  const { ax } = a,
    o = other(ax),
    far = Math.hypot(a.x - P.x, a.z - P.z);
  if (a.x0 === undefined && far > (inView(a.x, a.z) ? 78 : 66) && a.st === 'ok') rejoin(a);
  if (a.st !== 'ok') {
    a.v = 0;
    return;
  }
  a.panic = Math.max(0, (a.panic || 0) - dt);
  const ahead = a[ax] + a.dir * 0.9,
    block = Math.abs(P[o] - a[o]) < 0.6 && Math.abs(P[ax] - ahead) < 0.6 && Math.abs(P.y) < 0.5;
  // wait at the kerb while the traffic they are about to cross has green
  const kerb = a.x0 === undefined ? toCrossing(a) - GRID.half : 99,
    wait = kerb > 0.1 && kerb < 0.7 && light(o) < 2;
  const want = block ? 0 : a.panic > 0 ? 4.6 : wait ? 0 : a.sp;
  a.v = (a.v || 0) + (want - (a.v || 0)) * Math.min(1, dt * 5);
  a[ax] += a.dir * a.v * dt;
  if (a.x > a.x1) a.dir = -1;
  if (a.x < a.x0) a.dir = 1;
  a.yaw = heading(ax, a.dir);
}
/** What the driver has to stop for: metres of free road ahead, and whether it is you. */
function gapAhead(a) {
  const { ax } = a,
    o = other(ax),
    nose = a[ax] + a.dir * (a.len / 2);
  let gap = 1e9,
    me = false;
  const d = (P[ax] - nose) * a.dir;
  if (Math.abs(P[o] - a[o]) < 1.4 && P.y < 0.6 && d > -a.len * 0.4) {
    gap = d;
    me = true;
  }
  for (const b of LIFE) {
    if (b === a) continue;
    const car = b.kind === 'car',
      len = !car ? 0.6 : b.ax === ax ? b.len : BODY[b.t][2];
    if (Math.abs(b[o] - a[o]) > (car ? (b.ax === ax ? 1 : 1 + b.len / 2) : 1.1)) continue;
    const q = (b[ax] - nose) * a.dir - len / 2;
    if (q > -a.len * (car && b.ax === ax ? 1 : 0.2) && q < gap) {
      gap = q;
      me = false;
    }
  }
  // red light: the stop line, unless already over it
  const line = toCrossing(a) - STOP - a.len / 2;
  if (line > -0.6 && line < 24 && light(a.ax) > 0 && line + 1.6 < gap) {
    gap = line + 1.6;
    me = false;
  }
  return { gap, me };
}
function updVehicle(a, dt, t) {
  const { ax, r } = a;
  if (a.wreck) {
    const b = r.dyn && r.dyn.body.position;
    if (b) [a.x, a.z] = [b.x, b.z];
    a.wreck += dt;
    const far = Math.hypot(a.x - P.x, a.z - P.z);
    if (a.wreck > 14 && (far > 60 || (far > 25 && !inView(a.x, a.z))) && !(a.rider && a.rider.rag)) {
      a.repair(); // towed away; another one like it joins the traffic
      place(a, -a.dir * 92);
    }
    return;
  }
  a.stun = Math.max(0, a.stun - dt);
  const { gap, me } = gapAhead(a);
  let want = a.stun ? 0 : a.sp;
  if (gap < 14) want = Math.min(want, Math.max(0, (gap - (me ? 2.4 : 1.6)) * 1.1));
  const acc = Math.max(-14, Math.min(3.2, (want - a.v) * 4));
  a.v = Math.max(0, a.v + acc * dt);
  if (me && gap < 5) {
    a.honk -= dt;
    if (a.honk <= 0) {
      a.honk = 3.5;
      horn();
      toast(pick(HONK));
    }
  }
  a[ax] += a.dir * a.v * dt;
  const off = (a[ax] - P[ax]) * a.dir;
  if (off > 95 || off < -110 || Math.abs(a[other(ax)] - P[other(ax)]) > GRID.dz * 0.75) place(a, -a.dir * 92);
  // suspension: nose dives when braking, a little road shake, rocks when hit
  a.dive += (-acc * 0.0045 - a.dive) * Math.min(1, dt * 7);
  const th = heading(ax, a.dir) - Math.PI / 2, // models face +x
    [sx, sz] = a.sway,
    s = Math.sin(th),
    c = Math.cos(th);
  a.body.rotation.set((sx * c - sz * s) * 0.6, 0, -a.dive + (sx * s + sz * c) * 0.4);
  a.body.position.y = Math.sin(t * 17 + a[ax] * 2.1) * 0.006 * Math.min(1, a.v / 4);
  for (const w of a.wheels) w.h.rotation.z -= (a.v * dt) / w.rad;
  a.g.position.set(a.x, 0, a.z);
  a.g.rotation.y = th;
  if (a.rider && a.rider.ride) {
    a.rider.x = a.x;
    a.rider.z = a.z;
  }
  const [L, , W] = BODY[a.t],
    [hx, hz] = ax === 'x' ? [L / 2, W / 2] : [W / 2, L / 2];
  r.x = a.x;
  r.z = a.z;
  r.y = r.hi[1] / 2;
  [r.lo[0], r.lo[1], r.lo[2]] = [a.x - hx, 0.1, a.z - hz];
  [r.hi[0], r.hi[2]] = [a.x + hx, a.z + hz];
  const near = (a.x - P.x) ** 2 + (a.z - P.z) ** 2 < 900;
  bumper(a, near);
  if (near && a.kb) {
    a.kb.position.set(a.x, r.hi[1] / 2 + 0.12, a.z);
    a.kb.velocity.set(ax === 'x' ? a.dir * a.v : 0, 0, ax === 'z' ? a.dir * a.v : 0);
  }
}
function updLife(dt, t) {
  for (const a of LIFE) a.kind == 'walk' ? updWalker(a, dt) : updVehicle(a, dt, t);
}
/** The crowd and the traffic of a city street. */
function populate() {
  for (let i = 0; i < (Q.detail ? 14 : 9); i++)
    rejoin(walker({ x: 0, z: 0, dir: 1, bag: R() < 0.4 ? pick([0x1f2937, 0x7a1f1f, 0x1d4ed8]) : 0 }));
  // the forecourt of the office always has someone pacing about
  walker({ x: -8, z: 12.3, dir: 1, x0: -13, x1: 13, bag: 0x1f2937, sp: 1 });
  for (const v of [
    { t: 'auto', dir: 1, sp: 7 },
    { t: 'bike', dir: 1, sp: 9, c: 0xd64545 },
    { t: 'car', dir: 1, sp: 9.5, c: 0xf0f0f0 },
    { t: 'car', dir: -1, sp: 10, c: 0x3b6fd6 },
    { t: 'bike', dir: -1, sp: 8, c: 0x1f1f1f, helmet: 0x1d4ed8 },
    { t: 'auto', dir: -1, sp: 6 },
    { t: 'auto', ax: 'z', dir: 1, sp: 6.5 },
    { t: 'car', ax: 'z', dir: -1, sp: 9, c: 0xd64545 },
    { t: 'bike', ax: 'z', dir: -1, sp: 8.5, c: 0xf5c518 },
  ])
    vehicle(v);
}

export { LIFE, populate, scare, updLife, vehicle, walker };
