// Bullet ray against everything: static boxes, glass, people, props, vehicles, entities, ragdolls.
import { hittable } from './actors.js';
import { BATCHES } from './batch.js';
import { DYN, MESHED, RAGS } from './physics.js';
import { pickEntity } from './registry.js';
import { ACTORS } from './state.js';
import { LIFE } from '../world/street-life.js';

let axis = 0;
/** Distance along the ray to an axis-aligned box, or Infinity. Sets `axis` to the face that was hit. */
function slab(o, d, x0, y0, z0, x1, y1, z1) {
  let t0 = 0,
    t1 = Infinity,
    a = -1;
  for (let i = 0; i < 3; i++) {
    const lo = i ? (i > 1 ? z0 : y0) : x0, // (no arrays: this runs for every box in the city)
      hi = i ? (i > 1 ? z1 : y1) : x1;
    if (Math.abs(d[i]) < 1e-7) {
      if (o[i] < lo || o[i] > hi) return Infinity;
      continue;
    }
    let p = (lo - o[i]) / d[i],
      q = (hi - o[i]) / d[i];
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
  const vx = x - o[0],
    vy = y - o[1],
    vz = z - o[2],
    b = vx * d[0] + vy * d[1] + vz * d[2],
    c = vx * vx + vy * vy + vz * vz - b * b;
  return b < 0 || c > r * r ? Infinity : b - Math.sqrt(r * r - c);
}
const BODY = [
  [1.6, 0.19],
  [1.25, 0.27],
  [0.95, 0.25],
  [0.55, 0.24],
  [0.2, 0.22],
];
/** Nearest standing person on the ray: { t, who }. */
export function rayPerson(o, d, far, among = ACTORS) {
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
  for (const a of among) if (hittable(a)) test(a.x, a.b, a.z, a.seat, a);
  return who ? { t, who } : null;
}
/**
 * First thing hit by the ray from o along unit d.
 * Returns { type, t, point, normal, color?, target?, glass: [panes passed through] } or null.
 * type: 'wall' | 'prop' | 'dyn' | 'person' | 'rag' | 'vehicle' | 'entity'
 */
export function castBullet(o, d, far = 140, vec) {
  let best = { type: null, t: far };
  const glass = [];
  const take = (type, t, extra) => {
    if (t < best.t) best = { type, t, axis, ...extra };
  };
  for (const e of boxes(o, d, 'l', 'b')) {
    if (e.gone || e.far || e.rot) continue;
    const hx = e[3] / 2,
      hy = e[4] / 2,
      hz = e[5] / 2;
    const t = slab(o, d, e[0] - hx, e[1] - hy, e[2] - hz, e[0] + hx, e[1] + hy, e[2] + hz);
    if (t >= best.t) continue;
    take(e.own ? 'prop' : 'wall', t, { color: e[6], target: e.own });
  }
  for (const a of LIFE)
    if (a.kind === 'car' && !a.r.dyn && a.g.visible) {
      const { lo, hi } = a.r;
      take('vehicle', slab(o, d, lo[0], lo[1], lo[2], hi[0], hi[1], hi[2]), { target: a.r, color: 0xc0c4c8 });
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
          color: q.r.parts[0]?.[1][6] ?? 0x888888,
        },
      );
  }
  for (const r of MESHED)
    if (!r.dead && !r.dyn)
      take('prop', slab(o, d, ...r.lo, ...r.hi), { target: r, color: r.parts[0]?.[1][6] });
  if (d[1] < 0) take('wall', -o[1] / d[1], { color: 0x5f8a45 }); // the ground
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
  for (const e of boxes(o, d, 'g')) {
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
/** All static boxes of these batches in the blocks the ray passes through. */
function* boxes(o, d, ...ks) {
  for (const b of BATCHES) {
    const a = b.area; // [x0, x1, z0, z1] of a streamed block
    if (a && slab(o, d, a[0], -1, a[2], a[1], 60, a[3]) === Infinity && !within(o, a)) continue;
    for (const k of ks) yield* b[k];
  }
}
const within = (o, a) => o[0] > a[0] && o[0] < a[1] && o[2] > a[2] && o[2] < a[3];
const at = (o, d, t) => ({ x: o[0] + d[0] * t, y: o[1] + d[1] * t, z: o[2] + d[2] * t });
const face = (d, a) => [0, 1, 2].map((i) => (i === a ? -Math.sign(d[i]) : 0));
