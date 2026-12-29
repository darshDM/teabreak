// Wrecking heavy things: cars, carts, lamp posts, trees... Light props fly at the first hit (physics.js);
// these take a few: each one dents, rocks and sheds bits, the last one ends them the way KINDS says.
import * as THREE from 'three';
import { LAMP_POSTS } from './batch.js';
import { debris } from './debris.js';
import { emit } from './particles.js';
import { disableCollider, dropDyn, launchProp, makeDyn, meshOf } from './physics.js';
import { relieve } from './score.js';
import { sfx } from './sfx.js';
import { SURF } from './surface.js';
import { P } from '../player/player.js';
import { toast } from '../ui/hud.js';

const POWER = { punch: 1, slap: 0.6, shot: 1, throw: 0.7 };
const ROCK = new Set(), // things swaying from a hit
  FALLS = []; // things toppling over
/** Fallen lamp posts, trees...: lying there, still good for a kick. */
export const LAID = new Set();
const rnd = (a) => (Math.random() - 0.5) * a;
const _v = new THREE.Vector3(),
  _w = new THREE.Vector3(),
  _q = new THREE.Quaternion();

/** Any hit on any loose thing. dir = unit vector of the blow, kind = punch | slap | shot | throw. */
export function hitThing(r, dir, kind, point) {
  if (r.dead) return;
  if (!r.hpMax) {
    launchProp(r, dir, kind);
    relieve(1.2, r.value ?? 500);
    return;
  }
  const at = point || nearest(r, dir);
  const g = r.vehicle ? r.vehicle.solid() : meshOf(r);
  r.hp -= POWER[kind] ?? 1;
  dent(r, g, at, dir, kind);
  effects(r, at, kind);
  if (r.vehicle) r.vehicle.onHit(at);
  if (r.hp > 0) {
    relieve(1.2, Math.round((r.value * 0.08) / 100) * 100);
    if (r.dyn) launchProp(r, dir, kind, 0.6);
    else {
      r.rock = r.rock || { x: 0, z: 0, vx: 0, vz: 0 };
      const k = r.end === 'topple' ? 0.5 : 0.9;
      r.rock.vx += dir[2] * k;
      r.rock.vz -= dir[0] * k;
      ROCK.add(r);
    }
    return;
  }
  relieve(5, r.value);
  if (r.name) toast(DONE[(Math.random() * DONE.length) | 0].replace('*', r.name));
  ROCK.delete(r);
  for (const l of r.lamps || []) {
    const i = LAMP_POSTS.indexOf(l);
    if (i >= 0) LAMP_POSTS.splice(i, 1);
  }
  if (r.end === 'topple') topple(r, g, dir);
  else if (r.end === 'tumble') tumble(r, g, dir, at);
  else burst(r, g, dir);
}
const DONE = [
  '* ka kaam tamaam!',
  '* gaya kaam se!',
  'Arre baap re, * hi tod di!',
  '* ki toh band baj gayi!',
];

/** Where a fist lands when nobody says so: the side of the thing that faces you. */
function nearest(r, dir) {
  const a = r.dyn && r.dyn.body.aabb,
    lo = a ? a.lowerBound.toArray() : r.lo,
    hi = a ? a.upperBound.toArray() : r.hi;
  return [P.x, P.y + 1.5, P.z].map((v, i) => Math.max(lo[i], Math.min(hi[i], v + dir[i] * 0.9)));
}
/** Push the nearest parts in and knock them crooked. */
function dent(r, g, at, dir, kind) {
  g.updateMatrixWorld(true);
  const p = g.worldToLocal(_v.set(...at)).clone(),
    d = _w.set(...dir).applyQuaternion(g.getWorldQuaternion(_q).invert());
  const near = [],
    give = r.end === 'topple' ? 0.3 : 1; // trunks and posts bruise, they do not come apart
  g.traverse((m) => {
    if (!m.isMesh || m.parent !== g) return;
    const q = m.position,
      gap = Math.hypot(
        ...['x', 'y', 'z'].map((k) => Math.max(0, Math.abs(p[k] - q[k]) - Math.abs(m.scale[k]) / 2)),
      );
    if (gap < 0.45) near.push([gap, m]);
  });
  near.sort((a, b) => a[0] - b[0]);
  for (const [, m] of near.slice(0, kind === 'shot' ? 2 : 5)) {
    const small = Math.min(1, 0.5 / Math.max(m.scale.x, m.scale.y, m.scale.z));
    m.position.addScaledVector(d, (0.015 + small * 0.05) * give);
    m.rotation.x += rnd(0.3) * small;
    m.rotation.y += rnd(0.2) * small;
    m.rotation.z += rnd(0.3) * small;
    if (small < 0.6) m.scale.multiplyScalar(0.985);
  }
}
const colours = (r) => {
  const c = (r.vehicle ? r.vehicle.parts.map((p) => p[7]) : r.parts.map(([, e]) => e[6])).slice(0, 6);
  return c.length ? c : 0x888888;
};
function effects(r, at, kind) {
  const [x, y, z] = at,
    soft = kind === 'slap' ? 0.5 : 1;
  if (r.fx === 'leaf') {
    sfx.crunch(at, 0.5);
    leaves(r.x, r.mx[1] - 1, r.z, 14);
    return;
  }
  if (r.fx === 'metal') {
    sfx.metalBang(at, r.mass > 200 ? 1.3 : 0.8);
    debris.sparks(x, y, z, 10 * soft);
  } else if (r.fx === 'wood') sfx.crunch(at, 0.8);
  else sfx.burst(at, { sec: 0.12, freq: 700, gain: 0.35 });
  debris.chunks(x, y, z, kind === 'shot' ? 3 : 4, colours(r), { power: 2, size: 0.035 });
  // halfway: windows go and it starts to smoke
  if (r.hp <= r.hpMax / 2 && !r.half) {
    r.half = 1;
    glass(r, 0.5);
  }
  if (r.half && r.mass > 200) debris.smoke(r.x, r.y + 0.6, r.z, 5);
}
function leaves(x, y, z, n) {
  for (let i = 0; i < n; i++)
    emit(
      x + rnd(2.4),
      y + rnd(1.6),
      z + rnd(2.4),
      rnd(1.2),
      rnd(0.6),
      rnd(1.2),
      0.05,
      0,
      2.6,
      1,
      1,
      [0.25 + Math.random() * 0.2, 0.5 + Math.random() * 0.2, 0.18],
      1,
      0.02,
    );
}
/** Burst the glass parts of a thing; share = how many of them. */
function glass(r, share) {
  const g = r.vehicle ? r.vehicle.solid() : r.mesh;
  let n = 0;
  g.traverse((m) => {
    if (!m.isMesh || !m.visible) return;
    const see = m.material.transparent && !m.material.map,
      pane =
        m.material.uniforms && m.material.uniforms.uKind && m.material.uniforms.uKind.value === SURF.WINDOW;
    if (!(see || pane) || Math.random() > share || n > 2) return;
    n++;
    m.getWorldPosition(_v);
    if (see) m.visible = false; // solid cabins stay, with their panes gone
    debris.shatter(_v, Math.max(m.scale.x, m.scale.z), m.scale.y, m.scale.x > m.scale.z ? 0 : Math.PI / 2, {
      count: 10,
      power: 2,
    });
  });
  if (n) sfx.glassCrash([r.x, r.y, r.z], 0.8);
}

// ---------- the end ----------
function tumble(r, g, dir, at) {
  glass(r, 1);
  const d = r.vehicle ? r.vehicle.eject(dir) : makeDyn(r);
  if (!d) return;
  const b = d.body,
    big = r.mass > 200;
  b.wakeUp();
  b.velocity.set(dir[0] * (big ? 3 : 4.5), big ? 4.6 : 4, dir[2] * (big ? 3 : 4.5));
  b.angularVelocity.set(dir[2] * 3.2 + rnd(0.8), rnd(2), -dir[0] * 3.2 + rnd(0.8));
  sfx.metalBang(at, 1.6);
  sfx.crunch(at, 2);
  debris.sparks(at[0], at[1], at[2], 24);
  debris.smoke(at[0], at[1] + 0.3, at[2], 10);
  P.shake = Math.max(P.shake || 0, big ? 0.09 : 0.05);
  // what is left can be beaten to pieces
  r.hp = r.hpMax + 1;
  r.end = 'burst';
  r.value *= 0.4;
  r.name = null;
}
function burst(r, g, dir) {
  const box = new THREE.Box3().setFromObject(g),
    at = box.getCenter(new THREE.Vector3());
  glass(r, 1);
  debris.explode(g, { dir: [dir[0], 0.4, dir[2]], power: 3.4, cap: 22 });
  sfx.crunch(at, 1.6);
  if (r.fx === 'metal') sfx.metalBang(at, 1.4);
  if (r.kind === 'tank') debris.spill(at.x, 0, at.z, { radius: 2.2, height: 2 });
  if (r.fx === 'leaf') leaves(at.x, at.y, at.z, 30);
  for (const ci of r.cis) disableCollider(ci);
  dropDyn(r);
  P.shake = Math.max(P.shake || 0, 0.05);
  r.dead = 1;
  if (!r.vehicle) {
    g.visible = false;
    g.userData.gone = true;
  }
}
function topple(r, g, dir) {
  for (const ci of r.cis) disableCollider(ci);
  const l = Math.hypot(dir[0], dir[2]) || 1;
  FALLS.push({
    r,
    g,
    axis: new THREE.Vector3(dir[2] / l, 0, -dir[0] / l),
    a: 0.02,
    v: 0.35,
    from: g.quaternion.clone(),
    foot: new THREE.Vector3((r.lo[0] + r.hi[0]) / 2, r.b, (r.lo[2] + r.hi[2]) / 2),
    off: new THREE.Vector3(),
    tall: Math.max(1.2, r.mx[1] - r.mn[1]),
    bounce: 0,
  });
  FALLS[FALLS.length - 1].off.subVectors(g.position, FALLS[FALLS.length - 1].foot);
  sfx.crunch([r.x, 1, r.z], 1.8);
  r.dead = 1;
  if (r.onFall) r.onFall();
}
const LYING = Math.PI / 2 - 0.05;
export function updWreck(dt) {
  for (const r of ROCK) {
    const k = r.rock,
      g = r.vehicle ? r.vehicle.body : r.mesh;
    k.vx += (-k.x * 160 - k.vx * 7) * dt;
    k.vz += (-k.z * 160 - k.vz * 7) * dt;
    k.x += k.vx * dt;
    k.z += k.vz * dt;
    const still = Math.abs(k.x) + Math.abs(k.z) + Math.abs(k.vx) + Math.abs(k.vz) < 0.01;
    if (still || r.dyn) {
      k.x = k.z = k.vx = k.vz = 0;
      ROCK.delete(r);
      if (r.dyn) continue;
    }
    if (r.vehicle) {
      // body space: its own x axis points along the road
      r.vehicle.sway = [k.x, k.z];
      continue;
    }
    g.rotation.set(k.x, 0, k.z);
    // sway about the foot, not the middle
    const h = r.y - r.b;
    g.position.set(r.x - Math.sin(k.z) * h, r.b + h * Math.cos(k.x) * Math.cos(k.z), r.z + Math.sin(k.x) * h);
  }
  for (let i = FALLS.length - 1; i >= 0; i--) {
    const f = FALLS[i];
    f.v += (14 / f.tall) * Math.sin(Math.max(0.12, f.a)) * dt;
    f.a += f.v * dt;
    if (f.a > LYING) {
      f.a = LYING;
      if (f.bounce++ < 2 && f.v > 0.5) f.v *= -0.22;
      else f.done = 1;
      if (f.bounce === 1) landed(f);
    }
    _q.setFromAxisAngle(f.axis, f.a);
    f.g.quaternion.copy(f.from).premultiply(_q);
    f.g.position.copy(f.off).applyQuaternion(_q).add(f.foot);
    if (!f.done) continue;
    FALLS.splice(i, 1);
    // it can still be kicked to pieces where it lies
    const { r } = f,
      box = new THREE.Box3().setFromObject(f.g);
    Object.assign(r, { dead: 0, hp: 2, hpMax: 2, end: 'burst', name: null, cis: [] });
    r.value *= 0.3;
    r.lo = box.min.toArray();
    r.hi = box.max.toArray();
    r.hi[1] = Math.min(r.hi[1], 1.2);
    [r.x, r.y, r.z] = [(r.lo[0] + r.hi[0]) / 2, 0.4, (r.lo[2] + r.hi[2]) / 2];
    LAID.add(r);
  }
}
function landed({ r, g, foot, off, axis }) {
  // the far end, where most of it comes down
  const len = off.y * 1.7,
    x = foot.x - axis.z * len,
    z = foot.z + axis.x * len;
  sfx.crunch([x, 0.3, z], 2.4);
  if (r.fx === 'metal') sfx.metalBang([x, 0.3, z], 1.8);
  if (r.fx === 'leaf')
    for (const k of [0.6, 1]) leaves(foot.x - axis.z * len * k, 0.8, foot.z + axis.x * len * k, 26);
  if (r.lamps && r.lamps.length) {
    debris.sparks(x, 0.3, z, 20);
    sfx.zap([x, 0.3, z]);
  }
  debris.smoke(x, 0.1, z, 8);
  const d = Math.hypot(P.x - x, P.z - z);
  if (d < 14) P.shake = Math.max(P.shake || 0, 0.08 * (1 - d / 14));
}
/** Forget a prop whose block is unloaded. */
export function forget(r) {
  ROCK.delete(r);
  LAID.delete(r);
  const i = FALLS.findIndex((f) => f.r === r);
  if (i >= 0) FALLS.splice(i, 1);
}
