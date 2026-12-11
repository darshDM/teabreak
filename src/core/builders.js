// Static world builders. Everything static is an axis-aligned box pushed into one of three
// instanced batches (B.l lit, B.b unlit/bright, B.g glass). cols = colliders, surf = walkable floors,
// PROPLIST = ranges of boxes that can be detached into physics props when hit.
import { place } from './textures.js';
import { standing } from '../world/people.js';

// ---------- builders ----------
const B = {
    l: [],
    b: [],
    g: [],
  },
  cols = [],
  surf = [],
  SCRN = [];
const box = (x0, y0, z0, x1, y1, z1, c, k = 'l') =>
  B[k].push([
    (x0 + x1) / 2,
    (y0 + y1) / 2,
    (z0 + z1) / 2,
    Math.abs(x1 - x0),
    Math.abs(y1 - y0),
    Math.abs(z1 - z0),
    c,
  ]);
const bc = (x, y, z, w, h, d, c, k) =>
  box(x - w / 2, y - h / 2, z - d / 2, x + w / 2, y + h / 2, z + d / 2, c, k);
const col = (x0, x1, y0, y1, z0, z1) =>
  cols.push([Math.min(x0, x1), Math.max(x0, x1), y0, y1, Math.min(z0, z1), Math.max(z0, z1)]) - 1;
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
function pend(m, o) {
  const r = {
    ...o,
    l0: m.l,
    l1: B.l.length,
    b0: m.b,
    b1: B.b.length,
    g0: m.g,
    g1: B.g.length,
    s0: m.s,
    s1: SCRN.length,
    ci: o.ci ?? -1,
  };
  let mn = [1e9, 1e9, 1e9],
    mx = [-1e9, -1e9, -1e9];
  for (const [k, a, b2] of [
    ['l', r.l0, r.l1],
    ['b', r.b0, r.b1],
    ['g', r.g0, r.g1],
  ])
    for (let i = a; i < b2; i++) {
      const e = B[k][i];
      for (let j = 0; j < 3; j++) {
        mn[j] = Math.min(mn[j], e[j] - e[j + 3] / 2);
        mx[j] = Math.max(mx[j], e[j] + e[j + 3] / 2);
      }
    }
  r.mn = mn;
  r.mx = mx;
  r.x = (mn[0] + mx[0]) / 2;
  r.y = (mn[1] + mx[1]) / 2;
  r.z = (mn[2] + mx[2]) / 2;
  r.b = o.b ?? 0;
  PROPLIST.push(r);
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
  bc(x + rx * lx + fx * lz, b + ly, z + rz * lx + fz * lz, along ? w : d, h, along ? d : w, c, k);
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
    b: (u, y, v, w, h, d, c, k) => {
      const q = W(u, v);
      bc(q[0], y, q[1], al ? w : d, h, al ? d : w, c, k);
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

export { B, PROPLIST, PST, SCRN, bc, box, col, cols, lframe, mk, pcol, pend, pmark, scr, sf, surf };
