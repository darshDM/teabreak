// Walkers on the footpaths and traffic on the road.
import * as THREE from 'three';
import { addActor } from '../core/actors.js';
import { horn } from '../core/audio.js';
import { scene } from '../core/engine.js';
import { R, pick } from '../core/math.js';
import { P } from '../player/player.js';
import { clump } from '../core/clump.js';
import { pop, toast } from '../ui/hud.js';
import { autoModel, carModel, scooterModel, wheelParts } from './vehicles.js';
import { clothes } from './people.js';

// ---------- street life: walkers + traffic (add more entries to WALK / CARS) ----------
const LIFE = [];

function walker(o) {
  const c = clothes(o);
  if (o.bag) c.bag = o.bag;
  const a = addActor({
    x: o.x,
    z: o.z,
    yaw: (o.dir * Math.PI) / 2,
    colors: c,
    look: { noBadge: R() < 0.6, bag: o.bag, habit: R() < 0.4 ? 'phone' : null },
  });
  Object.assign(a, {
    kind: 'walk',
    dir: o.dir,
    sp: (o.sp || 1.3) * (0.88 + R() * 0.24),
    x0: o.x0,
    x1: o.x1,
    lane: o.z,
  });
  LIFE.push(a);
}
function vehicle(o) {
  const g = new THREE.Group(),
    body = new THREE.Group(); // leans when braking; the wheels stay on the road
  scene.add(g);
  g.add(body);
  const m = o.t == 'auto' ? autoModel() : o.t == 'car' ? carModel(o.c) : scooterModel(o.c);
  clump(body, m.parts);
  const wheels = m.wheels.map(([x, y, z, rad, w]) => {
    const h = new THREE.Group();
    h.position.set(x, y, z);
    clump(h, wheelParts(rad, w));
    g.add(h);
    return { h, rad };
  });
  if (m.rider) {
    const a = addActor({
      x: o.x,
      z: o.z,
      colors: { ...clothes(), cap: o.helmet || 0xe23b3b },
      look: { noBadge: 1, helmet: o.t == 'bike', kurta: 0 },
    });
    a.mount = body;
    a.root.position.set(m.rider.x, 0, 0);
    a.root.rotation.y = Math.PI / 2;
    a.ride = m.rider;
    g.rider = a;
  }
  LIFE.push({
    g,
    body,
    wheels,
    kind: 'car',
    x: o.x,
    z: o.z,
    dir: o.dir,
    sp: o.sp,
    v: o.sp,
    len: m.len,
    honk: 0,
  });
}
/** Gunshots and explosions: walkers near (x, z) bolt away from it for a few seconds. */
function scare(x, z, r = 22) {
  for (const a of LIFE) {
    if (a.kind != 'walk' || a.st !== 'ok' || Math.hypot(a.x - x, a.z - z) > r) continue;
    if (!(a.panic > 0) && R() < 0.5) pop(a, pick(PANIC));
    a.panic = 5 + R() * 3;
    a.dir = a.x >= x ? 1 : -1;
  }
}
const PANIC = ['Bhaagooo!', 'Arre baap re!', 'Police! Police!', 'Mummyyy!', 'Yeh kya ho raha hai?!'];
function updLife(dt, t) {
  for (const a of LIFE) {
    if (a.kind == 'walk') {
      if (a.st !== 'ok') {
        a.v = 0;
        continue;
      }
      a.panic = Math.max(0, (a.panic || 0) - dt);
      const ahead = a.x + a.dir * 0.9,
        block = Math.abs(P.z - a.z) < 0.6 && Math.abs(P.x - ahead) < 0.6 && Math.abs(P.y) < 0.5;
      const want = block ? 0 : a.panic > 0 ? 4.6 : a.sp;
      a.v = (a.v || 0) + (want - (a.v || 0)) * Math.min(1, dt * 5);
      a.x += a.dir * a.v * dt;
      if (a.x > a.x1) {
        a.x = a.x1;
        a.dir = -1;
      }
      if (a.x < a.x0) {
        a.x = a.x0;
        a.dir = 1;
      }
      a.yaw = (a.dir * Math.PI) / 2;
    } else {
      // look ahead: the player on the road or a slower vehicle in this lane
      let want = a.sp,
        gap = 1e9;
      const nose = a.x + a.dir * (a.len / 2),
        d = (P.x - nose) * a.dir;
      let me = false;
      if (Math.abs(P.z - a.z) < 1.4 && P.y < 0.6 && d > -a.len * 0.4) {
        gap = d;
        me = true;
      }
      for (const b of LIFE)
        if (b !== a && b.kind == 'car' && b.dir === a.dir && Math.abs(b.z - a.z) < 1) {
          const q = (b.x - nose) * a.dir - b.len / 2;
          if (q > -a.len && q < gap) {
            gap = q;
            me = false;
          }
        }
      if (gap < 14) want = Math.min(want, Math.max(0, (gap - (me ? 2.4 : 1.6)) * 1.1));
      const acc = Math.max(-14, Math.min(3.2, (want - a.v) * 4));
      a.v = Math.max(0, a.v + acc * dt);
      if (me && gap < 5) {
        a.honk -= dt;
        if (a.honk <= 0) {
          a.honk = 3.5;
          horn();
          toast(
            pick(['Peep peep! Side do bhaiya!', 'Paaaam! Road pe kya kar rahe ho?', 'Honk! Dekh ke chalo!']),
          );
        }
      }
      a.x += a.dir * a.v * dt;
      if (a.x > 95) a.x = -95;
      if (a.x < -95) a.x = 95;
      // suspension: nose dives when braking, a little road shake
      a.dive = (a.dive || 0) + (-acc * 0.0045 - (a.dive || 0)) * Math.min(1, dt * 7);
      a.body.rotation.z = -a.dive;
      a.body.position.y = Math.sin(t * 17 + a.x * 2.1) * 0.006 * Math.min(1, a.v / 4);
      for (const w of a.wheels) w.h.rotation.z -= (a.v * dt) / w.rad;
      a.g.position.set(a.x, 0, a.z);
      a.g.rotation.y = a.dir > 0 ? 0 : Math.PI;
      if (a.g.rider) {
        a.g.rider.x = a.x;
        a.g.rider.z = a.z;
      }
    }
  }
}

export { LIFE, scare, updLife, vehicle, walker };
