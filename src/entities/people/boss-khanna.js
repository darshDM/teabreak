// Khanna sir, delivery manager, Floor 2 cabin. Reference template for a `person` entity:
// ctx.people.actor() makes the animated body; core combat already does hit / knock-down / ragdoll
// and his voice lines (data/reactions.js 'boss'). The entity adds behaviour in update().
import { defineEntity } from '../../core/entity.js';

export default defineEntity({
  id: 'boss-khanna',
  name: 'Khanna sir',
  kind: 'person',
  zone: 'office',
  spawns: ['office.f2.cabin.boss'],
  hp: 6, // punches to knock him over (punch 1, slap 0.6)
  hitRelief: 2.5, // stress relief per hit...
  relief: 12, // ...and when he goes down

  build(ctx, self) {
    const B = ctx.mesh.box;
    const a = ctx.people.actor(self, {
      colors: { sh: 0xf8fafc, pa: 0x6b7280, sk: 0xc68642, hr: 0x2a2a2a },
      look: { wide: 1.25, noBadge: 1, bald: 1, boss: 1, tie: 1 },
      hp: self.def.hp,
      extra: (body, head) => {
        B(body, 0, 1.15, 0.152, 0.08, 0.42, 0.012, 0xb91c1c); // red tie
        B(body, 0, 0.86, 0, 0.57, 0.06, 0.32, 0x1b1b1b); // belt
        B(head, 0, 0.08, 0.152, 0.17, 0.035, 0.012, 0x1b1b1b); // moustache
        B(head, 0, 0.18, 0.155, 0.26, 0.05, 0.012, 0x111111); // glasses
      },
    });
    a.boss = true; // core uses this for his voice lines and a shorter ragdoll
    ctx.people.setBoss(a);
    self.data.actor = a;
    self.data.cabin = ctx.anchor('office.f2.cabin');
  },

  update(ctx, self, dt) {
    const a = self.data.actor,
      P = ctx.player,
      c = self.data.cabin;
    const inCabin = P.x > c.x0 && P.x < c.x1 && P.z > c.z0 && P.z < c.z1 && Math.abs(P.y - c.y) < 0.5;
    if (!inCabin) return;
    if (!self.data.greeted) {
      self.data.greeted = true;
      ctx.hud.pop(a, ctx.people.say(a, 'boss', 'b6')); // "Aao aao, baitho. Ek quick sync karte hain."
    }
    if (a.st !== 'ok') return;
    // walk up to the player and stand in their face
    const dx = P.x - a.x,
      dz = P.z - a.z,
      d = Math.hypot(dx, dz);
    a.yaw = Math.atan2(dx, dz);
    if (d > 1.15) {
      const sp = 0.9 * dt,
        nx = a.x + (dx / d) * sp,
        nz = a.z + (dz / d) * sp;
      let mv = 0;
      if (!ctx.blocked(nx, a.z, a.b)) {
        a.x = nx;
        mv = 1;
      }
      if (!ctx.blocked(a.x, nz, a.b)) {
        a.z = nz;
        mv = 1;
      }
      a.ph = (a.ph || 0) + dt * 6 * mv;
      const s = Math.sin(a.ph) * 0.5 * mv;
      a.legs[0].rotation.x = s;
      a.legs[1].rotation.x = -s;
    } else {
      a.legs[0].rotation.x *= 0.8;
      a.legs[1].rotation.x *= 0.8;
    }
    a.root.position.set(a.x, a.b, a.z);
    a.root.rotation.y = a.yaw;
  },
});
