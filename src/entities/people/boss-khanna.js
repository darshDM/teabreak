// Khanna sir, delivery manager, Floor 2 cabin. Reference template for a `person` entity:
// ctx.people.actor() makes the animated body; core combat already does hit / knock-down / ragdoll
// and his voice lines (data/reactions.js 'boss'). The entity adds behaviour in update().
//
// Moods (ticket T06), only while core has him standing (actor.st === 'ok'):
//   normal  walks up to you in his cabin for a "quick sync"
//   beg     at half hp or less: hands folded, shuffles after you, promises you the world
//   run     40% after a knock-down: sprints out of the cabin, round the floor and back
//   hide    30% after a knock-down: ducks behind his desk until you leave the cabin
import { defineEntity } from '../../core/entity.js';

// New lines (text pops; listed in docs/tickets/T06 for recording later)
const BEG = [
  'Appraisal mein A+ pakka!',
  'Bonus double! Promise!',
  'Roz work from home! Roz!',
  'Main toh mazaak kar raha tha!',
  'Friday ko half day, done!',
];
const RUN = ['Bachaooo! Security!', 'HR! HR ko bulao!', 'Main toh bas quick sync bol raha tha!'];
const HIDE = ['Main meeting mein hoon...', 'Shhh... out of office hoon.', 'Yahan koi nahi hai...'];
const FLUSHED = 'Theek hai, theek hai! Nikal raha hoon!';
const BACK = 'Chalo... ab sab normal hai na?';

const RUN_SPEED = 3.7,
  WALK_SPEED = 1.15;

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
    const a = ctx.people.actor(self, {
      colors: { sh: 0xf8fafc, pa: 0x6b7280, sk: 0xc68642, hr: 0x2a2a2a },
      look: {
        wide: 1.12,
        belly: 0.075,
        noBadge: 1,
        bald: 1,
        boss: 1,
        tie: 1,
        tash: 1,
        specs: 1,
        beard: 0,
        half: 0,
        habit: 'waist',
      },
      hp: self.def.hp,
    });
    a.boss = true; // core uses this for his voice lines and a shorter ragdoll
    ctx.people.setBoss(a);
    const pt = (n) => ctx.anchor(n);
    const cabin = pt('office.f2.cabin');
    // on floor 2 he uses the real cabin and escape loop; alone in the sandbox, a loop round his spot
    const inOffice = Math.abs(self.y - cabin.y) < 0.5;
    const home = { x: self.x, z: self.z };
    const side = inOffice ? pt('office.f2.cabin.side') : { x: self.x + 1.5, z: self.z },
      door = inOffice ? pt('office.f2.cabin.door') : { x: self.x + 1.5, z: self.z - 3 },
      loop = inOffice
        ? [1, 2, 3, 4].map((i) => pt(`office.f2.run-${i}`))
        : [
            { x: self.x - 2, z: self.z - 4 },
            { x: self.x - 3, z: self.z },
          ];
    self.data = {
      actor: a,
      mood: 'normal',
      cabin: inOffice ? cabin : { x0: self.x - 3, x1: self.x + 3, z0: self.z - 3, z1: self.z + 3, y: self.y },
      floor: inOffice ? pt('office.f2.floor') : null,
      routes: {
        run: [side, door, ...loop, door, side, home],
        home: inOffice ? [door, side, home] : [home],
        side,
      },
      detour: null,
      path: null,
      wp: 0,
      say: 0, // next time he may pop a line
      lastHit: -9,
      away: 0, // seconds the player has been out of the cabin (hide)
      stuck: 0,
      prevSt: 'ok',
    };
  },

  update(ctx, self, dt) {
    const d = self.data,
      a = d.actor,
      P = ctx.player,
      c = d.cabin,
      now = ctx.now();
    const inCabin = P.x > c.x0 && P.x < c.x1 && P.z > c.z0 && P.z < c.z1 && Math.abs(P.y - c.y) < 0.5;
    if (d.prevSt === 'up' && a.st === 'ok') recovered(ctx, self);
    d.prevSt = a.st;
    if (a.st !== 'ok') {
      a.pose = null; // core is throwing him about
      if (d.mood === 'hide') d.mood = 'beg';
      return;
    }
    if (inCabin && !d.greeted) {
      d.greeted = true;
      ctx.hud.pop(a, ctx.people.say(a, 'boss', 'b6')); // "Aao aao, baitho. Ek quick sync karte hain."
    }
    if (d.mood === 'run') return run(ctx, self, dt, now);
    if (d.mood === 'hide') return hide(ctx, self, dt, now, inCabin);
    if (d.mood === 'beg' && a.hp > a.hpMax / 2) d.mood = 'normal'; // got his hp back after a knock-down
    if (d.mood === 'normal' && a.hp <= a.hpMax / 2) d.mood = 'beg';
    a.pose = d.mood === 'beg' ? 'beg' : null;
    if (!inCabin) return;
    // normal / beg: walk up to the player and stand in their face (begging stays in punching range)
    const begging = d.mood === 'beg',
      speed = begging ? 0.7 : WALK_SPEED;
    let there = false;
    if (d.detour) {
      // the desk was in the way: round it by the side of the cabin first
      if (walk(ctx, self, d.detour.x, d.detour.z, speed, dt, 0.3)) d.detour = null;
    } else {
      const x0 = a.x,
        z0 = a.z;
      there = walk(ctx, self, P.x, P.z, speed, dt, 1.15);
      if (!there && Math.hypot(a.x - x0, a.z - z0) < speed * dt * 0.3) {
        if ((d.stuck += dt) > 0.6) {
          d.stuck = 0;
          d.detour = d.routes.side;
        }
      } else d.stuck = 0;
      a.yaw = Math.atan2(P.x - a.x, P.z - a.z);
    }
    if (begging) {
      if (now > d.say && now - d.lastHit > 1.2) {
        d.say = now + 3.2;
        const first = !d.begged;
        d.begged = true;
        ctx.hud.pop(a, first ? ctx.people.say(a, 'boss', 'b3') : ctx.rng.pick(BEG)); // b3: "Ok ok, hike de dunga!"
      }
    }
  },

  onHit(ctx, self, hit) {
    const d = self.data;
    d.lastHit = ctx.now();
    if (d.mood === 'hide') {
      d.mood = 'beg';
      d.say = ctx.now() + 2.5;
      ctx.hud.pop(d.actor, FLUSHED);
    }
  },
});

/** He's back on his feet after a knock-down: run for it, duck behind the desk, or carry on. */
function recovered(ctx, self) {
  const d = self.data,
    r = Math.random();
  if (r < 0.4) {
    d.mood = 'run';
    d.path = d.routes.run;
    // knocked out of the cabin? skip the cabin waypoints
    d.wp = inside(d.cabin, d.actor) ? 0 : 2;
    d.say = 0;
  } else if (r < 0.7) {
    d.mood = 'hide';
    d.path = d.routes.home;
    d.wp = inside(d.cabin, d.actor) ? d.path.length - 1 : 0;
    d.away = 0;
    d.crouched = false;
  } else d.mood = 'normal';
}

function run(ctx, self, dt, now) {
  const d = self.data,
    a = d.actor;
  if (now > d.say) {
    d.say = now + 3;
    ctx.hud.pop(a, ctx.rng.pick(RUN));
  }
  a.pose = 'flap'; // arms over his head
  if (follow(ctx, self, dt, RUN_SPEED)) {
    d.mood = 'normal';
    d.path = null;
    a.pose = null;
  }
}

function hide(ctx, self, dt, now, inCabin) {
  const d = self.data,
    a = d.actor;
  if (!d.crouched) {
    a.pose = null;
    if (!follow(ctx, self, dt, 1.6)) return;
    d.crouched = true;
    a.yaw = self.yaw;
    d.say = now + 0.3;
  }
  // folded up behind the desk, peeking over it now and then
  a.pose = Math.sin(now * 0.9) > 0.93 ? null : 'cower';
  if (inCabin) {
    d.away = 0;
    if (now > d.say) {
      d.say = now + 5;
      ctx.hud.pop(a, ctx.rng.pick(HIDE));
    }
  } else if ((d.away += dt) > 4) {
    d.mood = 'normal';
    a.pose = null;
    ctx.hud.pop(a, BACK);
  }
}

/** Walk the current path; true when the last waypoint is reached. Skips a waypoint he's stuck on. */
function follow(ctx, self, dt, speed) {
  const d = self.data,
    a = d.actor,
    p = d.path && d.path[d.wp];
  if (!p) return true;
  const x0 = a.x,
    z0 = a.z;
  if (walk(ctx, self, p.x, p.z, speed, dt, 0.3)) d.wp++;
  else if (Math.hypot(a.x - x0, a.z - z0) < speed * dt * 0.2) {
    if ((d.stuck += dt) > 1.5) {
      d.stuck = 0;
      d.wp++;
    }
  } else d.stuck = 0;
  return d.wp >= d.path.length;
}

/** One step towards (tx, tz), sliding along walls; true once within `near` metres. */
function walk(ctx, self, tx, tz, speed, dt, near) {
  const d = self.data,
    a = d.actor,
    dx = tx - a.x,
    dz = tz - a.z,
    dist = Math.hypot(dx, dz);
  if (dist <= near) return true;
  a.yaw = Math.atan2(dx, dz);
  const sp = Math.min(dist - near * 0.5, speed * dt),
    nx = a.x + (dx / dist) * sp,
    nz = a.z + (dz / dist) * sp;
  if (!ctx.blocked(nx, a.z, a.b)) a.x = nx;
  if (!ctx.blocked(a.x, nz, a.b)) a.z = nz;
  const f = d.floor; // never leaves floor 2's walkable area
  if (f) {
    a.x = Math.max(f.x0, Math.min(f.x1, a.x));
    a.z = Math.max(f.z0, Math.min(f.z1, a.z));
  }
  return false;
}

function inside(c, a) {
  return a.x > c.x0 && a.x < c.x1 && a.z > c.z0 && a.z < c.z1;
}
