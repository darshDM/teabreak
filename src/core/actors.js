// Everyone in the city: bodies, hit / knocked down / getting up, and who is close enough to be drawn.
// Move an actor by changing a.x / a.z / a.yaw: the stride follows by itself (core/pose.js).
import * as THREE from 'three';
import { hitsS } from './collision.js';
import { doHit } from './combat.js';
import { scene } from './engine.js';
import { endRag } from './ragdoll.js';
import { crossfade, makeRig, pose } from './pose.js';
import { P } from '../player/player.js';
import { drop } from './math.js';
import { gb, gc } from './mesh.js';
import { ACTORS, state } from './state.js';
import { SurfaceMaterial } from './surface.js';
import { BONES, dropFigure, figureGeometry, lookOf } from '../world/figure.js';

const skin = new SurfaceMaterial({ color: 0xffffff, skin: true });
/** Same input, same person: looks and habits do not change between visits. */
const rndFrom = (x, z) => {
  let s = (Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1) * 4294967296;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
};
const IDLE = [null, 'fold', 'waist', 'back', 'phone', 'talk'];
/**
 * A new person at x, b (floor height), z.
 * colors: { sh, pa, sk, hr, longH?, kurta? }   look: options of figure.js lookOf(), plus
 * held 'chai' | 'cig', habit 'fold' | 'waist' | 'back' | 'phone' | 'talk' | 'cook', size (1 = 1.74 m)
 */
function addActor({ x, b = 0, z, yaw = 0, hp = 2, colors, look = {} }) {
  const rnd = rndFrom(x + b * 3.1, z),
    rig = makeRig(),
    fem = look.fem ?? !!colors.longH;
  const a = {
    ...rig,
    x,
    b,
    z,
    yaw,
    face: yaw, // the way the body points right now; turns towards yaw
    st: 'ok',
    t: 0,
    vx: 0,
    vz: 0,
    hp,
    hpMax: hp,
    // springs: trunk, head turn, head nod
    tilt: 0,
    tv: 0,
    hy: 0,
    hv: 0,
    hpi: 0,
    pv: 0,
    flail: 0,
    colors,
    look,
    L: lookOf(colors, look, rnd),
    size: look.size ?? (fem ? 0.925 : 0.975) + rnd() * 0.075,
    // pose state
    seed: rnd(),
    life: rnd() * 60,
    ph: rnd(),
    spd: 0,
    mv: { f: 0, s: 0, turn: 0, acc: 0 },
    shift: 0,
    squat: 0,
    stag: (rnd() - 0.5) * 0.09,
    glance: rnd() * 3,
    gy: 0,
    gp: 0,
    ly: 0,
    lp: 0,
    upT: 1.5,
    held: look.held,
    habit: look.habit === undefined ? IDLE[(rnd() * IDLE.length) | 0] : look.habit,
    on: false,
    skip: 0,
  };
  a.root.scale.setScalar(a.size);
  a.px = x;
  a.pz = z;
  if (a.held) {
    // carried upright beside the hand, not turned with it
    a.item = new THREE.Group();
    if (a.held === 'chai') {
      gc(a.item, 0, 0, 0, 0.026, 0.075, 'y', 0xb07a3c);
      gc(a.item, 0, 0.041, 0, 0.0275, 0.012, 'y', 0xe8eef2);
    } else {
      gb(a.item, 0, 0, 0.02, 0.009, 0.009, 0.07, 0xf5f5f5);
      gb(a.item, 0, 0, 0.058, 0.01, 0.01, 0.01, 0xff5a1a, true);
    }
    a.root.add(a.item);
  }
  ACTORS.push(a);
  return a;
}
/** Take someone out of the world for good (their block is unloaded). */
function dropActor(a) {
  if (a.rag) endRag(a.rag);
  if (a.on) present(a, false);
  if (a.stars && a.stars.parent) a.stars.parent.remove(a.stars);
  if (a.mesh) {
    for (const g of a.geo) if (g) dropFigure(g);
    a.mesh.skeleton.dispose();
  }
  drop(ACTORS, a);
}
/** Standing or sitting where fists, bullets and flying cups can find them. */
const hittable = (a) => a.on && !a.ride && (a.st === 'ok' || a.st === 'hit');
/** Put someone on a vehicle: they move with the group `on` from now, sitting as `saddle` says. */
function mountActor(a, on, saddle) {
  if (a.on) present(a, false);
  Object.assign(a, { st: 'ok', hp: a.hpMax, mount: on, ride: saddle, b: 0, t: 0, fade: null });
  a.root.position.set(saddle.x, 0, 0);
  a.root.rotation.set(0, Math.PI / 2, 0);
  a.body.rotation.x = 0;
}
/** ...and off again, standing at x, z. */
function dismount(a, x, z, yaw) {
  if (a.on) scene.attach(a.root);
  a.mount = a.ride = null;
  if (!a.on) present(a, true);
  a.x = a.px = x;
  a.z = a.pz = z;
  a.yaw = a.face = yaw;
  a.root.rotation.set(0, yaw, 0);
}
/** Put someone in the scene, or take them out of it while nobody can see them. */
function present(a, on, near, shadow = true) {
  if (on && !a.mesh) {
    a.mesh = new THREE.SkinnedMesh(new THREE.BufferGeometry(), skin);
    a.geo = [];
    const inv = BONES.map(([, , x, y, z]) => new THREE.Matrix4().makeTranslation(-x, -y, -z)); // bind pose
    a.mesh.bind(new THREE.Skeleton(a.bones, inv), new THREE.Matrix4());
    a.root.add(a.mesh);
  }
  if (on) {
    const d = near ? 1 : 0;
    a.geo[d] = a.geo[d] || figureGeometry(a.colors, a.L, !!near);
    a.mesh.geometry = a.geo[d];
    a.mesh.castShadow = shadow;
  }
  if (on === a.on) return;
  a.on = on;
  if (on) (a.mount || scene).add(a.root);
  else a.root.parent.remove(a.root);
}
function makeStars(a) {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const m = gb(
      g,
      Math.cos(i * 1.57) * 0.22,
      0,
      Math.sin(i * 1.57) * 0.22,
      0.07,
      0.07,
      0.07,
      0xffd23f,
      true,
    );
    m.rotation.set(0.6, 0.6, 0);
  }
  a.root.add(g);
  g.visible = false;
  a.stars = g;
}

const spring = (a, x, v, k, c, dt) => {
  a[v] += (-k * a[x] - c * a[v]) * dt;
  a[x] += a[v] * dt;
};
const wrap = (d) => Math.atan2(Math.sin(d), Math.cos(d));
const G = new THREE.Vector3();
/** How fast, and which way, they are really moving: drives the stride. */
function motion(a, dt) {
  const turn = wrap(a.yaw - a.face),
    step = turn * (1 - Math.exp(-dt * (a.kind === 'walk' ? 7 : 11)));
  a.face += step;
  let vx = (a.x - a.px) / dt,
    vz = (a.z - a.pz) / dt;
  a.px = a.x;
  a.pz = a.z;
  if (vx * vx + vz * vz > 100) vx = vz = 0; // moved by hand, not walking
  const s = Math.sin(a.face),
    c = Math.cos(a.face),
    m = a.mv,
    q = 1 - Math.exp(-dt * 12),
    f = m.f + (vx * s + vz * c - m.f) * q;
  m.acc += (Math.max(-6, Math.min(6, (f - m.f) / dt)) - m.acc) * q * 0.5;
  m.f = f;
  m.s += (vx * c - vz * s - m.s) * q;
  m.turn += (step / dt - m.turn) * q;
  a.spd = Math.hypot(m.f, m.s);
}
/** Eye contact: people near you look at you. Returns { yaw, pitch } of your face seen from theirs. */
const eye = { yaw: 0, pitch: 0 };
function interest(a) {
  const dx = P.x - a.x,
    dz = P.z - a.z,
    d2 = dx * dx + dz * dz;
  if (a.ride || a.st !== 'ok' || d2 > 20 || Math.abs(P.y - a.b) > 1.5) return null;
  const t = wrap(Math.atan2(dx, dz) - a.face);
  if (Math.abs(t) > 1.9) return null;
  if (a.seat && d2 > 6) return null;
  eye.yaw = Math.max(-1.15, Math.min(1.15, t));
  eye.pitch = Math.max(
    -0.4,
    Math.min(0.4, ((a.seat ? 1.25 : 1.62) - (P.y - a.b + 1.6)) / Math.sqrt(d2 + 0.1)),
  );
  return eye;
}
function updActors(dt) {
  if (state.atkCool > 0) state.atkCool -= dt;
  if (state.ATK) {
    state.ATK.t += dt;
    if (!state.ATK.hit && state.ATK.t > 0.12) {
      state.ATK.hit = true;
      doHit(state.ATK.kind);
    }
    if (state.ATK.t > 0.4) state.ATK = null;
  }
  if (!dt) return;
  const sin = Math.sin(P.yaw),
    cos = Math.cos(P.yaw);
  for (const a of ACTORS) {
    if (a.st === 'rag') continue; // physics has them (ragdoll.js)
    if (a.vx || a.vz) {
      const nx = a.x + a.vx * dt,
        nz = a.z + a.vz * dt;
      if (!hitsS(nx, a.z, a.b)) a.x = nx;
      else a.vx = 0;
      if (!hitsS(a.x, nz, a.b)) a.z = nz;
      else a.vz = 0;
      const dmp = Math.exp(-dt * 4.5);
      a.vx *= dmp;
      a.vz *= dmp;
      if (Math.abs(a.vx) + Math.abs(a.vz) < 0.02) a.vx = a.vz = 0;
    }
    spring(a, 'tilt', 'tv', 70, 9, dt);
    spring(a, 'hy', 'hv', 80, 8, dt);
    spring(a, 'hpi', 'pv', 80, 8, dt);
    let fall = 0;
    if (a.st !== 'ok') {
      a.t += dt;
      if (a.st === 'hit') {
        a.flail = Math.max(0, 1 - a.t / 0.6);
        if (a.t > 0.6 && Math.abs(a.tilt) < 0.05) a.st = 'ok';
      } else if (a.st === 'down') {
        // only without physics: tip over backwards
        const f = Math.min(1, a.t / 0.35);
        fall = f * f;
        a.flail = 0;
        if (a.t > 4.5) getUp(a);
      } else if (a.st === 'up' && a.t > a.upT) {
        a.st = 'ok';
        a.hp = a.hpMax;
        crossfade(a, 0.3);
      }
    }
    if (a.npc) {
      a.npc.x = a.x;
      a.npc.z = a.z;
      a.npc.tag.position.set(a.x, a.b + 2.05 - 1.7 * fall, a.z);
    }
    if (!a.on) {
      a.px = a.x;
      a.pz = a.z;
      continue;
    }
    // far away the pose is refreshed less often
    a.skip += dt;
    const d2 = (a.x - P.x) ** 2 + (a.z - P.z) ** 2;
    if (!a.ride) {
      a.root.position.set(a.x, a.b, a.z);
      a.root.rotation.y = a.face;
    }
    // behind you: only as often as their shadow needs
    const back = d2 > 9 && a.st === 'ok' && (a.x - P.x) * sin + (a.z - P.z) * cos > 1;
    if (back && a.skip < 0.2) continue;
    if (d2 > 625 && a.skip < (d2 > 1600 ? 0.09 : 0.045)) continue;
    const h = Math.min(0.1, a.skip);
    a.skip = 0;
    motion(a, h);
    pose(a, h, interest(a));
    a.body.rotation.x = -1.5 * fall;
    if (a.item) {
      // the glass sits between thumb and fingers
      a.item.visible = a.st === 'ok';
      a.hands[1].updateWorldMatrix(true, false);
      a.item.position.copy(a.root.worldToLocal(a.hands[1].localToWorld(G.set(-0.03, -0.075, 0.03))));
    }
    if (a.stars) {
      const on = a.st === 'down' || a.st === 'up';
      a.stars.visible = on;
      if (on) {
        a.stars.rotation.y += h * 5;
        a.head.updateWorldMatrix(true, false);
        a.stars.position.copy(a.root.worldToLocal(a.head.localToWorld(G.set(0, 0.34, 0))));
      }
    }
  }
}
/** Start getting up from whatever pose the bones are in. */
function getUp(a) {
  a.body.rotation.x = 0;
  a.st = 'up';
  a.t = 0;
  a.tilt = a.tv = a.hy = a.hv = a.hpi = a.pv = a.flail = 0;
  a.vx = a.vz = 0;
  a.squat = 1.25;
  a.mv.f = a.mv.s = a.mv.turn = a.mv.acc = 0;
  crossfade(a, 0.75);
}

export { addActor, dismount, dropActor, getUp, hittable, mountActor, makeStars, present, updActors };
