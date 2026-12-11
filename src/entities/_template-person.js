// __NAME__ (ticket __TICKET__). Copied from src/entities/_template-person.js by `npm run new-entity`.
// Core combat already does hit / knock-down / ragdoll for actors. Read docs/ENTITY_GUIDE.md first.
// Tone: slapstick only. Animals, the chaiwala and the tapri gang are never hittable (noHit).
import { defineEntity } from '../../core/entity.js';

export default defineEntity({
  id: '__ID__',
  name: '__NAME__',
  kind: 'person',
  zone: '__ZONE__',
  spawns: ['__ANCHOR__'],
  hp: 3, // punches to knock them over
  hitRelief: 1.5,
  relief: 6,

  build(ctx, self) {
    const a = ctx.people.actor(self, {
      colors: { sh: 0x3b82f6, pa: 0x1f2937, sk: 0xc68642, hr: 0x1b1b1b },
      look: { noBadge: 1 },
      hp: self.def.hp,
    });
    self.data.actor = a;
  },

  onHit(ctx, self, hit) {
    // ctx.hud.pop(self.data.actor, 'Arre!'); // a new line (text only; voice clips come later)
  },

  update(ctx, self, dt) {
    const a = self.data.actor;
    if (a.st !== 'ok') return; // only move when not being hit / ragdolled
    // behaviour goes here (look at the player, walk a route, react...)
  },
});
