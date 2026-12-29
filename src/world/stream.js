// The endless city. Around the hand-built zones the same road grid goes on for ever, in blocks of
// 128 x 104 m between road centre lines (world/city.js GRID). It is made of quarter blocks (64 x 52 m),
// each laid out from its own seed: walk back and the same street is there again. Only quarters near the
// player exist: they are built one step per frame and thrown away once far behind. What you wrecked
// stays wrecked (for this visit).
import { BATCHES, B, LAMP_POSTS, bc, box, shaped } from '../core/batch.js';
import { MADE, PROPLIST, col, dropCol, loose } from '../core/builders.js';
import { dropActor } from '../core/actors.js';
import { cullChanged } from '../core/cull.js';
import { scene } from '../core/engine.js';
import { Q } from '../core/gfx.js';
import { R, TC, pick, seeded } from '../core/math.js';
import { undim } from '../core/nightsigns.js';
import { disableCollider, dropDyn, propsChanged } from '../core/physics.js';
import { ACTORS } from '../core/state.js';
import { SURF } from '../core/surface.js';
import { PLANES } from '../core/textures.js';
import { LAID, forget } from '../core/wreck.js';
import { P } from '../player/player.js';
import { dropInstances, flushInstances } from './build.js';
import { CORE, GRID, TAKEN, light } from './city.js';
import { standing } from './people.js';
import { PROPS, apt, auto, car, palm, scooter, tree } from './props.js';

const QX = GRID.dx / 2,
  QZ = GRID.dz / 2,
  FOOT = 7.5; // outer edge of the footpath, metres from the road's centre line
const ASPHALT = 0x4a4d52,
  PAVE = 0xc9c5bd,
  WHITE = 0xf4f1e8;
/** Loaded quarters by "qx,qz", and the numbers of the props destroyed in each quarter ever visited. */
const CITY = { quarters: new Map(), wrecked: new Map(), busy: 0 };
const radius = () => (Q.detail ? 125 : 95);

const WALLS = [0xf3d9a4, 0xa8d5e2, 0xf4b6a6, 0xc8e6a0, 0xe8c3e0, 0xf0e6d2, 0xe7e2d6],
  SHOPS = ['med', 'mob', 'xer', 'swt', 'kir', 'sal', 'bak', 'food'],
  PAINT = [0xf0f0f0, 0xd64545, 0x3b6fd6, 0x1f1f1f, 0x8a8f96, 0xf5c518],
  ADS = [
    ['EMI PE PHONE LO', 'Zero down payment. Zero sukoon.', '#1d4ed8', '#ffffff'],
    ['SHARMA COACHING', 'Beta, engineering hi karega', '#f5c518', '#7a1f1f'],
    ['2 BHK SIRF ₹1.9 CR', 'Station se 5 min (helicopter se)', '#1f8f4e', '#ffffff'],
    ['TENSION HAI?', 'Baba Codeanand · 100% deploy guarantee', '#7a1f1f', '#ffe9a8'],
    ['WEDDING SEASON SALE', 'Sherwani pe 50% off', '#c0392b', '#ffe9a8'],
  ];

/** Which road crossing a quarter belongs to, and which way it extends from it. */
function origin(q, o, half) {
  const s = q & 1 ? -1 : 1;
  return [o + (s > 0 ? q : q + 1) * half, s];
}
const overlaps = (x, z, hw, hd) =>
  x + hw > TAKEN.x0 && x - hw < TAKEN.x1 && z + hd > TAKEN.z0 && z - hd < TAKEN.z1;

/** Lay out one quarter: u metres along x and v along z, away from its crossing. */
function layout(qx, qz, q) {
  const [rx, sx] = origin(qx, GRID.x, QX),
    [rz, sz] = origin(qz, GRID.z, QZ),
    X = (u) => rx + sx * u,
    Z = (v) => rz + sz * v,
    free = (u, v, r = 1) => !overlaps(X(u), Z(v), r, r),
    slab = (u0, v0, u1, v1, y, c) => box(X(u0), 0, Z(v0), X(u1), y, Z(v1), c);
  // ---- roads: this quarter's half of each; the hand-built zones bring their own stretch
  const G = GRID.half,
    mainRoad = rz === GRID.z && X(32) > CORE.x0 && X(32) < CORE.x1,
    crossRoad = rx === GRID.x && Z(26) > CORE.z0 && Z(26) < CORE.z1;
  if (!mainRoad) {
    slab(G, 0, QX, G, 0.02, ASPHALT);
    slab(G, G, QX, FOOT, 0.03, PAVE);
    if (sz > 0) for (let u = 8.5; u < QX - 1; u += 5) bc(X(u), 0.03, rz, 2.2, 0.01, 0.18, WHITE);
  }
  if (!crossRoad) {
    slab(0, G, G, QZ, 0.02, ASPHALT);
    slab(G, FOOT, FOOT, QZ, 0.03, PAVE);
    if (sx > 0) for (let v = 8.5; v < QZ - 1; v += 5) bc(rx, 0.03, Z(v), 0.18, 0.01, 2.2, WHITE);
  }
  if (!mainRoad && !crossRoad) {
    slab(0, 0, G, G, 0.02, ASPHALT);
    // zebras, half of each: the neighbours draw the rest
    for (let w = 0.4; w < G; w += 0.8) {
      bc(X(FOOT - 1.6), 0.03, Z(w), 2.6, 0.01, 0.45, WHITE);
      bc(X(w), 0.035, Z(FOOT - 1.6), 0.45, 0.01, 2.6, WHITE);
    }
    signal(X(G + 0.9), Z(G + 0.9), sx, sz, q);
  }
  // ---- along the footpaths
  if (free(24, 6.8)) PROPS.lamp(X(24), Z(6.8), 5);
  if (free(52, 6.8)) PROPS.lamp(X(52), Z(6.8), 5);
  if (free(6.8, 36)) PROPS.lamp(X(6.8), Z(36), 5);
  for (const u of [14, 33, 43, 60])
    if (R() < 0.6 && free(u, 6.9)) R() < 0.75 ? tree(X(u), Z(6.9), 0.8 + R() * 0.3) : palm(X(u), Z(6.9), 5);
  for (const v of [16, 26, 46]) if (R() < 0.6 && free(6.9, v)) tree(X(6.9), Z(v), 0.8 + R() * 0.3);
  // ---- vehicles at the kerb
  for (const u of [18, 28, 39, 48, 57])
    if (R() < 0.36 && !mainRoad) R() < 0.75 ? car(X(u), Z(3.55), pick(PAINT)) : auto(X(u), Z(3.3));
  for (const v of [21, 32, 43]) if (R() < 0.3 && !crossRoad) car(X(3.55), Z(v), pick(PAINT), 1);
  // ---- buildings: one row on each road
  for (const u of [17, 34, 51]) lot(X(u), Z(15), 0, -sz, 14.5);
  lot(X(15), Z(33), -sx, 0, 13);
  if (free(43, 42, 9)) yard(X(43), Z(41), (R() * 5) | 0);
  // small life in front of the houses
  if (free(26, 9)) PROPS.bin(X(26), Z(8.6), pick([0x2e7d32, 0x1d4ed8]));
  if (free(42.5, 9) && R() < 0.6) {
    const c = [0xf5c518, 0xff8c1a, 0xe23b3b, 0x6abf3a, 0xf5c518];
    PROPS.cart(
      X(42.5),
      Z(8.8),
      (x, z) => {
        for (let i = 0; i < 5; i++) bc(x - 0.7 + i * 0.35, 0.92, z, 0.3, 0.25, 0.6, c[i]);
      },
      pick(['TAAZA PHAL', 'VADA PAV ₹20', 'NIMBU PAANI']),
      pick(['#f5c518', '#ffe9a8']),
      '#7a1f1f',
    );
    standing(X(42.5), 0, Z(9.9), 0, -sz, { noBadge: 1, habit: 'cook', noHit: 1 }); // vendors: never hittable
  }
  if (R() < 0.4 && free(60, 9, 3)) PROPS.hoard(X(60), Z(9), sz > 0 ? Math.PI : 0, ...ad());
  if (R() < 0.25 && !mainRoad && free(30, 8)) PROPS.busStop(X(30), Z(8.4));
}
const ad = () => {
  const [a, b, bg, fg] = pick(ADS);
  return [[a, b], bg, fg];
};
/** One plot on a street front, its middle at x, z, looking along (fx, fz). */
function lot(x, z, fx, fz, w) {
  const d = 10,
    across = fz !== 0;
  if (overlaps(x, z, (across ? w : d) / 2 + 1, (across ? d : w) / 2 + 1)) return;
  if (R() < 0.12) return yard(x, z, 4); // an empty plot
  const shops = R() < 0.3 ? [pick(SHOPS), pick(SHOPS)] : null,
    floors = 3 + ((R() * 5) | 0);
  apt(x, z, w, d, floors, pick(WALLS), fx, fz, shops, true);
  // scooters and a bench in front
  const at = (u, v) => [x - fz * u + fx * v, z + fx * u + fz * v];
  if (R() < 0.6)
    for (let i = 0, n = 2 + R() * 3; i < n; i++)
      scooter(...at(-w / 2 + 1 + i, d / 2 + 1.2), pick(PAINT), across ? 1 : 0);
  else if (R() < 0.5) PROPS.bench(...at(3, d / 2 + 0.9), fx, fz);
  if (R() < 0.3) PROPS.cycle(...at(w / 2 - 1, d / 2 + 1.2));
}
/** What lies behind the houses, about 26 x 16 m around x, z. */
function yard(x, z, kind) {
  if (kind === 0) {
    // a little park
    bc(x, 0.02, z, 26, 0.03, 16, 0x5aa845).kind = SURF.GRASS;
    bc(x, 0.03, z, 26, 0.03, 1.6, 0xb4ab9c);
    for (const [u, v] of [
      [-10, -5],
      [-3, 5.5],
      [4, -6],
      [11, 5],
    ])
      tree(x + u, z + v, 0.9 + R() * 0.3);
    PROPS.bench(x - 5, z + 1.6, 0, -1);
    PROPS.bench(x + 6, z - 1.6, 0, 1);
    PROPS.lamp(x, z + 2, 3.6);
    slide(x + 9, z - 5);
  } else if (kind === 1) {
    // society parking
    bc(x, 0.02, z, 26, 0.03, 15, 0x55585e);
    for (let i = 0; i < 5; i++) {
      bc(x - 12 + i * 5, 0.04, z, 0.12, 0.01, 5, WHITE);
      if (R() < 0.65) car(x - 9.5 + i * 5, z, pick(PAINT), 1);
    }
    for (let i = 0; i < 4; i++) scooter(x - 5 + i, z + 6, pick(PAINT));
  } else if (kind === 2) {
    // maidan: gully cricket
    bc(x, 0.02, z, 28, 0.03, 16, 0xb8a27e).kind = SURF.SOIL;
    bc(x, 0.03, z, 12, 0.03, 2, 0xc9b98a);
    for (const s of [-1, 1])
      loose('stool', () => {
        for (const dz of [-0.12, 0, 0.12]) bc(x + s * 5.5, 0.38, z + dz, 0.04, 0.72, 0.04, 0xf5c518);
      });
    for (const u of [-9, 0, 9]) PROPS.bench(x + u, z + 7, 0, -1);
    tree(x - 13, z - 7, 1.2);
    tree(x + 13, z + 6, 1.2);
  } else if (kind === 3) {
    // godown: crates, tanks, a cart
    bc(x, 0.02, z, 24, 0.03, 14, 0xb9b2a6);
    for (let i = 0; i < 6; i++)
      loose('goods', () => {
        const u = -9 + (i % 3) * 1.3,
          v = i > 2 ? 1.4 : 0;
        bc(x + u, 0.5, z + v, 1, 1, 1, 0xa8774f);
        col(x + u - 0.5, x + u + 0.5, 0, 1, z + v - 0.5, z + v + 0.5);
      });
    for (const u of [2, 5])
      loose('tank', () => {
        shaped('cyl', x + u, 0.8, z - 3, 1.5, 1.6, 1.5, 0x1c1c1c);
        shaped('cyl', x + u, 1.66, z - 3, 0.6, 0.14, 0.6, 0x1c1c1c);
        col(x + u - 0.7, x + u + 0.7, 0, 1.6, z - 3.7, z - 2.3);
      });
    auto(x + 8, z + 3);
    palm(x + 10, z - 5, 5);
  } else {
    bc(x, 0.02, z, 12, 0.03, 9, 0xb4ab9c);
    for (const u of [-4, 0, 4]) if (R() < 0.7) R() < 0.5 ? auto(x + u, z, 1) : car(x + u, z, pick(PAINT), 1);
    PROPS.bin(x - 5, z + 3.6);
  }
}
function slide(x, z) {
  loose('play', () => {
    for (const s of [-0.4, 0.4])
      for (const v of [-0.4, 0.4]) bc(x + s, 0.8, z + v, 0.07, 1.6, 0.07, 0x3b6fd6);
    bc(x, 1.6, z, 0.95, 0.07, 0.95, 0xf5c518);
    const e = bc(x + 1.65, 0.85, z, 2.8, 0.06, 0.7, 0xd64545);
    e.rot = [0, 0, -0.6];
    for (let i = 0; i < 4; i++) bc(x - 0.5, 0.3 + i * 0.36, z, 0.05, 0.05, 0.7, 0x9aa0a6);
    col(x - 0.5, x + 0.9, 0, 1.7, z - 0.5, z + 0.5);
  });
}
const LAMP_ON = [0x2ee66b, 0xffc02e, 0xff4a3a],
  LAMP_OFF = [0x0d3a1c, 0x40300c, 0x40120e];
/** A traffic light on the corner of a crossing. It stops the traffic that comes towards its face. */
function signal(x, z, sx, sz, q) {
  const axis = sx === sz ? 'x' : 'z',
    [fx, fz] = axis === 'x' ? [sx, 0] : [0, sz];
  loose(
    'lamp',
    () => {
      bc(x, 1.6, z, 0.12, 3.2, 0.12, 0x5b6068);
      bc(x, 3.5, z, 0.34, 1.05, 0.34, 0x1b1b1b);
      const lamps = [2, 1, 0].map((i, k) => {
        const e = bc(
          x + fx * 0.18,
          3.82 - k * 0.32,
          z + fz * 0.18,
          fx ? 0.03 : 0.2,
          0.2,
          fz ? 0.03 : 0.2,
          LAMP_OFF[i],
          'b',
        );
        return [i, e];
      });
      q.signals.push({ axis, lamps, on: -1 });
      col(x - 0.1, x + 0.1, 0, 3.6, z - 0.1, z + 0.1);
    },
    { value: 40000, name: 'Signal' },
  );
}
function updSignals() {
  for (const q of CITY.quarters.values())
    for (const s of q.signals) {
      const on = light(s.axis);
      if (on === s.on) continue;
      s.on = on;
      for (const [i, e] of s.lamps) {
        if (e.gone || !e.im) continue;
        e.im.setColorAt(e.ij, TC.setHex((i === on ? LAMP_ON : LAMP_OFF)[i]));
        e.im.instanceColor.needsUpdate = true;
      }
    }
}

// ---------- loading and unloading ----------
const hash = (x, z) => (Math.imul(x, 73856093) ^ Math.imul(z, 19349663) ^ 0x5bd1e995) | 0;
function build(key, qx, qz) {
  const q = { key, qx, qz, signals: [], batch: { l: [], b: [], g: [] }, meshes: null };
  const core = { ...B },
    m = [MADE, PLANES, PROPLIST, ACTORS, LAMP_POSTS].map((a) => a.length);
  Object.assign(B, q.batch);
  try {
    seeded(hash(qx, qz), () => layout(qx, qz, q));
  } finally {
    Object.assign(B, core);
  }
  [q.cis, q.signs, q.props, q.actors, q.lamps] = [MADE, PLANES, PROPLIST, ACTORS, LAMP_POSTS].map((a, i) =>
    a.slice(m[i]),
  );
  // these two only serve to tell what was just made
  MADE.length = m[0];
  PLANES.length = m[1];
  q.props.forEach((r, i) => (r.nth = i));
  const gone = CITY.wrecked.get(key);
  if (gone) for (const r of q.props) if (gone.has(r.nth)) erase(r);
  CITY.quarters.set(key, q);
  propsChanged();
  return q;
}
/** A prop that was destroyed on an earlier visit. */
function erase(r) {
  r.dead = 1;
  for (const [, e] of r.parts) e.gone = true;
  for (const ci of r.cis) disableCollider(ci);
  for (const s of r.signs || []) s.visible = false;
  for (const l of r.lamps || []) drop(LAMP_POSTS, l);
}
function drop(list, o) {
  const i = list.indexOf(o);
  if (i >= 0) list.splice(i, 1);
}
function unload(q) {
  CITY.quarters.delete(q.key);
  drop(BATCHES, q.batch);
  if (q.meshes) dropInstances(q.meshes);
  const gone = CITY.wrecked.get(q.key) || new Set();
  for (const r of q.props) {
    if (r.dead || r.dyn || LAID.has(r)) gone.add(r.nth);
    forget(r);
    dropDyn(r);
    r.dead = 1;
    if (r.mesh) scene.remove(r.mesh);
  }
  if (gone.size) CITY.wrecked.set(q.key, gone);
  const mine = new Set(q.props);
  PROPLIST.splice(0, PROPLIST.length, ...PROPLIST.filter((r) => !mine.has(r)));
  for (const ci of q.cis) {
    disableCollider(ci);
    dropCol(ci);
  }
  for (const s of q.signs) {
    if (s.parent) s.parent.remove(s);
    undim(s.material);
    s.material.map.dispose();
    s.material.dispose();
    s.geometry.dispose();
  }
  for (const a of q.actors) dropActor(a);
  for (const l of q.lamps) drop(LAMP_POSTS, l);
  propsChanged();
  cullChanged();
}
function flush(q) {
  q.meshes = flushInstances(q.batch, true);
  for (const s of q.signals) s.on = -1;
  BATCHES.push(q.batch);
  cullChanged();
}
/** Distance from the player to a quarter's rectangle. */
function gap(qx, qz) {
  const x0 = GRID.x + qx * QX,
    z0 = GRID.z + qz * QZ;
  return Math.hypot(Math.max(x0 - P.x, 0, P.x - x0 - QX), Math.max(z0 - P.z, 0, P.z - z0 - QZ));
}
let pending = null,
  tick = 0;
/** One step of work: draw a quarter that was laid out, else lay out the nearest missing one, else unload one. */
function step() {
  if (pending) {
    flush(pending);
    pending = null;
    return true;
  }
  const r = radius(),
    cx = Math.floor((P.x - GRID.x) / QX),
    cz = Math.floor((P.z - GRID.z) / QZ);
  let best = null,
    near = r;
  for (let i = cx - 3; i <= cx + 3; i++)
    for (let j = cz - 3; j <= cz + 3; j++) {
      const d = gap(i, j);
      if (d < near && !CITY.quarters.has(i + ',' + j)) {
        near = d;
        best = [i, j];
      }
    }
  if (best) {
    pending = build(best.join(), ...best);
    return true;
  }
  for (const q of CITY.quarters.values())
    if (gap(q.qx, q.qz) > r + 30) {
      unload(q);
      return true;
    }
  return false;
}
/** Every frame. */
function updStream() {
  tick++;
  if (CITY.busy || tick % 10 === 0) CITY.busy = step() ? 1 : 0;
  if (tick % 12 === 0) updSignals();
}
/** Before the first frame: everything around the starting point at once. */
function initStream() {
  while (step());
  updSignals();
}

export { CITY, initStream, updStream };
