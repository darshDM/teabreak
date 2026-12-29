// Seeded RNG (layout is deterministic), pick/vary helpers, lerp.
import * as THREE from 'three';
import { inheritSurface } from './surface.js';

let seed = 7;
const R = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** Run fn with its own seed; the layout sequence outside carries on undisturbed. */
function seeded(s, fn) {
  const was = seed;
  seed = s;
  try {
    fn();
  } finally {
    seed = was;
  }
}
const pick = (a) => a[Math.floor(R() * a.length)];
const TC = new THREE.Color();
const vary = (h, a = 0.06) => {
  TC.setHex(h);
  TC.offsetHSL(0, 0, (R() - 0.5) * a);
  const out = TC.getHex();
  inheritSurface(h, out);
  return out;
};

// ---------- layout / rotation ----------

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Remove o from a list, if it is there. */
const drop = (list, o) => {
  const i = list.indexOf(o);
  if (i >= 0) list.splice(i, 1);
};
const lerp = (a, b, t) => a + (b - a) * t;

export { R, TC, clamp, drop, lerp, pick, seeded, smooth, vary };
