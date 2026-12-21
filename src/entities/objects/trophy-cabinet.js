// Khanna sir's trophy cabinet in his cabin (ticket T25): "Best Manager 2019" and friends behind glass.
// Hits rattle it and knock trophies over; at half hp the glass doors crack; the last hit shatters the
// doors and the trophies tumble out. If he is standing nearby, the boss gasps.
import { defineEntity } from '../../core/entity.js';

const WOOD = 0x5b3a22,
  WOOD_D = 0x3f2716,
  GOLD = 0xd4a017,
  SILVER = 0xc0c6cc,
  BRONZE = 0xb2733a,
  W = 1.1, // cabinet width (local x)
  DOOR_Y0 = 0.4,
  DOOR_Y1 = 1.86;

// [x, shelf level, cup colour, size]
const TROPHIES = [
  [-0.34, 0, SILVER, 0.9],
  [0, 0, GOLD, 1.35], // BEST MANAGER 2019
  [0.34, 0, BRONZE, 0.85],
  [-0.24, 1, GOLD, 1],
  [0.26, 1, SILVER, 0.95],
  [-0.22, 2, BRONZE, 0.9],
  [0.24, 2, GOLD, 1.05],
];
const LEVELS = [0.4, 0.89, 1.37]; // top of the base, two shelves

export default defineEntity({
  id: 'trophy-cabinet',
  name: 'Trophy cabinet',
  label: 'Trophy cabinet',
  kind: 'object',
  zone: 'office',
  spawns: ['office.f2.cabin.trophies'],
  hp: 4,
  stages: [0.5],
  value: 45000,
  relief: 8,
  hitRelief: 1.2,
  keepCollidersOnBreak: true, // the frame stays against the wall

  build(ctx, self) {
    const B = (p, x, y, z, w, h, d, c, br) => ctx.mesh.box(p, x, y, z, w, h, d, c, br);
    // everything on a rig that pivots at the floor, so the cabinet can rattle
    const rig = new ctx.THREE.Group();
    self.group.add(rig);
    B(rig, 0, 0.95, -0.18, W, 1.9, 0.04, WOOD_D); // back
    B(rig, -W / 2 + 0.02, 0.95, 0, 0.04, 1.9, 0.4, WOOD); // sides
    B(rig, W / 2 - 0.02, 0.95, 0, 0.04, 1.9, 0.4, WOOD);
    B(rig, 0, 1.9, 0, W + 0.04, 0.06, 0.42, WOOD); // top
    B(rig, 0, 0.2, 0, W, 0.4, 0.4, WOOD_D); // closed base
    for (const y of LEVELS.slice(1)) B(rig, 0, y - 0.0125, -0.01, W - 0.08, 0.025, 0.36, WOOD); // shelves
    const plaque = ctx.mesh.sign('KHANNA SIR · ACHIEVEMENTS', 0.9, 0.11, '#2a1a05', '#f5c518');
    plaque.position.set(0, 0.24, 0.202);
    rig.add(plaque);
    // trophies, each on its own little group so it can fall over
    const trophies = new ctx.THREE.Group();
    rig.add(trophies);
    const cups = TROPHIES.map(([x, lv, color, s]) => {
      const t = new ctx.THREE.Group();
      t.position.set(x, LEVELS[lv], 0);
      B(t, 0, 0.035 * s, 0, 0.13 * s, 0.07 * s, 0.11 * s, lv ? 0x1f2937 : 0xf1f5f9); // base
      B(t, 0, (0.07 + 0.1) * s, 0, 0.1 * s, 0.2 * s, 0.1 * s, color); // cup
      if (s > 1.2) B(t, 0, 0.33 * s, 0, 0.14 * s, 0.04 * s, 0.05 * s, color); // handles on the big one
      trophies.add(t);
      return t;
    });
    // glass doors + one transparent canvas over them for cracks
    const doorH = DOOR_Y1 - DOOR_Y0,
      doorY = (DOOR_Y0 + DOOR_Y1) / 2;
    const doors = [-1, 1].map((sd) => {
      const g = B(rig, (sd * (W - 0.08)) / 4, doorY, 0.2, (W - 0.08) / 2 - 0.01, doorH, 0.012, 0x9fd0ef);
      g.material = ctx.mesh.glass(0.24, 0xcfe8f7);
      g.renderOrder = 2;
      return g;
    });
    const strip = B(rig, 0, doorY, 0.208, 0.03, doorH, 0.02, GOLD); // door frame + handles
    const px = 150;
    const cracks = ctx.mesh.canvas(
      Math.round((W - 0.08) * px),
      Math.round(doorH * px),
      W - 0.08,
      doorH,
      () => {},
      {
        tr: true,
        ds: true,
      },
    );
    cracks.position.set(0, doorY, 0.214);
    cracks.renderOrder = 3;
    rig.add(cracks);
    self.data = { rig, trophies, cups, doors, strip, cracks, px, doorH, tilt: 0, tv: 0, fallen: 0 };
    ctx.collider(self, -W / 2 - 0.02, W / 2 + 0.02, 0, 1.95, -0.2, 0.22);
  },

  update(ctx, self, dt) {
    const d = self.data;
    d.tv += (-d.tilt * 70 - d.tv * 6) * dt;
    d.tilt += d.tv * dt;
    d.rig.rotation.x = d.tilt;
  },

  onHit(ctx, self, hit) {
    const d = self.data;
    // rattle away from the blow
    const c = Math.cos(self.yaw),
      s = Math.sin(self.yaw),
      lz = (hit.dir?.[0] || 0) * s + (hit.dir?.[2] || 0) * c;
    d.tv += (lz <= 0 ? -1 : 1) * (hit.kind === 'slap' ? 0.35 : 0.7);
    const at = ctx.toWorld(self, 0, 1.2, 0.2);
    ctx.sfx.burst(at, { sec: 0.18, shape: 3, type: 'lowpass', freq: 500, gain: 0.35 }); // wooden thud
    for (let i = 0; i < 3; i++)
      // trophies clinking
      ctx.sfx.tone(at, {
        f0: 2400 + Math.random() * 1600,
        sec: 0.12,
        type: 'triangle',
        gain: 0.03,
        delay: i * 0.07,
      });
    if (self.hp > 0) topple(d);
  },

  onStage(ctx, self) {
    const d = self.data,
      hw = (W - 0.08) / 2;
    crack(d, -hw / 2 + (Math.random() - 0.5) * 0.2, (Math.random() - 0.3) * 0.5, 0.5);
    crack(d, hw / 2 + (Math.random() - 0.5) * 0.2, (Math.random() - 0.6) * 0.5, 0.45);
    ctx.sfx.glassCrack(ctx.toWorld(self, 0, 1.2, 0.21));
    gasp(ctx, self, 'Arre arre, trophy ko nahi!');
  },

  onBreak(ctx, self) {
    const d = self.data,
      out = [Math.sin(self.yaw), 0.25, Math.cos(self.yaw)],
      hw = (W - 0.08) / 2;
    for (const [i, g] of d.doors.entries()) {
      g.visible = false;
      const c = ctx.toWorld(self, (i ? 1 : -1) * (hw / 2), 1.13, 0.21);
      ctx.debris.shatter(c, hw, d.doorH, self.yaw, { dir: out, power: 1.4, count: 6 });
    }
    d.cracks.visible = false;
    d.strip.visible = false;
    // the trophies tumble out into the cabin
    ctx.debris.explode(d.trophies, { dir: [out[0], 0.4, out[2]], power: 1.6, cap: 16 });
    const p = ctx.toWorld(self, 0, 1.1, 0.25);
    ctx.sfx.glassCrash(p, 0.8);
    ctx.sfx.metalBang(p, 0.6);
    ctx.debris.chunks(p.x, self.y + 0.15, p.z, 5, 0xeaf7ff, { power: 0.8, size: 0.03, kind: 'shard' });
    d.tv += 1.2;
    ctx.hud.toast('Best Manager 2019… ab Best Manager zero.');
    gasp(ctx, self, 'MERI TROPHIES! 2019 ki thi!!');
  },
});

/** Knock one standing trophy over onto its side. */
function topple(d) {
  const up = d.cups.filter((t) => !t.userData.down);
  if (!up.length) return;
  const t = up[(Math.random() * up.length) | 0];
  t.userData.down = true;
  t.rotation.z = (Math.random() < 0.5 ? -1 : 1) * (Math.PI / 2 - 0.05);
  t.position.y += 0.05;
  d.fallen++;
}

/** The boss sees it happen: a text pop over him, if he is up and close by on this floor. */
function gasp(ctx, self, line) {
  const b = ctx.people.boss;
  if (!b || b.st !== 'ok' || Math.abs((b.b ?? 0) - self.y) > 1) return;
  if (Math.hypot(b.x - self.x, b.z - self.z) > 15) return;
  ctx.hud.pop(b, line);
}

/** Draw a crack star on the door canvas at (u, v) metres from the doors' centre. */
function crack(d, u, v, size) {
  const { g, t } = d.cracks.userData,
    cw = g.canvas.width,
    ch = g.canvas.height;
  const cx = (u / (W - 0.08) + 0.5) * cw,
    cy = (0.5 - v / d.doorH) * ch;
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineCap = 'round';
  const arms = 8 + ((Math.random() * 4) | 0);
  for (let i = 0; i < arms; i++) {
    let a = (i / arms) * Math.PI * 2 + Math.random() * 0.5,
      x = cx,
      y = cy;
    const len = size * d.px * (0.5 + Math.random());
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      a += (Math.random() - 0.5) * 0.7;
      x += (Math.cos(a) * len) / 5;
      y += (Math.sin(a) * len) / 5;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  g.lineWidth = 1;
  g.beginPath();
  g.arc(cx, cy, size * d.px * 0.15, 0, Math.PI * 2);
  g.stroke();
  t.needsUpdate = true;
}
