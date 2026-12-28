// Khanna sir's white sedan, reverse-parked in the reserved bay (ticket T05).
// Every hit dents the panel nearest the blow; windows crack then shatter one by one; mirrors and
// bumpers pop off at the stages; the alarm wails with the hazards blinking for ~25 s after the last
// hit. Broken: hood flies open, smoke, tyres sag, battery dead. The boss yells from his window.
// Reference for a big multi-part object: parts are plain meshes in self.data, stages pick them off.
import { defineEntity } from '../../core/entity.js';

const WHITE = 0xf2f2ee,
  DENTS = [0xf2f2ee, 0xdcdcd6, 0xc4c4bd, 0xabaaa2], // darker with every dent
  TINT = 0x22313f,
  AMBER = 0xffa31a,
  ALARM_SECS = 25;

// New lines (text only; list them in T05 for recording)
const YELLS = [
  'MERI GAADI!! Abhi EMI bhi baaki hai!',
  'Haath mat lagao! Kal hi polish karwayi thi!',
  'Yeh company car nahi hai, MERI hai!',
  'Security! SECURITY!',
  'Insurance claim phir se?!',
  'Mirror! Mera side mirror!',
];
const LAST_YELL = 'Ab main auto se office aaunga?!';

export default defineEntity({
  id: 'boss-car',
  name: "Boss's car",
  label: 'Boss ki car',
  kind: 'object',
  zone: 'campus',
  spawns: ['campus.parking.boss-slot'],
  hp: 10, // about ten punches; thrown things and flying chairs count too
  stages: [0.75, 0.5, 0.25],
  value: 850000,
  hitValue: 8000, // every dent: ₹8,000 at the denter
  relief: 20, // the biggest single relief in the game
  hitRelief: 1.5,
  keepCollidersOnBreak: true, // a wreck is still in the way
  activeRange: 60,

  build(ctx, self) {
    const B = (p, x, y, z, w, h, d, c, br) => ctx.mesh.box(p, x, y, z, w, h, d, c, br);
    const G = self.group,
      sub = () => {
        const g = new ctx.THREE.Group();
        G.add(g);
        return g;
      };
    // local +z is the nose (the anchor faces the driveway), x across, y up
    const panel = (m, n) => {
      m.userData.n = n; // outward normal: dents push against it
      m.userData.base = { p: m.position.clone(), r: m.rotation.clone() };
      m.userData.dents = 0;
      return m;
    };
    const panels = [
      panel(B(G, 0, 0.6, 1.58, 1.8, 0.56, 1.04, WHITE), [0, 0, 1]), // nose block
      panel(B(G, 0, 0.6, 0, 1.76, 0.6, 2.1, WHITE), [0, 1, 0]), // sills under the doors
      panel(B(G, 0, 0.62, -1.58, 1.8, 0.6, 1.04, WHITE), [0, 0, -1]), // boot
      panel(B(G, 0, 1.44, -0.06, 1.6, 0.06, 1.62, WHITE), [0, 1, 0]), // roof
    ];
    const hood = panel(B(G, 0, 0.9, 1.56, 1.74, 0.04, 1.0, WHITE), [0, 1, 0]);
    panels.push(hood);
    for (const sx of [-1, 1])
      for (const [z0, z1] of [
        [0.02, 1.02],
        [-1.02, -0.02],
      ])
        panels.push(
          panel(B(G, sx * 0.895, 0.62, (z0 + z1) / 2, 0.03, 0.5, z1 - z0 - 0.02, WHITE), [sx, 0, 0]),
        );
    // cabin: pillars, beige interior, tinted glass (each window its own mesh)
    for (const sx of [-0.79, 0.79]) for (const z of [0.72, -0.84]) B(G, sx, 1.16, z, 0.05, 0.52, 0.07, WHITE);
    B(G, 0, 1.08, -0.1, 1.5, 0.36, 1.4, 0x5b4f43); // seats and dashboard
    const glass = ctx.mesh.glass(0.62, TINT);
    const win = (x, z, w, h, yaw) => {
      const m = B(G, x, 1.17, z, w, h, 0.02, TINT);
      m.rotation.y = yaw;
      m.material = glass;
      m.renderOrder = 2;
      m.userData.hits = 0;
      m.userData.w = w;
      m.userData.h = h;
      return m;
    };
    const windows = [
      win(0, 0.74, 1.5, 0.5, 0), // windscreen
      win(0, -0.86, 1.5, 0.48, 0), // rear glass
      win(-0.8, 0.37, 0.66, 0.44, Math.PI / 2),
      win(-0.8, -0.42, 0.74, 0.44, Math.PI / 2),
      win(0.8, 0.37, 0.66, 0.44, Math.PI / 2),
      win(0.8, -0.42, 0.74, 0.44, Math.PI / 2),
    ];
    // wheels, lights, grille, plate
    for (const sx of [-0.8, 0.8])
      for (const z of [1.3, -1.3]) {
        ctx.mesh.cyl(G, sx, 0.33, z, 0.33, 0.24, 'x', 0x1b1b1b);
        ctx.mesh.cyl(G, sx, 0.33, z, 0.2, 0.255, 'x', 0x9aa0a6);
      }
    const lamps = [-0.62, 0.62].map((x) => B(G, x, 0.74, 2.105, 0.42, 0.14, 0.02, 0xfff6c8, true));
    for (const x of [-0.66, 0.66]) B(G, x, 0.76, -2.105, 0.36, 0.14, 0.02, 0xd32f2f, true);
    B(G, 0, 0.66, 2.105, 0.62, 0.14, 0.02, 0x2b2b2b); // grille
    const plate = ctx.mesh.sign('DM · 0001', 0.52, 0.12, '#ffffff', '#111111');
    plate.position.set(0, 0.5, 2.112);
    G.add(plate);
    const hazards = [
      [-0.86, 0.74, 2.1],
      [0.86, 0.74, 2.1],
      [-0.88, 0.76, -2.1],
      [0.88, 0.76, -2.1],
    ].map(([x, y, z]) => B(G, x, y, z, 0.1, 0.1, 0.03, 0x7a4b10));
    // bits that come off: each in its own group so debris.explode can throw it
    const bumpers = [2.16, -2.16].map((z) => {
      const g = sub();
      B(g, 0, 0.4, z, 1.86, 0.18, 0.12, 0xdedfd9);
      return g;
    });
    const mirrors = [-1, 1].map((sx) => {
      const g = sub();
      B(g, sx * 0.97, 1.0, 0.82, 0.16, 0.12, 0.08, WHITE);
      B(g, sx * 0.9, 0.97, 0.82, 0.06, 0.04, 0.04, 0x2b2b2b);
      return g;
    });
    self.data = { panels, hood, windows, lamps, hazards, bumpers, mirrors, alarm: null, until: 0, yell: 0 };
    ctx.collider(self, -0.95, 0.95, 0, 1.5, -2.2, 2.2);
  },

  update(ctx, self) {
    const d = self.data,
      t = ctx.now();
    if (d.alarm && t > d.until) stopAlarm(d);
    const on = !!d.alarm && Math.floor(t * 3) % 2 === 0;
    if (on === d.lit) return;
    d.lit = on;
    for (const m of d.hazards) m.material = ctx.mesh.mat(on ? AMBER : 0x7a4b10, on);
  },

  onHit(ctx, self, hit) {
    const d = self.data,
      L = local(self, hit),
      at = ctx.toWorld(self, L.x, L.y, L.z);
    // a window takes the blow if it landed on glass: first hit cracks, second shatters
    const w =
      L.y > 0.9 &&
      nearest(
        d.windows.filter((m) => m.visible),
        L,
        0.6,
      );
    if (w) {
      if (++w.userData.hits >= 2) smash(ctx, self, w, hit);
      else {
        w.material = ctx.mesh.glass(0.82, 0xb9c6cf); // crazed, milky glass
        ctx.sfx.glassCrack(at);
      }
    } else {
      dent(ctx, nearest(d.panels, L));
      ctx.sfx.crunch(at, 1.2);
      ctx.sfx.metalBang(at, 1.4);
    }
    if (self.broken) return;
    // the alarm (re)arms on every hit
    if (!d.alarm) d.alarm = ctx.sfx.alarm(ctx.toWorld(self, 0, 0.8, 0));
    d.until = ctx.now() + ALARM_SECS;
    yell(ctx, self, ctx.rng.pick(YELLS));
  },

  onStage(ctx, self, stage, hit) {
    const d = self.data,
      side = local(self, hit).x < 0 ? 0 : 1,
      dir = hit.dir;
    if (stage === 1) {
      popOff(ctx, self, d.mirrors[side], dir);
      for (const m of d.lamps) m.material = ctx.mesh.mat(0x8f8a76); // cracked, dead headlights
      const p = ctx.toWorld(self, 0, 0.74, 2.15);
      ctx.debris.chunks(p.x, p.y, p.z, 6, 0xfff6c8, { power: 1.5, size: 0.04, kind: 'shard' });
      ctx.sfx.glassCrack(p);
    } else if (stage === 2) {
      popOff(ctx, self, d.bumpers[0], dir);
      smash(ctx, self, d.windows[0], hit); // windscreen
    } else if (stage === 3) {
      popOff(ctx, self, d.mirrors[1 - side], dir);
      popOff(ctx, self, d.bumpers[1], dir);
      for (const m of d.windows.filter((m) => m.visible).slice(0, 2)) smash(ctx, self, m, hit);
    }
  },

  onBreak(ctx, self, hit) {
    const d = self.data;
    for (const m of d.windows) if (m.visible) smash(ctx, self, m, hit, 0.6);
    for (const g of [...d.mirrors, ...d.bumpers]) if (g.children[0].visible) popOff(ctx, self, g, hit.dir);
    for (const m of d.panels) dent(ctx, m, 2);
    // hood flies open, smoke out of the engine, the car sits down on flat tyres
    d.hood.position.set(0, 1.25, 1.1);
    d.hood.rotation.set(-1.15, 0.12, 0.05);
    self.group.position.y -= 0.1;
    self.group.rotation.z = 0.04;
    const p = ctx.toWorld(self, 0, 1.0, 1.5);
    ctx.debris.smoke(p.x, p.y, p.z, 10);
    ctx.debris.sparks(p.x, p.y, p.z, 16);
    ctx.sfx.crunch(p, 2.5);
    // battery's gone: alarm dies with a sad wheeze, hazards off
    stopAlarm(d);
    ctx.sfx.tone(p, { f0: 700, f1: 90, sec: 1.4, type: 'square', gain: 0.05 });
    self.data.lit = null;
    for (const m of d.hazards) m.material = ctx.mesh.mat(0x7a4b10);
    // after the score toast ("Boss ki car toot gaya!") has had its moment
    setTimeout(() => yell(ctx, self, LAST_YELL, true), 2800);
  },
});

/** hit point in the car's local space (falls back to the side facing the player) */
function local(self, hit) {
  const c = Math.cos(self.yaw),
    s = Math.sin(self.yaw);
  const p = hit.point || {
    x: self.x - (hit.dir?.[0] || 0) * 2,
    y: self.y + 0.8,
    z: self.z - (hit.dir?.[2] || 0) * 2,
  };
  const dx = p.x - self.x,
    dz = p.z - self.z;
  return {
    x: Math.max(-0.95, Math.min(0.95, dx * c - dz * s)),
    y: Math.max(0.3, Math.min(1.45, p.y - self.y)),
    z: Math.max(-2.2, Math.min(2.2, dx * s + dz * c)),
  };
}

function nearest(list, L, max = Infinity) {
  let best = null,
    bd = max;
  for (const m of list) {
    const q = m.position,
      dd = Math.hypot(q.x - L.x, q.y - L.y, q.z - L.z);
    if (dd < bd) {
      bd = dd;
      best = m;
    }
  }
  return best;
}

/** push a panel in against its normal, skew it a little and darken it */
function dent(ctx, m, n = 1) {
  if (!m) return;
  const u = m.userData;
  u.dents = Math.min(DENTS.length - 1, u.dents + n);
  const k = u.dents,
    [nx, ny, nz] = u.n,
    r = () => (Math.random() - 0.5) * 0.05 * k;
  m.position.set(u.base.p.x - nx * 0.02 * k, u.base.p.y - ny * 0.02 * k, u.base.p.z - nz * 0.02 * k);
  m.rotation.set(u.base.r.x + r(), u.base.r.y + r(), u.base.r.z + r());
  m.material = ctx.mesh.mat(DENTS[k]);
}

function smash(ctx, self, m, hit, power = 1.2) {
  if (!m.visible) return;
  m.visible = false;
  const c = ctx.toWorld(self, m.position.x, m.position.y, m.position.z);
  ctx.debris.shatter(c, m.userData.w, m.userData.h, self.yaw + m.rotation.y, {
    dir: hit.dir,
    power,
    color: 0x9fb4c4,
    count: 12,
  });
  ctx.sfx.glassCrash(c, 0.8);
}

function popOff(ctx, self, g, dir) {
  ctx.debris.explode(g, { dir, power: 2.5, cap: 4, kind: 'chair' });
  const p = ctx.center(self);
  ctx.sfx.metalBang(p, 0.7);
}

function stopAlarm(d) {
  if (d.alarm) d.alarm();
  d.alarm = null;
}

/** Khanna sir yells about his car: over his head if he can see you, else from his cabin window. */
function yell(ctx, self, text, force) {
  const now = ctx.now();
  if (!force && now < self.data.yell) return;
  self.data.yell = now + 3.5;
  const boss = ctx.people.boss;
  if (
    boss &&
    boss.st === 'ok' &&
    Math.hypot(boss.x - self.x, boss.z - self.z) < 15 &&
    Math.abs(boss.b - self.y) < 2
  )
    ctx.hud.pop(boss, text);
  else if (boss && boss.st !== 'rag') ctx.hud.toast(`Khanna sir (khidki se): "${text}"`);
  else ctx.hud.pop({ x: self.x, b: self.y, z: self.z }, text);
}
