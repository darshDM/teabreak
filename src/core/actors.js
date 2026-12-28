// Animated people (actors): body rig, hit/down/up states, converting static people into actors.
import * as THREE from 'three';
import { B } from './batch.js';
import { cols } from './builders.js';
import { hitsS } from './collision.js';
import { doHit } from './combat.js';
import { scene } from './engine.js';
import { R, lerp } from './math.js';
import { P } from '../player/player.js';
import { gb } from './mesh.js';
import { ACTORS, IM, NPCS, state } from './state.js';
import { clump } from './clump.js';
import { foreArm, headParts, shin, thigh, torsoParts, upperArm } from '../world/figure.js';

function makeBody(c, o = {}) {
  const root = new THREE.Group(),
    body = new THREE.Group();
  root.add(body);
  scene.add(root);
  const W = o.wide || 1;
  const legs = [],
    arms = [],
    knees = [],
    elbows = [];
  const joint = (par, x, y, z) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    par.add(g);
    return g;
  };
  const at = (parts, dy) => parts.map((p) => [p[0], p[1], p[2] + dy, ...p.slice(3)]);
  for (const sx of [-1, 1]) {
    const l = joint(body, sx * 0.1 * W, 0.84, 0),
      k = joint(l, 0, -0.42, 0);
    clump(l, at(thigh(c), -0.2));
    clump(k, at(shin(c), -0.205));
    legs.push(l);
    knees.push(k);
    const a = joint(body, sx * (0.22 * W + 0.05), 1.38, 0),
      e = joint(a, 0, -0.3, 0);
    clump(a, at(upperArm(c), -0.14));
    clump(e, at(foreArm(c), -0.13));
    a.elbow = e;
    arms.push(a);
    elbows.push(e);
  }
  clump(body, at(torsoParts(c, o), 1.13));
  const head = joint(body, 0, 1.45, 0);
  clump(head, at(headParts(c, o), 0.15));
  if (o.extra) o.extra(body, head);
  return { root, body, head, legs, arms, knees, elbows };
}
/**
 * Walk or run pose for phase ph (radians, one full stride = 2π) and strength k (0 stand .. 1 walk .. 1.6 run):
 * hips swing, knees fold on the way forward, arms counter-swing with bent elbows, the body bobs and leans.
 */
function gait(a, ph, k) {
  for (let i = 0; i < 2; i++) {
    const p = ph + i * Math.PI,
      s = Math.sin(p);
    a.legs[i].rotation.x = -s * 0.5 * k;
    a.knees[i].rotation.x = (0.08 + 0.75 * Math.max(0, Math.cos(p)) + 0.12 * Math.max(0, -s)) * k;
    a.arms[i].rotation.x = s * 0.42 * k;
    a.arms[i].rotation.z = (i ? 1 : -1) * 0.05;
    a.elbows[i].rotation.x =
      -0.22 - (0.2 + Math.max(0, k - 0.9) * 1.3) * Math.min(1, k) - Math.max(0, -s) * 0.25 * k;
  }
  a.body.position.y = Math.abs(Math.cos(ph)) * 0.035 * k - 0.015 * k;
  a.body.rotation.z = Math.sin(ph) * 0.025 * k;
  a.body.rotation.y = Math.sin(ph) * 0.07 * k;
  a.lean = Math.max(0, k - 0.9) * 0.22;
}
/** Settle back into a relaxed stand (call every frame while not walking). */
function rest(a, dt) {
  const q = Math.exp(-dt * 8);
  for (let i = 0; i < 2; i++) {
    a.legs[i].rotation.x *= q;
    a.knees[i].rotation.x *= q;
    a.elbows[i].rotation.x += (-0.18 - a.elbows[i].rotation.x) * (1 - q);
  }
  a.body.position.y *= q;
  a.body.rotation.y *= q;
  a.body.rotation.z *= q;
  a.lean = (a.lean || 0) * q;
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
  for (let i = rec.i0; i < rec.i1; i++) {
    im.setMatrixAt(i, ZM);
    B.l[i].gone = true;
  }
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
    } else {
      a.body.rotation.x = a.tilt + (a.lean || 0);
      a.breath = (a.breath ?? Math.random() * 6) + dt;
      if (!a.kind) {
        rest(a, dt); // standing around: breathe, look about
        a.head.rotation.z = Math.sin(a.breath * 0.6) * 0.04;
        a.body.position.y += Math.sin(a.breath * 1.7) * 0.0008;
      }
    }
    if (a.st !== 'ok') {
      const k = a.st == 'hit' ? a.flail : fall;
      for (let i = 0; i < 2; i++) {
        a.knees[i].rotation.x += (k * (0.5 + i * 0.35) - a.knees[i].rotation.x) * Math.min(1, dt * 12);
        a.elbows[i].rotation.x +=
          (-0.2 - k * (0.8 + i * 0.4) - a.elbows[i].rotation.x) * Math.min(1, dt * 12);
      }
    }
    for (const [i, ar] of a.arms.entries()) {
      if (a.kind == 'walk' && a.st == 'ok') continue;
      ar.rotation.x = a.flail
        ? -2.2 * a.flail * (0.7 + 0.3 * Math.sin(a.t * 25 + i * 2))
        : a.st == 'down' || a.st == 'up'
          ? -2.6 * fall
          : ar.rotation.x * Math.exp(-dt * 6);
      ar.rotation.z = (i ? -1 : 1) * (a.st == 'down' ? 1.1 * fall : 0);
    }
    // people nearby look at you
    if (a.st == 'ok') {
      const dx = P.x - a.x,
        dz = P.z - a.z;
      let t = 0;
      if (dx * dx + dz * dz < 16 && Math.abs(P.y - a.b) < 1.5) {
        t = Math.atan2(dx, dz) - a.yaw;
        t = Math.atan2(Math.sin(t), Math.cos(t));
        t = Math.abs(t) > 1.9 ? 0 : Math.max(-1.1, Math.min(1.1, t));
      }
      a.look2 = (a.look2 || 0) + (t - (a.look2 || 0)) * Math.min(1, dt * 5);
    } else a.look2 = 0;
    a.head.rotation.y = a.hy + a.look2;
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
    a.root.position.set(a.x, a.b, a.z);
    a.root.rotation.y = a.yaw;
  }
}

export { ZM, actorFrom, convert, gait, makeBody, makeStars, rest, updActors };
