// Khanna sir, the delivery manager, in his Floor 2 cabin.
import { actorFrom, makeBody, makeStars } from '../core/actors.js';
import { gb } from '../core/mesh.js';

let BOSSA = null;
function spawnBoss() {
  const P2 = makeBody(
    {
      sh: 0xf8fafc,
      pa: 0x6b7280,
      sk: 0xc68642,
      hr: 0x2a2a2a,
    },
    {
      wide: 1.25,
      noBadge: 1,
      bald: 1,
      extra: (body, head) => {
        gb(body, 0, 1.15, 0.152, 0.08, 0.42, 0.012, 0xb91c1c);
        gb(body, 0, 0.86, 0, 0.57, 0.06, 0.32, 0x1b1b1b);
        gb(head, 0, 0.08, 0.152, 0.17, 0.035, 0.012, 0x1b1b1b);
        gb(head, 0, 0.18, 0.155, 0.26, 0.05, 0.012, 0x111111);
      },
    },
  );
  BOSSA = actorFrom(
    P2,
    -11,
    8,
    8.15,
    Math.PI,
    6,
    {
      sh: 0xf8fafc,
      pa: 0x6b7280,
      sk: 0xc68642,
      hr: 0x2a2a2a,
    },
    {
      wide: 1.25,
      noBadge: 1,
      bald: 1,
      boss: 1,
      tie: 1,
    },
  );
  BOSSA.boss = true;
  makeStars(BOSSA);
}

// ---------- lift ----------

export { BOSSA, spawnBoss };
