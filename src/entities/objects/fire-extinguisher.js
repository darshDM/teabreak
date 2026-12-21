// Fire extinguisher on the stairwell wall, floors 1-3 (ticket T23). Punch it and it goes off: it drops
// off its bracket and spins round on the floor for 4 s, spraying white foam everywhere. The foam
// puddles are slippery. Not a weapon: it is an entity, so it can't be picked up.
import { defineEntity } from '../../core/entity.js';

const RED = 0xd32f2f,
  FOAM = [1, 1, 1],
  HOOK = 1.08, // bracket height
  SPRAY_SEC = 4,
  FOAM_RATE = 70, // particles a second
  PUDDLE_EVERY = 0.5;

export default defineEntity({
  id: 'fire-extinguisher',
  name: 'Fire extinguisher',
  kind: 'object',
  zone: 'office',
  spawns: ['office.f1.extinguisher', 'office.f2.extinguisher', 'office.f3.extinguisher'],
  hp: 2,
  value: 6000,
  relief: 6,
  hitRelief: 1,

  build(ctx, self) {
    const B = (p, x, y, z, w, h, d, c, br) => ctx.mesh.box(p, x, y, z, w, h, d, c, br);
    const G = self.group;
    B(G, 0, HOOK, 0.03, 0.12, 0.08, 0.06, 0x374151); // wall bracket
    const sign = ctx.mesh.sign('FIRE', 0.3, 0.14, '#d32f2f', '#ffffff');
    sign.position.set(0, 1.62, 0.006);
    G.add(sign);
    // spinner: hangs from the hook (swings about it), later the spin centre on the floor
    const spinner = new ctx.THREE.Group();
    spinner.position.set(0, HOOK, 0.12);
    G.add(spinner);
    const can = new ctx.THREE.Group();
    can.position.y = -0.3;
    spinner.add(can);
    B(can, 0, 0, 0, 0.16, 0.46, 0.16, RED); // body
    B(can, 0, -0.235, 0, 0.165, 0.02, 0.165, 0x111111); // foot ring
    B(can, 0, 0.02, 0.081, 0.12, 0.14, 0.005, 0xffffff); // label
    B(can, 0, 0.26, 0, 0.08, 0.06, 0.08, 0x111111); // neck
    B(can, 0, 0.31, 0, 0.12, 0.05, 0.06, 0x1f2937); // valve
    B(can, 0, 0.35, 0.02, 0.03, 0.015, 0.14, 0x9ca3af); // handle
    B(can, 0.05, 0.27, 0.045, 0.04, 0.04, 0.01, 0xf8fafc, true); // gauge
    B(can, 0.095, 0.08, 0, 0.025, 0.36, 0.025, 0x111111); // hose
    B(can, 0.095, -0.13, 0, 0.04, 0.07, 0.04, 0x111111); // nozzle
    self.data = {
      spinner,
      can,
      sw: 0,
      sv: 0,
      phase: 'wall', // wall -> fall -> spin -> rest
      t: 0,
      vy: 0,
      w: 0,
      vx: 0,
      vz: 0,
      foam: 0,
      puddle: 0,
      tip: new ctx.THREE.Vector3(),
    };
    ctx.collider(self, -0.12, 0.12, 0.55, 1.15, 0, 0.24); // gone once it falls off
  },

  update(ctx, self, dt) {
    const d = self.data,
      sp = d.spinner;
    if (d.phase === 'wall') {
      // swings on its hook after a hit
      d.sv += (-d.sw * 60 - d.sv * 4) * dt;
      d.sw += d.sv * dt;
      sp.rotation.z = d.sw;
      return;
    }
    if (d.phase === 'fall') {
      d.vy -= 9.81 * dt;
      sp.position.y = Math.max(0, sp.position.y + d.vy * dt);
      const k = 1 - sp.position.y / HOOK; // 0 on the hook, 1 on the floor
      sp.position.z = 0.12 + 0.38 * k;
      sp.rotation.z = d.sw * (1 - k);
      d.can.position.y = -0.3 + 0.385 * k;
      d.can.rotation.z = (Math.PI / 2) * k; // tips over as it drops
      if (sp.position.y <= 0) land(ctx, self);
      return;
    }
    if (d.phase !== 'spin') return;
    d.t += dt;
    const left = SPRAY_SEC - d.t;
    // spin, slowing down, and skitter round the floor in front of the wall
    d.w = left > 0 ? 11 * (1 - (0.7 * d.t) / SPRAY_SEC) : d.w * Math.pow(0.02, dt);
    sp.rotation.y += d.w * dt;
    if (Math.random() < dt * 2) {
      d.vx = (Math.random() - 0.5) * 0.6;
      d.vz = (Math.random() - 0.5) * 0.6;
    }
    sp.position.x += d.vx * dt;
    sp.position.z += d.vz * dt;
    if (Math.abs(sp.position.x) > 0.8) d.vx = -Math.sign(sp.position.x) * Math.abs(d.vx);
    if (sp.position.z < 0.35 || sp.position.z > 1.4) d.vz = (sp.position.z < 0.35 ? 1 : -1) * Math.abs(d.vz);
    sp.position.y = left > 0 ? Math.abs(Math.sin(d.t * 23)) * 0.012 : 0; // rattling on the tiles
    if (left <= 0) {
      if (d.w < 0.1) d.phase = 'rest';
      return;
    }
    // foam out of the nozzle, sideways from the spin (that's what spins it)
    // spray direction in the entity's frame: foam aimed at the wall splatters back off it
    const tip = sp.localToWorld(d.tip.set(0.2, 0.18, 0.06)),
      lx = Math.sin(sp.rotation.y),
      lz0 = Math.cos(sp.rotation.y),
      lz = lz0 < 0 ? -lz0 * 0.4 : lz0,
      c = Math.cos(self.yaw),
      sn = Math.sin(self.yaw),
      dx = lx * c + lz * sn,
      dz = -lx * sn + lz * c;
    d.foam += dt * FOAM_RATE;
    for (; d.foam >= 1; d.foam--) {
      const s = 2.4 + Math.random() * 1.4;
      ctx.emit(
        tip.x,
        tip.y,
        tip.z,
        dx * s + (Math.random() - 0.5) * 0.8,
        0.5 + Math.random() * 0.8,
        dz * s + (Math.random() - 0.5) * 0.8,
        0.07,
        0.12,
        1.2,
        0.95,
        1,
        FOAM,
        1,
        self.y + 0.02,
      );
    }
    // foam piles up on the floor where the spray lands (never behind the wall): slippery
    d.puddle -= dt;
    if (d.puddle <= 0) {
      d.puddle = PUDDLE_EVERY;
      const r = 0.6 + Math.random() * 0.4,
        tx = tip.x - self.x,
        tz = tip.z - self.z,
        px = tx * c - tz * sn + lx * r,
        pz = tx * sn + tz * c + lz * r,
        w = ctx.toWorld(self, Math.max(-1.4, Math.min(1.4, px)), 0, Math.max(0.3, pz));
      ctx.debris.spill(w.x, self.y, w.z, {
        radius: 0.4 + Math.random() * 0.12,
        color: 0xffffff,
        opacity: 0.85,
        height: 0.3,
      });
    }
  },

  onHit(ctx, self, hit) {
    const d = self.data;
    if (self.hp <= 0 || d.phase !== 'wall') return;
    d.sv += (Math.random() < 0.5 ? -1 : 1) * 3;
    const at = ctx.toWorld(self, 0, 0.8, 0.15);
    ctx.sfx.metalBang(at, 0.7);
    // pssht: a little puff of foam
    ctx.sfx.burst(at, { sec: 0.3, shape: 1, type: 'highpass', freq: 2500, gain: 0.15 });
    const tip = d.spinner.localToWorld(d.tip.set(0.095, -0.47, 0));
    for (let i = 0; i < 10; i++)
      ctx.emit(
        tip.x,
        tip.y,
        tip.z,
        (Math.random() - 0.5) * 0.6,
        -0.4 - Math.random() * 0.4,
        (Math.random() - 0.5) * 0.6,
        0.03,
        0.04,
        1,
        0.9,
        1,
        FOAM,
        1,
        self.y + 0.02,
      );
  },

  onBreak(ctx, self) {
    const d = self.data;
    d.phase = 'fall';
    d.vy = 0.8; // knocked up off the hook
    ctx.sfx.metalBang(ctx.toWorld(self, 0, 0.8, 0.15), 0.8);
  },
});

/** Hits the floor and goes off. */
function land(ctx, self) {
  const d = self.data,
    at = ctx.toWorld(self, 0, 0.1, 0.5);
  d.phase = 'spin';
  d.t = 0;
  d.spinner.position.y = 0;
  d.spinner.rotation.z = 0;
  ctx.sfx.metalBang(at, 0.9);
  ctx.sfx.burst(at, { sec: SPRAY_SEC, shape: 0.25, type: 'highpass', freq: 2200, gain: 0.18 }); // hiss
  ctx.hud.toast(`Pssshhhh! Foam party! Nuksaan +₹${self.def.value.toLocaleString('en-IN')}`);
  ctx.refreshBounds(self);
}
