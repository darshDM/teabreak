// Pantry water cooler on floors 1-3 (ticket T20). Glug glug.
// Hits wobble the bottle and slosh water out; at half hp the bottle cracks and drips; the last hit
// throws the bottle off and floods the pantry: a big slippery puddle you will slip on.
import { defineEntity } from '../../core/entity.js';

const WATER = [0.62, 0.84, 0.97],
  LEVEL_H = 0.38; // water column in a full bottle

export default defineEntity({
  id: 'water-cooler',
  name: 'Water cooler',
  label: 'Water cooler',
  kind: 'object',
  zone: 'office',
  spawns: ['office.f1.pantry.cooler', 'office.f2.pantry.cooler', 'office.f3.pantry.cooler'],
  hp: 3,
  stages: [0.5],
  value: 7500,
  relief: 5,
  hitRelief: 1,
  keepCollidersOnBreak: true, // the dispenser stays; only the bottle goes
  interact: [
    {
      id: 'drink',
      label: 'Paani piyo',
      range: 1.4,
      when: (ctx, self) => !self.broken && self.data.level > 0.1,
      run(ctx, self) {
        glug(ctx, self);
        self.data.level = Math.max(0.1, self.data.level - 0.05);
        ctx.score.relieve(1.5, 0);
        ctx.hud.toast('Thanda paani. Thoda better laga.');
      },
    },
  ],

  build(ctx, self) {
    const B = (p, x, y, z, w, h, d, c, br) => ctx.mesh.box(p, x, y, z, w, h, d, c, br);
    const G = self.group;
    B(G, 0, 0.5, 0, 0.42, 1.0, 0.42, 0xf0f0f0); // dispenser
    B(G, 0, 0.04, 0, 0.44, 0.08, 0.44, 0x9aa0a6); // base
    B(G, 0, 0.78, 0.2, 0.3, 0.16, 0.04, 0xd9dde2); // tap panel
    B(G, -0.07, 0.76, 0.235, 0.05, 0.06, 0.05, 0xd32f2f); // hot
    B(G, 0.07, 0.76, 0.235, 0.05, 0.06, 0.05, 0x1d6fd8); // cold
    B(G, 0, 0.56, 0.22, 0.26, 0.03, 0.12, 0x6b7280); // drip tray
    B(G, 0, 1.02, 0, 0.3, 0.04, 0.3, 0xd9dde2); // collar
    // bottle on a pivot at the neck, so it can wobble and fly off
    const bottle = new ctx.THREE.Group();
    bottle.position.y = 1.04;
    G.add(bottle);
    B(bottle, 0, 0.03, 0, 0.13, 0.06, 0.13, 0x1d6fd8); // cap
    const shell = B(bottle, 0, 0.27, 0, 0.32, 0.42, 0.32, 0x8fd0ff);
    shell.material = ctx.mesh.glass(0.38, 0x9fdcff);
    shell.renderOrder = 2;
    const water = B(bottle, 0, 0.06 + LEVEL_H / 2, 0, 0.28, LEVEL_H, 0.28, 0x3d9be0);
    water.material = ctx.mesh.glass(0.55, 0x3d9be0);
    water.renderOrder = 1;
    self.data = { bottle, shell, water, level: 1, wx: 0, wz: 0, vx: 0, vz: 0, drip: 0, dripT: 0 };
    // dispenser only: a collider round the bottle would trap the flying bottle inside it on break
    ctx.collider(self, -0.24, 0.24, 0, 1.05, -0.24, 0.24);
  },

  update(ctx, self, dt) {
    const d = self.data;
    // bottle wobble: a spring in two directions
    d.vx += (-d.wx * 70 - d.vx * 7) * dt;
    d.vz += (-d.wz * 70 - d.vz * 7) * dt;
    d.wx += d.vx * dt;
    d.wz += d.vz * dt;
    if (!self.broken) d.bottle.rotation.set(d.wx, 0, d.wz);
    // a cracked bottle drips for a while
    if (d.drip > 0 && !self.broken) {
      d.drip -= dt;
      if ((d.dripT -= dt) <= 0) {
        d.dripT = 0.12;
        const p = ctx.toWorld(self, (Math.random() - 0.5) * 0.2, 1.05, 0.17);
        ctx.emit(p.x, p.y, p.z, 0, -0.2, 0, 0.012, 0, 1, 0.9, 1, WATER, 1, self.y);
      }
      setLevel(d, d.level - dt * 0.02);
    }
  },

  onHit(ctx, self, hit) {
    const d = self.data;
    // wobble away from the blow (direction into local space)
    const c = Math.cos(self.yaw),
      s = Math.sin(self.yaw),
      dx = hit.dir?.[0] || 0,
      dz = hit.dir?.[2] || 0;
    const lx = dx * c - dz * s,
      lz = dx * s + dz * c;
    d.vz -= lx * 3 + (Math.random() - 0.5);
    d.vx += lz * 3 + (Math.random() - 0.5);
    setLevel(d, d.level - 0.12);
    glug(ctx, self);
    // water sloshes out of the top
    const p = ctx.toWorld(self, 0, 1.45, 0);
    for (let i = 0; i < 10; i++)
      ctx.emit(
        p.x,
        p.y,
        p.z,
        (Math.random() - 0.5) * 2 + dx,
        1 + Math.random(),
        (Math.random() - 0.5) * 2 + dz,
        0.016,
        0,
        1.2,
        0.9,
        1,
        WATER,
        1,
        self.y,
      );
  },

  onStage(ctx, self) {
    const d = self.data,
      p = ctx.toWorld(self, 0, 0, 0.55);
    d.shell.material = ctx.mesh.glass(0.6, 0xd6eefc); // crazed plastic
    d.drip = 6;
    ctx.sfx.glassCrack(ctx.toWorld(self, 0, 1.3, 0));
    ctx.debris.spill(p.x, self.y, p.z, { radius: 0.4, height: 0.9 });
  },

  onBreak(ctx, self, hit) {
    const d = self.data,
      dir = hit.dir && (hit.dir[0] || hit.dir[2]) ? hit.dir : [Math.sin(self.yaw), 0, Math.cos(self.yaw)];
    // the bottle pops up and topples off sideways onto the floor (a punch from the front would
    // otherwise send it out of the window behind the cooler)
    const side = Math.random() < 0.5 ? 1 : -1,
      sx = Math.cos(self.yaw) * side,
      sz = -Math.sin(self.yaw) * side;
    ctx.debris.explode(d.bottle, { dir: [sx, 0.5, sz], power: 1.6, cap: 3, kind: 'chair' });
    // the flood, a little in front of the cooler (towards the blow)
    const p = ctx.toWorld(self, 0, 0, 0.5);
    ctx.debris.spill(p.x + dir[0] * 0.4, self.y, p.z + dir[2] * 0.4, { radius: 1.1, height: 1.3 });
    const top = ctx.toWorld(self, 0, 1.3, 0);
    ctx.sfx.burst(top, { sec: 0.6, shape: 2, type: 'lowpass', freq: 700, gain: 0.35 }); // splash
    ctx.sfx.crunch(top, 0.6);
  },
});

function setLevel(d, v) {
  d.level = Math.max(0, Math.min(1, v));
  const h = Math.max(0.005, LEVEL_H * d.level);
  d.water.scale.y = h;
  d.water.position.y = 0.06 + h / 2;
}

/** a glug and a few bubbles going up the bottle */
function glug(ctx, self) {
  const p = ctx.toWorld(self, 0, 1.25, 0);
  ctx.sfx.burst(p, { sec: 0.22, shape: 3, type: 'bandpass', freq: 320, q: 4, gain: 0.3 });
  for (let i = 0; i < 3; i++)
    ctx.sfx.tone(p, { f0: 380 + i * 90, f1: 760 + i * 120, sec: 0.08, gain: 0.05, delay: 0.08 + i * 0.11 });
}
