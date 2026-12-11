// Main street zone: road, footpaths, apartments with shops, carts, the chai tapri.
import * as THREE from 'three';
import { bc, box, col, sf } from '../../core/builders.js';
import { scene } from '../../core/engine.js';
import { R, pick } from '../../core/math.js';
import { SMOKERS, STEAMS, state } from '../../core/state.js';
import { lam, place, sign, tex } from '../../core/textures.js';
import { TALK } from '../../data/dialogue.js';
import { CHAI, DARK, GLASS, STEEL, WOOD } from '../palette.js';
import { handAt, npc, standing, tag } from '../people.js';
import { PROPS, apt, auto, car, dog, palm, scooter, tree } from '../props.js';

function buildStreet() {
  // ----- outside: one office on a residential street -----
  const gt = tex('#6dbb4f', 0.14, 4);
  gt.repeat.set(100, 100);
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), lam(gt));
  gm.rotation.x = -Math.PI / 2;
  gm.position.y = -0.01;
  gm.receiveShadow = true;
  scene.add(gm);
  sf(-1e3, 1e3, -1e3, 1e3, 0);
  box(-100, 0, 24, 100, 0.02, 32, 0x4a4d52);
  for (let x = -98; x < 100; x += 5) bc(x, 0.03, 28, 2.2, 0.01, 0.18, 0xf4f1e8);
  for (let z = 24.2; z < 31.8; z += 0.8)
    bc(9, 0.06, z + 0.2, 0.6, 0.08, 0.4, ((z * 1.25) | 0) % 2 ? 0xf5c518 : 0x222222);
  box(-100, 0, 19.5, 100, 0.03, 23.5, 0xc9c5bd);
  box(-100, 0, 32, 100, 0.03, 34.5, 0xc9c5bd);
  box(-100, 0, 34.5, 100, 0.025, 37.2, 0xb4ab9c);
  box(-15.5, 0, 10, 15.5, 0.03, 19.5, 0x9c958a);
  for (let x = -96; x < 96; x += 4) {
    const gap = Math.abs(x) < 3 || Math.abs(x + 9) < 3;
    if (!gap) {
      bc(x + 1, 0.13, 28, 3.6, 0.26, 0.5, 0xe8e2d4);
      bc(x + 1, 0.27, 28, 3.4, 0.04, 0.3, 0x5f8f3a);
    }
  }
  sf(-100, 100, 27.75, 28.25, 0.26);
  for (const x of [-35, -20, -5, 10, 25, 40]) {
    bc(x, 3.5, 23.45, 0.22, 7, 0.22, 0x8a8a8a);
    bc(x, 6.8, 23.45, 0.1, 0.1, 1.4, 0x6b6b6b);
    bc(x, 6.1, 22.85, 0.08, 0.08, 1.2, 0x6b6b6b);
    bc(x, 6.0, 22.3, 0.35, 0.08, 0.25, 0xfff7d6, 'b');
    bc(x, 5.2, 23.6, 0.3, 0.4, 0.2, 0x555555);
    pick([0, 0, 0]);
    col(x - 0.2, x + 0.2, 0, 7, 23.25, 23.65);
  }
  for (const dz of [-0.6, 0, 0.6])
    box(-35, 6.86, 23.45 + dz - 0.012, 40, 6.885, 23.45 + dz + 0.012, 0x1a1a1a);
  auto(-14, 24.75);
  auto(-18.5, 24.75);
  car(16, 31.4, 0xf0f0f0);
  car(23, 31.4, 0xd64545);
  car(-34, 31.4, 0x3b6fd6);
  const SC = [0xd64545, 0x1f1f1f, 0xf0f0f0, 0x3b6fd6, 0x8a8f96, 0xf5c518];
  for (let i = 0; i < 6; i++) scooter(-13 + i * 1, 14.5, pick(SC));
  for (let i = 0; i < 6; i++) scooter(5 + i * 1, 14.5, pick(SC));
  for (let i = 0; i < 5; i++) scooter(-27 + i * 1, 35.8, pick(SC));
  for (const [x, z] of [
    [-20, 1],
    [-20, -14],
    [20, -15],
    [20, 3],
    [-21, 17],
    [21, 17],
    [-6, -17],
    [9, -18],
    [-40, 20],
    [40, 20],
    [0, -40],
    [-44, -14],
    [44, -12],
  ])
    tree(x, z, 0.9 + R() * 0.4);
  for (const [x, z] of [
    [-14, 17.5],
    [13, 17.5],
    [-28, -15],
    [28, -17],
    [-17, -19],
    [17, 9],
  ])
    palm(x, z, 5 + ((R() * 2) | 0));
  apt(-40, 42, 14, 10, 5, 0xf3d9a4, 0, -1);
  apt(-23, 42, 14, 10, 6, 0xa8d5e2, 0, -1, ['med', 'mob', 'xer']);
  apt(-6, 42, 14, 10, 4, 0xf4b6a6, 0, -1, ['swt', 'kir', 'sal']);
  apt(11, 42, 14, 10, 5, 0xc8e6a0, 0, -1, ['bak', 'food']);
  apt(28, 42, 14, 10, 6, 0xe8c3e0, 0, -1);
  apt(45, 42, 14, 10, 4, 0xf0e6d2, 0, -1);
  apt(-32, -4, 14, 10, 5, 0xf4b6a6, 1, 0);
  apt(-32, 12, 12, 10, 4, 0xf3d9a4, 1, 0);
  apt(31, -6, 14, 10, 6, 0xa8d5e2, -1, 0);
  apt(31, 11, 12, 10, 4, 0xc8e6a0, -1, 0);
  apt(-18, -27, 14, 10, 5, 0xe8c3e0, 0, 1);
  apt(2, -27, 16, 10, 6, 0xf0e6d2, 0, 1);
  apt(22, -27, 12, 10, 4, 0xf4b6a6, 0, 1);
  PROPS.wall(-24.8, -12, -24.8, 19, [3.6, 6.4], 'SHANTI KUNJ CHS');
  PROPS.wall(24.8, -14, 24.8, 19, [1.6, 4.4], 'SAI ASHIRWAD APTS');
  PROPS.wall(-28, -20.6, 30, -20.6, [-9.5, -6.5], 'NEELKANTH RESIDENCY');
  for (let i = 0; i < 14; i++) {
    R();
    R();
    R();
    R();
    R();
  } // (clouds removed: plain sky reads cleaner)
  for (let x = -48; x <= 48; x += 4) bc(x, 0.5, -44, 0.15, 1, 0.15, 0xffffff);
  box(-48, 0.75, -44.06, 48, 0.85, -43.94, 0xffffff);
  // street life props
  PROPS.cart(
    4,
    20.6,
    (x, z) => {
      bc(x, 1.05, z, 1.2, 0.5, 0.6, GLASS, 'g');
      for (let i = 0; i < 14; i++)
        bc(
          x - 0.45 + (i % 7) * 0.15,
          0.88 + ((i / 7) | 0) * 0.12,
          z - 0.1 + (i % 2) * 0.15,
          0.1,
          0.08,
          0.1,
          0xe0b060,
        );
      bc(x + 0.65, 0.95, z, 0.3, 0.35, 0.3, STEEL);
    },
    'PANI PURI ₹30',
    '#16a34a',
    '#ffffff',
  );
  standing(4, 0, 21.5, 0, -1, {
    noBadge: 1,
    sh: 0xf5f5f5,
  });
  PROPS.cart(
    13,
    20.6,
    (x, z) => {
      for (let i = 0; i < 5; i++)
        bc(
          x - 0.7 + i * 0.35,
          0.92,
          z,
          0.3,
          0.25,
          0.6,
          [0xf5c518, 0xff8c1a, 0xe23b3b, 0x6abf3a, 0xf5c518][i],
        );
    },
    'FRESH FRUITS',
    '#f5c518',
    '#7a1f1f',
  );
  standing(13, 0, 21.5, 0, -1, {
    noBadge: 1,
  });
  PROPS.bin(-3, 20.1);
  PROPS.bin(-2.4, 20.1, 0x1d4ed8);
  PROPS.bin(8, 35.9);
  PROPS.bin(-15, 35.9, 0x1d4ed8);
  PROPS.hoard(-27, 20.4, 0, ['GOLD LOAN IN 10 MINS', 'Shree Finance · Call now'], '#f5c518', '#7a1f1f');
  PROPS.hoard(
    26,
    35.6,
    Math.PI,
    ['LEARN PYTHON IN 30 DAYS', 'CodeBhai Classes · Batch starts Monday'],
    '#1d4ed8',
    '#ffffff',
  );
  PROPS.busStop(-38, 33.6);
  PROPS.cycle(1.5, 35.7);
  PROPS.cycle(2.3, 35.7);
  PROPS.cow(18, 0.26, 28);
  for (const [x, z] of [
    [-10, 26.4],
    [15, 29.6],
    [-30, 29.6],
  ])
    PROPS.disc(x, z, 0.7, 0x2a2c30);
  for (const [x, z] of [
    [5, 25.8],
    [-22, 30.5],
    [30, 26.8],
  ])
    PROPS.disc(x, z, 0.9, 0x3a3530);
  for (let i = 0; i < 4; i++) bc(-6.6 + i * 0.5, 0.22, 36.2, 0.4, 0.44, 0.4, 0xe23b3b);
  bc(-4.5, 0.3, 36.2, 0.35, 0.6, 0.35, 0x6ec6ff, 'g');
  dog(-6.4, 21.9);
  // chai tapri
  const tx = -9,
    tz = 21.4;
  bc(tx, 0.5, tz, 1.8, 0.9, 1, WOOD);
  bc(tx, 0.97, tz, 1.9, 0.05, 1.1, STEEL);
  bc(tx - 0.4, 1.13, tz, 0.28, 0.28, 0.28, 0x9aa0a6);
  bc(tx - 0.4, 1.32, tz + 0.17, 0.06, 0.06, 0.12, 0x9aa0a6);
  bc(tx + 0.3, 1.05, tz, 0.3, 0.12, 0.3, 0x333333);
  bc(tx + 0.3, 1.14, tz, 0.12, 0.06, 0.12, 0xff8c1a, 'b');
  for (let i = 0; i < 5; i++) bc(tx + 0.55 + i * 0.07, 1.03, tz - 0.3, 0.05, 0.08, 0.05, CHAI);
  bc(tx + 0.7, 1.12, tz + 0.15, 0.3, 0.24, 0.14, 0xd94a3a);
  bc(tx + 0.7, 1.25, tz + 0.15, 0.3, 0.02, 0.14, 0xf5f5f5);
  for (let i = 0; i < 4; i++)
    bc(tx - 0.7 + i * 0.12, 1.06, tz + 0.25, 0.08, 0.12, 0.08, pick([0xf5c518, 0xe23b3b, 0x10b981]));
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) bc(tx + sx * 1, 1.2, tz + sz * 0.6, 0.05, 2.2, 0.05, DARK);
  bc(tx, 2.3, tz, 2.4, 0.06, 1.5, 0x2f7fbf);
  for (let i = 0; i < 6; i++)
    bc(tx - 0.9 + i * 0.36, 1.62, tz + 0.45, 0.12, 0.3, 0.02, pick([0xe23b3b, 0xf5c518, 0x3b82f6, 0x10b981]));
  place(sign('CHAI ₹10 · CIGARETTE ₹20', 2.2, 0.36, '#f5c518', '#7a1f1f'), tx, 2.08, tz - 0.76, Math.PI);
  col(tx - 1, tx + 1, 0, 1.2, tz - 0.55, tz + 0.55);
  standing(tx, 0, tz + 0.95, 0, -1, {
    noBadge: 1,
    sh: 0xf8fafc,
  }).noHit = 1;
  tag('Chaiwala Bhaiya', tx, 2.05 + 0.55, tz + 0.95);
  standing(tx - 1.35, 0, tz - 1.25, 1, 0, {
    cig: 1,
  }).noHit = 1;
  npc('Rohit', tx - 1.35, 0, tz - 1.25, TALK.Rohit);
  {
    const hp = handAt(tx - 1.35, 0, tz - 1.25, 1, 0, 0.19, 0.84);
    SMOKERS.push({
      ...hp,
      hx: tx - 1.35 + 0.2,
      hy: 1.6,
      hz: tz - 1.25,
      fx: 1,
      fz: 0,
      t: 3,
    });
  }
  standing(tx + 1.35, 0, tz - 1.25, -1, 0, {
    chai: 1,
  }).noHit = 1;
  npc('Sneha', tx + 1.35, 0, tz - 1.25, TALK.Sneha);
  STEAMS.push(handAt(tx + 1.35, 0, tz - 1.25, -1, 0, 0.1, 0.92));
  STEAMS.push({
    x: tx - 0.4,
    y: 1.4,
    z: tz + 0.25,
    big: 1,
  });
  for (const sx of [-1.6, 1.6]) bc(tx + sx, 0.22, tz - 2.1, 0.35, 0.44, 0.35, 0xe23b3b);
  state.TAPRI = {
    x: tx,
    z: tz - 1.3,
  };
}

export { buildStreet };
