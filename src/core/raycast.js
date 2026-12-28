// Bullet ray against everything: static boxes, glass, people, props, vehicles, entities, ragdolls.
import { B } from './batch.js';
import { PROPLIST } from './builders.js';
import { DYN, RAGS } from './physics.js';
import { pickEntity } from './registry.js';
import { ACTORS, PEOPLE } from './state.js';
import { LIFE } from '../world/street-life.js';

let owner = null; // index in B.l / B.g -> the prop or person it belongs to
function owners() {
  owner = { l: new Map(), g: new Map(), b: new Map() };
  for (const r of PROPLIST)
    for (const k of ['l', 'g', 'b']) for (let i = r[k + '0']; i < r[k + '1']; i++) owner[k].set(i, r);
  for (const r of PEOPLE) for (let i = r.i0; i < r.i1; i++) owner.l.set(i, r);
}
let axis = 0;
/** Distance along the ray to an axis-aligned box, or Infinity. Sets `axis` to the face that was hit. */
function slab(o, d, x0, y0, z0, x1, y1, z1) {
  let t0 = 0,
    t1 = Infinity,
    a = -1;
  const lo = [x0, y0, z0],
    hi = [x1, y1, z1];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-7) {
      if (o[i] < lo[i] || o[i] > hi[i]) return Infinity;
      continue;
    }
    let p = (lo[i] - o[i]) / d[i],
      q = (hi[i] - o[i]) / d[i];
    if (p > q) [p, q] = [q, p];
    if (p > t0) {
      t0 = p;
      a = i;
    }
    if (q < t1) t1 = q;
    if (t0 > t1) return Infinity;
  }
  axis = a;
  return a < 0 ? Infinity : t0; // started inside: ignore
}
function sphere(o, d, x, y, z, r) {
  const v = [x - o[0], y - o[1], z - o[2]],
    b = v[0] * d[0] + v[1] * d[1] + v[2] * d[2],
    c = v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - b * b;
  return b < 0 || c > r * r ? Infinity : b - Math.sqrt(r * r - c);
}
const BODY = [
  [1.6, 0.19],
  [1.25, 0.27],
  [0.95, 0.25],
  [0.55, 0.24],
  [0.2, 0.22],
];
/** Nearest standing person on the ray: { t, who } (an actor or a PEOPLE record). */
export function rayPerson(o, d, far) {
  let t = far,
    who = null;
  const test = (x, b, z, seat, w) => {
    if ((x - o[0]) * d[0] + (b + 1 - o[1]) * d[1] + (z - o[2]) * d[2] < 0) return;
    for (const [y, r] of BODY) {
      const s = sphere(o, d, x, b + (seat ? y * 0.82 : y), z, r);
      if (s < t) {
        t = s;
        who = w;
      }
    }
  };
  for (const a of ACTORS) if (a.st === 'ok' || a.st === 'hit') test(a.x, a.b, a.z, false, a);
  for (const r of PEOPLE) if (!r.actor) test(r.x, r.b, r.z, r.seat, r);
  return who ? { t, who } : null;
}
/**
 * First thing hit by the ray from o along unit d.
 * Returns { type, t, point, normal, color?, target?, glass: [panes passed through] } or null.
 * type: 'wall' | 'animal' | 'prop' | 'dyn' | 'person' | 'rag' | 'vehicle' | 'entity'
 */
export function castBullet(o, d, far = 140, vec) {
  if (!owner) owners();
  let best = { type: null, t: far };
  const glass = [];
  const take = (type, t, extra) => {
    if (t < best.t) best = { type, t, axis, ...extra };
  };
  for (const k of ['l', 'b'])
    for (let i = 0; i < B[k].length; i++) {
      const e = B[k][i];
      if (e.gone || e.far || e.rot) continue;
      const hx = e[3] / 2,
        hy = e[4] / 2,
        hz = e[5] / 2;
      const t = slab(o, d, e[0] - hx, e[1] - hy, e[2] - hz, e[0] + hx, e[1] + hy, e[2] + hz);
      if (t >= best.t) continue;
      const own = owner[k].get(i);
      if (own && own.seat !== undefined) continue; // people are tested as capsules below
      take(e.animal ? 'animal' : own ? 'prop' : 'wall', t, { color: e[6], target: own });
    }
  for (const a of LIFE)
    if (a.kind === 'car') {
      const w = a.len > 3 ? 0.88 : a.len > 2 ? 0.66 : 0.25;
      take(
        'vehicle',
        slab(o, d, a.x - a.len / 2, 0.15, a.z - w, a.x + a.len / 2, a.len > 2 ? 1.45 : 1.6, a.z + w),
        {
          target: a,
          color: 0xc0c4c8,
        },
      );
    }
  for (const q of DYN) {
    const a = q.body.aabb;
    if (a)
      take(
        'dyn',
        slab(
          o,
          d,
          a.lowerBound.x,
          a.lowerBound.y,
          a.lowerBound.z,
          a.upperBound.x,
          a.upperBound.y,
          a.upperBound.z,
        ),
        {
          target: q.r,
          color: 0x888888,
        },
      );
  }
  for (const rg of RAGS)
    for (const n in rg.bodies) {
      const p = rg.bodies[n].position;
      take('rag', sphere(o, d, p.x, p.y, p.z, 0.15), { target: rg, body: rg.bodies[n] });
    }
  const who = rayPerson(o, d, best.t);
  if (who) take('person', who.t, { target: who.who });
  const ent = pickEntity(vec(o), vec(d), Math.min(far, best.t));
  if (ent && ent.distance < best.t)
    best = { type: 'entity', t: ent.distance, target: ent.self, point: ent.point };
  // panes in front of the target: the bullet goes through and leaves a star
  for (let i = 0; i < B.g.length; i++) {
    const e = B.g[i];
    if (e.gone) continue;
    const t = slab(
      o,
      d,
      e[0] - e[3] / 2,
      e[1] - e[4] / 2,
      e[2] - e[5] / 2,
      e[0] + e[3] / 2,
      e[1] + e[4] / 2,
      e[2] + e[5] / 2,
    );
    if (t < best.t) glass.push({ t, point: at(o, d, t), normal: face(d, axis) });
  }
  best.glass = glass;
  best.point = best.point || at(o, d, best.t);
  best.normal = face(d, best.axis ?? 1);
  return best;
}
const at = (o, d, t) => ({ x: o[0] + d[0] * t, y: o[1] + d[1] * t, z: o[2] + d[2] * t });
const face = (d, a) => [0, 1, 2].map((i) => (i === a ? -Math.sign(d[i]) : 0));
