// What a person looks like: one smooth skinned mesh per person, built from tapered tubes around a small
// skeleton (core/actors.js moves the bones, core/ragdoll.js drives them with physics).
// Shapes are cached per look and level of detail; a person only adds their own colours.
import * as THREE from 'three';
import { clamp, smooth } from '../core/math.js';
import { SURF } from '../core/surface.js';

const { SKIN, HAIR, FABRIC, PLASTIC, RUBBER, PAINT, CERAMIC } = SURF;

// ---------- skeleton (bind pose: standing straight, arms down, facing +z; metres) ----------
export const HIP = 0.95,
  THIGH = 0.43, // hip joint -> knee
  SHIN = 0.395, // knee -> ankle
  ANKLE = 0.075,
  UPPER = 0.28, // shoulder -> elbow
  FORE = 0.25; // elbow -> wrist
/** [name, parent, x, y, z] in bind space; index = bone index in the mesh. l = -x, r = +x. */
export const BONES = [
  ['hips', null, 0, HIP, 0],
  ['spine', 'hips', 0, 1.08, 0],
  ['head', 'spine', 0, 1.5, 0],
];
for (const [s, sx] of [
  ['l', -1],
  ['r', 1],
])
  BONES.push(
    ['arm' + s, 'spine', sx * 0.185, 1.405, 0],
    ['elbow' + s, 'arm' + s, sx * 0.185, 1.405 - UPPER, 0],
    ['hand' + s, 'elbow' + s, sx * 0.185, 1.405 - UPPER - FORE, 0],
    ['leg' + s, 'hips', sx * 0.09, ANKLE + SHIN + THIGH, 0],
    ['knee' + s, 'leg' + s, sx * 0.09, ANKLE + SHIN, 0],
    ['foot' + s, 'knee' + s, sx * 0.09, ANKLE, 0],
  );
/** Bone name -> index. */
export const BI = Object.fromEntries(BONES.map((b, i) => [b[0], i]));

const bump = (v, w) => Math.exp(-((v / w) ** 2));

/** Collects vertices for one template. */
class Mesh {
  constructor() {
    this.pos = [];
    this.idx = [];
    this.kind = [];
    this.slot = []; // which of the person's colours
    this.tint = []; // multiplier on it
    this.si = [];
    this.sw = [];
  }
  vert(x, y, z, o) {
    const w = typeof o.w === 'function' ? o.w(x, y, z) : { [o.w]: 1 };
    const e = Object.entries(w).filter((q) => q[1] > 0.001);
    const t = e.reduce((s, q) => s + q[1], 0);
    for (let i = 0; i < 4; i++) {
      this.si.push(e[i] ? BI[e[i][0]] : 0);
      this.sw.push(e[i] ? e[i][1] / t : 0);
    }
    this.pos.push(x, y, z);
    this.kind.push(o.kind);
    this.slot.push(o.slot);
    this.tint.push(typeof o.tint === 'function' ? o.tint(x, y, z) : (o.tint ?? 1));
    return this.pos.length / 3 - 1;
  }
  /** Skin rows of points (each row a closed loop of n points) and close the ends with a fan. */
  loft(rows, o) {
    const n = rows[0].length,
      first = this.idx.length;
    const ids = rows.map((r) => r.map((p) => this.vert(p[0], p[1], p[2], o)));
    const quad = (a, b, c, d) => this.idx.push(a, b, c, b, d, c);
    for (let i = 0; i + 1 < ids.length; i++)
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        quad(ids[i][j], ids[i + 1][j], ids[i][k], ids[i + 1][k]);
      }
    for (const [row, end] of [
      [ids[0], 0],
      [ids[ids.length - 1], 1],
    ]) {
      if (o.open === 2 || (o.open === 1 && !end)) continue;
      const c = [0, 0, 0],
        pts = rows[end ? rows.length - 1 : 0];
      for (const p of pts) for (let q = 0; q < 3; q++) c[q] += p[q] / n;
      const m = this.vert(c[0], c[1], c[2], o);
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        if (end) this.idx.push(row[j], m, row[k]);
        else this.idx.push(row[j], row[k], m);
      }
    }
    // face outwards whichever way the rows ran
    let vol = 0;
    const P = this.pos,
      v = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
    const c0 = rows.flat().reduce((s, p) => s.map((q, i) => q + p[i]), [0, 0, 0]);
    const m = c0.map((q) => q / (rows.length * n));
    for (let i = first; i < this.idx.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((q) => v(this.idx[i + q]).map((r, s) => r - m[s]));
      vol +=
        a[0] * (b[1] * c[2] - b[2] * c[1]) +
        a[1] * (b[2] * c[0] - b[0] * c[2]) +
        a[2] * (b[0] * c[1] - b[1] * c[0]);
    }
    if (vol < 0)
      for (let i = first; i < this.idx.length; i += 3)
        [this.idx[i], this.idx[i + 1]] = [this.idx[i + 1], this.idx[i]];
  }
  /** Tube of ellipses. rings: [t, cu, cv, ru, rv]: along y (u = x, v = z) or along z (u = x, v = y). */
  tube(rings, n, o) {
    const pw = 2 / (o.square || 2);
    const sp = (v) => Math.sign(v) * Math.abs(v) ** pw;
    this.loft(
      rings.map(([t, cu, cv, ru, rv]) =>
        Array.from({ length: n }, (_, j) => {
          const a = ((j + 0.5) / n) * Math.PI * 2,
            u = cu + ru * sp(Math.cos(a)),
            v = cv + rv * sp(Math.sin(a));
          return o.axis === 'z' ? [u, Math.max(o.floor ?? -9, v), t] : [u, t, v];
        }),
      ),
      o,
    );
  }
  ball(x, y, z, rx, ry, rz, n, m, o) {
    const rings = [];
    for (let i = 1; i < m; i++) {
      const a = -Math.PI / 2 + (i / m) * Math.PI;
      rings.push([y + Math.sin(a) * ry, x, z, Math.cos(a) * rx, Math.cos(a) * rz]);
    }
    this.tube(rings, n, o);
  }
  /** Flat ribbon lying on the front of the body: points [x, y, z, half width]. */
  ribbon(pts, o) {
    const at = this.pos.length / 3;
    for (const [x, y, z, w] of pts) {
      this.vert(x - w, y, z, o);
      this.vert(x + w, y, z, o);
    }
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = at + i * 2,
        down = pts[i][1] > pts[i + 1][1];
      if (down) this.idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      else this.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
}

// ---------- the parts ----------
const spineW = (x, y) => {
  const s = smooth(0.98, 1.16, y),
    n = smooth(1.47, 1.55, y);
  return { hips: 1 - s, spine: s * (1 - n), head: n };
};
/** Rings of the upper body: [y, forward shift, half width, half depth]. */
function torsoRings(L) {
  const f = L.fem,
    b = L.belly || 0,
    W = L.wide || 1;
  const r = f
    ? [
        [0.93, 0, 0.158, 0.113],
        [1.0, 0, 0.145, 0.104],
        [1.07, 0, 0.127, 0.092],
        [1.15, 0.003, 0.133, 0.098],
        [1.23, 0.011, 0.149, 0.115],
        [1.29, 0.011, 0.155, 0.115],
        [1.35, 0, 0.157, 0.096],
        [1.395, -0.006, 0.17, 0.08],
        [1.422, -0.008, 0.162, 0.062],
        [1.447, -0.008, 0.108, 0.054],
        [1.475, -0.006, 0.056, 0.053],
      ]
    : [
        [0.93, 0, 0.154, 0.11],
        [1.0, 0, 0.15, 0.108],
        [1.07, 0.003, 0.148, 0.106],
        [1.15, 0.004, 0.155, 0.111],
        [1.23, 0.006, 0.166, 0.118],
        [1.29, 0.006, 0.174, 0.12],
        [1.35, 0, 0.176, 0.11],
        [1.395, -0.006, 0.184, 0.092],
        [1.424, -0.008, 0.176, 0.072],
        [1.45, -0.008, 0.122, 0.06],
        [1.48, -0.006, 0.064, 0.06],
      ];
  return r.map(([y, z, rx, rz]) => {
    const g = bump(y - 1.05, 0.14) * b;
    return [
      y,
      z + g * 0.55,
      rx * (1 + (W - 1) * (y < 1.4 ? 1 : 0.3)) + g * 0.35,
      rz * (1 + (W - 1) * 0.6) + g * 0.6,
    ];
  });
}
/** Depth of the chest surface at (x, y). */
function frontZ(rings, x, y) {
  let i = 0;
  while (i < rings.length - 2 && rings[i + 1][0] < y) i++;
  const a = rings[i],
    b = rings[i + 1],
    t = clamp((y - a[0]) / (b[0] - a[0])),
    m = (k) => a[k] + (b[k] - a[k]) * t;
  return m(1) + m(3) * Math.pow(Math.max(0, 1 - Math.abs(x / m(2)) ** 2.4), 1 / 2.4);
}

function head(m, L, hi) {
  const n = hi ? 24 : 12,
    rows = hi ? 15 : 8,
    HY = 1.618;
  // the skull: an ellipsoid pulled into a face
  const at = (i, j, grow = 0) => {
    const ph = ((i + 0.6) / (rows + 0.2)) * Math.PI, // from the chin up to the crown
      a0 = ((j + 0.5) / n) * Math.PI * 2,
      th = a0 - 0.42 * Math.sin(2 * a0 - Math.PI) * 0.5 - 0.35 * Math.cos(a0); // more points across the face
    const sy = -Math.cos(ph),
      r = Math.pow(Math.sin(ph), 0.86);
    let ux = Math.cos(th) * r,
      uz = Math.sin(th) * r;
    const low = smooth(-0.1, -0.95, sy),
      fr = smooth(-0.1, 0.8, uz);
    let x = ux * (0.0765 + grow) * (1 - low * (L.fem ? 0.36 : 0.26)) * (1 + 0.04 * bump(sy + 0.1, 0.25)),
      y = sy * (0.117 + grow),
      z = uz * (uz > 0 ? 0.093 : 0.1) * (1 + grow * 11) + 0.008;
    if (uz < 0) z *= 1 - low * 0.42; // nape
    z += low * fr * 0.012; // chin
    if (uz > 0) {
      z -= fr * 0.006 * bump(y - 0.016, 0.014) * bump(Math.abs(x) - 0.031, 0.014); // eye sockets
      z += fr * 0.004 * bump(y - 0.038, 0.012); // brow
      z += fr * 0.003 * bump(y + 0.055, 0.012) * bump(x, 0.028); // mouth
    }
    return [x, HY + y, z];
  };
  const grid = (grow) =>
    Array.from({ length: rows }, (_, i) => Array.from({ length: n }, (_, j) => at(i, j, grow)));
  const w = (x, y) => {
    const h = smooth(1.485, 1.53, y);
    return { head: h, spine: 1 - h };
  };
  m.loft(grid(0), {
    w: 'head',
    kind: SKIN,
    slot: 'sk',
    // a shaved jaw is a touch darker
    tint: (x, y, z) =>
      L.fem || y > HY - 0.028 ? 1 : 1 - 0.13 * smooth(HY - 0.028, HY - 0.06, y) * smooth(-0.02, 0.03, z),
  });
  m.tube(
    [
      [1.44, 0, -0.008, 0.058, 0.055],
      [1.48, 0, -0.004, 0.05, 0.049],
      [1.52, 0, 0.0, 0.048, 0.05],
      [1.57, 0, 0.0, 0.05, 0.056],
    ],
    hi ? 12 : 8,
    { w, kind: SKIN, slot: 'sk', tint: 0.94, open: 2 },
  );
  const H = { w: 'head' };
  const FZ = 0.101;
  // nose: narrow bridge, round tip
  m.tube(
    [
      [HY - 0.032, 0, FZ - 0.002, 0.012, 0.008],
      [HY - 0.024, 0, FZ + 0.004, 0.0155, 0.017],
      [HY - 0.013, 0, FZ + 0.003, 0.012, 0.016],
      [HY + 0.004, 0, FZ - 0.004, 0.0085, 0.012],
      [HY + 0.024, 0, FZ - 0.009, 0.0075, 0.008],
    ],
    hi ? 8 : 5,
    { ...H, kind: SKIN, slot: 'sk' },
  );
  for (const s of [-1, 1]) {
    m.ball(s * 0.0805, HY - 0.004, -0.002, 0.008, 0.027, 0.016, hi ? 8 : 5, hi ? 6 : 4, {
      ...H,
      kind: SKIN,
      slot: 'sk',
      tint: 0.94,
    });
    if (!hi) {
      m.ball(s * 0.031, HY + 0.013, FZ - 0.014, 0.011, 0.006, 0.006, 5, 3, {
        ...H,
        kind: SKIN,
        slot: 'dark',
      });
      m.ribbon(
        [
          [s * 0.031, HY + 0.036, FZ - 0.005, 0.018],
          [s * 0.031, HY + 0.03, FZ - 0.004, 0.018],
        ],
        { ...H, kind: HAIR, slot: 'hr' },
      );
      continue;
    }
    m.ball(s * 0.031, HY + 0.014, FZ - 0.0195, 0.0135, 0.0095, 0.0125, 10, 6, {
      ...H,
      kind: CERAMIC,
      slot: 'eye',
    });
    m.ball(s * 0.0305, HY + 0.014, FZ - 0.0105, 0.0062, 0.0066, 0.0045, 8, 5, {
      ...H,
      kind: CERAMIC,
      slot: 'iris',
    });
    // lids: a skin cap over the top of the eye, and a thin lower one
    m.tube(
      [
        [HY + 0.0195, s * 0.031, FZ - 0.0205, 0.0158, 0.0145],
        [HY + 0.0235, s * 0.031, FZ - 0.0215, 0.0158, 0.0138],
        [HY + 0.029, s * 0.031, FZ - 0.021, 0.013, 0.009],
      ],
      10,
      { ...H, kind: SKIN, slot: 'sk', tint: 0.86, open: 1 },
    );
    m.tube(
      [
        [HY + 0.0035, s * 0.031, FZ - 0.021, 0.013, 0.009],
        [HY + 0.0075, s * 0.031, FZ - 0.0205, 0.0155, 0.0135],
      ],
      10,
      { ...H, kind: SKIN, slot: 'sk', tint: 0.9 },
    );
    // eyebrow
    const bh = L.fem ? 0.0026 : 0.0042;
    m.loft(
      [0, 0.35, 0.7, 1].map((t) => {
        const x = s * (0.0135 + t * 0.034),
          y = HY + 0.0375 + Math.sin(t * 3) * 0.0035 - t * 0.002,
          z = FZ - 0.0015 - t * t * 0.021,
          k = bh * (1 - t * 0.55);
        return [
          [x, y - k, z],
          [x, y, z + 0.004],
          [x, y + k, z - 0.001],
          [x, y, z - 0.008],
        ];
      }),
      { ...H, kind: HAIR, slot: 'hr' },
    );
  }
  if (hi) {
    const lip = (y, hh, dz, tint) =>
      m.loft(
        [-1, -0.55, 0, 0.55, 1].map((t) => {
          const x = t * 0.0225,
            z = FZ - 0.0005 - t * t * 0.0095 + dz,
            c = y + t * t * 0.0028, // the corners turn up a little
            k = hh * (1 - Math.abs(t) * 0.8);
          return [
            [x, c - k, z - 0.002],
            [x, c, z + 0.0035],
            [x, c + k, z - 0.002],
            [x, c, z - 0.01],
          ];
        }),
        { ...H, kind: SKIN, slot: 'lip', tint },
      );
    lip(HY - 0.0515, 0.0042, 0, 0.92);
    lip(HY - 0.0595, 0.0052, -0.001, 1);
  } else
    m.ribbon(
      [
        [0, HY - 0.05, FZ + 0.002, 0.02],
        [0, HY - 0.06, FZ + 0.002, 0.018],
      ],
      { ...H, kind: SKIN, slot: 'lip' },
    );

  // hair: the same skull grown outwards, sunk under the skin where there is none
  const hairline = (x, y, z) => {
    // 1 = hair, 0 = skin. y above the head centre, z forward
    const v = y - HY,
      side = Math.abs(x) / 0.076;
    if (L.bald) return smooth(0.045, 0.02, v) * smooth(-0.075, -0.05, v) * smooth(0.02, -0.02, z);
    const front = 0.066 - 0.012 * side * side + (L.part ? 0.007 * Math.tanh(x * 45) * L.part : 0),
      nape = L.long ? -0.1 : -0.062,
      line = z > 0.035 ? front : z > 0.0 ? nape + (front - nape) * smooth(0.0, 0.035, z) * 0.98 : nape;
    const burns = L.fem ? 0 : 0.03 * bump(z - 0.016, 0.012); // sideburns
    return smooth(line - burns - 0.006, line - burns + 0.008, v);
  };
  const thick = L.bald ? 0.004 : L.long ? 0.013 : 0.011;
  const flat = grid(0),
    grown = grid(0.04);
  m.loft(
    flat.map((row, i) =>
      row.map((p, j) => {
        const q = grown[i][j],
          k = hairline(p[0], p[1], p[2]),
          l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) || 1;
        // volume on top, swept to one side; short at the temples
        const top = smooth(0.0, 0.1, p[1] - HY),
          t =
            k * thick * (0.55 + top * (1 + 0.45 * smooth(-0.02, 0.08, p[2]) + (L.part || 0) * p[0] * 5)) -
            0.016 * (1 - k);
        return [0, 1, 2].map((a) => p[a] + ((q[a] - p[a]) / l) * t);
      }),
    ),
    { ...H, kind: HAIR, slot: 'hr', tint: (x, y, z) => 0.92 + 0.16 * Math.abs(Math.sin(x * 160 + z * 40)) },
  );
  if (L.long === 1) {
    // falls behind the shoulders
    m.loft(
      [
        [1.64, -0.062, 0.076, 0.036],
        [1.58, -0.066, 0.083, 0.038],
        [1.52, -0.066, 0.086, 0.036],
        [1.45, -0.078, 0.09, 0.032],
        [1.38, -0.1, 0.088, 0.027],
        [1.31, -0.112, 0.074, 0.02],
        [1.27, -0.114, 0.05, 0.011],
      ].map(([y, z, rx, rz]) =>
        Array.from({ length: 12 }, (_, j) => {
          const a = ((j + 0.5) / 12) * Math.PI * 2;
          return [Math.cos(a) * rx, y, z + Math.sin(a) * rz + Math.abs(Math.cos(a)) * 0.02];
        }),
      ),
      {
        w: (x, y) => ({ head: smooth(1.36, 1.56, y), spine: 1 - smooth(1.36, 1.56, y) }),
        kind: HAIR,
        slot: 'hr',
        tint: (x) => 0.88 + 0.2 * Math.abs(Math.sin(x * 90)),
      },
    );
  } else if (L.long === 2)
    m.ball(0, HY + 0.035, -0.115, 0.036, 0.034, 0.03, 10, 6, { ...H, kind: HAIR, slot: 'hr' }); // bun
  if (L.beard)
    m.loft(
      flat.slice(0, Math.ceil(rows * 0.55)).map((row, i) =>
        row.map((p, j) => {
          const q = grown[i][j],
            v = p[1] - HY,
            l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) || 1,
            mouth = bump(p[0], 0.02) * bump(v + 0.054, 0.013),
            k =
              smooth(-0.026, -0.04, v - 0.03 * smooth(0.03, 0.07, Math.abs(p[0]))) *
              smooth(-0.01, 0.015, p[2]) *
              (1 - mouth);
          return [0, 1, 2].map((a) => p[a] + ((q[a] - p[a]) / l) * (0.0045 * k - 0.014 * (1 - k)));
        }),
      ),
      { ...H, kind: HAIR, slot: 'hr' },
    );
  if (L.tash || L.beard)
    for (const s of [-1, 1])
      m.loft(
        [0, 0.5, 1].map((t) => {
          const x = s * (0.001 + t * 0.027),
            y = HY - 0.041 - t * t * 0.007,
            z = FZ + 0.002 - t * t * 0.013,
            k = 0.0062 * (1 - t * 0.6) * (L.boss ? 1.35 : 1);
          return [
            [x, y - k, z],
            [x, y, z + 0.006],
            [x, y + k, z],
            [x, y, z - 0.008],
          ];
        }),
        { ...H, kind: HAIR, slot: 'hr' },
      );
  if (L.specs)
    for (const s of [-1, 1]) {
      const rim = (r, k) =>
        Array.from({ length: 12 }, (_, j) => {
          const a = (j / 12) * Math.PI * 2;
          return [
            s * 0.032 + Math.cos(a) * 0.0215 * r,
            HY + 0.013 + Math.sin(a) * 0.0165 * r,
            FZ + 0.006 + k - Math.abs(Math.cos(a)) * 0.004,
          ];
        });
      m.loft([rim(1, 0), rim(1.1, 0.002), rim(1.1, -0.003), rim(1, -0.003)], {
        ...H,
        kind: PLASTIC,
        slot: 'specs',
        open: 2,
      });
      m.loft(
        [
          [s * 0.055, FZ + 0.001],
          [s * 0.074, 0.05],
          [s * 0.08, 0.0],
        ].map(([x, z]) => [
          [x, HY + 0.014, z],
          [x + s * 0.002, HY + 0.017, z],
          [x, HY + 0.02, z],
        ]),
        { ...H, kind: PLASTIC, slot: 'specs' },
      );
      if (s > 0)
        m.tube(
          [
            [HY + 0.014, 0, FZ + 0.009, 0.012, 0.002],
            [HY + 0.018, 0, FZ + 0.009, 0.012, 0.002],
          ],
          6,
          { ...H, kind: PLASTIC, slot: 'specs' },
        );
    }
}

function arms(m, L, hi) {
  const n = hi ? 10 : 6,
    W = 1 + ((L.wide || 1) - 1) * 0.7,
    k = L.fem ? 0.84 : 1;
  for (const [s, sx] of [
    ['l', -1],
    ['r', 1],
  ]) {
    const X = sx * 0.185,
      A = 'arm' + s,
      E = 'elbow' + s,
      Hd = 'hand' + s;
    const w = (x, y) => {
      const top = smooth(1.36, 1.46, y) * 0.55 * smooth(0.03, -0.02, (x - X) * sx),
        el = smooth(1.165, 1.085, y),
        wr = smooth(0.905, 0.865, y);
      return { spine: top, [A]: (1 - top) * (1 - el), [E]: el * (1 - wr), [Hd]: el * wr };
    };
    const q = k * W;
    const up = [
      [1.432, X - sx * 0.022, -0.006, 0.014 * q, 0.02 * q],
      [1.427, X - sx * 0.016, -0.006, 0.03 * q, 0.036 * q],
      [1.408, X - sx * 0.009, -0.004, 0.044 * q, 0.049 * q],
      [1.365, X - sx * 0.003, -0.001, 0.049 * q, 0.053 * q],
      [1.28, X, 0.002, 0.046 * q, 0.051 * q],
      [1.2, X, 0.002, 0.043 * q, 0.047 * q],
    ];
    if (L.half) {
      m.tube([...up, [1.17, X, 0.002, 0.049 * q, 0.052 * q]], n, { w, kind: FABRIC, slot: 'sh' });
      m.tube(
        [
          [1.2, X, 0, 0.036 * q, 0.039 * q],
          [1.125, X, 0, 0.034 * q, 0.036 * q],
          [1.05, X, 0.002, 0.035 * q, 0.037 * q],
          [0.96, X, 0.002, 0.028 * q, 0.031 * q],
          [0.885, X, 0, 0.021 * q, 0.027 * q],
          [0.86, X, 0, 0.019 * q, 0.028 * q],
        ],
        n,
        { w, kind: SKIN, slot: 'sk' },
      );
    } else {
      m.tube(
        [
          ...up,
          [1.125, X, 0, 0.042 * q, 0.046 * q],
          [1.05, X, 0.002, 0.041 * q, 0.043 * q],
          [0.96, X, 0.002, 0.035 * q, 0.038 * q],
          [0.905, X, 0, 0.03 * q, 0.035 * q],
          [0.888, X, 0, 0.031 * q, 0.036 * q],
          [0.876, X, 0, 0.03 * q, 0.035 * q],
        ],
        n,
        { w, kind: FABRIC, slot: 'sh', tint: (x, y) => (y < 0.9 && !L.kurta ? 0.9 : 1) },
      );
      m.tube(
        [
          [0.9, X, 0, 0.02 * q, 0.026 * q],
          [0.855, X, 0, 0.018 * q, 0.028 * q],
        ],
        n,
        { w, kind: SKIN, slot: 'sk' },
      );
    }
    // hand: palm facing the thigh, thumb forward, fingers a little curled
    const o = { w: Hd, kind: SKIN, slot: 'sk' };
    m.tube(
      [
        [0.872, X, 0, 0.017, 0.026],
        [0.845, X, 0.002, 0.0165, 0.035],
        [0.81, X, 0.003, 0.0145, 0.041],
        [0.785, X - sx * 0.002, 0.003, 0.0115, 0.039],
      ],
      hi ? 10 : 6,
      { ...o, square: 2.6 },
    );
    const fingers = hi ? [-0.027, -0.008, 0.012, 0.031] : [0.002];
    fingers.forEach((z, i) => {
      const len = hi ? [0.062, 0.078, 0.082, 0.072][i] : 0.075,
        r = hi ? 0.0088 : 0.036;
      const row = (t, c, rr) => [
        0.792 - t * len,
        X - sx * (0.002 + c),
        z + 0.001 * i,
        rr,
        hi ? rr * 1.05 : r,
      ];
      m.tube(
        [row(0, 0, 0.0095), row(0.5, 0.008, 0.0088), row(0.88, 0.021, 0.0075), row(1, 0.025, 0.004)],
        6,
        o,
      );
    });
    if (hi)
      m.loft(
        [
          [0.852, 0.026, 0.012, 0],
          [0.826, 0.048, 0.0115, 0.003],
          [0.8, 0.06, 0.0095, 0.007],
          [0.784, 0.064, 0.005, 0.01],
        ].map(([y, z, r, c]) =>
          Array.from({ length: 6 }, (_, j) => {
            const a = (j / 6) * Math.PI * 2;
            return [X - sx * c + Math.cos(a) * r, y + Math.sin(a) * r * 0.35, z + Math.sin(a) * r];
          }),
        ),
        o,
      );
    if (L.watch && sx < 0)
      m.tube(
        [
          [0.898, X, 0, 0.0335 * q, 0.0385 * q],
          [0.915, X, 0, 0.0335 * q, 0.0385 * q],
        ],
        n,
        { w: E, kind: PLASTIC, slot: 'dark' },
      );
  }
}

function legs(m, L, hi) {
  const n = hi ? 12 : 7,
    f = L.fem,
    W = 1 + ((L.wide || 1) - 1) * 0.6,
    slim = L.kurta ? 0.84 : 1;
  const hipW = (x, y) => {
    const d = smooth(0.96, 0.8, y),
      r = smooth(-0.05, 0.05, x);
    return { hips: 1 - d * 0.85, legl: d * 0.85 * (1 - r), legr: d * 0.85 * r };
  };
  const tucked = !L.kurta && !L.tee;
  const kd = tucked ? 1 : 0.86;
  const hw = (f ? 1.04 : 1) * kd;
  m.tube(
    [
      ...(tucked
        ? [[1.015, 0, 0.002 + (L.belly || 0) * 0.35, 0.153 * W, 0.111 * W + (L.belly || 0) * 0.35]]
        : []),
      [0.96, 0, 0, 0.158 * W * hw, 0.114 * W * kd],
      [0.9, 0, -0.004, 0.166 * W * hw, 0.118 * W * kd],
      [0.85, 0, -0.004, 0.166 * W * hw, 0.114 * W * kd],
      [0.81, 0, -0.002, 0.14 * W, 0.098 * W],
      [0.785, 0, 0, 0.09 * W, 0.07 * W],
    ],
    hi ? 16 : 9,
    { w: hipW, kind: FABRIC, slot: 'pa', square: 2.4 },
  );
  for (const [s, sx] of [
    ['l', -1],
    ['r', 1],
  ]) {
    const X = sx * 0.09,
      g = 'leg' + s,
      kn = 'knee' + s,
      ft = 'foot' + s;
    const w = (x, y) => {
      const h = smooth(0.84, 0.97, y),
        k = smooth(0.535, 0.415, y);
      return { hips: h, [g]: (1 - h) * (1 - k), [kn]: k };
    };
    const q = (f ? 0.96 : 1) * W;
    m.tube(
      [
        [0.93, X * 0.9, 0, 0.07 * q, 0.092 * q],
        [0.86, X, 0, 0.083 * q, 0.098 * q],
        [0.78, X, 0.002, 0.083 * q, 0.094 * q],
        [0.68, X, 0.004, 0.074 * q, 0.082 * q],
        [0.57, X, 0.006, 0.063 * q, 0.069 * q],
        [0.5, X, 0.007, 0.058 * q * slim, 0.064 * q * slim],
        [0.44, X, 0.004, 0.057 * q * slim, 0.063 * q * slim],
        [0.34, X, -0.006, 0.058 * q * slim, 0.064 * q * slim],
        [0.22, X, -0.004, 0.052 * q * slim, 0.057 * q * slim],
        [0.12, X, 0.0, 0.051 * q * slim, 0.058 * q * slim],
        [0.07, X, 0.004, 0.053 * q * slim, 0.064 * q * slim],
      ],
      n,
      {
        w,
        kind: FABRIC,
        slot: 'pa',
        tint: (x, y) => 1 - 0.05 * bump(y - 0.47, 0.03) - 0.06 * bump(y - 0.1, 0.03),
      },
    );
    m.tube(
      [
        [0.12, X, 0, 0.034, 0.036],
        [0.06, X, 0.0, 0.032, 0.036],
      ],
      7,
      { w: ft, kind: FABRIC, slot: 'dark', open: 2 },
    );
    const shoe = (floor, h, grow) => [
      [-0.068, X, 0.03 * h, 0.018 + grow, 0.024 * h + 0.002],
      [-0.058, X, 0.036 * h, 0.03 + grow, 0.036 * h + 0.004],
      [-0.03, X, 0.042 * h, 0.034 + grow, 0.045 * h + 0.004],
      [0.02, X, 0.042 * h, 0.035 + grow, 0.05 * h + 0.004],
      [0.07, X, 0.034 * h, 0.039 + grow, 0.037 * h + 0.004],
      [0.12, X + sx * 0.002, 0.028 * h, 0.043 + grow, 0.028 * h + 0.004],
      [0.165, X + sx * 0.001, 0.026 * h, 0.036 + grow, 0.022 * h + 0.003],
      [0.19, X - sx * 0.002, 0.024 * h, 0.018 + grow, 0.014 * h + 0.002],
    ];
    m.tube(shoe(0.012, 1, 0), hi ? 10 : 6, {
      w: ft,
      axis: 'z',
      floor: 0.012,
      kind: PAINT,
      slot: 'shoe',
      square: 2.3,
    });
    m.tube(
      shoe(0, 0.22, 0.004).map((r) => [r[0] * 1.03, r[1], 0.008, r[3], 0.0085]),
      hi ? 10 : 6,
      { w: ft, axis: 'z', kind: RUBBER, slot: 'sole', square: 6 },
    );
  }
}

function torso(m, L, hi) {
  const R = torsoRings(L),
    n = hi ? 18 : 10;
  const rows = R.map(([y, z, rx, rz]) => [y, 0, z, rx, rz]);
  const tucked = !L.kurta && !L.tee,
    W = L.wide || 1;
  if (tucked) rows[0] = [0.96, 0, 0, rows[1][3] * 0.85, rows[1][4] * 0.85];
  if (L.kurta) {
    // long shirt: flares below the waist and swings with the thighs
    const F = L.fem ? 1 : 0.94;
    rows.splice(
      0,
      2,
      [0.6, 0, 0, 0.21 * F, 0.15 * F],
      [0.7, 0, 0, 0.206 * F, 0.146 * F],
      [0.82, 0, 0, 0.202 * F, 0.14 * F],
      [0.93, 0, 0, 0.18, 0.127],
      [1.0, 0, 0, 0.15, 0.11],
    );
  } else if (L.tee)
    rows.splice(0, 1, [0.865, 0, -0.002, 0.176 * W, 0.128 * W], [0.93, 0, 0, 0.17 * W, 0.123 * W]);
  const w = (x, y, z) => {
    const b = spineW(x, y, z);
    if (y > 0.9) return b;
    const d = smooth(0.92, 0.6, y) * 0.75,
      r = smooth(-0.09, 0.09, x);
    return { hips: 1 - d, legl: d * (1 - r), legr: d * r };
  };
  m.tube(rows, n, {
    w,
    kind: FABRIC,
    slot: 'sh',
    square: 2.35,
    // soft folds and a darker armpit
    tint: (x, y) =>
      1 -
      0.05 * Math.abs(Math.sin(y * 34 + x * 9)) * (y < 1.2 ? 1 : 0.4) -
      0.07 * bump(y - 1.31, 0.06) * smooth(0.1, 0.17, Math.abs(x)),
  });
  // collar
  const cz = -0.006;
  if (L.tee || L.fem)
    m.tube(
      [
        [1.462, 0, cz, 0.071, 0.064],
        [1.478, 0, cz, 0.061, 0.058],
      ],
      n,
      { w: 'spine', kind: FABRIC, slot: 'sh', tint: 0.86, open: 2 },
    );
  else {
    m.tube(
      [
        [1.452, 0, cz, 0.079, 0.071],
        [1.478, 0, cz - 0.001, 0.07, 0.063],
        [1.499, 0, cz - 0.004, 0.061, 0.055],
        [1.49, 0, cz - 0.003, 0.057, 0.051],
      ],
      n,
      { w: 'spine', kind: FABRIC, slot: 'sh', tint: 0.95, open: 2 },
    );
    if (hi)
      for (const s of [-1, 1])
        m.loft(
          [
            [s * 0.012, 1.486, 0.053, 0.008],
            [s * 0.03, 1.462, 0.071, 0.017],
            [s * 0.042, 1.437, 0.08, 0.004],
          ].map(([x, y, z, k]) => [
            [x - k, y - 0.003, z + 0.004],
            [x + k, y + 0.005, z - 0.003],
            [x, y, z - 0.012],
          ]),
          { w: 'spine', kind: FABRIC, slot: 'sh', tint: 0.97 },
        );
  }
  const front = (x, y, e = 0.003) => frontZ(R, x, y) + e;
  const line = (x0, y0, x1, y1, w2, e, k = 6) =>
    Array.from({ length: k + 1 }, (_, i) => {
      const t = i / k,
        x = x0 + (x1 - x0) * t,
        y = y0 + (y1 - y0) * t;
      return [x, y, front(x, y, e), typeof w2 === 'function' ? w2(t) : w2];
    });
  if (tucked) {
    const [, , z, rx, rz] = rows[1];
    m.tube(
      [
        [0.988, 0, z, rx + 0.007, rz + 0.007],
        [1.019, 0, z, rx + 0.006, rz + 0.006],
      ],
      n,
      { w: 'hips', kind: PLASTIC, slot: 'belt', square: 2.35, open: 2 },
    );
    if (hi) {
      m.ribbon(
        [
          [0, 1.018, front(0, 1.0, 0.01), 0.018],
          [0, 0.99, front(0, 1.0, 0.01), 0.018],
        ],
        { w: 'hips', kind: SURF.METAL, slot: 'metal' },
      );
      m.ribbon(line(0, 1.44, 0, 1.02, 0.013, 0.002), { w: spineW, kind: FABRIC, slot: 'sh', tint: 0.93 });
      for (let i = 0; i < 5; i++) {
        const y = 1.4 - i * 0.08;
        m.ribbon(
          [
            [0, y + 0.005, front(0, y, 0.0035), 0.005],
            [0, y - 0.005, front(0, y, 0.0035), 0.005],
          ],
          { w: spineW, kind: PLASTIC, slot: 'sh', tint: 0.6 },
        );
      }
      m.ribbon(line(0.085, 1.31, 0.085, 1.21, 0.034, 0.0035, 3), {
        w: 'spine',
        kind: FABRIC,
        slot: 'sh',
        tint: 0.93,
      });
    }
  } else if (L.kurta && hi)
    m.ribbon(line(0, 1.45, 0, 1.16, 0.014, 0.003), { w: spineW, kind: FABRIC, slot: 'sh', tint: 0.72 });
  if (L.dupatta && hi)
    for (const s of [-1, 1])
      m.loft(
        [
          [0.075, 1.0, 0.012, 0.04],
          [0.082, 1.1, 0.012, 0.04],
          [0.082, 1.22, 0.012, 0.038],
          [0.074, 1.33, 0.012, 0.034],
          [0.066, 1.41, 0.013, 0.028],
        ]
          .map(([x, y, e, k]) => {
            const a = front(s * (x - k), y, e),
              b = front(s * (x + k), y, e);
            return [
              [s * (x - k), y, a],
              [s * x, y, (a + b) / 2 + 0.008],
              [s * (x + k), y, b],
              [s * x, y, (a + b) / 2 - 0.02],
            ];
          })
          .concat([
            [
              [s * 0.05, 1.475, -0.04],
              [s * 0.066, 1.476, -0.03],
              [s * 0.09, 1.46, -0.02],
              [s * 0.066, 1.44, -0.04],
            ],
          ]),
        { w: spineW, kind: FABRIC, slot: 'pa', tint: 1.1 },
      );
  if (L.tie)
    m.ribbon(
      line(0, 1.468, 0, 1.06, (t) => (t < 0.06 ? 0.018 : 0.015 + t * 0.026), 0.008, 10),
      { w: spineW, kind: FABRIC, slot: 'tie' },
    );
  if (L.badge) {
    for (const s of [-1, 1])
      m.ribbon(line(s * 0.062, 1.452, s * 0.004, 1.19, 0.0055, 0.006), {
        w: 'spine',
        kind: FABRIC,
        slot: 'lanyard',
      });
    m.ribbon(line(0, 1.195, 0, 1.1, 0.031, 0.009, 2), { w: 'spine', kind: PLASTIC, slot: 'card' });
    if (hi) m.ribbon(line(0, 1.18, 0, 1.14, 0.014, 0.0105, 1), { w: 'spine', kind: PLASTIC, slot: 'sk' });
  }
  if (L.bag) {
    // backpack with straps: part of the body, so it goes wherever they go
    m.loft(
      [
        [0.98, 0.13, 0.04],
        [1.0, 0.15, 0.062],
        [1.15, 0.155, 0.075],
        [1.32, 0.15, 0.062],
        [1.41, 0.12, 0.036],
        [1.425, 0.09, 0.018],
      ].map(([y, rx, rz]) =>
        Array.from({ length: hi ? 14 : 8 }, (_, j) => {
          const a = ((j + 0.5) / (hi ? 14 : 8)) * Math.PI * 2,
            sp = (v) => Math.sign(v) * Math.abs(v) ** 0.6;
          return [
            rx * sp(Math.cos(a)) * (L.bag === 2 ? 1.25 : 1),
            y,
            -0.165 + (L.bag === 2 ? -0.05 : 0) + rz * sp(Math.sin(a)) * (L.bag === 2 ? 1.7 : 1),
          ];
        }),
      ),
      { w: 'spine', kind: FABRIC, slot: 'bag' },
    );
    if (hi)
      for (const s of [-1, 1])
        m.loft(
          [
            [0.105, 1.41, -0.09],
            [0.1, 1.458, -0.01],
            [0.108, 1.41, front(0.108, 1.41, 0.004)],
            [0.125, 1.28, front(0.125, 1.28, 0.004)],
            [0.142, 1.14, front(0.142, 1.14, 0.002)],
            [0.158, 1.08, -0.03],
          ].map(([x, y, z]) => [
            [s * (x - 0.019), y, z],
            [s * x, y + 0.004, z + 0.005],
            [s * (x + 0.019), y, z - 0.004],
            [s * x, y - 0.004, z - 0.006],
          ]),
          { w: 'spine', kind: FABRIC, slot: 'bag', tint: 0.85 },
        );
  }
  if (L.cap) {
    const y = 1.655;
    m.tube(
      [
        [y, 0, -0.002, 0.088, 0.107],
        [y + 0.045, 0, -0.006, 0.087, 0.105],
        [y + 0.075, 0, -0.008, 0.07, 0.084],
        [y + 0.092, 0, -0.008, 0.03, 0.036],
      ],
      n,
      { w: 'head', kind: FABRIC, slot: 'cap', open: 1 },
    );
    m.loft(
      [-1, -0.5, 0, 0.5, 1].map((t) => {
        const x = t * 0.072,
          z = 0.09 - t * t * 0.045;
        return [
          [x, y + 0.006, z],
          [x, y - 0.006 - 0.004 * (1 - t * t), z + 0.055 * (1 - t * t * 0.7)],
          [x, y - 0.002, z],
        ];
      }),
      { w: 'head', kind: FABRIC, slot: 'cap', tint: 0.8 },
    );
  }
  if (L.helmet) {
    m.ball(0, 1.635, -0.004, 0.118, 0.13, 0.14, n, 9, { w: 'head', kind: PAINT, slot: 'cap' });
    m.ball(0, 1.63, 0.045, 0.1, 0.05, 0.1, n, 6, { w: 'head', kind: SURF.WINDOW, slot: 'dark' });
  }
}

// ---------- templates and colours ----------
const cache = new Map();
/** Shape for a look at a detail level (2 near, 1 far), shared between everyone who has it. */
function template(L, hi) {
  const key = JSON.stringify(L) + hi;
  let t = cache.get(key);
  if (t) return t;
  const m = new Mesh();
  torso(m, L, hi);
  legs(m, L, hi);
  arms(m, L, hi);
  head(m, L, hi);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(m.kind, 1));
  g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(m.si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(m.sw, 4));
  g.setIndex(m.idx);
  g.computeVertexNormals();
  t = {
    g,
    slot: m.slot,
    tint: m.tint,
    ball: new THREE.Sphere(new THREE.Vector3(0, 0.88, 0), 1.35),
    key,
    users: 0,
  };
  cache.set(key, t);
  return t;
}
const C = new THREE.Color();
/**
 * Mesh geometry for one person. c: { sh, pa, sk, hr } + optional shoe, bag, cap colours.
 * look: see lookOf().
 */
export function figureGeometry(c, look, hi) {
  const t = template(look, hi),
    g = new THREE.BufferGeometry();
  for (const k in t.g.attributes) g.setAttribute(k, t.g.attributes[k]);
  g.setIndex(t.g.index);
  g.boundingSphere = t.ball;
  const table = {
    dark: 0x17181b,
    eye: 0xf3efe8,
    iris: 0x1d120b,
    belt: 0x2a2016,
    metal: 0xb8bdc2,
    tie: 0xb91c1c,
    lanyard: 0x1d4ed8,
    card: 0xf8fafc,
    specs: 0x141414,
    shoe: 0x1c1613,
    sole: 0x0e0e0e,
    bag: 0x1f2937,
    cap: 0x23395d,
    ...c,
  };
  C.setHex(c.sk);
  table.lip = C.lerp(new THREE.Color(0x8a3a34), 0.4).getHex();
  const rgb = {};
  for (const k in table) if (typeof table[k] === 'number') rgb[k] = new THREE.Color(table[k]).toArray();
  const col = new Uint8Array(t.slot.length * 3);
  t.slot.forEach((s, i) => {
    for (let k = 0; k < 3; k++) col[i * 3 + k] = Math.min(255, rgb[s][k] * t.tint[i] * 255);
  });
  g.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
  t.users++;
  g.userData.shape = t;
  return g;
}
/** Give a figureGeometry() back: its colours go, the shape too once nobody wears it. */
export function dropFigure(g) {
  const t = g.userData.shape;
  if (--t.users) {
    for (const k in t.g.attributes) g.deleteAttribute(k);
    g.setIndex(null);
  } else cache.delete(t.key);
  g.dispose();
}

/** Turn the loose options used around the code base into a full look (rnd: 0..1 function for the variety). */
export function lookOf(c, o = {}, rnd = Math.random) {
  const fem = o.fem ?? !!c.longH;
  const L = {
    fem: +fem,
    long: fem ? (o.long ?? (rnd() < 0.62 ? 1 : 2)) : 0,
    kurta: +!!c.kurta,
    half: +(o.half ?? (c.kurta ? fem && rnd() < 0.4 : rnd() < 0.45)),
    tee: +(o.tee ?? (!c.kurta && !o.tie && (fem ? rnd() < 0.55 : rnd() < 0.28))),
    part: rnd() < 0.5 ? 1 : -1,
    badge: +!o.noBadge,
  };
  if (L.tee && !fem) L.half = 1;
  if (!fem) {
    L.beard = +(o.beard ?? rnd() < 0.24);
    L.tash = +(o.tash ?? (!L.beard && rnd() < 0.3));
  }
  if (fem && c.kurta) L.dupatta = +(rnd() < 0.6);
  L.specs = +(o.specs ?? rnd() < 0.2);
  L.watch = +(rnd() < 0.5);
  for (const k of ['bald', 'boss', 'tie', 'cap', 'helmet']) if (o[k]) L[k] = 1;
  if (o.bag) L.bag = o.bigBag ? 2 : 1;
  if (o.wide) L.wide = o.wide;
  L.belly = o.belly ?? (fem ? 0 : [0, 0, 0.02, 0.045][(rnd() * 4) | 0]);
  return L;
}
