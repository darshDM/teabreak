// Office tower zone: Blockworks, 4 floors, stairs, lift shaft, desks, cabin, pantry.
import { defineAnchors } from '../../core/anchors.js';
import { bc, box, col, cols, loose, pcol, pend, pmark, scr, sf } from '../../core/builders.js';
import { R, pick, vary } from '../../core/math.js';
import { LIFTDOORS, STEAMS, clockMeshes, state } from '../../core/state.js';
import { canvasPlane, carpets, ceil, edgeM, place, roofM, sign, slab } from '../../core/textures.js';
import { TALK } from '../../data/dialogue.js';
import {
  CHAI,
  CONC,
  DARK,
  DESK,
  GLASS,
  H,
  LEG,
  LIFTC,
  NF,
  PART,
  SOFA,
  STEEL,
  TEAMS,
  WALL,
  WOOD,
  X0,
  X1,
  Z0,
  Z1,
} from '../palette.js';
import { handAt, npc, seated, standing } from '../people.js';
import { plant } from '../props.js';
import { lrng } from '../screens.js';

// Named spots for entities in this zone (see src/core/anchors.js for the facing convention).
// y is the floor height: floor k stands at y = k * H (H = 4).
// Glass walls of the meeting rooms (floors 1, 3) and the boss cabin (floor 2): five panels each.
// Front wall z = 4 (door gap x -9.6..-8.4), side wall x = -7. w, h = panel size; blinds in the cabin.
function glassPanels(k, room) {
  const y = k * 4,
    p = `office.f${k}.${room}.glass-`,
    blinds = room === 'cabin';
  return {
    [p + 'front-a']: { x: -13.65, y, z: 4, facing: Math.PI, w: 2.7, h: 3.75, blinds },
    [p + 'front-b']: { x: -10.95, y, z: 4, facing: Math.PI, w: 2.7, h: 3.75, blinds },
    [p + 'front-c']: { x: -7.7, y, z: 4, facing: Math.PI, w: 1.4, h: 3.75, blinds },
    [p + 'side-a']: { x: -7, y, z: 5.465, facing: Math.PI / 2, w: 2.93, h: 3.75 },
    [p + 'side-b']: { x: -7, y, z: 8.39, facing: Math.PI / 2, w: 2.92, h: 3.75 },
  };
}
defineAnchors('office', {
  ...glassPanels(1, 'meeting'),
  ...glassPanels(2, 'cabin'),
  ...glassPanels(3, 'meeting'),
  'office.f1.meeting': { x: -11, y: 4, z: 7, x0: -15, x1: -7, z0: 4, z1: 10 },
  'office.f3.meeting': { x: -11, y: 12, z: 7, x0: -15, x1: -7, z0: 4, z1: 10 },
  'office.f2.cabin': { x: -11, y: 8, z: 7, x0: -15, x1: -7, z0: 4, z1: 10 }, // area of Khanna sir's cabin
  'office.f2.cabin.boss': { x: -11, y: 8, z: 8.15, facing: Math.PI },
  'office.f2.cabin.side': { x: -9.05, y: 8, z: 8.2 }, // beside the desk, on the way to the door
  'office.f2.cabin.door': { x: -9.0, y: 8, z: 3.0 }, // just outside the cabin door
  'office.f2.cabin.trophies': { x: -14.6, y: 8, z: 9.0, facing: Math.PI / 2 }, // west wall, by the bookshelf
  // Khanna sir's escape loop round the open office (aisles between the desk rows)
  'office.f2.run-1': { x: 9.3, y: 8, z: 2.4 },
  'office.f2.run-2': { x: 9.3, y: 8, z: -3.0 },
  'office.f2.run-3': { x: -14.0, y: 8, z: -3.0 },
  'office.f2.run-4': { x: -14.0, y: 8, z: 2.4 },
  'office.f2.floor': { x: 0, y: 8, z: 0, x0: -14.6, x1: 10.6, z0: -9.6, z1: 9.6 }, // walkable, stairs excluded
  'office.f2.printer': { x: -6.4, y: 8, z: 4.75, facing: Math.PI },
  // pantry water cooler on floors 1-3 (against the back wall, facing into the office)
  ...Object.fromEntries(
    [1, 2, 3].map((k) => [`office.f${k}.pantry.cooler`, { x: 9.6, y: k * 4, z: 9.3, facing: Math.PI }]),
  ),
  // fire extinguisher on the stairwell wall, floors 1-3 (office side, near the stairs exit)
  ...Object.fromEntries(
    [1, 2, 3].map((k) => [`office.f${k}.extinguisher`, { x: 10.9, y: k * 4, z: -4.6, facing: -Math.PI / 2 }]),
  ),
});

function buildTowerShell() {
  // ----- building shell -----
  slab(X0, X1, Z0, Z1, 0.03, carpets[0], edgeM, 0.06);
  function side(ax, f, a0, a1, b, gap) {
    const t = 0.3,
      seg = (s0, s1, y0, y1, c, k) =>
        ax == 'z'
          ? box(s0, y0, f - t / 2, s1, y1, f + t / 2, c, k)
          : box(f - t / 2, y0, s0, f + t / 2, y1, s1, c, k);
    for (const [s0, s1] of gap
      ? [
          [a0, gap[0]],
          [gap[1], a1],
        ]
      : [[a0, a1]]) {
      seg(s0, s1, b, b + 1, CONC);
      seg(s0, s1, b + 1, b + 3.3, GLASS, 'g');
      ax == 'z' ? col(s0, s1, b, b + H, f - t / 2, f + t / 2) : col(f - t / 2, f + t / 2, b, b + H, s0, s1);
    }
    seg(a0, a1, b + 3.3, b + H, CONC);
    if (gap) {
      seg(gap[0], gap[1], b + 3, b + 3.3, GLASS, 'g');
      seg(gap[0] - 0.12, gap[0] + 0.04, b, b + 3.3, DARK);
      seg(gap[1] - 0.04, gap[1] + 0.12, b, b + 3.3, DARK);
    }
    for (let s = a0 + 3; s < a1 - 0.1; s += 3) {
      if (gap && s > gap[0] - 0.3 && s < gap[1] + 0.3) continue;
      ax == 'z'
        ? box(s - 0.06, b + 1, f - 0.2, s + 0.06, b + 3.3, f + 0.2, DARK)
        : box(f - 0.2, b + 1, s - 0.06, f + 0.2, b + 3.3, s + 0.06, DARK);
    }
  }
  for (let k = 0; k < NF; k++) {
    const b = k * H;
    side('z', Z1, X0, X1, b, k == 0 ? [-2, 2] : null);
    side('z', Z0, X0, X1, b);
    side('x', X0, Z0, Z1, b);
    side('x', X1, Z0, Z1, b);
  }
  for (let k = 1; k <= NF; k++) {
    const y = k * H;
    if (k == NF) {
      slab(X0 - 0.2, X1 + 0.2, Z0 - 0.2, Z1 + 0.2, y, roofM, ceil, 0.3);
      continue;
    }
    const c = carpets[k];
    slab(X0, 11, Z0, Z1, y, c, ceil);
    slab(11, X1, Z0, -6, y, c, ceil);
    slab(11, X1, 4, 4.4, y, c, ceil);
    slab(11, X1, 9.6, Z1, y, c, ceil);
    slab(11, 11.3, 4.4, 9.6, y, c, ceil);
    slab(14.7, X1, 4.4, 9.6, y, c, ceil);
    sf(X0, 11, Z0, Z1, y);
    sf(11, X1, Z0, -6, y);
    sf(11, X1, 4, 4.4, y);
    sf(11, X1, 9.6, Z1, y);
    sf(11, 11.3, 4.4, 9.6, y);
    sf(14.7, X1, 4.4, 9.6, y);
    if (k == 3) {
      slab(11, 13, -6, 2, y, c, ceil);
      slab(11, X1, 2, 4, y, c, ceil);
      sf(11, 13, -6, 2, y);
      sf(11, X1, 2, 4, y);
    }
  }
  for (const [a, b2, c2, d2] of [
    [X0 - 0.2, X1 + 0.2, Z0 - 0.2, Z0 + 0.1],
    [X0 - 0.2, X1 + 0.2, Z1 - 0.1, Z1 + 0.2],
    [X0 - 0.2, X0 + 0.1, Z0, Z1],
    [X1 - 0.1, X1 + 0.2, Z0, Z1],
  ])
    box(a, 16, c2, b2, 16.8, d2, CONC);
  for (const x of [6, 8.4]) {
    bc(x, 16.2, -7, 1.7, 0.4, 1.7, CONC);
    bc(x, 17.15, -7, 1.5, 1.5, 1.5, 0x1c1c1c);
    bc(x, 17.95, -7, 0.6, 0.1, 0.6, 0x1c1c1c);
  }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3; j++) {
      bc(-12 + i * 2.2, 16.5, -6 + j * 1.6, 2, 0.06, 1.3, 0x1e3a6b);
      bc(-12 + i * 2.2, 16.25, -6 + j * 1.6, 0.1, 0.5, 0.1, 0x777);
    }
  bc(-2, 16.6, 4, 3, 1.2, 2, 0xa4a9ae);
  bc(2, 16.6, 4, 3, 1.2, 2, 0xa4a9ae);
  place(sign('BLOCKWORKS', 3.7, 0.55, '#2f343b', '#ffcc33'), 0, 3.62, 10.17);
  // toran over the door, both faces
  for (const zz of [10.25, 9.78])
    for (let x = -1.95; x <= 1.96; x += 0.15) {
      const o = Math.round((x + 2) / 0.15);
      bc(x, 2.95, zz, 0.13, 0.13, 0.13, o % 2 ? 0xff8c1a : 0xffc61a);
      if (o % 4 == 0) {
        bc(x, 2.75, zz, 0.11, 0.11, 0.11, 0xff8c1a);
        bc(x, 2.6, zz, 0.11, 0.11, 0.11, 0xffc61a);
        bc(x, 2.46, zz, 0.06, 0.1, 0.02, 0x2f8f2f);
      }
    }
}
function buildStairsAndLift() {
  // ----- stairs + lift -----
  const STEP = 12,
    run = 8 / STEP;
  for (let k = 0; k < NF - 1; k++) {
    const b = k * H;
    for (let i = 0; i < STEP; i++) {
      const za = -6 + i * run,
        ta = b + ((i + 1) * 2) / STEP;
      box(11.1, ta - 0.45, za, 12.9, ta, za + run, vary(0xb5b1aa, 0.04));
      box(11.1, ta - 0.005, za, 12.9, ta + 0.01, za + 0.08, 0xf2c230);
      const zb = 2 - (i + 1) * run,
        tb = b + 2 + ((i + 1) * 2) / STEP;
      box(13.1, tb - 0.45, zb, 14.85, tb, zb + run, vary(0xb5b1aa, 0.04));
      box(13.1, tb - 0.005, zb + run - 0.08, 14.85, tb + 0.01, zb + run, 0xf2c230);
    }
    box(11.1, b + 1.75, 2, 14.85, b + 2, 4, 0xb5b1aa);
    sf(11, 13, -6, 2, (x, z) => b + (z + 6) / 4);
    sf(11, 15, 2, 4, b + 2);
    sf(13, 15, -6, 2, (x, z) => b + 2 + (2 - z) / 4);
    box(12.9, b, -6, 13.1, b + H, 2, WALL);
    col(12.9, 13.1, b, b + H, -6, 2);
    for (let i = 0; i < 2; i++) bc(13.12, b + 1.6 + i * 2, -2, 0.02, 0.4, 0.6, 0x2fbf63, 'b');
  }
  box(13.1, 0, -6, 14.85, 1.95, 2, 0xa9a59e);
  col(13.1, 15, 0, 1.9, -6, 2);
  box(11.1, 0, 2, 14.85, 1.75, 4, 0xa9a59e);
  box(12.9, 12, -6, 13.1, 13.1, 2, GLASS, 'g');
  box(12.88, 13.05, -6, 13.12, 13.15, 2, DARK);
  col(12.9, 13.1, 12, 13.2, -6, 2);
  box(13.1, 12, 1.95, 15, 13.1, 2.05, GLASS, 'g');
  box(13.1, 13.05, 1.92, 15, 13.15, 2.08, DARK);
  col(13, 15, 12, 13.2, 1.9, 2.1);
  box(11.1, 0, 4.2, 15, 16, 4.4, LIFTC);
  col(11.1, 15, 0, 16, 4.2, 4.4);
  box(11.1, 0, 9.6, 15, 16, 9.8, LIFTC);
  col(11.1, 15, 0, 16, 9.6, 9.8);
  box(14.7, 0, 4.4, 15, 16, 9.6, LIFTC);
  col(14.7, 15, 0, 16, 4.4, 9.6);
  box(11.1, 0, 4.4, 11.3, 16, 6.1, LIFTC);
  col(11.1, 11.3, 0, 16, 4.4, 6.1);
  box(11.1, 0, 7.9, 11.3, 16, 9.6, LIFTC);
  col(11.1, 11.3, 0, 16, 7.9, 9.6);
  for (let k = 0; k < NF; k++) {
    box(11.1, k * H + 2.5, 6.1, 11.3, k * H + H, 7.9, LIFTC);
    col(11.1, 11.3, k * H + 2.5, k * H + H, 6.1, 7.9);
  }
  const clockDraw = (g, W) => {
    const d = new Date(),
      c = W / 2;
    g.clearRect(0, 0, W, W);
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(c, c, c - 4, 0, 7);
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = '#2f343b';
    g.stroke();
    g.fillStyle = '#2f343b';
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      g.fillRect(c + Math.cos(a) * (c - 18) - 3, c + Math.sin(a) * (c - 18) - 3, 6, 6);
    }
    const hand = (a, l, w) => {
      g.lineWidth = w;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(c, c);
      g.lineTo(c + Math.sin(a) * l, c - Math.cos(a) * l);
      g.stroke();
    };
    hand((((d.getHours() % 12) + d.getMinutes() / 60) * Math.PI) / 6, c * 0.5, 8);
    hand((d.getMinutes() * Math.PI) / 30, c * 0.75, 5);
    g.strokeStyle = '#e23b3b';
    hand((d.getSeconds() * Math.PI) / 30, c * 0.8, 2);
  };
  const notes = [
    'Daily standup 10:30 AM',
    'Townhall Friday 4 PM',
    'Diwali potluck: ethnic wear!',
    'Timesheets due Fri 6 PM',
    'Cricket league Sat 7 AM',
    'Lunch: rajma chawal',
  ];
  for (let k = 0; k < NF; k++) {
    const b = k * H,
      fn = k ? String(k) : 'G';
    box(10.9, b, -6, 11.1, b + H, 4.2, WALL);
    col(10.9, 11.1, b, b + H, -6, 4.2);
    {
      box(10.95, b, 5.95, 11.1, b + 2.55, 6.1, DARK);
      box(10.95, b, 7.9, 11.1, b + 2.55, 8.05, DARK);
      box(10.95, b + 2.45, 5.95, 11.1, b + 2.6, 8.05, DARK);
      bc(10.92, b + 1.2, 8.35, 0.02, 0.3, 0.14, 0x555b62);
      bc(10.9, b + 1.26, 8.35, 0.02, 0.06, 0.06, 0xfff2c0, 'b');
      LIFTDOORS.push({
        b,
        ci: cols.length,
      });
      cols[col(11.1, 11.3, b, b + 2.5, 6.1, 7.9)].dyn = 1;
      place(sign('LIFT', 1.2, 0.35, '#2f343b', '#ffffff'), 10.89, b + 3.05, 7, -Math.PI / 2);
    }
    place(sign('FLOOR ' + fn, 2.6, 0.9, '#ffcc33', '#2a2105'), 10.88, b + 2.2, -2.2, -Math.PI / 2);
    place(sign('STAIRS · EXIT', 2.2, 0.45, '#2fbf63', '#ffffff'), 10.88, b + 3.2, -7.4, -Math.PI / 2);
    clockMeshes.push(
      place(
        canvasPlane(128, 128, 0.6, 0.6, clockDraw, {
          tr: 1,
        }),
        10.88,
        b + 2.9,
        3.3,
        -Math.PI / 2,
      ),
    );
    place(
      canvasPlane(400, 240, 1.7, 1.0, (g, W, Hc) => {
        g.fillStyle = '#b98b5e';
        g.fillRect(0, 0, W, Hc);
        g.fillStyle = '#8a6440';
        g.fillRect(0, 0, W, 10);
        g.fillRect(0, Hc - 10, W, 10);
        g.fillRect(0, 0, 10, Hc);
        g.fillRect(W - 10, 0, 10, Hc);
        const nr = lrng(k + 11);
        notes.forEach((n, i) => {
          const nx = 20 + (i % 3) * 125,
            ny = 22 + ((i / 3) | 0) * 105;
          g.fillStyle = ['#fff59d', '#ffccbc', '#c8e6c9', '#bbdefb', '#f8bbd0', '#fff'][i];
          g.fillRect(nx, ny, 115, 92);
          g.fillStyle = '#e23b3b';
          g.beginPath();
          g.arc(nx + 57, ny + 8, 5, 0, 7);
          g.fill();
          g.fillStyle = '#333';
          g.font = 'bold 15px sans-serif';
          const ws = n.split(' ');
          let ln = '',
            ly = ny + 32;
          for (const w of ws) {
            if (g.measureText(ln + w).width > 100) {
              g.fillText(ln, nx + 7, ly);
              ln = '';
              ly += 18;
            }
            ln += w + ' ';
          }
          g.fillText(ln, nx + 7, ly);
        });
      }),
      10.88,
      b + 1.8,
      1.6,
      -Math.PI / 2,
    );
    for (let x = -12; x <= 8; x += 4)
      for (let z = -8; z <= 8; z += 4) {
        bc(x, b + H - 0.26, z, 1.2, 0.02, 0.6, 0xffffff, 'b');
        if (z < 8) {
          bc(x + 2, b + H - 0.255, z + 2, 0.62, 0.02, 0.62, 0xe6e6e2);
          for (let v = 0; v < 4; v++)
            bc(x + 2, b + H - 0.268, z + 1.79 + v * 0.14, 0.54, 0.006, 0.035, 0x8d9399);
        }
      }
    // bay signs
    for (const c of [-6, 0]) {
      const txt = (c < 0 ? 'BAY A · ' : 'BAY B · ') + TEAMS[k];
      place(sign(txt, 2.8, 0.4, '#1f2a44', '#ffffff'), -3, b + 3.25, c + 0.01);
      place(sign(txt, 2.8, 0.4, '#1f2a44', '#ffffff'), -3, b + 3.25, c - 0.01, Math.PI);
      bc(-4.2, b + 3.6, c, 0.02, 0.3, 0.02, DARK);
      bc(-1.8, b + 3.6, c, 0.02, 0.3, 0.02, DARK);
    }
  }
}
function buildOffices() {
  // ----- offices -----
  for (let k = 0; k < NF; k++) {
    const b = k * H;
    for (const c of [-6, 0]) {
      box(-13, b, c - 0.03, 7.8, b + 1.25, c + 0.03, vary(PART, 0.04));
      cols[col(-13.05, 7.85, b, b + 1.3, c - 0.9, c + 0.9)].dyn = 1;
      pcol(-13, 7.8, b, b + 1.25, c - 0.03, c + 0.03);
      for (const s of [-1, 1])
        for (let i = 0; i < 13; i++) {
          const x = -12.2 + i * 1.6,
            mine = k == 2 && c == 0 && s == 1 && i == 6;
          bc(x, b + 0.74, c + s * 0.42, 1.56, 0.04, 0.8, DESK);
          bc(x - 0.76, b + 0.36, c + s * 0.42, 0.04, 0.72, 0.78, LEG);
          if (i == 12) bc(x + 0.76, b + 0.36, c + s * 0.42, 0.04, 0.72, 0.78, LEG);
          pcol(x - 0.78, x + 0.78, b, b + 0.76, c + s * 0.02, c + s * 0.82);
          pcol(x - 0.83, x - 0.77, b, b + 1.1, c + s * 0, c + s * 0.9);
          bc(x - 0.8, b + 0.55, c + s * 0.45, 0.05, 1.1, 0.9, PART);
          if (i == 12) bc(x + 0.8, b + 0.55, c + s * 0.45, 0.05, 1.1, 0.9, PART);
          bc(x, b + 0.765, c + s * 0.6, 0.45, 0.02, 0.15, 0x2a2e35);
          for (let kk = 0; kk < 3; kk++)
            bc(x, b + 0.778, c + s * (0.56 + kk * 0.04), 0.4, 0.006, 0.025, 0x4a4f58);
          bc(x + 0.33, b + 0.77, c + s * 0.62, 0.06, 0.03, 0.1, 0x2a2e35);
          if (mine) {
            bc(x, b + 0.86, c + 0.2, 0.06, 0.2, 0.06, DARK);
            bc(x, b + 1.13, c + 0.2, 0.8, 0.48, 0.04, 0x1e2228);
            bc(x + 0.5, b + 0.8, c + 0.55, 0.06, 0.09, 0.06, CHAI);
            bc(x - 0.55, b + 0.82, c + 0.5, 0.18, 0.12, 0.18, STEEL);
            bc(x - 0.55, b + 0.9, c + 0.5, 0.19, 0.03, 0.19, 0x9aa0a6);
            bc(x + 0.36, b + 1.33, c + 0.225, 0.08, 0.08, 0.004, 0xffe066);
            state.SEAT = {
              x,
              b,
              z: c + 1.15,
            };
            seated(x, b, c + 1.15, -1, false, false);
            bc(x, b + 0.035, c + 1.15, 1.3, 0.01, 1.3, 0x46e07a, 'b');
            continue;
          }
          let pm = pmark();
          bc(x, b + 0.86, c + s * 0.2, 0.06, 0.2, 0.06, DARK);
          bc(x, b + 1.08, c + s * 0.2, 0.56, 0.34, 0.04, 0x1e2228);
          const r = R();
          scr(
            x,
            b + 1.08,
            c + s * 0.223,
            0.5,
            0.29,
            0,
            s,
            r < 0.5 ? (R() * 8) | 0 : r < 0.78 ? 8 + ((R() * 5) | 0) : 13 + ((R() * 3) | 0),
          );
          if (R() < 0.35)
            bc(x + 0.25, b + 1.21, c + s * 0.224, 0.06, 0.06, 0.004, pick([0xffe066, 0xff9ecf, 0x9ee6ff]));
          pend(pm, {
            kind: 'monitor',
            mass: 4,
            b,
          });
          if (R() < 0.55) {
            pm = pmark();
            bc(x + 0.55, b + 0.8, c + s * 0.55, 0.06, 0.09, 0.06, CHAI);
            pend(pm, {
              kind: 'glass',
              mass: 0.3,
              b,
            });
          }
          if (R() < 0.35) {
            pm = pmark();
            bc(x - 0.5, b + 0.82, c + s * 0.5, 0.18, 0.12, 0.18, STEEL);
            bc(x - 0.5, b + 0.9, c + s * 0.5, 0.19, 0.03, 0.19, 0x9aa0a6);
            pend(pm, {
              kind: 'tiffin',
              mass: 1,
              b,
            });
          } else if (R() < 0.4) {
            pm = pmark();
            bc(x - 0.5, b + 0.88, c + s * 0.55, 0.07, 0.24, 0.07, 0xbfe3ff, 'g');
            bc(x - 0.5, b + 1.02, c + s * 0.55, 0.05, 0.04, 0.05, 0x1d4ed8);
            pend(pm, {
              kind: 'bottle',
              mass: 0.6,
              b,
            });
          }
          if (R() < 0.3) {
            pm = pmark();
            bc(x + 0.15, b + 0.78, c + s * 0.75, 0.24, 0.03, 0.17, 0xf7f5ef);
            pend(pm, {
              kind: 'paper',
              mass: 0.3,
              b,
            });
          }
          if (R() < 0.3) {
            pm = pmark();
            bc(x + 0.55, b + 0.15, c + s * 0.55, 0.22, 0.3, 0.22, 0x444a52);
            pend(pm, {
              kind: 'bin',
              mass: 2,
              b,
            });
          }
          pm = pmark();
          bc(x, b + 0.765, c + s * 0.6, 0.45, 0.02, 0.15, 0x2a2e35);
          pend(pm, {
            kind: 'keyboard',
            mass: 0.8,
            b,
          });
          seated(x, b, c + s * 1.15, -s, R() < 0.82);
        }
    }
    plant(-14.3, b, -9.3);
    plant(9.8, b, 3.4);
    plant(8.6, b, -9.3);
    plant(-5, b, 4.4);
    if (k == 0) {
      bc(0, b + 0.55, 4.8, 4, 1.1, 0.8, WOOD);
      bc(0, b + 1.12, 4.8, 4.2, 0.05, 1, 0xf2efe8);
      col(-2.1, 2.1, b, b + 1.2, 4.3, 5.3);
      bc(0.8, b + 1.3, 4.6, 0.5, 0.32, 0.04, 0x1e2228);
      scr(0.8, b + 1.3, 4.578, 0.44, 0.26, 0, -1, 14);
      seated(0.8, b, 3.9, 1, true);
      bc(-0.9, b + 1.16, 4.9, 0.4, 0.03, 0.3, 0x1d4ed8);
      place(sign('WELCOME · SWAGAT', 2.4, 0.45, null, '#fff8e6'), 0, b + 0.65, 5.215);
      for (const sx of [-9, 8]) {
        bc(sx, b + 0.25, 9.1, 3, 0.4, 0.8, SOFA);
        bc(sx, b + 0.62, 9.5, 3, 0.75, 0.25, SOFA);
        bc(sx, b + 0.25, 7.7, 1.4, 0.06, 0.7, WOOD);
        col(sx - 1.5, sx + 1.5, b, b + 1, 8.7, 9.7);
        col(sx - 0.7, sx + 0.7, b, b + 0.5, 7.35, 8.05);
      }
      const rg = canvasPlane(
        256,
        256,
        2.4,
        2.4,
        (g) => {
          const c = 128;
          const ring = (r, n, cl, sz) => {
            g.fillStyle = cl;
            for (let i = 0; i < n; i++) {
              const a = (i * Math.PI * 2) / n;
              g.beginPath();
              g.ellipse(c + Math.cos(a) * r, c + Math.sin(a) * r, sz, sz * 0.5, a, 0, 7);
              g.fill();
            }
          };
          g.fillStyle = '#ffffff';
          g.beginPath();
          g.arc(c, c, 124, 0, 7);
          g.fill();
          g.fillStyle = '#e23b3b';
          g.beginPath();
          g.arc(c, c, 118, 0, 7);
          g.fill();
          ring(98, 16, '#ffc61a', 20);
          ring(72, 12, '#2fbf63', 18);
          ring(48, 8, '#8e44ad', 16);
          ring(26, 6, '#ff8c1a', 12);
          g.fillStyle = '#fff';
          g.beginPath();
          g.arc(c, c, 10, 0, 7);
          g.fill();
        },
        {
          tr: 1,
        },
      );
      rg.rotation.x = -Math.PI / 2;
      rg.position.set(0, 0.065, 7.4);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4,
          dx = Math.cos(a) * 1.35,
          dz = 7.4 + Math.sin(a) * 1.35;
        bc(dx, 0.09, dz, 0.12, 0.06, 0.12, 0xa0522d);
        bc(dx, 0.16, dz, 0.03, 0.07, 0.03, 0xffd23f, 'b');
      }
      place(sign('EXIT', 0.8, 0.3, '#2fbf63', '#fff'), 0, 3.15, 9.8, Math.PI);
      standing(-2.8, 0, 9.2, 0, -1, {
        sh: 0x23395d,
        pa: 0x23395d,
        noBadge: 1,
        cap: 1,
        habit: 'back',
        half: 1,
        tee: 0,
        fem: 0,
      });
      loose('stool', () => bc(-3.4, 0.25, 9.4, 0.35, 0.5, 0.35, 0x6b4a2f));
      // food delivery: the big red bag is on their back (part of the figure)
      standing(2.4, 0, 6.2, -1, 0, {
        noBadge: 1,
        sh: 0xe23b3b,
        colors: { bag: 0xc62828, cap: 0xc62828, longH: false },
        bag: 1,
        bigBag: 1,
        cap: 1,
        tee: 1,
        habit: 'phone',
      });
      bc(10.88, 1.4, 1, 0.06, 0.3, 0.22, 0x2a2a2a);
      bc(10.85, 1.45, 1, 0.01, 0.08, 0.12, 0x39d353, 'b');
      plant(-2.9, b, 9.3);
      plant(2.9, b, 9.3);
      standing(-5, b, 6.5, 1, 0, {
        held: 'chai',
      });
      standing(-4, b, 6.5, -1, 0);
      standing(9.9, 0, 5.3, 1, 0);
      standing(9.4, 0, 4.7, 1, 0);
      continue;
    }
    // meeting room (Floor 2: manager's cabin)
    if (k == 2) {
      // glass walls: glass-partition entities at office.f<k>.<room>.glass-* (see defineAnchors above)
      box(-15, b + 3.65, 3.94, -7, b + 3.75, 4.06, DARK);
      box(-7.06, b + 3.65, 4, -6.94, b + 3.75, 9.85, DARK);
      bc(-11, b + 0.74, 7.3, 2.6, 0.08, 1.1, 0x5a3a22);
      bc(-11, b + 0.37, 6.8, 2.6, 0.7, 0.06, 0x4a2e1a);
      bc(-12.25, b + 0.37, 7.3, 0.08, 0.7, 1.1, 0x4a2e1a);
      bc(-9.75, b + 0.37, 7.3, 0.08, 0.7, 1.1, 0x4a2e1a);
      col(-12.35, -9.65, b, b + 0.85, 6.75, 7.85);
      bc(-11.4, b + 0.86, 7.35, 0.5, 0.02, 0.35, 0x2a2e35);
      bc(-11.4, b + 1.0, 7.55, 0.5, 0.3, 0.02, 0x2a2e35);
      bc(-10.3, b + 0.83, 7.2, 0.08, 0.1, 0.08, 0xffffff);
      bc(-10.05, b + 0.9, 7.5, 0.12, 0.22, 0.12, 0xd4a017);
      bc(-10.05, b + 1.05, 7.5, 0.18, 0.06, 0.18, 0xd4a017);
      place(sign('KHANNA SIR', 0.9, 0.16, '#d4a017', '#2a1a05'), -11, b + 0.82, 6.765, Math.PI);
      bc(-11, b + 0.5, 8.75, 0.6, 0.1, 0.6, 0x1b1b1b);
      bc(-11, b + 1.05, 9.05, 0.62, 1, 0.12, 0x1b1b1b);
      bc(-11, b + 0.25, 8.75, 0.08, 0.4, 0.08, 0x555555);
      for (const x of [-11.6, -10.4]) seated(x, b, 6.1, 1, false);
      bc(-14.6, b + 1, 7, 0.4, 2, 1.6, 0x6b4a2f);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 5; j++)
          bc(
            -14.45,
            b + 0.4 + i * 0.6,
            6.4 + j * 0.28,
            0.06,
            0.4,
            0.2,
            pick([0x1d4ed8, 0xb91c1c, 0xf5c518, 0x10b981, 0xffffff]),
          );
      place(
        sign('TEAMWORK MAKES THE DREAM WORK', 1.6, 0.5, '#1f2a44', '#ffcc33'),
        -14.38,
        b + 2.5,
        7,
        Math.PI / 2,
      );
      plant(-7.6, b, 9.3);
      place(
        sign('KHANNA SIR · DELIVERY MANAGER', 2.2, 0.32, '#1f2a44', '#ffffff'),
        -9,
        b + 2.85,
        3.94,
        Math.PI,
      );
      state.CABIN = {
        x0: -15,
        x1: -7,
        z0: 4,
        z1: 10,
        b,
      };
    } else {
      // glass walls: glass-partition entities at office.f<k>.<room>.glass-* (see defineAnchors above)
      box(-15, b + 3.65, 3.94, -7, b + 3.75, 4.06, DARK);
      box(-7.06, b + 3.65, 4, -6.94, b + 3.75, 9.85, DARK);
      bc(-11, b + 0.74, 7, 3.6, 0.06, 1.4, WOOD);
      bc(-12.4, b + 0.36, 7, 0.12, 0.72, 0.9, DARK);
      bc(-9.6, b + 0.36, 7, 0.12, 0.72, 0.9, DARK);
      col(-12.8, -9.2, b, b + 0.8, 6.3, 7.7);
      for (const x of [-12.3, -11, -9.7]) {
        seated(x, b, 5.8, 1, R() < 0.7);
        seated(x, b, 8.2, -1, R() < 0.7);
        if (R() < 0.6) bc(x, b + 0.81, 6.5 + R() * 1, 0.06, 0.09, 0.06, CHAI);
      }
      bc(-14.45, b + 1.5, 7, 0.06, 0.9, 1.5, DARK);
      bc(-14.5, b + 0.5, 7, 0.3, 1, 0.4, 0x444a52);
      scr(-14.41, b + 1.5, 7, 1.4, 0.8, 1, 0, 15);
      col(-14.8, -14.2, b, b + 2, 6.2, 7.8);
    }
    place(
      sign('MEETING ROOM · ' + ['', 'Ganga', 'Kaveri', 'Narmada'][k], 2.2, 0.4, '#2f343b', '#ffffff'),
      -11,
      b + 3.3,
      3.94,
      Math.PI,
    );
    // lounge
    bc(0, b + 0.25, 9.1, 3, 0.4, 0.8, vary(SOFA, 0.1));
    bc(0, b + 0.62, 9.5, 3, 0.75, 0.25, SOFA);
    bc(-1.6, b + 0.4, 9.1, 0.25, 0.6, 0.8, SOFA);
    bc(1.6, b + 0.4, 9.1, 0.25, 0.6, 0.8, SOFA);
    col(-1.75, 1.75, b, b + 1, 8.7, 9.7);
    if (k == 1) {
      bc(0, b + 0.27, 7.4, 0.5, 0.54, 0.5, WOOD);
      bc(0, b + 0.56, 7.4, 0.9, 0.04, 0.9, 0xe8c98a);
      for (const [a, bb, cc, dd] of [
        [-0.45, 0.45, -0.45, -0.4],
        [-0.45, 0.45, 0.4, 0.45],
        [-0.45, -0.4, -0.45, 0.45],
        [0.4, 0.45, -0.45, 0.45],
      ])
        box(a, b + 0.58, 7.4 + cc, bb, b + 0.62, 7.4 + dd, 0x6b3f1f);
      for (let i = 0; i < 9; i++)
        bc(
          (R() - 0.5) * 0.6,
          b + 0.59,
          7.4 + (R() - 0.5) * 0.6,
          0.05,
          0.02,
          0.05,
          i % 2 ? 0xffffff : 0x222222,
        );
      bc(0, b + 0.59, 7.4, 0.05, 0.02, 0.05, 0xe23b3b);
      col(-0.5, 0.5, b, b + 0.7, 6.9, 7.9);
      standing(0, b, 6.5, 0, 1);
      standing(-0.95, b, 7.4, 1, 0);
      standing(0.95, b, 7.4, -1, 0, {
        held: 'chai',
      });
    } else if (k == 3) {
      bc(0, b + 0.76, 6.4, 2.7, 0.06, 1.5, 0x1f7a4d);
      bc(0, b + 0.84, 6.4, 0.03, 0.12, 1.5, 0xffffff);
      bc(0, b + 0.36, 6.4, 1.8, 0.72, 0.1, DARK);
      col(-1.4, 1.4, b, b + 0.9, 5.6, 7.2);
      standing(-1.85, b, 6.4, 1, 0);
      standing(1.85, b, 6.4, -1, 0);
      bc(0.4, b + 1.1, 6.2, 0.05, 0.05, 0.05, 0xffffff);
    } else {
      bc(0, b + 0.25, 7.8, 1.6, 0.06, 0.8, WOOD);
      col(-0.8, 0.8, b, b + 0.5, 7.4, 8.2);
    }
    // pantry
    bc(5.5, b + 0.45, 9.45, 5, 0.9, 0.6, 0xe8e4dc);
    bc(5.5, b + 0.92, 9.45, 5.1, 0.05, 0.68, 0x3a3f46);
    bc(4, b + 1.12, 9.5, 0.35, 0.36, 0.35, 0x222222);
    bc(4, b + 1.15, 9.31, 0.2, 0.12, 0.02, 0xff8c1a, 'b');
    bc(5.2, b + 1.05, 9.5, 0.5, 0.2, 0.35, STEEL);
    for (let i = 0; i < 4; i++) bc(6.3 + i * 0.12, b + 1, 9.35, 0.06, 0.09, 0.06, CHAI);
    bc(7.3, b + 1.05, 9.5, 0.4, 0.2, 0.3, 0xd9a066);
    col(3, 8, b, b + 1, 9.1, 9.9);
    place(sign('PANTRY · CHAI / COFFEE', 2.6, 0.35, '#ff9933', '#ffffff'), 5.5, b + 2.4, 9.8, Math.PI);
    // water cooler: the water-cooler entity at office.f<k>.pantry.cooler
    if (k == 2) {
      standing(4.4, b, 6.4, 1, 0, {
        held: 'chai',
      });
      npc('Vikram', 4.4, b, 6.4, TALK.Vikram);
      STEAMS.push(handAt(4.4, b, 6.4, 1, 0, 0.1, 0.92));
      standing(5.5, b, 6.4, -1, 0, {
        habit: 'talk',
      });
      npc('Pooja', 5.5, b, 6.4, TALK.Pooja);
    } else {
      standing(4.4, b, 6.4, 1, 0, {
        held: 'chai',
      });
      standing(5.5, b, 6.4, -1, 0, {
        held: R() < 0.5 ? 'chai' : null,
      });
      standing(5, b, 7.2, 0, -1);
    }
  }
  {
    const x = -12.9,
      z = 3;
    bc(x, 0.32, z - 0.12, 0.42, 0.62, 0.04, 0xfacc15);
    bc(x, 0.32, z + 0.12, 0.42, 0.62, 0.04, 0xfacc15);
    bc(x, 0.64, z, 0.42, 0.04, 0.28, 0xfacc15);
    col(x - 0.22, x + 0.22, 0, 0.7, z - 0.16, z + 0.16);
    for (const [zz, ry] of [
      [z - 0.145, Math.PI],
      [z + 0.145, 0],
    ])
      place(sign('⚠ WET FLOOR', 0.38, 0.2, '#facc15', '#111111'), x, 0.4, zz, ry);
  }
}

export { buildOffices, buildStairsAndLift, buildTowerShell };
