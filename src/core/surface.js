// The surface shader: every solid thing in the city is drawn with it.
//   - procedural textures (brick, concrete, asphalt, wood, fabric, skin...) from one texture array,
//     built at boot: albedo detail, bump and roughness come from a single fetch (cheap on phones)
//   - sun + shadow map, soft sky/ground light, ceiling light indoors, street lamps, muzzle flash
//   - reflections from a live cube of the surroundings (box-projected indoors), wet patches outdoors
//   - drifting cloud shadows, distance + height fog, filmic tone curve
// A colour picks its material automatically (surfaceFor). Pass a kind from SURF to force one.
import * as THREE from 'three';
import { ENV, ENV_GLSL, LAMPS } from './env.js';
import { Q } from './gfx.js';

// kind: [texture layer, metres per repeat, albedo detail, bump, roughness, metalness, reflect, flags]
// flags: 1 = ground (gets wet patches), 2 = grain runs along the long side, 4 = leaf (moves in wind), 8 = glows
const DEFS = {
  PLASTER: [0, 2.4, 0.9, 0.5, 0.92, 0, 0.25, 0],
  CONCRETE: [1, 2.6, 0.8, 0.5, 0.88, 0, 0.35, 0],
  ASPHALT: [2, 2.2, 1, 1, 0.9, 0, 0.5, 1],
  PAVING: [3, 1.6, 1, 1, 0.82, 0, 0.5, 1],
  WOOD: [4, 1.1, 1, 0.6, 0.5, 0, 0.6, 2],
  FABRIC: [5, 0.16, 0.8, 0.7, 0.95, 0, 0.1, 0],
  METAL: [6, 0.6, 0.5, 0.25, 0.36, 0.75, 1, 2],
  PAINT: [7, 1, 0.12, 0.06, 0.22, 0.1, 1, 0],
  PLASTIC: [7, 0.25, 0.3, 0.3, 0.5, 0, 0.6, 0],
  GRASS: [8, 1.8, 1, 1, 1, 0, 0, 0],
  LEAF: [9, 0.9, 1, 1, 0.8, 0, 0.2, 4],
  CARPET: [10, 1, 0.8, 0.8, 1, 0, 0, 0],
  TILE: [11, 1.2, 0.7, 0.5, 0.16, 0, 1, 0],
  SKIN: [12, 0.35, 0.25, 0.25, 0.58, 0, 0.35, 0],
  HAIR: [13, 0.14, 0.8, 0.8, 0.55, 0, 0.4, 0],
  CEILING: [14, 1.2, 0.7, 0.4, 0.95, 0, 0, 0],
  RUBBER: [7, 0.2, 0.5, 0.6, 0.85, 0, 0.2, 0],
  BRICK: [15, 1.2, 1, 1, 0.9, 0, 0.2, 0],
  SOIL: [2, 1.5, 0.7, 1, 1, 0, 0, 1],
  WINDOW: [7, 1, 0.05, 0.03, 0.06, 0.3, 1, 0],
  TOWER: [16, 12, 1, 0, 0.6, 0, 0.6, 0], // far skyline: a wall of windows, lit at night
  CERAMIC: [7, 0.5, 0.1, 0.05, 0.25, 0, 0.9, 0],
  GLOW: [7, 1, 0, 0, 0.3, 0, 0.3, 8], // lamps
};
const NAMES = Object.keys(DEFS);
/** Surface kinds by name: SURF.WOOD etc. */
export const SURF = Object.fromEntries(NAMES.map((n, i) => [n, i]));

// ---------- textures ----------
const S = 256;
const hash = (x, y, s) => {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Tileable value noise, `cells` per tile, as a Float32Array(S*S). */
function noise(cx, cy, seed) {
  const out = new Float32Array(S * S),
    g = new Float32Array(cx * cy);
  for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) g[j * cx + i] = hash(i, j, seed);
  for (let y = 0; y < S; y++) {
    const fy = (y / S) * cy,
      j = fy | 0,
      v = fy - j,
      sv = v * v * (3 - 2 * v),
      a = j * cx,
      b = ((j + 1) % cy) * cx;
    for (let x = 0; x < S; x++) {
      const fx = (x / S) * cx,
        i = fx | 0,
        u = fx - i,
        su = u * u * (3 - 2 * u),
        i1 = (i + 1) % cx;
      const p = g[a + i] + (g[a + i1] - g[a + i]) * su,
        q = g[b + i] + (g[b + i1] - g[b + i]) * su;
      out[y * S + x] = p + (q - p) * sv;
    }
  }
  return out;
}
function fbm(c, oct, seed, cy = c) {
  const out = new Float32Array(S * S);
  let a = 0.5,
    t = 0;
  for (let o = 0; o < oct; o++, a *= 0.55, c *= 2, cy *= 2) {
    const n = noise(Math.min(c, S), Math.min(cy, S), seed + o);
    for (let i = 0; i < n.length; i++) out[i] += n[i] * a;
    t += a;
  }
  for (let i = 0; i < out.length; i++) out[i] /= t;
  return out;
}
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Each layer: fn(x, y in 0..1, i) -> [height 0..1, albedo multiplier around 0.5, roughness offset around 0.5] */
function layers() {
  const f4 = fbm(4, 5, 1),
    f8 = fbm(8, 5, 11),
    f3 = fbm(3, 4, 21),
    fine = noise(128, 128, 31),
    mid = noise(64, 64, 41),
    pix = noise(256, 256, 51),
    grain = fbm(48, 3, 61, 3),
    ring = fbm(5, 3, 71, 2),
    hair = fbm(96, 2, 81, 3);
  // distance to the nearest mortar line of a w x h running bond, plus a per-brick random
  const bond = (x, y, nx, ny, shift, gap) => {
    const r = Math.floor(y * ny),
      xx = (x * nx + (r % 2 ? shift : 0)) % nx,
      c = Math.floor(xx),
      fx = xx - c,
      fy = y * ny - r;
    const d = Math.min(Math.min(fx, 1 - fx) / nx, Math.min(fy, 1 - fy) / ny);
    return [smooth(gap * 0.4, gap, d), hash(c, r, 7)];
  };
  return [
    (x, y, i) => [
      0.5 + (f8[i] - 0.5) * 0.5 + (fine[i] - 0.5) * 0.12,
      0.5 + (f4[i] - 0.5) * 0.3 + (fine[i] - 0.5) * 0.05,
      0.5,
    ], // plaster
    (x, y, i) => {
      const pit = smooth(0.8, 0.88, mid[i]) * 0.35;
      return [
        0.6 - pit + (fine[i] - 0.5) * 0.2,
        0.5 + (f4[i] - 0.5) * 0.3 - pit * 0.1 + (pix[i] - 0.5) * 0.07,
        0.5,
      ];
    }, // concrete
    (x, y, i) => {
      const crack = 1 - smooth(0.004, 0.018, Math.abs(f3[i] - 0.52)),
        st = pix[i] * 0.55 + fine[i] * 0.45;
      return [
        st * 0.8 - crack * 0.6,
        0.38 + st * 0.26 + (f4[i] - 0.5) * 0.3 - crack * 0.25,
        0.5 - (f4[i] - 0.5) * 0.4,
      ];
    }, // asphalt
    (x, y, i) => {
      const [m, r] = bond(x, y, 4, 8, 0.5, 0.007);
      return [
        m * 0.8 + fine[i] * 0.12,
        0.3 + m * 0.2 + (r - 0.5) * 0.14 * m + (f8[i] - 0.5) * 0.2,
        0.62 - m * 0.14,
      ];
    }, // paving
    (x, y, i) => {
      const plank = Math.floor(y * 4),
        k = hash(plank, 3, 9),
        g = 0.5 + 0.5 * Math.sin((ring[i] * 9 + y * 22 + k * 40) * 2.2),
        gap = smooth(0, 0.012, Math.min((y * 4) % 1, 1 - ((y * 4) % 1)) / 4);
      return [
        0.5 * gap + g * 0.12 + 0.2,
        0.36 +
          g * 0.12 +
          (k - 0.5) * 0.12 +
          (grain[(i % S) * S + ((i / S) | 0)] - 0.5) * 0.2 -
          (1 - gap) * 0.2,
        0.5 + g * 0.1,
      ];
    }, // wood
    (x, y, i) => {
      const a = Math.sin(x * Math.PI * 64),
        b = Math.sin(y * Math.PI * 64),
        w = (Math.floor(x * 32) + Math.floor(y * 32)) % 2 ? Math.abs(a) : Math.abs(b);
      return [w, 0.42 + w * 0.12 + (mid[i] - 0.5) * 0.1, 0.5];
    }, // fabric weave
    (x, y, i) => [
      grain[(i % S) * S + ((i / S) | 0)],
      0.5 + (grain[(i % S) * S + ((i / S) | 0)] - 0.5) * 0.3,
      0.5 + (f8[i] - 0.5) * 0.5,
    ], // brushed metal
    (x, y, i) => [fine[i], 0.5 + (f8[i] - 0.5) * 0.25, 0.5 + (f8[i] - 0.5) * 0.4], // plastic / paint
    (x, y, i) => {
      const b = pix[i] * 0.5 + fine[i] * 0.5;
      return [b, 0.3 + b * 0.36 + (f8[i] - 0.5) * 0.35, 0.5];
    }, // grass
    (x, y, i) => {
      const b = smooth(0.35, 0.65, mid[i]);
      return [b, 0.28 + b * 0.32 + (fine[i] - 0.5) * 0.2, 0.55 - b * 0.15];
    }, // leaves
    (x, y, i) => {
      const e = Math.min((x * 2) % 1, 1 - ((x * 2) % 1), (y * 2) % 1, 1 - ((y * 2) % 1)),
        q = (Math.floor(x * 2) + Math.floor(y * 2)) % 2,
        rib = 0.5 + 0.5 * Math.sin((q ? x : y) * Math.PI * 128);
      return [
        rib * 0.6 + pix[i] * 0.4,
        0.44 + rib * 0.05 + (pix[i] - 0.5) * 0.22 + (q ? 0.025 : -0.025) - (e < 0.008 ? 0.12 : 0),
        0.5,
      ];
    }, // carpet tiles
    (x, y, i) => {
      const ex = Math.min((x * 2) % 1, 1 - ((x * 2) % 1)),
        ey = Math.min((y * 2) % 1, 1 - ((y * 2) % 1)),
        m = smooth(0.004, 0.012, Math.min(ex, ey)),
        vein = 1 - smooth(0.0, 0.05, Math.abs(f3[i] - 0.5));
      return [m, 0.34 + m * 0.16 + (f4[i] - 0.5) * 0.12 - vein * 0.05, 0.85 - m * 0.4 + (f8[i] - 0.5) * 0.3];
    }, // vitrified floor tile
    (x, y, i) => [0.5 + (fine[i] - 0.5) * 0.5, 0.5 + (f8[i] - 0.5) * 0.22, 0.5], // skin
    (x, y, i) => [hair[i], 0.34 + hair[i] * 0.36, 0.5], // hair
    (x, y, i) => {
      const e = Math.min((x * 2) % 1, 1 - ((x * 2) % 1), (y * 2) % 1, 1 - ((y * 2) % 1)),
        dot = smooth(0.7, 0.8, mid[i]);
      return [e < 0.012 ? 0 : 0.8 - dot * 0.4, e < 0.012 ? 0.4 : 0.5 - dot * 0.09, 0.5];
    }, // ceiling tile
    (x, y, i) => {
      const [m, r] = bond(x, y, 5, 14, 0.5, 0.008);
      return [m * 0.8 + fine[i] * 0.2, 0.62 - m * 0.18 + (r - 0.5) * 0.22 * m + (f8[i] - 0.5) * 0.15, 0.5];
    }, // brick
    (x, y) => {
      const fx = (x * 6) % 1,
        fy = (y * 4) % 1,
        win = fx > 0.22 && fx < 0.78 && fy > 0.25 && fy < 0.8;
      return [
        0.5,
        win ? 0.14 : 0.5,
        win ? 0.05 + 0.95 * hash(Math.floor(x * 6), Math.floor(y * 4), 5) * 0.4 : 1,
      ];
    }, // far tower windows (roughness channel < 0.5 marks glass, its value the light)
  ];
}

function buildTextures(renderer) {
  const L = layers(),
    data = new Uint8Array(S * S * 4 * L.length),
    H = new Float32Array(S * S);
  L.forEach((fn, l) => {
    const o = l * S * S * 4;
    for (let y = 0, i = 0; y < S; y++)
      for (let x = 0; x < S; x++, i++) {
        const [h, a, r] = fn(x / S, y / S, i);
        H[i] = h;
        data[o + i * 4] = clamp(a) * 255;
        data[o + i * 4 + 3] = clamp(r) * 255;
      }
    for (let y = 0, i = 0; y < S; y++)
      for (let x = 0; x < S; x++, i++) {
        const dx = H[y * S + ((x + 1) % S)] - H[y * S + ((x + S - 1) % S)],
          dy = H[((y + 1) % S) * S + x] - H[((y + S - 1) % S) * S + x];
        data[o + i * 4 + 1] = clamp(0.5 - dx * 0.5) * 255;
        data[o + i * 4 + 2] = clamp(0.5 - dy * 0.5) * 255;
      }
  });
  const t = new THREE.DataTexture2DArray(data, S, S, L.length);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  t.needsUpdate = true;
  ENV.uTex.value = t;
  // clouds (r: billows, g: detail), stains and puddles share one 2D noise texture
  const a = fbm(4, 6, 101),
    b = fbm(8, 5, 121),
    nd = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) {
    nd[i * 4] = clamp((a[i] - 0.2) / 0.6) * 255;
    nd[i * 4 + 1] = clamp((b[i] - 0.2) / 0.6) * 255;
    nd[i * 4 + 3] = 255;
  }
  const n = new THREE.DataTexture(nd, S, S, THREE.RGBAFormat);
  n.wrapS = n.wrapT = THREE.RepeatWrapping;
  n.minFilter = THREE.LinearMipmapLinearFilter;
  n.magFilter = THREE.LinearFilter;
  n.generateMipmaps = true;
  n.needsUpdate = true;
  ENV.uNoise.value = n;
}
/** Called once by engine.js right after the renderer exists. */
export function initSurfaces(renderer) {
  buildTextures(renderer);
}

// ---------- colour -> surface ----------
const K = SURF,
  BY_COLOR = new Map();
const reg = (kind, ...cs) => cs.forEach((c) => BY_COLOR.set(c, kind));
reg(K.ASPHALT, 0x4a4d52, 0x55585e, 0x2a2c30, 0x3a3530);
reg(K.PAVING, 0xc9c5bd, 0xb4ab9c, 0x9c958a, 0x8d8a84, 0xb9b2a6, 0xc9b98a);
reg(K.CONCRETE, 0xd9d5cc, 0xb5b1aa, 0xa9a59e, 0xe8e2d4, 0xd8d0c0, 0xb8ae9c, 0xcfc4b0);
reg(K.PLASTER, 0xefebe3, 0xe7e2d6, 0xf0ede6, 0xf4b6a6, 0xf3d9a4, 0xa8d5e2, 0xc8e6a0, 0xe8c3e0, 0xf0e6d2);
reg(K.BRICK, 0xc9a26b, 0xa0522d, 0x9b5a3c);
reg(
  K.WOOD,
  0xa8774f,
  0x8b4513,
  0x6b3f1f,
  0x8a6a48,
  0x6b4a2f,
  0x4a2e1a,
  0x8b5a2b,
  0xb8a27e,
  0xd8cbb0,
  0x5a3a22,
);
reg(K.LEAF, 0x4f9a3a, 0x5fb14a, 0x3f8f35, 0x4c9e3e, 0x5aa845, 0x5f8f3a, 0x2f8f2f, 0x6abf3a);
reg(
  K.METAL,
  0xc5c9ce,
  0x9aa0a6,
  0xbcc3cb,
  0x9aa3ad,
  0xa7b0ba,
  0xc8ccd2,
  0x8a8f96,
  0x6b7078,
  0x8f969d,
  0xb0b5ba,
);
reg(K.METAL, 0x5b6068, 0x8a8a8a, 0x6b6b6b, 0xc0c0c0, 0xa4a9ae, 0xd1d5db, 0x3a3f46, 0x444a52, 0x6b7178);
reg(K.RUBBER, 0x161616, 0x1c1c1c, 0x1b1b1b, 0x141414);
reg(K.TILE, 0xe8e4dc, 0xcfc6b4);
reg(K.PLASTIC, 0xe9e4da, 0xb4afa5, 0x2f343b);
reg(K.FABRIC, 0x7d8fa6, 0x30353d, 0x3f6fb5);
reg(K.WINDOW, 0x3f5f7d, 0x9fc4dc, 0x22313f, 0x1e3a6b);
reg(K.PAINT, 0x2e9e4f, 0xf0f0f0, 0xd64545, 0x3b6fd6, 0xf2f2ee, 0xdcdcd6, 0xf5c518);
reg(K.SKIN, 0xc68642, 0xa86b3c, 0x8d5524, 0xd9a066, 0xb57a4a, 0xe0ac69);
reg(K.SOIL, 0x8a5a3c);

const _c = new THREE.Color(),
  _hsl = { h: 0, s: 0, l: 0 };
/** Best surface kind for a colour (and optionally the box size in metres). */
export function surfaceFor(color, w = 0.3, h = 0.3, d = 0.3) {
  const k = BY_COLOR.get(color);
  if (k === K.LEAF && h < 0.15 && Math.max(w, d) > 1) return K.GRASS; // flat and green: a lawn, not a bush
  if (k !== undefined) return k;
  const big = Math.max(w, h, d);
  _c.setHex(color).getHSL(_hsl);
  if (_hsl.h > 0.2 && _hsl.h < 0.42 && _hsl.s > 0.25 && _hsl.l < 0.6)
    return big > 6 && h < 0.2
      ? K.GRASS
      : big > 0.35 && w > 0.2 && d > 0.2 && _hsl.s < 0.55
        ? K.LEAF
        : K.PLASTIC;
  if (_hsl.h > 0.03 && _hsl.h < 0.13 && _hsl.s > 0.2 && _hsl.s < 0.75 && _hsl.l < 0.62) return K.WOOD;
  if (big > 5) return h < 0.2 ? K.PAVING : K.PLASTER;
  if (_hsl.s < 0.14 && _hsl.l > 0.3 && _hsl.l < 0.8) return K.METAL;
  return K.PLASTIC;
}
/** registerSurfaces({ WOOD: [0x..., ...] }): teach the palette new colours. */
export function registerSurfaces(map) {
  for (const k in map) reg(K[k], ...map[k]);
}
/** A colour derived from another one (vary()) keeps its material. */
export function inheritSurface(from, to) {
  if (BY_COLOR.has(from) && !BY_COLOR.has(to)) BY_COLOR.set(to, BY_COLOR.get(from));
}

// ---------- shader ----------
const table = (fn) =>
  NAMES.map(
    (n) =>
      `vec4(${fn(DEFS[n])
        .map((v) => v.toFixed(4))
        .join(',')})`,
  ).join(',');
const VERT = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
uniform float uTime;
uniform float uKind, uBox, uMoving, uPanic;
uniform vec3 uPanicPos;
const vec4 DA[${NAMES.length}] = vec4[${NAMES.length}](${table((d) => [d[0], 1 / d[1], d[2], d[3]])});
const vec4 DB[${NAMES.length}] = vec4[${NAMES.length}](${table((d) => [d[4], d[5], d[6], d[7]])});
#ifdef USE_INSTANCING
  attribute float aKind;
  attribute vec4 aLife; // people: pivot x, pivot z, phase, sway (1 body, 2 head, 3 typing hand)
#endif
uniform vec3 uColor;
varying vec3 vCol, vW, vN, vT, vB;
varying vec2 vUv2, vQ, vHalf;
varying vec4 vA, vP;
void main(){
  #ifdef USE_INSTANCING
    mat4 M = modelMatrix * instanceMatrix;
    float kind = aKind;
    vCol = uColor * instanceColor;
  #else
    mat4 M = modelMatrix;
    float kind = uKind;
    vCol = uColor;
  #endif
  int k = int(kind + 0.5);
  vA = DA[k]; // layer, 1/scale, albedo, bump
  vP = DB[k]; // roughness, metal, reflect, flags
  vec3 s = max(vec3(length(M[0].xyz), length(M[1].xyz), length(M[2].xyz)), vec3(1e-5));
  vec3 p = position * s, an = abs(normal), t, b;
  vec4 w = M * vec4(position, 1.0);
  #ifdef USE_INSTANCING
    vec3 tp = uMoving > 0.5 ? p : p + M[3].xyz; // static boxes share one world-aligned pattern, so walls read as one piece
  #else
    vec3 tp = p;
  #endif
  vec3 hs = 0.5 * s;
  if (an.y >= an.x && an.y >= an.z) { t = vec3(1,0,0); b = vec3(0,0,1); vUv2 = tp.xz; vQ = p.xz; vHalf = hs.xz; }
  else if (an.x >= an.z) { t = vec3(0,0,1); b = vec3(0,1,0); vUv2 = tp.zy; vQ = p.zy; vHalf = hs.zy; }
  else { t = vec3(1,0,0); b = vec3(0,1,0); vUv2 = tp.xy; vQ = p.xy; vHalf = hs.xy; }
  float fl = vP.w;
  if (mod(floor(fl / 2.0), 2.0) > 0.5 && vHalf.y > vHalf.x) { vUv2 = vUv2.yx; vec3 q = t; t = b; b = q; vQ = vQ.yx; vHalf = vHalf.yx; }
  if (uBox < 0.5) vHalf = vec2(0.0);
  mat3 R = mat3(M);
  vN = normalize(R * (normal / (s * s)));
  vT = normalize(R * (t / s));
  vB = normalize(R * (b / s));
  if (fl > 3.5 && fl < 7.5) { // leaves: lumpy and moving in the wind
    vec3 q = w.xyz * 2.3;
    w.xyz += vN * (sin(q.x * 1.7 + q.y) * cos(q.z * 1.9 - q.y)) * min(0.16, min(hs.x, min(hs.y, hs.z)) * 0.45);
    w.xz += vec2(sin(uTime * 1.3 + w.x * 0.7), cos(uTime * 1.1 + w.z * 0.6)) * 0.035 * clamp(w.y - 0.3, 0.0, 1.0);
  }
  #ifdef USE_INSTANCING
    if (aLife.w > 0.5) { // people breathe, shift their weight, look around and type
      float ph = aLife.z, a = 0.0;
      w.xz += vec2(sin(uTime * 0.9 + ph), cos(uTime * 0.7 + ph * 1.7)) * 0.012;
      w.y += sin(uTime * 1.7 + ph) * 0.004;
      float duck = uPanic * smoothstep(24.0, 12.0, distance(vec2(aLife.xy), uPanicPos.xz)) * step(abs(w.y - uPanicPos.y - 1.0), 2.2);
      w.y -= smoothstep(0.0, 0.5, duck) * 0.24;
      w.x += sin(uTime * 31.0 + ph * 9.0) * 0.012 * duck;
      if (aLife.w > 2.5) w.y += max(0.0, sin(uTime * 9.0 + ph + position.x * 3.0)) * 0.02;
      else if (aLife.w > 1.5) a = 0.55 * sin(uTime * 0.37 + ph) * smoothstep(0.1, 0.7, sin(uTime * 0.23 + ph * 2.0)) + 0.05 * sin(uTime * 0.8 + ph);
      if (a != 0.0) {
        float c = cos(a), n = sin(a);
        mat2 r2 = mat2(c, -n, n, c);
        w.xz = aLife.xy + r2 * (w.xz - aLife.xy);
        vN.xz = r2 * vN.xz;
      }
    }
  #endif
  vW = w.xyz;
  vec4 worldPosition = w;
  vec3 transformedNormal = (viewMatrix * vec4(vN, 0.0)).xyz;
  #include <shadowmap_vertex>
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
${ENV_GLSL}
uniform highp sampler2DArray uTex;
uniform samplerCube uCube;
uniform vec3 uCubePos;
uniform float uCubeMip, uGlass, uOpacity;
uniform vec3 uEmissive;
uniform vec4 uLampPos[${LAMPS}];
uniform vec3 uLampCol[${LAMPS}];
varying vec3 vCol, vW, vN, vT, vB;
varying vec2 vUv2, vQ, vHalf;
varying vec4 vA, vP;

vec3 lobe(vec3 N, vec3 V, vec3 L, vec3 F0, float r){ // GGX with a cheap visibility term
  vec3 H = normalize(L + V);
  float nh = max(dot(N, H), 0.0), lh = max(dot(L, H), 0.05), a = r * r, a2 = a * a;
  float d = nh * nh * (a2 - 1.0) + 1.0;
  float D = min(a2 / (d * d + 1e-5), 60.0);
  return (F0 + (1.0 - F0) * pow(1.0 - lh, 5.0)) * D / (4.0 * lh * lh * (r + 0.5));
}
vec3 envAt(vec3 R, float r){
  // indoors the reflection is projected on the walls of the floor we are on, so floors mirror the lights
  vec3 c = pow(textureLod(uCube, R, r * uCubeMip).rgb, vec3(2.2));
  return c * (1.0 + 1.6 * c * c);
}
void main(){
  vec3 V = normalize(cameraPosition - vW), N = normalize(vN);
  if (dot(N, V) < 0.0 && uGlass > 0.5) N = -N;
  float dist = length(cameraPosition - vW);
  bool inside = abs(vW.x) < 15.12 && abs(vW.z) < 10.12 && vW.y > -0.2 && vW.y < 15.95;
  // faces of the outer shell that look outwards are outdoors
  if (inside && (abs(vW.x) > 14.84 && N.x * vW.x > 0.5 * abs(vW.x) || abs(vW.z) > 9.84 && N.z * vW.z > 0.5 * abs(vW.z))) inside = false;

  // ---- texture
  vec4 tx = texture(uTex, vec3(vUv2 * vA.y, vA.x));
  float big = texture(uNoise, vW.xz * 0.043 + vW.y * 0.071).r;
  vec3 alb = toLin(vCol);
  float rough = clamp(vP.x + (tx.a - 0.5) * 0.5, 0.05, 1.0), metal = vP.y, refl = vP.z, flags = vP.w;
  float lit = 0.0;
  if (vA.x > 15.5) { // far towers: windows
    float win = 1.0 - step(0.5, tx.a);
    rough = mix(0.9, 0.12, win);
    lit = win * step(0.2, tx.a) * uNight;
    alb *= tx.r * 2.0;
  } else {
    alb *= mix(1.0, tx.r * tx.r * 4.0, vA.z * 0.75);
    alb *= 1.0 + (big - 0.5) * (inside ? 0.08 : 0.35) * min(vA.z, 0.8);
  }
  if (abs(vA.x - 8.0) < 0.5) alb *= vec3(0.74, 0.66, 0.6); // lawns: deeper, less neon
  float bumpK = vA.w * 1.5 * clamp(1.0 - dist / 34.0, 0.0, 1.0);
  vec2 bn = (tx.gb - 0.5) * bumpK * 2.0;
  // ---- rounded edges: bend the normal near the borders of a box and catch the light there
  float edge = 0.0;
  if (vHalf.x > 0.0) {
    float bw = min(0.014, 0.3 * min(vHalf.x, vHalf.y)) + 1e-4, px = dist * 0.0012;
    vec2 e = smoothstep(vHalf - bw - px, vHalf, abs(vQ)) * clamp(bw / (px * 1.5 + 1e-4), 0.0, 1.0);
    bn += e * sign(vQ) * 0.8;
    edge = max(e.x, e.y);
    alb *= 1.0 + edge * 0.18;
  }
  // ---- wet ground: dark film and mirror puddles
  float puddle = 0.0;
  if (mod(flags, 2.0) > 0.5 && !inside && vN.y > 0.8) {
    float n1 = texture(uNoise, vW.xz * 0.031).r * 0.7 + texture(uNoise, vW.xz * 0.11).g * 0.3;
    puddle = smoothstep(0.66 - uWet * 0.26, 0.72 - uWet * 0.2, n1);
    float film = max(puddle, uWet * 0.7);
    alb *= mix(1.0, 0.45, film);
    rough = mix(mix(rough, 0.42, uWet * 0.8), 0.03, puddle);
    bn *= 1.0 - puddle;
    vec2 rip = vec2(sin(vW.x * 23.0 + uTime * 2.0), cos(vW.z * 21.0 - uTime * 1.7));
    bn += rip * 0.006 * puddle * (1.0 + 3.0 * step(0.8, uWet));
    refl = mix(refl, 1.0, film);
  }
  N = normalize(N + normalize(vT) * bn.x + normalize(vB) * bn.y);
  float nv = clamp(dot(N, V), 0.02, 1.0);
  vec3 F0 = mix(vec3(0.04), alb, metal), diff = alb * (1.0 - metal);

  // ---- main light: the sun outdoors, ceiling panels indoors; the shadow map follows the player
  vec3 L, Lc;
  float sh = 1.0;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    bool mapped = inside ? (uIndoor > 0.5 && vW.y > uFloorY - 0.3 && vW.y < uFloorY + 3.6) : uIndoor < 0.5;
    if (mapped) {
      DirectionalLightShadow ds = directionalLightShadows[0];
      sh = getShadow(directionalShadowMap[0], ds.shadowMapSize, ds.shadowBias, ds.shadowRadius, vDirectionalShadowCoord[0]);
    }
  #endif
  vec3 amb;
  if (inside) {
    float fy = fract(vW.y / 4.0) * 4.0;
    vec2 g = cos((vW.xz + vec2(0.0, 1.0)) * vec2(2.0, 1.7)); // pools of light under the panels
    L = normalize(vec3(g.x * 0.12, 1.0, 0.12 + g.y * 0.1));
    Lc = vec3(1.0, 0.95, 0.86) * (0.85 + 0.12 * g.x * g.y) * mix(1.0, 0.82, uNight);
    float win = smoothstep(7.0, 0.0, min(15.0 - abs(vW.x), 10.0 - abs(vW.z))); // daylight near the windows
    amb = mix(vec3(0.34, 0.31, 0.27), vec3(0.62, 0.62, 0.6), N.y * 0.5 + 0.5) * (0.72 + 0.14 * fy / 4.0);
    if (N.y < -0.5) amb *= 1.35;
    amb += (uHorizon * 0.55 + uSunCol * 0.05) * win * (1.0 - uNight) * 0.6;
    float low = smoothstep(0.0, 0.5, fy); // corners and skirting collect a little dark
    if (abs(N.y) < 0.5) amb *= 0.78 + 0.22 * low;
  } else {
    L = uSunDir;
    float cl = texture(uNoise, (vW.xz + L.xz * 60.0) * 0.0042 + uTime * 0.0016).r;
    float shade = 1.0 - 0.62 * smoothstep(0.62 - uCover * 0.35, 0.86 - uCover * 0.25, cl);
    Lc = uSunCol * shade;
    amb = mix(uGround, mix(uHorizon, uZenith, 0.45) * 1.15, N.y * 0.5 + 0.5);
    if (abs(N.y) < 0.5) amb *= 0.72 + 0.28 * smoothstep(0.0, 1.2, vW.y); // grime and occlusion at the foot
    amb += Lc * 0.055 * (1.0 - sh * 0.5); // light bounced off the street
  }
  float nl = max(dot(N, L), 0.0) * sh;
  if (flags > 3.5 && flags < 7.5) nl = max(nl, 0.35 * sh * max(dot(-N, L), 0.0) + 0.12 * sh); // light through leaves
  vec3 col = diff * (amb + Lc * nl) + Lc * nl * lobe(N, V, L, F0, max(rough, 0.09)) * (0.35 + 0.65 * refl);

  // ---- lamps and muzzle flash
  for (int i = 0; i < ${LAMPS}; i++) {
    vec3 d = uLampPos[i].xyz - vW;
    float r2 = dot(d, d), R = uLampPos[i].w, at = clamp(1.0 - r2 / (R * R), 0.0, 1.0);
    if (at > 0.0) {
      vec3 l = d * inversesqrt(r2 + 1e-4), c = uLampCol[i] * at * at / (0.6 + r2 * 0.22);
      float n2 = max(dot(N, l), 0.0);
      col += c * n2 * (diff + lobe(N, V, l, F0, max(rough, 0.12)) * refl);
    }
  }
  // ---- reflections
  vec3 R = reflect(-V, N);
  if (inside && uIndoor > 0.5) {
    float f0 = floor((vW.y + 0.05) / 4.0) * 4.0;
    vec3 a = (vec3(15.0, f0 + 3.75, 10.0) - vW) / R, b = (vec3(-15.0, f0, -10.0) - vW) / R, m = max(a, b);
    R = vW + R * max(min(min(m.x, m.y), m.z), 0.0) - uCubePos;
  }
  vec3 F = F0 + (max(vec3(1.0 - rough), F0) - F0) * pow(1.0 - nv, 5.0);
  vec3 sky = envAt(R, sqrt(rough));
  if (inside && uIndoor < 0.5) sky *= 0.35;
  col += sky * F * refl * (1.0 - 0.6 * rough);
  col += toLin(uEmissive);
  if (flags > 7.5) col = toLin(vCol) * (1.1 + uNight);
  if (lit > 0.0) col += vec3(1.0, 0.72, 0.38) * lit * (0.4 + tx.a * 1.4);
  float alpha = uOpacity;
  if (uGlass > 0.5) {
    float f = 0.06 + 0.94 * pow(1.0 - nv, 4.0);
    alpha = clamp(uOpacity * 0.55 + f * 0.75 + edge * 0.3 + max(max(col.r, col.g), col.b) * 0.04, 0.0, 1.0);
    col = diff * (amb + Lc * nl * 0.4) * 0.6 + sky * (0.25 + f) + Lc * sh * lobe(N, V, L, vec3(0.05), 0.09);
  }
  // ---- fog: thicker near the ground, tinted by the sun
  float fa = 0.0;
  if (!inside || uIndoor < 0.5) fa = 1.0 - exp(-max(dist - 6.0, 0.0) * uFog * exp(-max(vW.y - 2.0, 0.0) * 0.022));
  col = mix(col, fogTint(-V), fa);
  gl_FragColor = vec4(toScreen(col), alpha);
}`;

const lightU = THREE.UniformsUtils.clone(THREE.UniformsLib.lights); // filled by the renderer, shared

/** Material drawn with the surface shader. Has color / emissive / opacity like a stock material. */
export class SurfaceMaterial extends THREE.ShaderMaterial {
  /** @param {{color?:number, kind?:number, box?:boolean, moving?:boolean, glass?:boolean, opacity?:number, emissive?:number, side?:number}} o */
  constructor(o = {}) {
    super({
      vertexShader: VERT,
      fragmentShader: FRAG,
      lights: true,
      transparent: !!o.glass || (o.opacity ?? 1) < 1,
      depthWrite: !o.glass,
      side: o.side ?? THREE.FrontSide,
    });
    this.type = 'SurfaceMaterial';
    this.opts = o;
    this.uniforms = {
      ...lightU,
      ...ENV,
      uKind: { value: o.kind ?? surfaceFor(o.color ?? 0xffffff) },
      uBox: { value: o.box ? 1 : 0 },
      uMoving: { value: o.moving ? 1 : 0 },
      uGlass: { value: o.glass ? 1 : 0 },
      uOpacity: { value: o.opacity ?? 1 },
      uColor: { value: new THREE.Color(o.color ?? 0xffffff) },
      uEmissive: { value: new THREE.Color(o.emissive ?? 0) },
    };
  }
  get color() {
    return this.uniforms.uColor.value;
  }
  get emissive() {
    return this.uniforms.uEmissive.value;
  }
  clone() {
    return new SurfaceMaterial({ ...this.opts, color: this.color.getHex() });
  }
}

// ---------- shapes ----------
/** Unit box with rounded, smooth-shaded corners: limbs, heads, leaves, sacks. bias < 1 puts more vertices near the corners. */
function roundGeometry(seg, power, bias = 1) {
  const g = new THREE.BoxGeometry(1, 1, 1, seg, seg, seg),
    p = g.attributes.position,
    n = g.attributes.normal,
    v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).multiplyScalar(2);
    if (bias !== 1) for (const k of ['x', 'y', 'z']) v[k] = Math.sign(v[k]) * Math.pow(Math.abs(v[k]), bias);
    const l = Math.pow(
      Math.pow(Math.abs(v.x), power) + Math.pow(Math.abs(v.y), power) + Math.pow(Math.abs(v.z), power),
      1 / power,
    );
    v.divideScalar(l);
    p.setXYZ(i, v.x / 2, v.y / 2, v.z / 2);
    v.set(
      Math.sign(v.x) * Math.pow(Math.abs(v.x), power - 1),
      Math.sign(v.y) * Math.pow(Math.abs(v.y), power - 1),
      Math.sign(v.z) * Math.pow(Math.abs(v.z), power - 1),
    ).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
export const ROUND = roundGeometry(Q.round, 3.4), // rounded: limbs, heads
  SOFT = roundGeometry(4, 7, 0.4), // box with soft corners: car bodies, cushions
  BLOB = roundGeometry(Math.max(3, Q.round), 2.3), // nearly a ball (leaves)
  CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 14, 1); // axis = y
/** Low-poly stand-ins for distant static shapes (core/cull.js). */
export const FAR_SHAPE = {
  round: roundGeometry(1, 3.4),
  soft: roundGeometry(1, 7),
  blob: roundGeometry(2, 2.3),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 6, 1),
};
