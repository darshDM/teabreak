// Traffic signal on each junction corner. Lights cycle in sync (main road vs cross road).
// Hit it: it wobbles; at half HP it starts blinking amber; broken: the head flies off, the pole
// stays bent. (Traffic does not obey it yet: see ticket junction-traffic-obeys-signals.)
import { defineEntity } from '../../core/entity.js';

const CYCLE = 20,
  RED = 0xef4444,
  AMB = 0xf59e0b,
  GRN = 0x22c55e;

/** which light is on for a group at time t: 0 green, 1 amber, 2 red */
function phase(group, t) {
  const u = (t + (group ? CYCLE / 2 : 0)) % CYCLE;
  return u < 8 ? 0 : u < 10 ? 1 : 2;
}

export default defineEntity({
  id: 'traffic-signal',
  name: 'Traffic signal',
  label: 'Traffic signal',
  kind: 'object',
  zone: 'junction',
  spawns: ['junction.signal.nw', 'junction.signal.ne', 'junction.signal.sw', 'junction.signal.se'],
  hp: 5,
  stages: [0.5],
  value: 60000,
  relief: 7,
  keepCollidersOnBreak: true, // the bent pole is still in the way
  activeRange: 70,

  build(ctx, self) {
    const B = (p, x, y, z, w, h, d, c, br) => ctx.mesh.box(p, x, y, z, w, h, d, c, br);
    const pole = new ctx.THREE.Group();
    self.group.add(pole);
    B(pole, 0, 1.6, 0, 0.14, 3.2, 0.14, 0x3a3f46);
    B(pole, 0, 0.06, 0, 0.4, 0.12, 0.4, 0x6b7280);
    const head = new ctx.THREE.Group();
    head.position.set(0, 3.0, 0.12);
    pole.add(head);
    B(head, 0, 0, 0, 0.36, 1.0, 0.24, 0x111111);
    B(head, 0, 0, -0.13, 0.42, 1.06, 0.02, 0xf5c518); // yellow back plate
    const lamps = [RED, AMB, GRN].map((c, i) => {
      const m = B(head, 0, 0.3 - i * 0.3, 0.125, 0.2, 0.2, 0.02, 0x222222);
      B(head, 0, 0.42 - i * 0.3, 0.16, 0.26, 0.03, 0.08, 0x111111); // visor
      m.userData.on = ctx.mesh.mat(c, true);
      return m;
    });
    self.data = {
      pole,
      head,
      lamps,
      lit: -1,
      wob: 0,
      wv: 0,
      group: Math.abs(Math.sin(self.yaw)) > 0.5 ? 0 : 1,
    };
    ctx.collider(self, -0.12, 0.12, 0, 3.5, -0.12, 0.12);
  },

  update(ctx, self, dt) {
    const d = self.data;
    // wobble spring after hits
    d.wv += (-d.wob * 60 - d.wv * 6) * dt;
    d.wob += d.wv * dt;
    d.pole.rotation.x = d.wob + (self.broken ? 0.28 : 0);
    if (self.broken) return;
    let on;
    if (self.stage >= 1)
      on = Math.floor(ctx.now() * 2) % 2 ? 1 : -1; // malfunction: blinking amber
    else on = phase(d.group, ctx.now());
    if (on === d.lit) return;
    d.lit = on;
    d.lamps.forEach((m, i) => (m.material = i === [2, 1, 0][on] ? m.userData.on : ctx.mesh.mat(0x222222)));
  },

  onHit(ctx, self, hit) {
    const d = self.data;
    d.wv += (hit.kind === 'punch' ? 1.2 : 0.7) * (hit.amount ? Math.min(2, hit.amount + 0.5) : 1);
    ctx.sfx.metalBang(ctx.toWorld(self, 0, 1.6, 0), 0.8);
  },

  onStage(ctx, self) {
    const p = ctx.toWorld(self, 0, 3.0, 0.2);
    ctx.debris.sparks(p.x, p.y, p.z, 12);
    ctx.sfx.zap(p);
  },

  onBreak(ctx, self, hit) {
    const d = self.data,
      p = ctx.toWorld(self, 0, 3.0, 0.2);
    d.lamps.forEach((m) => (m.material = ctx.mesh.mat(0x222222)));
    ctx.debris.explode(d.head, { dir: hit.dir, power: 3.5, cap: 8, kind: 'chair' });
    ctx.debris.chunks(p.x, p.y, p.z, 6, [RED, AMB, GRN], { power: 2, size: 0.05 });
    ctx.debris.sparks(p.x, p.y, p.z, 24);
    ctx.sfx.glassCrash(p, 0.6);
    ctx.sfx.zap(p);
    d.wv += 2;
  },
});
