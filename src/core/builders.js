// Static world builders. Everything static is an axis-aligned box pushed into one of three
// instanced batches (B.l lit, B.b unlit/bright, B.g glass). cols = colliders, surf = walkable floors,
// PROPLIST = ranges of boxes that can be detached into physics props when hit.
import * as THREE from 'three';
import { B, LAMP_POSTS, bc, box, drum, shaped } from './batch.js';
import { KINDS } from './kinds.js';
import { PLANES, place } from './textures.js';
import { standing } from '../world/people.js';

// ---------- builders ----------
const cols = [],
  surf = [],
  SCRN = [];
// Colliders are also indexed in a 4 m grid on x/z so "what is near me" is cheap in a big city.
// A collider may change its y range (lift doors, broken things) but never its x/z footprint.
const CELL = 4,
  GRID = new Map(),
  WIDE = []; // colliders too big for the grid (always checked)
const FREE = [], // indexes of colliders that were taken away again
  MADE = []; // every collider index, in the order they were made
const gk = (i, j) => (i + 4096) * 8192 + (j + 4096);
const col = (x0, x1, y0, y1, z0, z1) => {
  const c = [Math.min(x0, x1), Math.max(x0, x1), y0, y1, Math.min(z0, z1), Math.max(z0, z1)],
    ci = FREE.length ? FREE.pop() : cols.length;
  cols[ci] = c;
  MADE.push(ci);
  const i0 = Math.floor(c[0] / CELL),
    i1 = Math.floor(c[1] / CELL),
    j0 = Math.floor(c[4] / CELL),
    j1 = Math.floor(c[5] / CELL);
  if ((i1 - i0 + 1) * (j1 - j0 + 1) > 256) WIDE.push(ci);
  else
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const k = gk(i, j);
        const a = GRID.get(k);
        if (a) a.push(ci);
        else GRID.set(k, [ci]);
      }
  return ci;
};
/** Take a collider out of the world for good (its index is used again). */
function dropCol(ci) {
  const c = cols[ci];
  for (let i = Math.floor(c[0] / CELL); i <= Math.floor(c[1] / CELL); i++)
    for (let j = Math.floor(c[4] / CELL); j <= Math.floor(c[5] / CELL); j++) {
      const a = GRID.get(gk(i, j)),
        k = a ? a.indexOf(ci) : -1;
      if (k >= 0) a.splice(k, 1);
      if (a && !a.length) GRID.delete(gk(i, j));
    }
  FREE.push(ci);
}
let stamp = 0;
const seen = [];
/**
 * Call fn(c, index) for every collider whose x/z footprint may touch the rectangle
 * [x0,x1] x [z0,z1]. Stops early and returns true as soon as fn returns true.
 */
function forColsNear(x0, x1, z0, z1, fn) {
  stamp++;
  for (const ci of WIDE) if (fn(cols[ci], ci)) return true;
  const i0 = Math.floor(x0 / CELL),
    i1 = Math.floor(x1 / CELL),
    j0 = Math.floor(z0 / CELL),
    j1 = Math.floor(z1 / CELL);
  for (let i = i0; i <= i1; i++)
    for (let j = j0; j <= j1; j++) {
      const a = GRID.get(gk(i, j));
      if (a)
        for (const ci of a) {
          if (seen[ci] === stamp) continue;
          seen[ci] = stamp;
          if (fn(cols[ci], ci)) return true;
        }
    }
  return false;
}
const PST = [];
const pcol = (x0, x1, y0, y1, z0, z1) =>
  PST.push([Math.min(x0, x1), Math.max(x0, x1), y0, y1, Math.min(z0, z1), Math.max(z0, z1)]);
const PROPLIST = [];
const pmark = () => ({
  l: B.l.length,
  b: B.b.length,
  g: B.g.length,
  s: SCRN.length,
});
const _m = new THREE.Matrix4(),
  _e = new THREE.Euler();
/** Make everything built since mark m one prop. o: { kind, mass?, b?, ci? | cis?, ... } over KINDS[kind]. */
function pend(m, o) {
  const r = { b: 0, ...KINDS[o.kind], ...o, s0: m.s, s1: SCRN.length, parts: [] };
  r.cis = o.cis || (o.ci >= 0 ? [o.ci] : []);
  const mn = [1e9, 1e9, 1e9],
    mx = [-1e9, -1e9, -1e9];
  for (const k of ['l', 'b', 'g'])
    for (let i = m[k]; i < B[k].length; i++) {
      const e = B[k][i];
      r.parts.push([k, e]);
      e.own = r;
      const t = e.rot && _m.makeRotationFromEuler(_e.set(e.rot[0], e.rot[1], e.rot[2], 'YXZ')).elements;
      for (let j = 0; j < 3; j++) {
        const h = t
          ? (Math.abs(t[j]) * e[3] + Math.abs(t[4 + j]) * e[4] + Math.abs(t[8 + j]) * e[5]) / 2
          : e[j + 3] / 2;
        mn[j] = Math.min(mn[j], e[j] - h);
        mx[j] = Math.max(mx[j], e[j] + h);
      }
    }
  r.mn = mn;
  r.mx = mx;
  r.x = (mn[0] + mx[0]) / 2;
  r.y = (mn[1] + mx[1]) / 2;
  r.z = (mn[2] + mx[2]) / 2;
  // where hands and bullets find it: its colliders if it has any (not the crown of a tree)
  r.lo = mn.slice();
  r.hi = mx.slice();
  if (r.hp && r.cis.length)
    for (let j = 0; j < 3; j++) {
      const at = [0, 2, 4][j];
      r.lo[j] = Math.min(...r.cis.map((c) => cols[c][at]));
      r.hi[j] = Math.max(...r.cis.map((c) => cols[c][at + 1]));
    }
  r.hpMax = r.hp;
  PROPLIST.push(r);
  return r;
}
/**
 * Everything build() makes (boxes, colliders, signs, lamp heads) becomes one thing you can wreck.
 * kind: a key of KINDS (core/kinds.js); o overrides its numbers.
 */
function loose(kind, build, o) {
  const m = pmark(),
    c = MADE.length,
    s = PLANES.length,
    l = LAMP_POSTS.length;
  build();
  const r = pend(m, { kind, cis: MADE.slice(c), signs: PLANES.slice(s), lamps: LAMP_POSTS.slice(l), ...o });
  if (!r.hp) for (const ci of r.cis) cols[ci].dyn = 1;
  return r;
}
const sf = (x0, x1, z0, z1, h) =>
  surf.push({
    x0,
    x1,
    z0,
    z1,
    h: typeof h == 'number' ? () => h : h,
  });
const mk = (x, b, z, fx, fz) => (lx, ly, lz, w, h, d, c, k) => {
  const rx = -fz,
    rz = fx,
    along = fz !== 0;
  return bc(x + rx * lx + fx * lz, b + ly, z + rz * lx + fz * lz, along ? w : d, h, along ? d : w, c, k);
};
const scr = (x, y, z, w, h, nx, nz, cell) =>
  SCRN.push({
    x,
    y,
    z,
    w,
    h,
    nx,
    nz,
    cell,
  });

// local frame: u = right, v = forward (out of the facade), y = up
function lframe(x, z, fx, fz) {
  const rx = -fz,
    rz = fx,
    al = fz !== 0,
    W = (u, v) => [x + rx * u + fx * v, z + rz * u + fz * v];
  return {
    W,
    fx,
    fz,
    b: (u, y, v, w, h, d, c, k) => {
      const q = W(u, v);
      return bc(q[0], y, q[1], al ? w : d, h, al ? d : w, c, k);
    },
    c: (u0, u1, y0, y1, v0, v1) => {
      const a = W(u0, v0),
        q = W(u1, v1);
      col(a[0], q[0], y0, y1, a[1], q[1]);
    },
    pl: (m, u, y, v) => {
      const q = W(u, v);
      return place(m, q[0], y, q[1], Math.atan2(fx, fz));
    },
    st: (u, v, lu, lv, o) => {
      const q = W(u, v);
      standing(q[0], 0, q[1], rx * lu + fx * lv, rz * lu + fz * lv, o);
    },
  };
}

export {
  B,
  MADE,
  PROPLIST,
  PST,
  SCRN,
  bc,
  box,
  col,
  cols,
  dropCol,
  drum,
  forColsNear,
  lframe,
  loose,
  mk,
  pcol,
  pend,
  pmark,
  scr,
  sf,
  shaped,
  surf,
};
