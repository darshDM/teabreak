// Office campus zone: everything inside the Blockworks compound around the tower.
//   front gate (boom barrier + guard cabin) on the east driveway, parking strip with the boss's slot
//   along the east wall, canteen + smoking corner behind the tower.
// Static massing only: interactive things (barrier arm, boss's car, tables...) are entities that
// spawn at the anchors below. See docs/CITY_PLAN.md.
import { defineAnchors } from '../../core/anchors.js';
import { bc, box, col } from '../../core/builders.js';
import { place, sign } from '../../core/textures.js';
import { PROPS, car } from '../props.js';
import { GLASS, STEEL } from '../palette.js';

const ASPHALT = 0x4a4d52,
  WHITE = 0xf4f1e8,
  BAY_Z = [14.2, 11.5, 8.8, 6.1, 3.4, 0.7, -2.0, -4.7]; // parking bay centres (bay 1 = boss)

defineAnchors('campus', {
  // gate: barrier arm pivots at the west post and spans the driveway (x 16..19.5) when closed
  'campus.gate.barrier': { x: 16.1, z: 19.3, facing: Math.PI / 2, length: 3.4 },
  'campus.gate.guard': { x: 20.0, z: 17.4, facing: -Math.PI / 2 }, // guard stands at his cabin window
  'campus.gate.cabin': { x: 21.6, z: 17.6, facing: -Math.PI / 2 },
  // parking: cars nose-in towards the east wall, facing = +x
  'campus.parking.boss-slot': { x: 22.3, z: BAY_Z[0], facing: -Math.PI / 2 }, // reverse-parked, nose out (of course)
  ...Object.fromEntries(
    BAY_Z.slice(1).map((z, i) => [`campus.parking.bay-${i + 2}`, { x: 22.3, z, facing: Math.PI / 2 }]),
  ),
  'campus.parking.lane': { x: 18.1, z: 5, facing: Math.PI }, // middle of the driveway
  // canteen behind the tower (counter on the north side, serving towards +z)
  'campus.canteen': { x: -7, z: -15.5, x0: -11, x1: -3, z0: -18.6, z1: -12.4 },
  'campus.canteen.counter': { x: -7, z: -17.9, facing: 0 },
  'campus.canteen.cook': { x: -7, z: -18.6, facing: 0 },
  'campus.canteen.table-1': { x: -9.2, z: -14.2 },
  'campus.canteen.table-2': { x: -5.2, z: -14.2 },
  'campus.canteen.table-3': { x: -7.2, z: -16.0 },
  'campus.canteen.vending': { x: -2.2, z: -18.62, facing: 0 }, // beside the kitchen, facing the tables
  'campus.smoking.bench': { x: 6, z: -17.6, facing: 0 },
  'campus.smoking.ashtray': { x: 8, z: -16.6 },
  'campus.back.water-tank': { x: 12, z: -18.5 },
});

function gate() {
  // compound wall along the footpath, with the vehicle gate on the east driveway
  for (const [x0, x1] of [
    [-24.8, -15.6],
    [19.9, 24.8],
  ]) {
    box(x0, 0, 19.18, x1, 1.2, 19.42, 0xd8d0c0);
    box(x0, 1.2, 19.15, x1, 1.27, 19.45, 0xb8ae9c);
    col(x0, x1, 0, 1.3, 19.15, 19.45);
  }
  for (const gx of [-15.5, 15.75, 19.75]) {
    bc(gx, 1.1, 19.3, 0.5, 2.2, 0.5, 0xc9a26b);
    col(gx - 0.25, gx + 0.25, 0, 2.2, 19.05, 19.55);
  }
  bc(15.25, 0.6, 19.3, 0.5, 1.2, 0.24, 0xd8d0c0); // short wall between forecourt and gate post
  col(15.0, 15.5, 0, 1.2, 19.15, 19.45);
  place(sign('BLOCKWORKS · GATE 2 · VEHICLES', 3.6, 0.4, '#1f2a44', '#ffffff'), 17.75, 2.55, 19.56, 0);
  bc(17.75, 2.55, 19.3, 4.4, 0.5, 0.12, 0x1f2a44);
  // driveway across the footpath
  box(16, 0, 19.5, 19.5, 0.04, 23.5, 0x8d8a84);
  // guard cabin
  const cx = 21.6,
    cz = 17.6;
  box(cx - 1.1, 0, cz - 1.1, cx + 1.1, 2.5, cz + 1.1, 0xe7e2d6);
  box(cx - 1.25, 2.5, cz - 1.25, cx + 1.25, 2.65, cz + 1.25, 0x7a1f1f);
  bc(cx - 1.11, 1.45, cz, 0.04, 0.9, 1.5, GLASS, 'g'); // window towards the gate
  bc(cx, 1.05, cz + 1.11, 0.8, 2.0, 0.04, 0x6b3f1f); // door (faces the road)
  place(sign('SECURITY', 1.4, 0.3, '#7a1f1f', '#ffffff'), cx - 1.13, 2.2, cz, -Math.PI / 2);
  col(cx - 1.1, cx + 1.1, 0, 2.6, cz - 1.1, cz + 1.1);
  // his plastic chair and register desk outside the window
  bc(20.1, 0.42, 16.3, 0.45, 0.05, 0.45, 0x2563eb);
  bc(20.1, 0.7, 16.08, 0.45, 0.5, 0.05, 0x2563eb);
  bc(20.1, 0.2, 16.3, 0.4, 0.4, 0.4, 0x1e40af);
  bc(20.25, 0.75, 17.6, 0.5, 0.06, 0.9, 0x8a6a48);
  bc(20.25, 0.37, 17.6, 0.06, 0.74, 0.8, 0x6b4a2f);
  bc(20.25, 0.79, 17.6, 0.3, 0.02, 0.4, 0xf5f5f5); // visitor register
  col(19.9, 20.5, 0, 0.8, 17.1, 18.1);
}

function parking() {
  box(15, 0, -7.5, 20.2, 0.035, 19.5, ASPHALT); // driveway
  box(20.2, 0, -6.2, 24.65, 0.036, 15.6, 0x55585e); // bays
  for (let z = -6.05; z <= 15.6; z += 2.7) bc(22.4, 0.045, z, 4.3, 0.01, 0.1, WHITE, 'b');
  BAY_Z.forEach((z, i) => {
    bc(24.0, 0.08, z, 0.2, 0.12, 1.4, i == 0 ? 0xf5c518 : 0x9aa0a6); // wheel stop
    const lbl = i == 0 ? 'RESERVED · KHANNA SIR · DM' : 'BAY ' + (i + 1);
    place(
      sign(
        lbl,
        i == 0 ? 2.3 : 0.9,
        i == 0 ? 0.36 : 0.26,
        i == 0 ? '#7a1f1f' : '#1f2a44',
        i == 0 ? '#ffe9a8' : '#ffffff',
      ),
      24.6,
      1.25,
      z,
      -Math.PI / 2,
    );
  });
  bc(22.3, 0.046, BAY_Z[0], 3.6, 0.01, 2.2, 0x9a7a14); // the boss's painted bay
  // arrows on the driveway
  for (const z of [16, 6, -4]) {
    bc(18.1, 0.045, z, 0.25, 0.01, 1.6, WHITE, 'b');
    bc(18.1, 0.045, z + 0.9, 0.7, 0.01, 0.25, WHITE, 'b');
  }
  // colleagues' cars (static; boss's car is an entity)
  car(22.3, BAY_Z[2], 0xf0f0f0);
  car(22.3, BAY_Z[4], 0x8a8f96);
  car(22.3, BAY_Z[6], 0xd64545);
  PROPS.lamp(19.9, 10);
  PROPS.lamp(19.9, -2);
}

function canteen() {
  box(-12, 0, -19.2, 12.5, 0.03, -10.6, 0xb9b2a6); // paved back yard
  // canopy over the canteen
  for (const [x, z] of [
    [-11, -18.6],
    [-3, -18.6],
    [-11, -12.4],
    [-3, -12.4],
  ]) {
    bc(x, 1.45, z, 0.12, 2.9, 0.12, STEEL);
    col(x - 0.08, x + 0.08, 0, 2.9, z - 0.08, z + 0.08);
  }
  box(-11.3, 2.9, -18.9, -2.7, 3.0, -12.1, 0x1f8f4e);
  place(
    sign('CANTEEN · Thali ₹60 · Vada pav ₹15 · Chai ₹10', 5.2, 0.4, '#1f8f4e', '#ffffff'),
    -7,
    2.68,
    -12.08,
    0,
  );
  // counter + kitchen
  box(-10.4, 0, -18.25, -3.6, 1.0, -17.55, 0x8a6a48);
  box(-10.5, 1.0, -18.3, -3.5, 1.05, -17.5, 0xd1d5db);
  col(-10.5, -3.5, 0, 1.1, -18.3, -17.5);
  bc(-9.6, 1.35, -17.9, 0.45, 0.6, 0.45, STEEL); // tea urn
  bc(-9.6, 1.7, -17.9, 0.3, 0.1, 0.3, 0x111111);
  for (let i = 0; i < 4; i++)
    bc(-8.2 + i * 0.5, 1.12, -17.8, 0.36, 0.1, 0.36, [0xf5c518, 0xe23b3b, 0xffffff, 0x10b981][i]); // food trays
  box(-10.8, 0, -20.3, -3.2, 2.6, -18.6, 0xe7e2d6); // kitchen box
  col(-10.8, -3.2, 0, 2.6, -20.3, -18.6);
  // tables with stools (static for now; see tickets for flippable tables)
  for (const [x, z] of [
    [-9.2, -14.2],
    [-5.2, -14.2],
    [-7.2, -16.0],
  ]) {
    bc(x, 0.76, z, 1.4, 0.05, 0.8, 0xe8e4dc);
    bc(x, 0.37, z, 0.12, 0.74, 0.12, STEEL);
    col(x - 0.7, x + 0.7, 0, 0.8, z - 0.4, z + 0.4);
    for (const [sx, sz] of [
      [-0.45, -0.7],
      [0.45, -0.7],
      [-0.45, 0.7],
      [0.45, 0.7],
    ]) {
      bc(x + sx, 0.45, z + sz, 0.34, 0.05, 0.34, 0xe23b3b);
      bc(x + sx, 0.22, z + sz, 0.06, 0.44, 0.06, STEEL);
    }
  }
}

function smokingCorner() {
  box(4, 0, -18.8, 10, 0.034, -14.6, 0xc9b98a);
  for (let x = 4.2; x < 10; x += 0.6) bc(x, 0.04, -14.65, 0.35, 0.01, 0.1, 0xf5c518, 'b');
  bc(4.3, 1.2, -15, 0.08, 2.4, 0.08, 0x5b6068);
  place(sign('SMOKING ZONE', 1.2, 0.3, '#f5c518', '#111111'), 4.3, 2.2, -14.94, 0);
  PROPS.bench(6, -17.6, 0, 1);
  PROPS.bench(8.6, -17.9, 0, 1);
  bc(8, 0.45, -16.6, 0.35, 0.9, 0.35, 0x9aa0a6); // sand ashtray bin
  bc(8, 0.92, -16.6, 0.3, 0.04, 0.3, 0xe8d9a8);
  col(7.8, 8.2, 0, 0.95, -16.8, -16.4);
  // overhead water tank on a stand
  for (const [x, z] of [
    [11.3, -19.2],
    [12.7, -19.2],
    [11.3, -17.8],
    [12.7, -17.8],
  ])
    bc(x, 1.0, z, 0.12, 2, 0.12, STEEL);
  bc(12, 2.7, -18.5, 1.6, 1.4, 1.6, 0x1f1f1f);
  col(11.2, 12.8, 0, 3.4, -19.3, -17.7);
}

function buildCampus() {
  gate();
  parking();
  canteen();
  smokingCorner();
}

export { buildCampus };
