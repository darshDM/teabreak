// Animated people (actors): body rig, hit/down/up states, converting static people into actors.
import * as THREE from 'three';
import { cols } from './builders.js';
import { hitsS } from './collision.js';
import { doHit } from './combat.js';
import { scene } from './engine.js';
import { R, lerp } from './math.js';
import { gb } from './mesh.js';
import { say2 } from './reactions.js';
import { ACTORS, IM, NPCS, state } from './state.js';
import { P } from '../player/player.js';
import { pop } from '../ui/hud.js';
import { BOSSA } from '../world/boss.js';

function makeBody(c, o = {}) {
  const root = new THREE.Group(),
    body = new THREE.Group();
  root.add(body);
  scene.add(root);
  const W = o.wide || 1;
  const legs = [],
    arms = [];
  for (const sx of [-1, 1]) {
    const l = new THREE.Group();
    l.position.set(sx * 0.1 * W, 0.84, 0);
    body.add(l);
    gb(l, 0, -0.42, 0, 0.16, 0.84, 0.2, c.pa);
    gb(l, 0, -0.8, 0.04, 0.17, 0.08, 0.28, 0x1f1f1f);
    legs.push(l);
    const a = new THREE.Group();
    a.position.set(sx * (0.22 * W + 0.06), 1.4, 0);
    body.add(a);
    gb(a, 0, -0.29, 0, 0.12, 0.58, 0.14, c.sh);
    gb(a, 0, -0.62, 0, 0.11, 0.12, 0.13, c.sk);
    arms.push(a);
  }
  if (c.kurta) gb(body, 0, 0.78, 0, 0.46, 0.32, 0.26, c.sh);
  gb(body, 0, 1.13, 0, 0.44 * W, 0.6, 0.24 * W, c.sh);
  if (!o.noBadge) {
    gb(body, 0, 1.19, 0.121 * W, 0.035, 0.32, 0.012, 0x1d4ed8);
    gb(body, 0, 0.98, 0.125 * W, 0.1, 0.13, 0.012, 0xffffff);
  }
  const head = new THREE.Group();
  head.position.set(0, 1.45, 0);
  body.add(head);
  gb(head, 0, 0.15, 0, 0.3, 0.3, 0.3, c.sk);
  if (!o.bald) gb(head, 0, 0.32, 0, 0.32, 0.06, 0.32, c.hr);
  else {
    gb(head, -0.15, 0.2, 0, 0.02, 0.12, 0.3, c.hr);
    gb(head, 0.15, 0.2, 0, 0.02, 0.12, 0.3, c.hr);
  }
  gb(head, 0, 0.2, -0.15, 0.32, 0.24, 0.04, c.hr);
  if (c.longH) gb(head, 0, 0.03, -0.17, 0.3, 0.4, 0.05, c.hr);
  gb(head, -0.07, 0.17, 0.152, 0.05, 0.04, 0.01, 0x1b1b1b);
  gb(head, 0.07, 0.17, 0.152, 0.05, 0.04, 0.01, 0x1b1b1b);
  if (o.extra) o.extra(body, head);
  return {
    root,
    body,
    head,
    legs,
    arms,
  };
}
function actorFrom(parts, x, b, z, yaw, hp, colors, look) {
  const a = {
    ...parts,
    g: parts.root,
    x,
    b,
    z,
    yaw,
    st: 'ok',
    t: 0,
    vx: 0,
    vz: 0,
    hp,
    hpMax: hp,
    headY: 0,
    flail: 0,
    tilt: 0,
    tv: 0,
    hy: 0,
    hv: 0,
    hpi: 0,
    pv: 0,
    colors,
    look: look || {},
  };
  ACTORS.push(a);
  return a;
}

// ---------- reactions: punch / slap anyone (except the tapri gang) ----------
const ZM = new THREE.Matrix4().makeScale(0, 0, 0);

function convert(rec) {
  if (rec.actor) return rec.actor;
  const im = IM.l;
  for (let i = rec.i0; i < rec.i1; i++) im.setMatrixAt(i, ZM);
  im.instanceMatrix.needsUpdate = true;
  if (rec.ci >= 0) {
    cols[rec.ci][2] = -99;
    cols[rec.ci][3] = -98;
  }
  const P2 = makeBody(rec.c, {
    noBadge: rec.o && rec.o.noBadge,
  });
  const yaw = Math.atan2(rec.fx, rec.fz);
  const a = actorFrom(P2, rec.x, rec.b, rec.z, yaw, 1 + ((R() * 2) | 0), rec.c, {
    noBadge: rec.o && rec.o.noBadge,
  });
  a.rec = rec;
  rec.actor = a;
  a.npc =
    NPCS.find(
      (n) => Math.abs(n.x - rec.x) < 0.05 && Math.abs(n.z - rec.z) < 0.05 && Math.abs(n.b - rec.b) < 0.1,
    ) || null;
  return a;
}
function makeStars(a) {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const m = gb(
      g,
      Math.cos(i * 1.57) * 0.22,
      0,
      Math.sin(i * 1.57) * 0.22,
      0.07,
      0.07,
      0.07,
      0xffd23f,
      true,
    );
    m.rotation.set(0.6, 0.6, 0);
  }
  a.root.add(g);
  g.visible = false;
  a.stars = g;
}

function updActors(dt) {
  if (state.atkCool > 0) state.atkCool -= dt;
  if (state.ATK) {
    state.ATK.t += dt;
    if (!state.ATK.hit && state.ATK.t > 0.12) {
      state.ATK.hit = true;
      doHit(state.ATK.kind);
    }
    if (state.ATK.t > 0.4) state.ATK = null;
  }
  for (const a of ACTORS) {
    if (a.vx || a.vz) {
      const nx = a.x + a.vx * dt,
        nz = a.z + a.vz * dt;
      if (!hitsS(nx, a.z, a.b)) a.x = nx;
      else a.vx = 0;
      if (!hitsS(a.x, nz, a.b)) a.z = nz;
      else a.vz = 0;
      const dmp = Math.exp(-dt * 4.5);
      a.vx *= dmp;
      a.vz *= dmp;
      if (Math.abs(a.vx) + Math.abs(a.vz) < 0.02) a.vx = a.vz = 0;
    }
    let fall = 0;
    if (a.st == 'rag') continue;
    a.tv += (-70 * a.tilt - 9 * a.tv) * dt;
    a.tilt += a.tv * dt;
    a.hv += (-80 * a.hy - 8 * a.hv) * dt;
    a.hy += a.hv * dt;
    a.pv += (-80 * a.hpi - 8 * a.pv) * dt;
    a.hpi += a.pv * dt;
    if (a.st == 'hit') {
      a.t += dt;
      a.flail = Math.max(0, 1 - a.t / 0.6);
      a.body.rotation.x = Math.max(-0.9, Math.min(0.5, a.tilt));
      if (a.t > 0.6 && Math.abs(a.tilt) < 0.05) a.st = 'ok';
    } else if (a.st == 'down') {
      a.t += dt;
      const f = Math.min(1, a.t / 0.35);
      fall = f < 1 ? f * f : 1 + Math.sin(Math.min(1, (a.t - 0.35) / 0.25) * Math.PI) * 0.06;
      a.body.rotation.x = -1.5 * fall;
      a.flail = 0;
      if (a.t > (a.boss ? 4 : 4.5)) {
        a.st = 'up';
        a.t = 0;
      }
    } else if (a.st == 'up') {
      a.t += dt;
      const u = Math.min(1, a.t / 0.9);
      fall = 1 - u * u * (3 - 2 * u);
      a.body.rotation.x = 1.5 * (a.upSign || -1) * fall;
      if (a.t > 0.9) {
        a.st = 'ok';
        a.hp = a.hpMax;
        a.body.rotation.x = 0;
      }
    } else a.body.rotation.x = a.tilt;
    for (const [i, ar] of a.arms.entries()) {
      if (a.kind == 'walk' && a.st == 'ok') continue;
      ar.rotation.x = a.flail
        ? -2.2 * a.flail * (0.7 + 0.3 * Math.sin(a.t * 25 + i * 2))
        : a.st == 'down' || a.st == 'up'
          ? -2.6 * fall
          : ar.rotation.x * Math.exp(-dt * 6);
      ar.rotation.z = (i ? -1 : 1) * (a.st == 'down' ? 1.1 * fall : 0);
    }
    a.head.rotation.y = a.hy;
    a.head.rotation.x = a.hpi;
    if (a.stars) {
      const on = a.st == 'down' || a.st == 'up';
      a.stars.visible = on;
      if (on) {
        a.stars.rotation.y += dt * 5;
        a.stars.position.set(0, lerp(2.05, 0.3, fall), lerp(0, 1.55 * (a.upSign || -1), fall));
      }
    }
    if (a.npc) {
      a.npc.x = a.x;
      a.npc.z = a.z;
      a.npc.tag.position.set(a.x, a.b + 2.05 - 1.9 * fall, a.z);
    }
    if (
      a.boss &&
      a.st == 'ok' &&
      state.CABIN &&
      P.x > state.CABIN.x0 &&
      P.x < state.CABIN.x1 &&
      P.z > state.CABIN.z0 &&
      P.z < state.CABIN.z1 &&
      Math.abs(P.y - a.b) < 0.5
    ) {
      const dx = P.x - a.x,
        dz = P.z - a.z,
        d = Math.hypot(dx, dz);
      a.yaw = Math.atan2(dx, dz);
      if (d > 1.15) {
        const sp = 0.9 * dt,
          nx = a.x + (dx / d) * sp,
          nz = a.z + (dz / d) * sp;
        let mv = 0;
        if (!hitsS(nx, a.z, a.b)) {
          a.x = nx;
          mv = 1;
        }
        if (!hitsS(a.x, nz, a.b)) {
          a.z = nz;
          mv = 1;
        }
        a.ph = (a.ph || 0) + dt * 6 * mv;
        const s3 = Math.sin(a.ph) * 0.5 * mv;
        a.legs[0].rotation.x = s3;
        a.legs[1].rotation.x = -s3;
      } else {
        a.legs[0].rotation.x *= 0.8;
        a.legs[1].rotation.x *= 0.8;
      }
    }
    a.root.position.set(a.x, a.b, a.z);
    a.root.rotation.y = a.yaw;
  }
  if (
    state.CABIN &&
    !state.CABIN.greeted &&
    P.x > state.CABIN.x0 &&
    P.x < state.CABIN.x1 &&
    P.z > state.CABIN.z0 &&
    P.z < state.CABIN.z1 &&
    Math.abs(P.y - state.CABIN.b) < 0.5 &&
    BOSSA
  ) {
    state.CABIN.greeted = 1;
    pop(BOSSA, say2(BOSSA, 'boss', 'b6'));
  }
}

export { ZM, actorFrom, convert, makeBody, makeStars, updActors };
