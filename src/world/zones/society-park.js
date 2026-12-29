// Society park zone: Neelkanth Residency's garden behind (north of) the office, through the gate in
// their wall (x -9.5..-6.5, z -20.6). Walking track, play area, gazebo, benches; the society's three
// towers stand behind it. Static massing only; joggers, swings, the secretary aunty... are entities.
import { defineAnchors } from '../../core/anchors.js';
import { bc, box, col, loose } from '../../core/builders.js';
import { SURF } from '../../core/surface.js';
import { place, sign } from '../../core/textures.js';
import { PROPS, apt, tree } from '../props.js';
import { STEEL } from '../palette.js';

// park rectangle (inside the railing) and the walking track loop
export const PARK = { x0: -26, x1: 26, z0: -50, z1: -21 };
const TR = { x0: -22, x1: 22, z0: -47, z1: -24, w: 1.6 };

defineAnchors('park', {
  'park.gate': { x: -8, z: -21.6, facing: Math.PI }, // just inside the society gate, facing into the park
  'park.notice': { x: -11.5, z: -22.2, facing: 0 },
  // walking track waypoints (clockwise seen from above), on the track centre line
  'park.track.sw': { x: TR.x0 + 0.8, z: TR.z1 - 0.8 },
  'park.track.nw': { x: TR.x0 + 0.8, z: TR.z0 + 0.8 },
  'park.track.ne': { x: TR.x1 - 0.8, z: TR.z0 + 0.8 },
  'park.track.se': { x: TR.x1 - 0.8, z: TR.z1 - 0.8 },
  'park.play': { x: -11, z: -36, x0: -16, x1: -6, z0: -42, z1: -30 },
  'park.swing': { x: -12, z: -33.5, facing: 0 },
  'park.slide': { x: -8, z: -39, facing: 0 },
  'park.seesaw': { x: -14.5, z: -39.5, facing: Math.PI / 2 },
  'park.gazebo': { x: 10, z: -36 },
  'park.bench-1': { x: 0, z: -26.6, facing: Math.PI },
  'park.bench-2': { x: 12, z: -26.6, facing: Math.PI },
  'park.bench-3': { x: -3, z: -44.4, facing: 0 },
  'park.bench-4': { x: 18.6, z: -40, facing: -Math.PI / 2 },
  'park.lawn': { x: 3, z: -35.5 },
});

/** low green railing with optional gap [a, b] along its length */
function railing(x0, z0, x1, z1, gap) {
  const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const segs = gap
    ? [
        [ax ? x0 : z0, gap[0]],
        [gap[1], ax ? x1 : z1],
      ]
    : [[ax ? x0 : z0, ax ? x1 : z1]];
  for (const [a, b] of segs) {
    if (ax) {
      box(a, 0.85, z0 - 0.04, b, 0.92, z0 + 0.04, 0x2f6b3a);
      box(a, 0.35, z0 - 0.03, b, 0.4, z0 + 0.03, 0x2f6b3a);
      for (let x = a; x <= b; x += 2) bc(x, 0.46, z0, 0.07, 0.92, 0.07, 0x2f6b3a);
      col(a, b, 0, 0.95, z0 - 0.08, z0 + 0.08);
    } else {
      box(x0 - 0.04, 0.85, a, x0 + 0.04, 0.92, b, 0x2f6b3a);
      box(x0 - 0.03, 0.35, a, x0 + 0.03, 0.4, b, 0x2f6b3a);
      for (let z = a; z <= b; z += 2) bc(x0, 0.46, z, 0.07, 0.92, 0.07, 0x2f6b3a);
      col(x0 - 0.08, x0 + 0.08, 0, 0.95, a, b);
    }
  }
}

function track() {
  const { x0, x1, z0, z1, w } = TR,
    C = 0xc8865a,
    y = 0.04;
  for (const e of [
    box(x0, 0, z0, x1, y, z0 + w, C),
    box(x0, 0, z1 - w, x1, y, z1, C),
    box(x0, 0, z0 + w, x0 + w, y, z1 - w, C),
    box(x1 - w, 0, z0 + w, x1, y, z1 - w, C),
  ])
    e.kind = SURF.SOIL;
  for (const [x, z] of [
    [x0 + 0.8, z1 - 3],
    [x1 - 0.8, z0 + 3],
  ])
    bc(x, y + 0.005, z, 1.2, 0.005, 0.12, 0xffffff, 'b');
  box(-9, 0, z1, -7, 0.035, -20.6, 0xb9b2a6); // path from the gate
}

function play() {
  box(-16, 0, -42, -6, 0.03, -30, 0xe8d9a8); // sand pit
  // swing frame (the seats are an entity: park.swing)
  loose('play', () => {
    for (const sx of [-1.6, 1.6])
      for (const dz of [-0.5, 0.5]) bc(-12 + sx, 1.2, -33.5 + dz, 0.08, 2.4, 0.08, 0xd64545);
    bc(-12, 2.42, -33.5, 3.4, 0.1, 0.1, 0xd64545);
    col(-13.7, -13.5, 0, 2.4, -34, -33);
    col(-10.5, -10.3, 0, 2.4, -34, -33);
  });
  // slide: ladder at the back, stepped chute to the front
  loose(
    'play',
    () => {
      for (let i = 0; i < 6; i++) bc(-8, 0.25 + i * 0.3, -40.4, 0.6, 0.05, 0.06, STEEL);
      for (const sx of [-0.32, 0.32]) bc(-8 + sx, 0.9, -40.4, 0.05, 1.8, 0.06, STEEL);
      bc(-8, 1.8, -40.1, 0.8, 0.06, 0.7, 0xf5c518);
      for (let i = 0; i < 6; i++) bc(-8, 1.6 - i * 0.28, -39.6 + i * 0.36, 0.6, 0.06, 0.4, 0x2563eb);
      col(-8.4, -7.6, 0, 1.9, -40.6, -37.6);
    },
    { end: 'tumble' },
  );
  // see-saw
  loose(
    'play',
    () => {
      bc(-14.5, 0.3, -39.5, 0.2, 0.6, 0.2, 0x6b7280);
      bc(-14.5, 0.62, -39.5, 0.25, 0.06, 3.0, 0x10b981);
      col(-14.7, -14.3, 0, 0.7, -41, -38);
    },
    { hp: 2, end: 'tumble' },
  );
  PROPS.bench(-16.8, -32, 1, 0); // parents' bench
}

function gazebo() {
  const x = 10,
    z = -36;
  box(x - 2, 0, z - 2, x + 2, 0.18, z + 2, 0xd8d0c0);
  for (const [dx, dz] of [
    [-1.8, -1.8],
    [1.8, -1.8],
    [-1.8, 1.8],
    [1.8, 1.8],
  ]) {
    bc(x + dx, 1.4, z + dz, 0.2, 2.8, 0.2, 0xf0ede6);
    col(x + dx - 0.12, x + dx + 0.12, 0, 2.8, z + dz - 0.12, z + dz + 0.12);
  }
  box(x - 2.3, 2.8, z - 2.3, x + 2.3, 3.0, z + 2.3, 0xb45309);
  box(x - 1.4, 3.0, z - 1.4, x + 1.4, 3.5, z + 1.4, 0xb45309);
  box(x - 0.6, 3.5, z - 0.6, x + 0.6, 3.8, z + 0.6, 0xb45309);
}

function buildPark() {
  const { x0, x1, z0, z1 } = PARK;
  box(x0, 0, z0, x1, 0.02, z1, 0x5aa845); // lawn
  railing(x0, z0, x1, z0, [-2, 2]); // back railing, gap to the towers
  railing(x0, z0, x0, z1);
  railing(x1, z0, x1, z1);
  box(-2, 0, -53, 2, 0.035, z0, 0xb9b2a6); // path to the towers
  track();
  play();
  gazebo();
  PROPS.bench(0, -26.6, 0, -1);
  PROPS.bench(12, -26.6, 0, -1);
  PROPS.bench(-3, -44.4, 0, 1);
  PROPS.bench(18.6, -40, -1, 0);
  for (const [x, z] of [
    [TR.x0 - 1.2, TR.z1 + 1.2],
    [TR.x1 + 1.2, TR.z1 + 1.2],
    [TR.x0 - 1.2, TR.z0 - 1.2],
    [TR.x1 + 1.2, TR.z0 - 1.2],
  ])
    PROPS.lamp(x, z, 3.8);
  for (const [x, z] of [
    [6, -31],
    [16, -32],
    [-2, -39],
    [4, -42],
  ])
    tree(x, z, 0.8 + (Math.abs(x + z) % 3) * 0.1);
  // notice board by the gate (faces you as you come in from the office)
  loose('board', () => {
    for (const dx of [-0.8, 0.8]) bc(-11.5 + dx, 0.9, -22.2, 0.08, 1.8, 0.08, 0x6b3f1f);
    bc(-11.5, 1.55, -22.22, 1.9, 1.0, 0.05, 0x6b3f1f);
    place(sign('NEELKANTH RESIDENCY · GARDEN', 1.8, 0.24, '#7a1f1f', '#ffe9a8'), -11.5, 1.88, -22.19, 0);
    place(
      sign('6–9 AM · 5–9 PM · NO CRICKET · NO PETS', 1.8, 0.2, '#fef3c7', '#7a1f1f'),
      -11.5,
      1.45,
      -22.19,
      0,
    );
    col(-12.5, -10.5, 0, 2.1, -22.3, -22.1);
  });
  // the society's towers behind the garden (moved back from z -27)
  apt(-18, -58, 14, 10, 5, 0xe8c3e0, 0, 1);
  apt(2, -58, 16, 10, 6, 0xf0e6d2, 0, 1);
  apt(22, -58, 12, 10, 4, 0xf4b6a6, 0, 1);
}

export { buildPark };
