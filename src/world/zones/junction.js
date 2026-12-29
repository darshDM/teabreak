// Traffic junction zone: a north-south cross road (x 56..64) meets the main road (z 24..32) east of
// the market. Zebra crossings, stop lines, the traffic island for the cop, the bus stop, corner
// buildings. Signals and the cop are entities (anchors below). See docs/CITY_PLAN.md.
import { defineAnchors } from '../../core/anchors.js';
import { bc, box, col, loose, sf } from '../../core/builders.js';
import { place, sign } from '../../core/textures.js';
import { CORE, JX0, JX1, ROAD } from '../city.js';
import { PROPS, apt, tree } from '../props.js';

const ASPHALT = 0x4a4d52,
  WHITE = 0xf4f1e8,
  CX = (JX0 + JX1) / 2,
  CZ = (ROAD.z0 + ROAD.z1) / 2,
  FP = 2.5; // footpath width along the cross road

defineAnchors('junction', {
  'junction.center': { x: CX, z: CZ },
  // signal poles on the four corners; facing = the way the lamps look (towards the traffic they stop)
  'junction.signal.nw': { x: JX0 - 1.2, z: ROAD.z0 - 1.2, facing: -Math.PI / 2 }, // stops eastbound
  'junction.signal.se': { x: JX1 + 1.2, z: ROAD.z1 + 1.2, facing: Math.PI / 2 }, // stops westbound
  'junction.signal.ne': { x: JX1 + 1.2, z: ROAD.z0 - 1.2, facing: Math.PI }, // stops southbound
  'junction.signal.sw': { x: JX0 - 1.2, z: ROAD.z1 + 1.2, facing: 0 }, // stops northbound
  'junction.cop': { x: CX, y: 0.5, z: CZ, facing: Math.PI / 2 }, // on the traffic island
  'junction.cop-booth': { x: JX1 + 2.6, z: 20.4, facing: -Math.PI / 2 },
  'junction.busstop': { x: 48, z: 33.6, facing: Math.PI },
  'junction.zebra.w': { x: JX0 - 4, z: CZ },
  'junction.zebra.e': { x: JX1 + 4, z: CZ },
  'junction.zebra.n': { x: CX, z: ROAD.z0 - 2.4 },
  'junction.zebra.s': { x: CX, z: ROAD.z1 + 2.4 },
});

function zebraX(x, z0, z1) {
  // stripes across an east-west road at x
  for (let z = z0 + 0.4; z < z1 - 0.2; z += 0.8) bc(x, 0.03, z, 3, 0.01, 0.45, WHITE, 'b');
}
function zebraZ(z, x0, x1) {
  for (let x = x0 + 0.4; x < x1 - 0.2; x += 0.8) bc(x, 0.035, z, 0.45, 0.01, 3, WHITE, 'b');
}

function buildJunction() {
  // cross road (north and south arms; the crossing square is the main road's asphalt)
  box(JX0, 0, CORE.z0, JX1, 0.02, ROAD.z0, ASPHALT);
  box(JX0, 0, ROAD.z1, JX1, 0.02, CORE.z1, ASPHALT);
  for (let z = CORE.z0 + 5; z < CORE.z1 - 4; z += 5)
    if (z < ROAD.z0 - 5 || z > ROAD.z1 + 4) bc(CX, 0.03, z, 0.18, 0.01, 2.2, WHITE);
  // footpaths along the cross road (the main road's footpaths stop at JX0 / JX1)
  for (const [x0, x1] of [
    [JX0 - FP, JX0],
    [JX1, JX1 + FP],
  ]) {
    box(x0, 0, CORE.z0, x1, 0.03, ROAD.z0 - 0.5, 0xc9c5bd);
    box(x0, 0, ROAD.z1, x1, 0.03, CORE.z1, 0xc9c5bd);
  }
  // corner footpaths where the two roads meet
  for (const [x0, x1] of [
    [JX0 - FP, JX0],
    [JX1, JX1 + FP],
  ]) {
    box(x0, 0, ROAD.z0 - 4.5, x1, 0.031, ROAD.z0, 0xc9c5bd);
    box(x0, 0, ROAD.z1, x1, 0.031, ROAD.z1 + 5.2, 0xc9c5bd);
  }
  // zebra crossings on all four arms + stop lines
  zebraX(JX0 - 4, ROAD.z0, ROAD.z1);
  zebraX(JX1 + 4, ROAD.z0, ROAD.z1);
  zebraZ(ROAD.z0 - 2.4, JX0, JX1);
  zebraZ(ROAD.z1 + 2.4, JX0, JX1);
  bc(JX0 - 6, 0.03, ROAD.laneE, 0.3, 0.01, 3.4, WHITE, 'b');
  bc(JX1 + 6, 0.03, ROAD.laneW, 0.3, 0.01, 3.4, WHITE, 'b');
  bc(CX - 2, 0.035, ROAD.z0 - 4.6, 3.6, 0.01, 0.3, WHITE, 'b');
  bc(CX + 2, 0.035, ROAD.z1 + 4.6, 3.6, 0.01, 0.3, WHITE, 'b');
  // traffic island with the cop's umbrella in the middle of the crossing
  bc(CX, 0.25, CZ, 1.6, 0.5, 1.6, 0xf5c518);
  for (let i = 0; i < 4; i++) bc(CX, 0.12 + i * 0.12, CZ, 1.62, 0.05, 1.62, i % 2 ? 0x111111 : 0xf5c518);
  sf(CX - 0.8, CX + 0.8, CZ - 0.8, CZ + 0.8, 0.5);
  loose(
    'play',
    () => {
      bc(CX + 0.6, 1.6, CZ - 0.6, 0.06, 2.2, 0.06, 0x6b7280);
      for (let i = 0; i < 4; i++)
        bc(
          CX + 0.6,
          2.72 - i * 0.03,
          CZ - 0.6,
          2.2 - i * 0.5,
          0.06,
          2.2 - i * 0.5,
          i % 2 ? 0xffffff : 0xd64545,
        );
      col(CX + 0.5, CX + 0.7, 0.5, 2.6, CZ - 0.7, CZ - 0.5);
    },
    { hp: 1, hpMax: 1, value: 2500 },
  );
  // cop booth on the north-east corner
  const bx = JX1 + 2.6,
    bz = 20.4;
  box(bx - 1, 0, bz - 1, bx + 1, 2.4, bz + 1, 0xf0ede6);
  box(bx - 1.15, 2.4, bz - 1.15, bx + 1.15, 2.55, bz + 1.15, 0x1d4ed8);
  place(sign('TRAFFIC POLICE', 1.6, 0.3, '#1d4ed8', '#ffffff'), bx - 1.02, 2.1, bz, -Math.PI / 2);
  place(sign('TRAFFIC POLICE', 1.6, 0.3, '#1d4ed8', '#ffffff'), bx, 2.1, bz + 1.02, 0);
  col(bx - 1, bx + 1, 0, 2.5, bz - 1, bz + 1);
  // bus stop (moved here from the west end of the street)
  PROPS.busStop(48, 33.6);
  PROPS.hoard(
    JX1 + 3.5,
    36.6,
    Math.PI,
    ['TRAFFIC RULES: RED MEANS STOP', 'Yes, even for autos.'],
    '#d64545',
    '#ffffff',
  );
  // corner buildings
  apt(75, 42, 14, 10, 5, 0xf3d9a4, 0, -1);
  apt(74, 10, 14, 10, 4, 0xa8d5e2, -1, 0);
  apt(74, -10, 12, 10, 6, 0xe8c3e0, -1, 0);
  apt(46, 2, 12, 10, 5, 0xf0e6d2, 1, 0);
  apt(46, -16, 12, 10, 4, 0xc8e6a0, 1, 0);
  for (const [x, z] of [
    [52, 14],
    [52, -6],
    [68, -24],
    [52, -30],
  ])
    tree(x, z, 1);
  PROPS.lamp(JX0 - 2, 14);
  PROPS.lamp(JX1 + 2, 4);
  PROPS.lamp(JX0 - 2, -14);
  PROPS.lamp(JX1 + 2, -30);
}

export { buildJunction };
