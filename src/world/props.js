// Street and building props: trees, vehicles, apartments with shops, carts, walls, signs.
import { defineAnchors } from '../core/anchors.js';
import { B, LAMP_POSTS, bc, box, drum, model, shaped } from '../core/batch.js';
import { col, cols, lframe, mk, pend, pmark } from '../core/builders.js';
import { R, pick, vary } from '../core/math.js';
import { state } from '../core/state.js';
import { SURF } from '../core/surface.js';
import { canvasPlane, place, sign } from '../core/textures.js';
import { CONC, DARK, GLASS, LEAF, WALL, WOOD } from './palette.js';
import { autoModel, carModel, scooterModel, wheelParts } from './vehicles.js';

/** Repeatable 0..1 from a position (does not touch the seeded layout RNG). */
const jit = (x, z, k) => {
  const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453;
  return v - Math.floor(v);
};
const leafy = (c, x, z, k) => tint(c, 0.82 + jit(x, z, k) * 0.36);
const tint = (c, f) =>
  (Math.min(255, ((c >> 16) & 255) * f) << 16) |
  (Math.min(255, ((c >> 8) & 255) * f) << 8) |
  Math.min(255, (c & 255) * f);
const LEAFY = { kind: SURF.LEAF };

function plant(x, b, z) {
  const m = pmark();
  shaped('cyl', x, b + 0.2, z, 0.44, 0.4, 0.44, 0xa0583a, { kind: SURF.CONCRETE });
  shaped('cyl', x, b + 0.385, z, 0.4, 0.04, 0.4, 0x4a3526, { kind: SURF.SOIL });
  const g1 = vary(LEAF, 0.12),
    g2 = vary(0x5fb14a, 0.12);
  shaped('blob', x, b + 0.68, z, 0.56, 0.52, 0.56, g1, LEAFY);
  shaped('blob', x + 0.08, b + 1.05, z - 0.05, 0.4, 0.42, 0.4, g2, LEAFY);
  shaped('blob', x - 0.15, b + 0.9, z + 0.12, 0.34, 0.36, 0.34, g2, LEAFY);
  const ci = col(x - 0.3, x + 0.3, b, b + 1.3, z - 0.3, z + 0.3);
  cols[ci].dyn = 1;
  pend(m, {
    kind: 'plant',
    mass: 6,
    b,
    ci,
  });
}
function palm(x, z, h) {
  let lx = x;
  for (let i = 0; i < h; i++) {
    lx = x + i * 0.06;
    drum(lx, 0.5 + i, z, 0.17 - i * 0.008, 1.04, 'y', vary(0x8a6a48, 0.1), { kind: SURF.WOOD });
    drum(lx, 0.98 + i, z, 0.18 - i * 0.008, 0.05, 'y', 0x5d4630, { kind: SURF.WOOD });
  }
  const ty = h + 0.1;
  for (let k = 0; k < 12; k++) vary(0x3f8f35, 0.1); // (keeps the layout seed in step)
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + jit(x, z, i) * 0.4,
      up = 0.25 + jit(z, x, i) * 0.35,
      c = leafy(0x4a8a35, x, z, i);
    // each frond: a rising half and a drooping half, folded along the heading a
    const ca = Math.cos(a),
      sa = -Math.sin(a),
      r1 = 0.75 * Math.cos(up),
      y1 = ty + 0.75 * Math.sin(up);
    shaped('round', lx + ca * r1, y1, z + sa * r1, 1.7, 0.05, 0.42, c, { ...LEAFY, rot: [0, a, up] });
    const r2 = r1 * 2 + 0.75 * Math.cos(0.5),
      y2 = ty + 1.5 * Math.sin(up) - 0.75 * Math.sin(0.5);
    shaped('round', lx + ca * r2, y2, z + sa * r2, 1.75, 0.04, 0.34, c, { ...LEAFY, rot: [0, a, -0.5] });
  }
  for (const [dx, dz] of [
    [0.2, 0],
    [-0.15, 0.18],
    [0.02, -0.2],
  ])
    shaped('blob', lx + dx, ty - 0.18, z + dz, 0.24, 0.26, 0.24, 0x6b4a2f, { kind: SURF.WOOD });
  col(x - 0.3, x + 0.3, 0, 3, z - 0.3, z + 0.3);
}
function tree(x, z, s) {
  const c1 = vary(LEAF, 0.16),
    c2 = vary(0x5fb14a, 0.16),
    bark = { kind: SURF.WOOD };
  drum(x, 1 * s, z, 0.17, 2 * s, 'y', 0x6b4a2f, bark);
  drum(x, 0.12, z, 0.24, 0.24, 'y', 0x5d4027, bark);
  shaped('cyl', x + 0.3 * s, 1.95 * s, z, 0.14, 0.95 * s, 0.14, 0x6b4a2f, { ...bark, rot: [0, 0, -0.7] });
  shaped('cyl', x - 0.25 * s, 1.9 * s, z + 0.2 * s, 0.14, 0.9 * s, 0.14, 0x6b4a2f, {
    ...bark,
    rot: [0.5, 0, 0.6],
  });
  shaped('blob', x, 2.85 * s, z, 1.9 * s, 1.5 * s, 1.9 * s, c1, LEAFY);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.283 + jit(x, z, i),
      r = (0.65 + jit(x, z, i + 9) * 0.35) * s,
      q = (0.85 + jit(x, z, i + 20) * 0.5) * s;
    shaped(
      'blob',
      x + Math.cos(a) * r,
      (2.35 + jit(x, z, i + 30) * 1.1) * s,
      z + Math.sin(a) * r,
      q,
      q * 0.8,
      q,
      tint(i % 2 ? c1 : c2, 0.85 + jit(x, z, i + 40) * 0.3),
      LEAFY,
    );
  }
  shaped('blob', x + 0.1 * s, 3.65 * s, z, 1.15 * s, 0.85 * s, 1.15 * s, c2, LEAFY);
  col(x - 0.3, x + 0.3, 0, 3, z - 0.3, z + 0.3);
}
/** A parked vehicle: model + wheels, turned by quarter turns (0 faces +x, 1 faces -z). */
function park(m, x, z, turn) {
  model(m.parts, x, 0, z, turn);
  for (const [wx, wy, wz, r, w] of m.wheels) {
    let qx = wx,
      qz = wz;
    for (let i = 0; i < turn; i++) [qx, qz] = [qz, -qx];
    model(wheelParts(r, w), x + qx, wy, z + qz, turn);
  }
}
function auto(x, z) {
  park(autoModel(), x, z, 0);
  col(x - 1.25, x + 1.25, 0, 1.9, z - 0.7, z + 0.7);
}
function scooter(x, z, c) {
  park(scooterModel(c), x, z, 1);
  col(x - 0.3, x + 0.3, 0, 1.2, z - 0.6, z + 0.6);
}
function car(cx, cz, cc) {
  park(carModel(cc), cx, cz, 0);
  col(cx - 2, cx + 2, 0, 1.6, cz - 1, cz + 1);
}

// ---------- cat art (used by every screen) ----------

const SHOPKIND = {
  med: ['SHREE MEDICAL', '#1f8f4e', '#ffffff'],
  mob: ['MOBILE REPAIR · RECHARGE', '#1d4ed8', '#ffffff'],
  xer: ['XEROX · STATIONERY', '#f5c518', '#222222'],
  swt: ['GUPTA SWEETS & FARSAN', '#c0392b', '#ffe9a8'],
  kir: ['JAI AMBE KIRANA', '#ff9933', '#ffffff'],
  sal: ["STYLE MEN'S SALON", '#111827', '#ffcc33'],
  bak: ['IYENGAR BAKERY', '#7a4a24', '#ffe9a8'],
  food: ['CHINESE FAST FOOD', '#b91c1c', '#fde047'],
};
// Shops you can walk into: the counter runs along the left wall, shelves on the right and back.
const WALKIN = new Set(['mob', 'xer', 'swt']);
function shopAnchors(F, cu, uw, fr, sd, kind, walk) {
  const face = Math.atan2(F.fx, F.fz),
    side = Math.atan2(-F.fz, F.fx), // facing along +u (into the shop from the left wall)
    at = (u, v, facing, extra) => {
      const q = F.W(u, v);
      return { x: q[0], z: q[1], facing, ...extra };
    };
  const a = {
    [`market.${kind}.front`]: at(cu, fr + 1.2, face),
    [`market.${kind}.keeper`]: walk ? at(cu - uw / 2 + 0.5, fr - 2.85, side) : at(cu, fr - 2.8, face),
    [`market.${kind}.counter`]: walk ? at(cu - uw / 2 + 1.15, fr - 2.85, side) : at(cu, fr - 1.9, face),
  };
  if (walk) {
    a[`market.${kind}.inside`] = at(cu + 0.3, fr - 2.6, face);
    a[`market.${kind}.shelf`] = at(cu + uw / 2 - 0.35, fr - 2.9, side + Math.PI);
    a[`market.${kind}.back`] = at(cu + 0.4, fr - sd + 0.95, face);
  }
  defineAnchors('market', a);
}
function walkInFittings(F, cu, uw, fr, sd, kind, ctr, pal) {
  const L = cu - uw / 2,
    Rt = cu + uw / 2,
    cv = fr - 2.85;
  // side counter (the keeper stands between it and the left wall)
  F.b(L + 1.15, 0.5, cv, 0.55, 1, 3.1, ctr);
  F.b(L + 1.15, 1.02, cv, 0.65, 0.04, 3.2, 0xe8e4dc);
  F.c(L + 0.1, L + 1.45, 0, 1.1, fr - 4.75, fr - 1.2);
  F.st(L + 0.5, cv, 1, 0, { noBadge: 1, sh: kind == 'swt' ? 0xffffff : undefined });
  // shelves along the right wall
  F.b(Rt - 0.4, 1.3, cv, 0.5, 2.6, 3.4, 0xb8a27e);
  for (const y of [0.45, 1.05, 1.65, 2.25]) {
    F.b(Rt - 0.42, y, cv, 0.5, 0.04, 3.3, 0xd8cbb0);
    for (let v = cv - 1.5; v < cv + 1.5; v += 0.24)
      if (R() < 0.85) {
        const hh = 0.14 + R() * 0.12;
        F.b(Rt - 0.45, y + 0.02 + hh / 2, v, 0.3, hh, 0.16, pick(pal));
      }
  }
  F.c(Rt - 0.7, Rt, 0, 2.6, fr - 4.65, fr - 1.1);
  if (kind == 'mob') {
    for (let i = 0; i < 4; i++) {
      F.b(L + 1.15, 1.05, cv - 1.1 + i * 0.6, 0.24, 0.02, 0.12, 0x111111);
      F.b(L + 1.15, 1.062, cv - 1.1 + i * 0.6, 0.2, 0.004, 0.1, pick([0x6ec6ff, 0x8e44ad, 0x2fbf63]), 'b');
    }
    F.pl(sign('RECHARGE ₹199', 1.6, 0.3, '#ffcc33', '#1d4ed8'), cu + 0.4, 2.65, fr - sd + 0.08);
  }
  if (kind == 'xer') {
    F.b(cu + 0.4, 0.6, fr - sd + 0.95, 0.9, 1.2, 0.75, 0xd8d8d8);
    F.b(cu + 0.4, 1.23, fr - sd + 0.95, 0.92, 0.06, 0.77, 0x444a52);
    F.c(cu - 0.1, cu + 0.9, 0, 1.3, fr - sd + 0.5, fr - sd + 1.4);
    for (let i = 0; i < 3; i++) F.b(L + 1.15, 1.08, cv - 0.8 + i * 0.5, 0.22, 0.08 + i * 0.03, 0.3, 0xffffff);
  }
  if (kind == 'swt') {
    F.b(L + 1.15, 1.25, cv, 0.55, 0.42, 3.0, GLASS, 'g');
    const SW = [0xf39c12, 0xffffff, 0x9acd32, 0x8b4513, 0xff8fab];
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 6; j++)
        F.b(
          L + 1.04 + (j % 2) * 0.22,
          1.12,
          cv - 1.2 + i * 0.75 + ((j / 2) | 0) * 0.16,
          0.12,
          0.08,
          0.12,
          SW[i],
        );
  }
}
function shopUnit(F, cu, uw, fr, sd, kind) {
  const [name, bg, fg] = SHOPKIND[kind],
    w = uw - 0.35,
    cv = fr - 1.9,
    sv = fr - sd + 0.35,
    walk = WALKIN.has(kind);
  shopAnchors(F, cu, uw, fr, sd, kind, walk);
  F.pl(sign(name, uw - 0.3, 0.55, bg, fg), cu, 3.35, fr + 0.09);
  F.b(cu, 2.78, fr - 0.08, w, 0.28, 0.3, 0x9aa0a6);
  F.b(cu, 2.9, fr - 2.6, 0.9, 0.04, 0.08, 0xffffff, 'b');
  const ctr = {
    med: 0xffffff,
    mob: 0x2a2e35,
    xer: 0x8a6a48,
    swt: 0xf2efe8,
    kir: 0xa8774f,
    sal: 0x111827,
    bak: 0xf2efe8,
    food: 0xb0b5ba,
  }[kind];
  const pal = {
    med: [0xffffff, 0xd6eaff, 0xc8f0d0, 0xffe0e0, 0x9ad0ff],
    mob: [0x111111, 0x2b2b2b, 0xffffff, 0x1d4ed8],
    xer: [0xffffff, 0xf5c518, 0x3b82f6, 0xe23b3b, 0x10b981],
    swt: [0xffffff, 0xf8e6b8, 0xe23b3b],
    kir: [0xe23b3b, 0xf5c518, 0x10b981, 0x3b82f6, 0xff9933, 0x8b4513],
    sal: [0x111827, 0xffffff, 0x3b82f6, 0xec4899],
    bak: [0xd9a066, 0xf8e6b8, 0x8b4513, 0xffffff],
    food: [0xe23b3b, 0xf5c518, 0xffffff],
  }[kind];
  if (walk) walkInFittings(F, cu, uw, fr, sd, kind, ctr, pal);
  else {
    F.b(cu, 0.5, cv, w - 0.7, 1, 0.55, ctr);
    F.b(cu, 1.02, cv, w - 0.6, 0.04, 0.65, 0xe8e4dc);
    F.c(cu - uw / 2 + 0.1, cu + uw / 2 - 0.1, 0, 1.1, cv - 0.3, cv + 0.3);
    F.st(cu, cv - 0.9, 0, 1, {
      noBadge: 1,
      sh: kind == 'food' || kind == 'bak' ? 0xffffff : undefined,
    });
  }
  for (const y of [0.45, 1.1, 1.75, 2.35]) {
    F.b(cu, y, sv, w - 0.4, 0.04, 0.5, 0xd8cbb0);
    for (let u = cu - w / 2 + 0.35; u < cu + w / 2 - 0.3; u += 0.22)
      if (R() < 0.85) {
        const hh = 0.16 + R() * 0.1;
        F.b(u, y + 0.02 + hh / 2, sv, 0.16, hh, 0.3, pick(pal));
      }
  }
  if (kind == 'med') {
    F.b(cu - w / 2 + 0.45, 2.35, fr + 0.02, 0.42, 0.13, 0.04, 0x1fbf4e, 'b');
    F.b(cu - w / 2 + 0.45, 2.35, fr + 0.02, 0.13, 0.42, 0.04, 0x1fbf4e, 'b');
  }
  if (kind == 'mob' && !walk) {
    for (let i = 0; i < 4; i++) {
      F.b(cu - w / 2 + 0.7 + i * 0.6, 1.05, cv, 0.12, 0.02, 0.24, 0x111111);
      F.b(cu - w / 2 + 0.7 + i * 0.6, 1.062, cv, 0.1, 0.004, 0.2, pick([0x6ec6ff, 0x8e44ad, 0x2fbf63]), 'b');
    }
    F.pl(sign('RECHARGE ₹199', 1.6, 0.3, '#ffcc33', '#1d4ed8'), cu, 0.7, cv + 0.285);
  }
  if (kind == 'xer' && !walk) {
    F.b(cu + w / 2 - 0.6, 0.6, cv - 1, 0.8, 1.2, 0.7, 0xd8d8d8);
    F.b(cu + w / 2 - 0.6, 1.23, cv - 1, 0.82, 0.06, 0.72, 0x444a52);
    for (let i = 0; i < 3; i++)
      F.b(cu - w / 2 + 0.8 + i * 0.5, 1.08, cv, 0.3, 0.08 + i * 0.03, 0.22, 0xffffff);
  }
  if ((kind == 'swt' && !walk) || kind == 'bak') {
    F.b(cu, 1.25, cv, w - 0.7, 0.42, 0.55, GLASS, 'g');
    const SW =
      kind == 'swt'
        ? [0xf39c12, 0xffffff, 0x9acd32, 0x8b4513, 0xff8fab]
        : [0xf8e6b8, 0xec4899, 0x8b4513, 0xffffff, 0xd9a066];
    for (let i = 0; i < 4; i++) {
      const u = cu - w / 2 + 0.75 + i * 0.7;
      F.b(u, 1.07, cv, 0.5, 0.03, 0.42, 0xc0c0c0);
      for (let j = 0; j < 6; j++)
        F.b(
          u - 0.15 + (j % 3) * 0.15,
          1.12,
          cv - 0.11 + ((j / 3) | 0) * 0.22,
          0.1,
          kind == 'bak' ? 0.12 : 0.08,
          0.1,
          SW[i],
        );
    }
  }
  if (kind == 'kir') {
    for (let i = 0; i < 3; i++) {
      F.b(cu - w / 2 + 0.6 + i * 0.9, 0.35, cv + 0.75, 0.55, 0.7, 0.45, 0xe0d2a8);
      F.b(cu - w / 2 + 0.6 + i * 0.9, 0.71, cv + 0.75, 0.45, 0.03, 0.35, [0xf5f0e0, 0xd4a017, 0x8b4513][i]);
    }
    F.c(cu - w / 2 + 0.3, cu - w / 2 + 2.3, 0, 0.75, cv + 0.5, cv + 1);
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 3; j++)
        F.b(
          cu - w / 2 + 0.4 + i * 0.45,
          2.55 - j * 0.2,
          fr - 0.3,
          0.16,
          0.18,
          0.03,
          pick([0xe23b3b, 0xf5c518, 0x3b82f6, 0x10b981, 0xff9933]),
        );
  }
  if (kind == 'sal') {
    F.b(cu - w / 2 + 0.12, 1.5, fr - 3.3, 0.04, 1.2, 1.4, 0xcfe8f5, 'b');
    F.b(cu - w / 2 + 0.6, 0.5, fr - 3.3, 0.6, 0.15, 0.6, 0xb91c1c);
    F.b(cu - w / 2 + 0.6, 0.9, fr - 3.6, 0.6, 0.7, 0.12, 0xb91c1c);
    F.b(cu - w / 2 + 0.6, 0.2, fr - 3.3, 0.15, 0.4, 0.15, 0x9aa0a6);
    F.b(cu + w / 2 - 0.2, 2.3, fr + 0.05, 0.12, 0.6, 0.12, 0xe23b3b);
    F.b(cu + w / 2 - 0.2, 2.3, fr + 0.05, 0.13, 0.12, 0.13, 0xffffff);
  }
  if (kind == 'food') {
    F.b(cu + w / 2 - 0.7, 1.15, cv, 0.5, 0.15, 0.5, 0x1a1a1a);
    F.b(cu + w / 2 - 0.7, 1.06, cv, 0.3, 0.04, 0.3, 0xff7a1a, 'b');
    F.pl(sign('NOODLES ₹80 · MANCHURIAN ₹90', 2.6, 0.32, '#fde047', '#b91c1c'), cu, 0.7, cv + 0.285);
  }
}
function apt(x, z, w, d, fl, colr, fx, fz, shops) {
  const h = fl * 3,
    F = lframe(x, z, fx, fz),
    y0 = shops ? 3 : 0;
  F.b(0, (y0 + h) / 2, 0, w, h - y0, d, colr);
  F.c(-w / 2, w / 2, y0, h, -d / 2, d / 2);
  const L = mk(x, 0, z, fx, fz),
    WIN = 0x3f5f7d,
    RAIL = pick([0x3a3f46, 0xe8e8e8, 0x55702a]),
    BAND = vary(colr, 0.12);
  if (shops) {
    const n = shops.length,
      uw = w / n,
      fr = d / 2,
      sd = 5;
    F.b(0, 1.5, (-d / 2 + fr - sd) / 2, w, 3, d - sd, colr);
    F.c(-w / 2, w / 2, 0, 3, -d / 2, fr - sd);
    F.b(0, 2.97, fr - sd / 2, w, 0.06, sd, 0xf0ede6);
    F.b(0, 0.02, fr - sd / 2, w, 0.04, sd, 0xcfc6b4);
    for (let i = 0; i <= n; i++) {
      const u = -w / 2 + uw * i;
      F.b(u, 1.5, fr, 0.35, 3, 0.35, CONC);
      F.c(u - 0.18, u + 0.18, 0, 3, fr - 0.18, fr + 0.18);
      if (i > 0 && i < n) {
        F.b(u, 1.5, fr - sd / 2, 0.16, 3, sd, WALL);
        F.c(u - 0.08, u + 0.08, 0, 3, fr - sd, fr);
      }
    }
    for (const sg of [-1, 1]) {
      F.b(sg * (w / 2 - 0.08), 1.5, fr - sd / 2, 0.16, 3, sd, colr);
      F.c(sg * (w / 2 - 0.16), (sg * w) / 2, 0, 3, fr - sd, fr);
    }
    shops.forEach((k, i) => shopUnit(F, -w / 2 + uw * (i + 0.5), uw, fr, sd, k));
  }
  const CL = [0xe23b3b, 0xffffff, 0x3b82f6, 0xf5c518, 0x10b981, 0xec4899, 0xff9933];
  for (let i = 0; i < fl; i++) {
    const y = i * 3;
    for (let u = -w / 2 + 1.7; u <= w / 2 - 1.6; u += 3.3) {
      if (i == 0) {
        if (shops) continue;
        if (R() < 0.7) {
          L(u, 1.35, d / 2 + 0.03, 2.7, 2.5, 0.05, 0x8f969d);
          for (let r = 0; r < 6; r++) L(u, 0.3 + r * 0.4, d / 2 + 0.06, 2.7, 0.03, 0.02, 0x6b7178);
          L(u, 2.85, d / 2 + 0.08, 2.9, 0.5, 0.05, pick([0xc0392b, 0x1d4ed8, 0x1f8f4e, 0xf5c518, 0xff9933]));
        } else L(u, 1.6, d / 2 + 0.02, 1.1, 1.2, 0.04, WIN);
      } else {
        L(u, y + 1.55, d / 2 + 0.02, 1.2, 1.3, 0.04, WIN);
        if ((i + Math.round(u)) % 2 == 0) {
          L(u, y + 0.07, d / 2 + 0.6, 2.7, 0.14, 1.2, CONC);
          L(u, y + 0.62, d / 2 + 1.18, 2.7, 0.95, 0.06, RAIL);
          L(u - 1.33, y + 0.62, d / 2 + 0.6, 0.05, 0.95, 1.2, RAIL);
          L(u + 1.33, y + 0.62, d / 2 + 0.6, 0.05, 0.95, 1.2, RAIL);
          if (R() < 0.55) {
            L(u, y + 2.3, d / 2 + 0.95, 2.4, 0.02, 0.02, 0x333333);
            for (let j = 0; j < 3; j++)
              L(u - 0.7 + j * 0.6, y + 2.05, d / 2 + 0.95, 0.35, 0.45, 0.03, pick(CL));
          }
          if (R() < 0.4) L(u + 0.95, y + 0.35, d / 2 + 0.85, 0.3, 0.3, 0.3, 0x9b5a3c);
        } else if (R() < 0.5) L(u + 0.95, y + 2.45, d / 2 + 0.18, 0.65, 0.42, 0.32, 0xe8e8e8);
      }
      if (i > 0 || !shops) L(u, y + 1.55, -d / 2 - 0.02, 1.1, 1.2, 0.04, WIN);
    }
    for (let v = -d / 2 + 1.8; v <= d / 2 - 1.6; v += 3.2)
      if (i > 0) {
        L(w / 2 + 0.02, y + 1.55, v, 0.04, 1.2, 1.0, WIN);
        L(-w / 2 - 0.02, y + 1.55, v, 0.04, 1.2, 1.0, WIN);
      }
    if (i > 0) L(0, y, 0, w + 0.06, 0.14, d + 0.06, BAND);
  }
  L(0, h + 0.35, d / 2 - 0.08, w, 0.7, 0.16, colr);
  L(0, h + 0.35, -d / 2 + 0.08, w, 0.7, 0.16, colr);
  L(w / 2 - 0.08, h + 0.35, 0, 0.16, 0.7, d, colr);
  L(-w / 2 + 0.08, h + 0.35, 0, 0.16, 0.7, d, colr);
  L(-w / 4, h + 1.2, 0, 2.6, 2.4, 2.6, colr);
  L(w / 4, h + 0.85, -d / 5, 1.3, 1.4, 1.3, 0x1c1c1c);
  L(w / 4, h + 1.6, -d / 5, 0.5, 0.1, 0.5, 0x1c1c1c);
  if (w > 13) {
    L(w / 4 + 1.7, h + 0.85, -d / 5, 1.3, 1.4, 1.3, 0x1c1c1c);
    L(w / 4 + 1.7, h + 1.6, -d / 5, 0.5, 0.1, 0.5, 0x1c1c1c);
  }
  L(w / 3, h + 0.75, d / 4, 0.05, 0.8, 0.05, 0x888888);
  L(w / 3, h + 1.15, d / 4, 0.5, 0.5, 0.06, 0xdddddd);
}
// ---------- small street props (add more here) ----------
const PROPS = {
  bin: (x, z, c = 0x2e7d32) => {
    bc(x, 0.4, z, 0.5, 0.8, 0.5, c).kind = SURF.PLASTIC;
    bc(x, 0.83, z, 0.54, 0.06, 0.54, 0x1b1b1b);
    col(x - 0.25, x + 0.25, 0, 0.85, z - 0.25, z + 0.25);
  },
  cart: (x, z, top, label, bg, fg) => {
    bc(x, 0.75, z, 1.8, 0.08, 0.9, WOOD);
    for (const sx of [-0.55, 0.55])
      for (const sz of [-0.46, 0.46]) model(wheelParts(0.24, 0.05), x + sx, 0.24, z + sz);
    bc(x - 0.95, 0.85, z, 0.08, 0.08, 0.9, WOOD);
    top(x, z);
    for (const sx of [-0.85, 0.85]) bc(x + sx, 1.5, z - 0.4, 0.04, 1.5, 0.04, DARK);
    bc(x, 2.25, z, 2, 0.05, 1.2, pick([0xe23b3b, 0x2f7fbf, 0xf5c518]));
    if (label) place(sign(label, 1.8, 0.32, bg, fg), x, 1.95, z + 0.61);
    col(x - 1, x + 1, 0, 1, z - 0.5, z + 0.5);
  },
  hoard: (x, z, ry, txt, bg, fg) => {
    const W2 = 6,
      F = lframe(x, z, Math.sin(ry), Math.cos(ry));
    F.b(-2.2, 2.5, -0.1, 0.18, 5, 0.18, 0x6b7078);
    F.b(2.2, 2.5, -0.1, 0.18, 5, 0.18, 0x6b7078);
    F.b(0, 3.5, -0.15, W2 + 0.2, 2.2, 0.1, 0x444a52);
    F.pl(
      canvasPlane(512, 190, W2, 2, (g, Wc, Hc) => {
        g.fillStyle = bg;
        g.fillRect(0, 0, Wc, Hc);
        g.fillStyle = fg;
        g.textAlign = 'center';
        g.font = '700 54px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
        g.fillText(txt[0], Wc / 2, 82);
        g.font = '500 32px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
        g.fillText(txt[1], Wc / 2, 140);
      }),
      0,
      3.5,
      -0.09,
    );
    F.c(-2.3, 2.3, 0, 5, -0.25, 0.05);
  },
  cycle: (x, z) => {
    for (const s of [-0.45, 0.45]) model(wheelParts(0.31, 0.04), x, 0.31, z + s, 1);
    bc(x, 0.62, z, 0.04, 0.05, 0.85, pick([0xe23b3b, 0x1d4ed8, 0x111111]));
    bc(x, 0.82, z + 0.25, 0.12, 0.05, 0.2, 0x111111);
    bc(x, 0.95, z - 0.38, 0.5, 0.04, 0.04, 0x555555);
    col(x - 0.2, x + 0.2, 0, 1, z - 0.7, z + 0.7);
  },
  cow: (x, y, z) => {
    const from = B.l.length,
      W2 = 0xf2efe8,
      S = { kind: SURF.FABRIC },
      hd = { ...S, life: [x + 0.6, z, 1.3, 2] };
    shaped('round', x, y + 0.36, z, 1.6, 0.66, 0.76, W2, S);
    shaped('round', x - 0.1, y + 0.6, z, 0.9, 0.24, 0.5, W2, S);
    shaped('round', x + 0.66, y + 0.62, z, 0.5, 0.42, 0.36, W2, { ...S, rot: [0, 0, 0.5] });
    shaped('round', x + 0.98, y + 0.8, z, 0.5, 0.32, 0.32, W2, hd);
    shaped('round', x + 1.2, y + 0.72, z, 0.2, 0.22, 0.28, 0xd9a99a, hd);
    for (const s of [-1, 1]) {
      shaped('round', x + 0.86, y + 1.02, z + s * 0.14, 0.05, 0.22, 0.05, 0xcfc4b0, {
        ...hd,
        kind: SURF.CERAMIC,
      });
      shaped('round', x + 0.82, y + 0.84, z + s * 0.24, 0.08, 0.1, 0.2, 0xd8cdbd, hd);
      shaped('round', x + 1.06, y + 0.86, z + s * 0.15, 0.05, 0.05, 0.03, 0x111111, {
        ...hd,
        kind: SURF.CERAMIC,
      });
      shaped('round', x + 0.35, y + 0.1, z + s * 0.36, 0.6, 0.17, 0.17, W2, S);
      shaped('round', x - 0.45, y + 0.12, z + s * 0.34, 0.62, 0.22, 0.2, W2, S);
    }
    shaped('round', x - 0.25, y + 0.45, z + 0.34, 0.6, 0.38, 0.12, 0x8a6a4a, S);
    shaped('round', x + 0.2, y + 0.5, z - 0.34, 0.4, 0.3, 0.12, 0x8a6a4a, S);
    shaped('round', x - 0.82, y + 0.4, z, 0.06, 0.55, 0.06, W2, S);
    for (let i = from; i < B.l.length; i++) B.l[i].animal = 1;
    col(x - 0.8, x + 1.2, y, y + 1, z - 0.4, z + 0.4);
  },
  busStop: (x, z) => {
    for (const sx of [-1.8, 1.8]) bc(x + sx, 1.25, z + 0.6, 0.1, 2.5, 0.1, 0x6b7078);
    bc(x, 2.55, z, 4, 0.1, 1.6, 0x2f7fbf);
    bc(x, 1.4, z + 0.75, 3.6, 1.6, 0.04, GLASS, 'g');
    bc(x, 0.45, z + 0.4, 3.2, 0.08, 0.45, 0x9aa0a6);
    for (const sx of [-1.4, 1.4]) bc(x + sx, 0.22, z + 0.4, 0.08, 0.44, 0.3, 0x6b7078);
    place(sign('BUS STOP · 45 · 112 · 201', 2.8, 0.36, '#2f7fbf', '#ffffff'), x, 2.3, z - 0.81, Math.PI);
    col(x - 2, x + 2, 0, 2.5, z + 0.55, z + 0.8);
  },
  wall: (x0, z0, x1, z1, gate, name) => {
    const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const segs = gate
      ? [
          [ax ? x0 : z0, gate[0]],
          [gate[1], ax ? x1 : z1],
        ]
      : [[ax ? x0 : z0, ax ? x1 : z1]];
    for (const [a, b2] of segs) {
      if (ax) {
        box(a, 0, z0 - 0.12, b2, 1.4, z0 + 0.12, 0xd8d0c0);
        box(a, 1.4, z0 - 0.15, b2, 1.48, z0 + 0.15, 0xb8ae9c);
        col(a, b2, 0, 1.5, z0 - 0.15, z0 + 0.15);
      } else {
        box(x0 - 0.12, 0, a, x0 + 0.12, 1.4, b2, 0xd8d0c0);
        box(x0 - 0.15, 1.4, a, x0 + 0.15, 1.48, b2, 0xb8ae9c);
        col(x0 - 0.15, x0 + 0.15, 0, 1.5, a, b2);
      }
    }
    if (gate) {
      for (const g2 of gate) {
        if (ax) {
          bc(g2, 1.1, z0, 0.5, 2.2, 0.5, 0xc9a26b);
          col(g2 - 0.25, g2 + 0.25, 0, 2.2, z0 - 0.25, z0 + 0.25);
        } else {
          bc(x0, 1.1, g2, 0.5, 2.2, 0.5, 0xc9a26b);
          col(x0 - 0.25, x0 + 0.25, 0, 2.2, g2 - 0.25, g2 + 0.25);
        }
      }
      const m = (gate[0] + gate[1]) / 2,
        sn = sign(name, Math.abs(gate[1] - gate[0]) + 0.5, 0.45, '#7a1f1f', '#ffe9a8');
      if (ax) place(sn, m, 2.45, z0 + (z0 < 0 ? 0.26 : -0.26), z0 < 0 ? 0 : Math.PI);
      else place(sn, x0 + (x0 < 0 ? 0.26 : -0.26), 2.45, m, x0 < 0 ? Math.PI / 2 : -Math.PI / 2);
      if (ax) bc(m, 2.45, z0, Math.abs(gate[1] - gate[0]) + 0.6, 0.5, 0.12, 0x6b3f1f);
      else bc(x0, 2.45, m, 0.12, 0.5, Math.abs(gate[1] - gate[0]) + 0.6, 0x6b3f1f);
    }
  },
  disc: (x, z, r, c) => bc(x, 0.035, z, r, 0.01, r, c),
  /** park / canteen bench; (fx, fz) = the way a sitter faces */
  bench: (x, z, fx, fz, c = 0x8b5a2b) => {
    const F = lframe(x, z, fx, fz);
    F.b(0, 0.45, 0, 1.6, 0.06, 0.45, c);
    F.b(0, 0.78, -0.22, 1.6, 0.36, 0.05, c);
    for (const u of [-0.7, 0.7]) {
      F.b(u, 0.22, 0, 0.06, 0.44, 0.4, 0x3a3f46);
      F.b(u, 0.62, -0.22, 0.06, 0.6, 0.05, 0x3a3f46);
    }
    F.c(-0.8, 0.8, 0, 0.5, -0.25, 0.25);
  },
  /** street / park lamp post */
  lamp: (x, z, h = 4.2) => {
    drum(x, h / 2, z, 0.06, h, 'y', 0x5b6068);
    drum(x, 0.2, z, 0.12, 0.4, 'y', 0x3a3f46);
    shaped('soft', x, h + 0.07, z, 0.5, 0.12, 0.5, 0x3a3f46);
    bc(x, h - 0.02, z, 0.36, 0.06, 0.36, 0xfff7d6, 'b');
    LAMP_POSTS.push({ x, y: h, z });
    col(x - 0.1, x + 0.1, 0, h, z - 0.1, z + 0.1);
  },
};
function dog(x, z) {
  const from = B.l.length,
    B2 = 0xb5793e,
    S = { kind: SURF.FABRIC },
    hd = { ...S, life: [x + 0.25, z, 4.1, 2] };
  shaped('round', x, 0.2, z, 0.72, 0.3, 0.32, B2, S);
  shaped('round', x + 0.26, 0.27, z, 0.24, 0.26, 0.24, B2, S);
  shaped('round', x + 0.44, 0.34, z, 0.25, 0.22, 0.23, B2, hd);
  shaped('round', x + 0.58, 0.3, z, 0.17, 0.11, 0.12, 0xc89058, hd);
  shaped('round', x + 0.665, 0.33, z, 0.04, 0.04, 0.05, 0x1a1410, hd);
  for (const s of [-1, 1]) {
    shaped('round', x + 0.38, 0.45, z + s * 0.08, 0.05, 0.13, 0.08, 0x8a5a2b, hd);
    shaped('round', x + 0.54, 0.38, z + s * 0.07, 0.03, 0.03, 0.03, 0x111111, { ...hd, kind: SURF.CERAMIC });
    shaped('round', x + 0.32, 0.06, z + s * 0.12, 0.34, 0.09, 0.09, B2, S);
    shaped('round', x - 0.25, 0.09, z + s * 0.15, 0.32, 0.16, 0.12, B2, S);
  }
  shaped('round', x - 0.43, 0.14, z + 0.08, 0.3, 0.07, 0.07, B2, { ...S, life: [x - 0.3, z, 0.7, 2] });
  for (let i = from; i < B.l.length; i++) B.l[i].animal = 1;
  col(x - 0.4, x + 0.6, 0, 0.4, z - 0.2, z + 0.2);
}

export { PROPS, apt, auto, car, dog, palm, plant, scooter, tree };
