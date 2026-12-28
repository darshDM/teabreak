// What a person looks like: head, torso and limb parts shared by the static crowd (world/people.js),
// the animated actors (core/actors.js) and the ragdoll (core/ragdoll.js).
// Parts are [shape, x, y, z, w, h, d, colour, kind] around the centre of the body part.
import { SURF } from '../core/surface.js';

const { SKIN, HAIR, FABRIC, PLASTIC, RUBBER } = SURF;
const shade = (c, f) =>
  (Math.min(255, ((c >> 16) & 255) * f) << 16) |
  (Math.min(255, ((c >> 8) & 255) * f) << 8) |
  Math.min(255, (c & 255) * f);

export function headParts(c, o = {}) {
  const sk = c.sk,
    hr = c.hr;
  const a = [
    ['round', 0, -0.19, -0.01, 0.13, 0.14, 0.13, shade(sk, 0.92), SKIN], // neck
    ['round', 0, 0, 0, 0.27, 0.32, 0.28, sk, SKIN],
    ['round', 0, -0.09, 0.025, 0.2, 0.13, 0.21, sk, SKIN], // jaw
    ['round', 0, -0.022, 0.142, 0.045, 0.075, 0.055, shade(sk, 1.05), SKIN], // nose
    ['round', 0, -0.088, 0.128, 0.085, 0.024, 0.025, shade(sk, 0.62), SKIN], // lips
  ];
  for (const s of [-1, 1])
    a.push(
      ['round', s * 0.138, -0.01, -0.005, 0.032, 0.075, 0.055, shade(sk, 0.95), SKIN],
      ['round', s * 0.062, 0.022, 0.124, 0.056, 0.034, 0.03, 0xf1eee8, SURF.CERAMIC],
      ['round', s * 0.062, 0.022, 0.138, 0.025, 0.028, 0.012, 0x2a1a10, SURF.CERAMIC],
      ['round', s * 0.062, 0.058, 0.13, 0.072, 0.014, 0.024, hr, HAIR],
    );
  if (o.bald) for (const s of [-1, 1]) a.push(['round', s * 0.128, 0.02, -0.04, 0.035, 0.13, 0.2, hr, HAIR]);
  else {
    a.push(['round', 0, 0.118, -0.024, 0.292, 0.15, 0.29, hr, HAIR]);
    a.push(['round', 0.05, 0.135, 0.07, 0.17, 0.075, 0.12, hr, HAIR]); // side parting
  }
  a.push(['round', 0, 0.03, -0.085, 0.284, 0.25, 0.14, hr, HAIR]);
  if (c.longH) {
    a.push(['round', 0, -0.12, -0.13, 0.27, 0.42, 0.1, hr, HAIR]);
    for (const s of [-1, 1]) a.push(['round', s * 0.135, -0.05, -0.03, 0.05, 0.28, 0.14, hr, HAIR]);
  }
  return a;
}
/** Torso around its centre (hips to shoulders ~0.6 m). */
export function torsoParts(c, o = {}) {
  const W = o.wide || 1;
  const a = [
    ['round', 0, 0.09, 0, 0.45 * W, 0.4, 0.25 * W, c.sh, FABRIC], // chest
    ['round', 0, -0.13, 0, 0.4 * W, 0.34, 0.235 * W, c.sh, FABRIC], // waist
    ['round', 0, 0.24, 0, 0.5 * W, 0.13, 0.2, c.sh, FABRIC], // shoulders
    ['round', 0, 0.3, 0.01, 0.17, 0.06, 0.17, shade(c.sh, 0.82), FABRIC], // collar
    ['round', 0, -0.285, 0, 0.405 * W, 0.12, 0.24 * W, c.pa, FABRIC], // hips
  ];
  if (!c.kurta) {
    a.push(['box', 0, -0.225, 0, 0.39 * W, 0.035, 0.236 * W, 0x2a2016, PLASTIC]); // belt
    for (let i = 0; i < 4; i++)
      a.push(['box', 0, 0.2 - i * 0.1, 0.126 * W, 0.012, 0.012, 0.004, shade(c.sh, 0.6), PLASTIC]);
  } else a.push(['round', 0, -0.32, 0, 0.47, 0.34, 0.28, c.sh, FABRIC]);
  if (!o.noBadge)
    a.push(
      ['box', 0, 0.06, 0.127 * W, 0.028, 0.32, 0.006, 0x1d4ed8, FABRIC],
      ['box', 0, -0.14, 0.13 * W, 0.09, 0.12, 0.008, 0xffffff, PLASTIC],
      ['box', 0, -0.12, 0.135 * W, 0.045, 0.05, 0.004, c.sk, PLASTIC],
    );
  return a;
}
/** Limb segments, centred, along y. */
export const upperArm = (c) => [['round', 0, 0, 0, 0.125, 0.34, 0.14, c.sh, FABRIC]];
export const foreArm = (c) => [
  [
    'round',
    0,
    0.035,
    0,
    0.1,
    0.27,
    0.11,
    c.kurta || c.longH ? c.sh : c.sk,
    c.kurta || c.longH ? FABRIC : SKIN,
  ],
  ['round', 0, -0.15, 0.005, 0.075, 0.13, 0.1, c.sk, SKIN], // hand
  ['round', 0, -0.13, 0.06, 0.035, 0.08, 0.04, c.sk, SKIN], // thumb
];
export const thigh = (c) => [['round', 0, 0, 0, 0.17, 0.48, 0.2, c.pa, FABRIC]];
export const shin = (c) => [
  ['round', 0, 0.02, 0, 0.145, 0.44, 0.17, c.pa, FABRIC],
  ['round', 0, -0.175, 0.045, 0.115, 0.09, 0.29, 0x1f1f1f, SURF.PAINT], // shoe
  ['box', 0, -0.208, 0.045, 0.105, 0.014, 0.27, 0x0e0e0e, RUBBER],
];
