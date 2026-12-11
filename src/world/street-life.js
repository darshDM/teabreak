// Walkers on the footpaths and traffic on the road.
import * as THREE from 'three';
import { actorFrom, makeBody } from '../core/actors.js';
import { horn } from '../core/audio.js';
import { scene } from '../core/engine.js';
import { R, pick } from '../core/math.js';
import { gb } from '../core/mesh.js';
import { P } from '../player/player.js';
import { toast } from '../ui/hud.js';
import { HR, PA, SH, SK } from './palette.js';

// ---------- street life: walkers + traffic (add more entries to WALK / CARS) ----------
const LIFE = [];

function walker(o) {
  const c = {
    sk: pick(SK),
    sh: o.sh ?? pick(SH),
    pa: pick(PA),
    hr: pick(HR),
    longH: R() < 0.3,
  };
  const P2 = makeBody(c, {
    noBadge: R() < 0.5,
  });
  if (o.bag) gb(P2.body, 0, 1.15, -0.2, 0.36, 0.45, 0.16, o.bag);
  if (R() < 0.4) {
    gb(P2.arms[1], 0, -0.68, 0.06, 0.08, 0.14, 0.02, 0x111111);
  }
  const a = actorFrom(P2, o.x, 0, o.z, o.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 2, c, {});
  Object.assign(a, {
    kind: 'walk',
    dir: o.dir,
    sp: o.sp || 1.3,
    x0: o.x0,
    x1: o.x1,
    ph: R() * 6,
  });
  LIFE.push(a);
}
function vehicle(o) {
  const g = new THREE.Group();
  scene.add(g);
  const c = o.c;
  if (o.t == 'auto') {
    gb(g, 0, 0.5, 0, 2.4, 0.45, 1.3, 0x2e9e4f);
    gb(g, 1.05, 0.95, 0, 0.3, 0.9, 1.1, 0x2e9e4f);
    gb(g, 1, 1.45, 0, 0.06, 0.55, 1, 0x9fd0ef);
    gb(g, -0.1, 1.78, 0, 2.1, 0.12, 1.36, 0xf5c518);
    gb(g, -0.85, 0.95, 0, 0.3, 0.5, 1.2, 0x1e1e1e);
    gb(g, 1.21, 0.85, 0, 0.02, 0.15, 0.15, 0xfff3b0, true);
    for (const sz of [-1, 1]) {
      gb(g, -0.65, 1.45, sz * 0.66, 1, 0.55, 0.05, 0xf5c518);
      gb(g, -0.8, 0.25, sz * 0.6, 0.45, 0.45, 0.2, 0x161616);
    }
    gb(g, 1, 0.25, 0, 0.45, 0.45, 0.18, 0x161616);
    gb(g, 0.55, 1.05, 0, 0.3, 0.5, 0.4, pick(SH));
    gb(g, 0.55, 1.45, 0, 0.26, 0.26, 0.26, pick(SK));
  } else if (o.t == 'car') {
    gb(g, 0, 0.65, 0, 4, 0.7, 1.8, c);
    gb(g, -0.2, 1.25, 0, 2.2, 0.6, 1.6, 0x9fc4dc);
    gb(g, -0.2, 1.57, 0, 2.3, 0.06, 1.7, c);
    gb(g, 2.01, 0.7, -0.6, 0.02, 0.15, 0.3, 0xfff3b0, true);
    gb(g, 2.01, 0.7, 0.6, 0.02, 0.15, 0.3, 0xfff3b0, true);
    gb(g, -2.01, 0.7, -0.6, 0.02, 0.15, 0.3, 0xe23b3b, true);
    gb(g, -2.01, 0.7, 0.6, 0.02, 0.15, 0.3, 0xe23b3b, true);
    for (const wx of [-1.3, 1.3]) for (const wz of [-0.9, 0.9]) gb(g, wx, 0.35, wz, 0.7, 0.7, 0.25, 0x1c1c1c);
  } else {
    gb(g, 0, 0.45, 0, 1.1, 0.35, 0.35, c);
    gb(g, 0.15, 0.68, 0, 0.6, 0.1, 0.3, 0x141414);
    gb(g, 0.5, 0.8, 0, 0.12, 0.7, 0.36, c);
    gb(g, 0.5, 1.18, 0, 0.05, 0.05, 0.62, 0x2f343b);
    gb(g, -0.45, 0.22, 0, 0.44, 0.44, 0.1, 0x161616);
    gb(g, 0.45, 0.22, 0, 0.44, 0.44, 0.1, 0x161616);
    gb(g, 0.05, 1.05, 0, 0.24, 0.5, 0.4, pick(SH));
    gb(g, 0.05, 1.5, 0, 0.28, 0.28, 0.28, pick(SK));
    gb(g, 0.05, 1.6, 0, 0.32, 0.2, 0.32, o.helmet || 0xe23b3b);
    gb(g, 0.3, 1.0, -0.15, 0.36, 0.1, 0.1, pick(SH));
    gb(g, 0.3, 1.0, 0.15, 0.36, 0.1, 0.1, pick(SH));
    gb(g, 0.15, 0.6, -0.2, 0.4, 0.14, 0.14, pick(PA));
    gb(g, 0.15, 0.6, 0.2, 0.4, 0.14, 0.14, pick(PA));
  }
  LIFE.push({
    g,
    kind: 'car',
    x: o.x,
    z: o.z,
    dir: o.dir,
    sp: o.sp,
    len: o.t == 'car' ? 4.2 : o.t == 'auto' ? 2.6 : 1.3,
    honk: 0,
  });
}
function updLife(dt, t) {
  for (const a of LIFE) {
    if (a.kind == 'walk') {
      if (a.st !== 'ok') continue;
      const ahead = a.x + a.dir * 0.9,
        block = Math.abs(P.z - a.z) < 0.6 && Math.abs(P.x - ahead) < 0.6 && Math.abs(P.y) < 0.5;
      const v = block ? 0 : a.sp;
      a.x += a.dir * v * dt;
      if (a.x > a.x1) {
        a.x = a.x1;
        a.dir = -1;
      }
      if (a.x < a.x0) {
        a.x = a.x0;
        a.dir = 1;
      }
      a.ph += dt * v * 4.2;
      const s2 = Math.sin(a.ph) * 0.55 * (v > 0 ? 1 : 0);
      a.legs[0].rotation.x = s2;
      a.legs[1].rotation.x = -s2;
      a.arms[0].rotation.x = -s2 * 0.7;
      a.arms[1].rotation.x = s2 * 0.7;
      a.yaw = a.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    } else {
      const front = a.x + a.dir * (a.len / 2 + 3.5),
        block =
          Math.abs(P.z - a.z) < 1.4 &&
          (a.dir > 0 ? P.x > a.x && P.x < front : P.x < a.x && P.x > front) &&
          P.y < 0.6;
      if (block) {
        a.honk -= dt;
        if (a.honk <= 0) {
          a.honk = 3.5;
          horn();
          toast(
            pick(['Peep peep! Side do bhaiya!', 'Paaaam! Road pe kya kar rahe ho?', 'Honk! Dekh ke chalo!']),
          );
        }
      } else a.x += a.dir * a.sp * dt;
      if (a.x > 95) a.x = -95;
      if (a.x < -95) a.x = 95;
      a.g.position.set(a.x, 0, a.z);
      a.g.rotation.y = a.dir > 0 ? 0 : Math.PI;
    }
  }
}

// ---------- recorded voice clips (Hindi neural voices, pre-generated) + horn ----------

export { LIFE, updLife, vehicle, walker };
