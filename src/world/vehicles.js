// Vehicle models as part lists, shared by parked vehicles (props.js, static) and traffic (street-life.js).
// Every model faces +x, stands on y = 0. Part: [shape, x, y, z, w, h, d, colour, kind?, rot?].
// Wheels are separate ([x, y, z, radius, width]) so traffic can spin them.
import { SURF } from '../core/surface.js';

const { PAINT, WINDOW, GLOW, RUBBER, METAL, PLASTIC, FABRIC, SKIN } = SURF;
const Q = Math.PI / 2;
const WARM = 0xfff0c0,
  RED = 0xd42a2a,
  BLACK = 0x15171a,
  CHROME = 0xb8bdc2;

function carModel(c) {
  const parts = [
    ['soft', 0, 0.55, 0, 4.0, 0.46, 1.76, c, PAINT],
    ['soft', -0.1, 0.8, 0, 3.7, 0.22, 1.66, c, PAINT], // shoulder line and bonnet
    ['soft', -0.3, 1.16, 0, 2.15, 0.56, 1.46, 0x1a2530, WINDOW],
    ['soft', -0.38, 1.44, 0, 1.5, 0.08, 1.36, c, PAINT],
    ['box', 0, 0.36, 0, 3.7, 0.1, 1.68, BLACK, PLASTIC],
    ['soft', 1.98, 0.42, 0, 0.14, 0.2, 1.7, BLACK, PLASTIC],
    ['soft', -1.98, 0.42, 0, 0.14, 0.2, 1.7, BLACK, PLASTIC],
    ['box', 1.99, 0.62, 0, 0.03, 0.12, 0.7, BLACK, METAL], // grille
    ['box', 2.056, 0.42, 0, 0.01, 0.1, 0.44, 0xf4f4f4, PLASTIC],
    ['box', -2.056, 0.42, 0, 0.01, 0.1, 0.44, 0xf5c518, PLASTIC],
  ];
  for (const s of [-1, 1]) {
    parts.push(
      ['soft', 1.95, 0.66, s * 0.64, 0.1, 0.13, 0.36, WARM, GLOW],
      ['soft', -1.96, 0.7, s * 0.66, 0.08, 0.14, 0.32, RED, GLOW],
      ['box', 0.52, 1.17, s * 0.69, 0.05, 0.62, 0.05, c, PAINT, [0, 0, 0.72]], // A, B, C pillars
      ['box', -0.35, 1.17, s * 0.735, 0.06, 0.54, 0.03, c, PAINT],
      ['box', -1.2, 1.17, s * 0.7, 0.06, 0.6, 0.05, c, PAINT, [0, 0, -0.55]],
      ['soft', 0.62, 1.0, s * 0.92, 0.12, 0.13, 0.18, c, PAINT], // mirror
      ['box', -0.35, 0.64, s * 0.882, 0.012, 0.46, 0.008, 0x0c0c0c, PLASTIC], // door gaps
      ['box', 0.72, 0.64, s * 0.882, 0.012, 0.42, 0.008, 0x0c0c0c, PLASTIC],
      ['box', 0.0, 0.77, s * 0.885, 0.16, 0.025, 0.02, CHROME, METAL],
      ['box', -0.85, 0.77, s * 0.885, 0.16, 0.025, 0.02, CHROME, METAL],
      ['cyl', 1.28, 0.36, s * 0.79, 0.8, 0.16, 0.8, 0x08090a, PLASTIC, [Q, 0, 0]], // wheel arches
      ['cyl', -1.28, 0.36, s * 0.79, 0.8, 0.16, 0.8, 0x08090a, PLASTIC, [Q, 0, 0]],
    );
  }
  const wheels = [];
  for (const x of [-1.28, 1.28]) for (const z of [-0.79, 0.79]) wheels.push([x, 0.33, z, 0.33, 0.22]);
  return { parts, wheels, len: 4.2 };
}
function autoModel(driver) {
  const G = 0x2e9e4f,
    Y = 0xf5c518,
    D = 0x22262b;
  const parts = [
    ['soft', -0.35, 0.52, 0, 1.7, 0.42, 1.26, G, PAINT],
    ['soft', 0.95, 0.72, 0, 0.5, 0.86, 0.98, G, PAINT], // nose
    ['box', 0.35, 0.36, 0, 0.9, 0.06, 1.1, D, PLASTIC], // floor
    ['soft', -0.95, 0.95, 0, 0.26, 0.62, 1.14, D, FABRIC],
    ['soft', -0.6, 0.78, 0, 0.6, 0.14, 1.1, D, FABRIC],
    ['soft', 0.25, 0.76, 0, 0.34, 0.12, 0.7, D, FABRIC],
    ['soft', -0.12, 1.79, 0, 2.15, 0.16, 1.34, Y, FABRIC],
    ['box', 1.0, 1.42, 0, 0.03, 0.56, 0.96, 0x9fc4dc, WINDOW, [0, 0, 0.12]],
    ['soft', 1.2, 0.86, 0, 0.08, 0.18, 0.18, WARM, GLOW],
    ['box', 1.21, 0.62, 0, 0.012, 0.09, 0.36, 0xf5c518, PLASTIC],
    ['soft', 0.98, 0.42, 0, 0.62, 0.08, 0.34, G, PAINT], // mudguard
    ['box', 0.72, 1.12, 0, 0.04, 0.04, 0.6, D, METAL], // handlebar
  ];
  for (const s of [-1, 1])
    parts.push(
      ['soft', -0.72, 1.45, s * 0.64, 0.92, 0.6, 0.05, Y, FABRIC],
      ['cyl', 0.92, 1.35, s * 0.52, 0.045, 0.86, 0.045, D, METAL],
      ['cyl', -0.22, 1.3, s * 0.62, 0.045, 0.95, 0.045, D, METAL],
      ['soft', -1.2, 0.68, s * 0.5, 0.05, 0.12, 0.14, RED, GLOW],
    );
  if (driver) parts.push(...rider(0.2, 0.8, driver, null));
  return {
    parts,
    wheels: [
      [-0.8, 0.24, -0.58, 0.24, 0.14],
      [-0.8, 0.24, 0.58, 0.24, 0.14],
      [0.98, 0.24, 0, 0.24, 0.13],
    ],
    len: 2.6,
  };
}
function scooterModel(c, r) {
  const parts = [
    ['round', -0.28, 0.5, 0, 0.72, 0.36, 0.34, c, PAINT],
    ['soft', 0.12, 0.27, 0, 0.5, 0.07, 0.32, 0x2a2e33, PLASTIC], // footboard
    ['soft', 0.45, 0.62, 0, 0.1, 0.62, 0.36, c, PAINT, [0, 0, 0.2]], // front shield
    ['round', -0.18, 0.74, 0, 0.72, 0.13, 0.28, 0x141414, FABRIC],
    ['round', 0.4, 1.0, 0, 0.18, 0.18, 0.24, c, PAINT],
    ['round', 0.49, 1.0, 0, 0.05, 0.11, 0.13, WARM, GLOW],
    ['cyl', 0.36, 1.08, 0, 0.035, 0.62, 0.035, 0x222222, RUBBER, [Q, 0, 0]],
    ['round', 0.5, 0.45, 0, 0.4, 0.07, 0.16, c, PAINT], // mudguard
    ['round', -0.66, 0.55, 0, 0.05, 0.09, 0.16, RED, GLOW],
    ['cyl', -0.4, 0.24, 0.17, 0.08, 0.42, 0.08, CHROME, METAL, [0, 0, Q]], // exhaust
    ['cyl', 0.5, 0.5, 0, 0.05, 0.5, 0.05, CHROME, METAL, [0, 0, 0.2]],
  ];
  for (const s of [-1, 1])
    parts.push(
      ['cyl', 0.36, 1.18, s * 0.2, 0.012, 0.2, 0.012, 0x222222, METAL],
      ['round', 0.36, 1.29, s * 0.22, 0.025, 0.09, 0.13, 0x222222, PLASTIC],
    );
  if (r) parts.push(...rider(-0.12, 0.8, r, r.helmet));
  return {
    parts,
    wheels: [
      [-0.45, 0.23, 0, 0.23, 0.1],
      [0.55, 0.23, 0, 0.23, 0.1],
    ],
    len: 1.4,
  };
}
/** Someone sitting on (x, seat height y), hands on the bars. r = {sh, pa, sk, hr} */
function rider(x, y, r, helmet) {
  const a = [
    ['round', x, y + 0.36, 0, 0.27, 0.62, 0.42, r.sh, FABRIC, [0, 0, -0.08]],
    ['round', x + 0.06, y + 0.84, 0, 0.27, 0.31, 0.26, r.sk, SKIN],
    ['round', x + 0.06, y + 0.68, 0, 0.13, 0.12, 0.13, r.sk, SKIN],
  ];
  if (helmet)
    a.push(
      ['round', x + 0.04, y + 0.9, 0, 0.33, 0.31, 0.32, helmet, PAINT],
      ['round', x + 0.13, y + 0.87, 0, 0.18, 0.14, 0.27, 0x14181d, WINDOW],
    );
  else a.push(['round', x + 0.02, y + 0.96, 0, 0.29, 0.15, 0.28, r.hr, SURF.HAIR]);
  for (const s of [-1, 1])
    a.push(
      ['round', x + 0.13, y + 0.42, s * 0.24, 0.3, 0.12, 0.12, r.sh, FABRIC, [0, 0, -0.5]],
      ['round', x + 0.36, y + 0.33, s * 0.25, 0.28, 0.09, 0.09, r.sk, SKIN, [0, 0, 0.1]],
      ['round', x + 0.18, y + 0.02, s * 0.14, 0.46, 0.17, 0.17, r.pa, FABRIC],
      ['round', x + 0.4, y - 0.25, s * 0.15, 0.13, 0.5, 0.14, r.pa, FABRIC, [0, 0, 0.12]],
      ['round', x + 0.46, y - 0.48, s * 0.15, 0.25, 0.09, 0.11, 0x1a1a1a, PLASTIC],
    );
  return a;
}
/** Parts of one wheel around its own hub (axis z). */
function wheelParts(r, w) {
  const p = [
    ['cyl', 0, 0, 0, r * 2, w, r * 2, 0x17181a, RUBBER, [Q, 0, 0]],
    ['cyl', 0, 0, 0, r * 1.25, w * 1.06, r * 1.25, 0x3b3f44, METAL, [Q, 0, 0]],
  ];
  for (let i = 0; i < 3; i++)
    p.push(['box', 0, 0, 0, r * 1.2, r * 0.16, w * 1.12, CHROME, METAL, [0, 0, (i * Math.PI) / 3]]);
  return p;
}
export { autoModel, carModel, scooterModel, wheelParts };
