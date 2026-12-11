// __NAME__ (ticket __TICKET__). Copied from src/entities/_template-object.js by `npm run new-entity`.
// Files starting with _ are ignored by the registry. Read docs/ENTITY_GUIDE.md first.
import { defineEntity } from '../../core/entity.js';

export default defineEntity({
  id: '__ID__',
  name: '__NAME__',
  label: '__NAME__', // "<label> toot gaya!" toast when it breaks
  kind: 'object',
  zone: '__ZONE__',
  spawns: ['__ANCHOR__'],
  hp: 3, // punch = 1, slap = 0.6, kick = 1.4
  stages: [0.5], // hp fractions where it looks more damaged (onStage)
  value: 5000, // ₹ added to the damage bill when it breaks
  relief: 5, // stress removed when it breaks

  build(ctx, self) {
    // local +z is the front (the anchor's facing). Sizes in metres; y = 0 is the floor.
    const B = (x, y, z, w, h, d, c, bright) => ctx.mesh.box(self.group, x, y, z, w, h, d, c, bright);
    B(0, 0.5, 0, 0.8, 1.0, 0.6, 0x9aa0a6);
    ctx.collider(self, -0.4, 0.4, 0, 1.0, -0.3, 0.3);
  },

  onHit(ctx, self, hit) {
    if (self.hp > 0) ctx.sfx.metalBang(ctx.center(self), 0.6);
  },

  onStage(ctx, self, stage) {
    const c = ctx.center(self);
    ctx.debris.sparks(c.x, c.y, c.z, 8);
  },

  onBreak(ctx, self, hit) {
    const c = ctx.center(self);
    ctx.debris.explode(self.group, { dir: hit.dir, power: 3 });
    ctx.sfx.crunch(c, 1);
  },
});
