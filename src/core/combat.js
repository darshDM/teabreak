// Punch / slap: target picking in front of the camera and hit dispatch.
// Order: mosquito swat -> the entity you are looking at (ctx entities, see registry.js) ->
// the nearest legacy person / prop in front of you. Every hit reports to the stress meter.
import * as THREE from 'three';
import { convert, makeStars } from './actors.js';
import { thud } from './audio.js';
import { PROPLIST } from './builders.js';
import { hurt, hurtPerson } from './damage.js';
import { R } from './math.js';
import { launchProp } from './physics.js';
import { ragdoll } from './ragdoll.js';
import { react } from './reactions.js';
import { pickEntity } from './registry.js';
import { relieve } from './score.js';
import { ACTORS, PEOPLE, state } from './state.js';
import { swatMos } from '../legacy/mosquito.js';
import { HELD } from '../player/held.js';
import { P } from '../player/player.js';
import { DLG } from '../ui/dialogue.js';
import { toast } from '../ui/hud.js';
import { H } from '../world/palette.js';

const OUCH = [
  'Aaah!',
  'Pagal hai kya?!',
  'Security!!',
  'Bhai, maine kya kiya?',
  'Arre arre!',
  'HR ko bolunga!',
  'Mummyyy!',
];
const BOSS = [
  'Arre! Quick sync baad mein!',
  'HR ko mail kar raha hoon!',
  'Yeh appraisal mein jayega!',
  'Ok ok, hike de dunga!',
  'Weekend call cancel! Cancel!',
  'Mera EOD report!',
];

function findTarget() {
  const cp = Math.cos(P.pitch),
    f = [-Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp],
    ey = P.y + 1.6;
  let best = null,
    bs = 1e9;
  const test = (x, y, z, b, obj) => {
    if (Math.abs(b - P.y) > 1) return;
    const v = [x - P.x, y - ey, z - P.z],
      d = Math.hypot(...v);
    if (d > 2.1 || d < 0.05) return;
    const c = (v[0] * f[0] + v[1] * f[1] + v[2] * f[2]) / d;
    if (c < 0.78) return;
    const sc = (1 - c) * 5 + d * 0.35;
    if (sc < bs) {
      bs = sc;
      best = obj;
      bestD = d;
    }
  };
  for (const a of ACTORS) if (a.st == 'ok' || a.st == 'hit') test(a.x, a.b + 1.15, a.z, a.b, a);
  for (const r of PEOPLE) if (!r.actor) test(r.x, r.b + (r.seat ? 1 : 1.15), r.z, r.b, r);
  for (const r of PROPLIST)
    if (!r.dead) {
      if (r.dyn) {
        const q = r.dyn.body.position;
        test(q.x, q.y, q.z, Math.round((q.y - 0.3) / H) * H, r);
      } else test(r.x, r.y, r.z, r.b, r);
    }
  return best;
}
let bestD = 0;

/** Damage-bill value (₹) of legacy props sent flying. Entities carry their own `value`. */
const PROP_VALUE = {
  monitor: 9000,
  keyboard: 800,
  chair: 4500,
  plant: 1200,
  bin: 300,
  tiffin: 250,
  bottle: 40,
  glass: 60,
  paper: 5,
};

const _eye = new THREE.Vector3(),
  _dir = new THREE.Vector3();
let lastHand = -1;
function attack(kind) {
  if (P.sit || DLG || state.atkCool > 0) return;
  state.atkCool = 0.42;
  let hand;
  if (!HELD.cig && !HELD.chai) {
    lastHand = -lastHand;
    hand = kind == 'punch' ? lastHand : -lastHand;
  } else
    hand = kind == 'punch' ? (HELD.cig ? (HELD.chai ? 1 : -1) : 1) : HELD.chai ? (HELD.cig ? -1 : 1) : -1;
  state.ATK = {
    kind,
    hand,
    t: 0,
    hit: false,
  };
}
const FORCE = { punch: 42, slap: 24, shot: 58, bump: 30 },
  HURT = { punch: 1, slap: 0.6, shot: 2, bump: 0.5 };
function doHit(kind) {
  if (swatMos(kind)) return;
  const cp = Math.cos(P.pitch),
    fwd = [-Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp];
  bestD = 1e9;
  const tg = findTarget();
  const ent = pickEntity(_eye.set(P.x, P.y + 1.6, P.z), _dir.set(fwd[0], fwd[1], fwd[2]), 2.3);
  if (ent && (!tg || ent.distance < bestD + 0.25)) {
    const self = ent.self;
    if (self.def.noHit) {
      thud('miss');
      if (self.def.noHit !== true) toast(self.def.noHit);
      return;
    }
    thud(kind);
    P.shake = kind == 'punch' ? 0.05 : 0.03;
    hurt(self, { kind, power: 1, dir: fwd, point: ent.point, by: 'player' });
    return;
  }
  if (!tg) {
    thud('miss');
    return;
  }
  if (tg.noHit || (tg.rec && tg.rec.noHit)) {
    thud('miss');
    toast('Tapri pe shanti, bhai. Yahan maar-peet nahi.');
    return;
  }
  if (tg.kind && tg.mass) {
    const cp = Math.cos(P.pitch),
      dir = [-Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp];
    thud(kind);
    P.shake = 0.04;
    launchProp(tg, dir, kind);
    relieve(1.2, PROP_VALUE[tg.kind] ?? 500);
    return;
  }
  strikePerson(tg, kind);
}
/** Knock a person about: an actor or a static PEOPLE record. kind: punch | slap | shot | bump */
function strikePerson(tg, kind) {
  const J = FORCE[kind] ?? 24;
  const wasSeated = !tg.root && tg.seat;
  const a = tg.root ? tg : convert(tg);
  let dx = a.x - P.x,
    dz = a.z - P.z;
  const d = Math.hypot(dx, dz) || 1;
  dx /= d;
  dz /= d;
  thud(kind == 'slap' ? 'slap' : 'punch');
  if (kind != 'shot') P.shake = kind == 'punch' ? 0.06 : 0.035;
  if (!a.stars) makeStars(a);
  if (wasSeated) {
    const sd = R() < 0.5 ? 1 : -1,
      lx = -dz * sd,
      lz = dx * sd;
    let px = dx * 0.55 + lx * 0.85,
      pz = dz * 0.55 + lz * 0.85;
    const pl = Math.hypot(px, pz);
    px /= pl;
    pz /= pl;
    if (tg.chair) {
      const cl = Math.hypot(dx * 0.4 - lx * 0.9, dz * 0.4 - lz * 0.9);
      launchProp(tg.chair, [(dx * 0.4 - lx * 0.9) / cl, 0, (dz * 0.4 - lz * 0.9) / cl], kind, 1.6);
    }
    a.yaw = Math.atan2(tg.fx, tg.fz);
    if (!ragdoll(a, px, pz, J, true)) {
      a.st = 'down';
      a.t = 0;
    }
    react(a, 'hit');
    personHit(a, kind, [dx, 0, dz], true);
    return;
  }
  a.yaw = Math.atan2(-dx, -dz);
  a.hp -= HURT[kind] ?? 0.6;
  if (a.hp <= 0) {
    if (!ragdoll(a, dx, dz, J * 1.3, false)) {
      a.st = 'down';
      a.t = 0;
    }
  } else {
    a.st = 'hit';
    a.t = 0;
    const k = (kind == 'slap' ? 0.9 : kind == 'shot' ? 2.4 : 1.6) * (a.boss ? 0.6 : 1);
    a.vx = dx * k;
    a.vz = dz * k;
    a.tv -= kind == 'punch' ? 7 : 3.5;
    a.pv += kind == 'punch' ? -5 : -1.5;
    if (kind == 'slap') a.hv += (state.ATK && state.ATK.hand > 0 ? 1 : -1) * 16;
    else a.hv += (R() - 0.5) * 5;
    a.flail = 1;
  }
  react(a, a.hp <= 0 ? 'down' : 'hit');
  personHit(a, kind, [dx, 0, dz], a.hp <= 0);
}

/** Stress relief for hitting a person; person entities also get their own onHit(). */
function personHit(a, kind, dir, down) {
  if (a.entity) hurtPerson(a.entity, { kind, power: 1, dir, by: 'player', down }, down);
  else relieve(down ? 3 : 1, 0);
}

export { PROP_VALUE, attack, doHit, strikePerson };
