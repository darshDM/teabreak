// Throwing chai/cigarette: glass shatters, chai splashes and stains, cigarette smoulders.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { convert } from '../core/actors.js';
import { thud } from '../core/audio.js';
import { floorUnder } from '../core/collision.js';
import { scene } from '../core/engine.js';
import { R, pick } from '../core/math.js';
import { UB } from '../core/mesh.js';
import { emit } from '../core/particles.js';
import { PW, YOU, impactSound, pmat, statics } from '../core/physics.js';
import { hurtPerson } from '../core/damage.js';
import { react } from '../core/reactions.js';
import { relieve } from '../core/score.js';
import { ACTORS, PEOPLE, state } from '../core/state.js';
import { V, chaiG, cigG, shardM } from './hands.js';
import { HELD } from './held.js';
import { P } from './player.js';
import { DLG } from '../ui/dialogue.js';
import { SurfaceMaterial } from '../core/surface.js';

// ---------- throwing: glass shatters + chai splash, cigarette keeps smouldering ----------
const THROWN = [],
  PUDDLES = [];
let THROWA = null;
function throwItem(type) {
  if (!HELD[type] || !PW || P.sit || DLG) return;
  THROWA = {
    type,
    t: 0,
    done: false,
  };
}
function cigMesh(len) {
  const g = new THREE.Group(),
    r = 0.0058,
    pl = len - 0.03;
  scene.add(g);
  const pa = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, pl, 10),
    new SurfaceMaterial({
      color: 0xf7f7f2,
    }),
  );
  pa.position.y = 0.015 + pl / 2 - len / 2;
  g.add(pa);
  const fi = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 1.04, r * 1.04, 0.03, 10),
    new SurfaceMaterial({
      color: 0xd98b3a,
    }),
  );
  fi.position.y = 0.015 - len / 2;
  g.add(fi);
  const em = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.98, r * 0.98, 0.006, 10),
    new THREE.MeshBasicMaterial({
      color: 0xff6a1a,
    }),
  );
  em.position.y = len / 2 - 0.003;
  g.add(em);
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return {
    g,
    em,
  };
}
function releaseThrow(type) {
  const src = type == 'chai' ? chaiG : cigG,
    it = HELD[type];
  if (!it) return;
  src.updateMatrixWorld(true);
  const wp = new THREE.Vector3(),
    wq = new THREE.Quaternion(),
    ws = new THREE.Vector3();
  src.matrixWorld.decompose(wp, wq, ws);
  const cp = Math.cos(P.pitch),
    f = [-Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp],
    sp = type == 'chai' ? 8 : 10;
  let body,
    m,
    em = null;
  if (type == 'chai') {
    m = src.clone(true);
    m.position.copy(wp);
    m.quaternion.copy(wq);
    m.scale.set(1, 1, 1);
    scene.add(m);
    m.traverse((o) => {
      if (o.isMesh) o.castShadow = true;
    });
    body = new CANNON.Body({
      mass: 0.12 + 0.1 * Math.max(0, it.level),
      material: pmat('glass'),
    });
    body.addShape(new CANNON.Box(new CANNON.Vec3(0.034, 0.045, 0.034)));
    body.quaternion.set(wq.x, wq.y, wq.z, wq.w);
    body.angularVelocity.set(f[2] * 4, (R() - 0.5) * 2, -f[0] * 4);
  } else {
    const len = Math.max(0.045, 0.08 * Math.max(0, it.level) + 0.03);
    const cm = cigMesh(len);
    m = cm.g;
    em = cm.em;
    const ax = new THREE.Vector3(0, 1, 0).applyQuaternion(wq),
      mid = wp.clone().addScaledVector(ax, len / 2);
    wp.copy(mid);
    body = new CANNON.Body({
      mass: 0.01,
      material: pmat('cig'),
    });
    body.addShape(new CANNON.Box(new CANNON.Vec3(0.0058, len / 2, 0.0058)));
    body.quaternion.set(wq.x, wq.y, wq.z, wq.w);
    body.angularVelocity.set(-f[2] * 14 + (R() - 0.5) * 3, (R() - 0.5) * 4, f[0] * 14);
    body.angularDamping = 0.3;
  }
  body.position.set(wp.x, wp.y, wp.z);
  body.velocity.set(f[0] * sp, f[1] * sp + 2, f[2] * sp);
  body.linearDamping = 0.01;
  body.collisionFilterMask = ~YOU; // leaves your hand without bumping into you
  body.thrown = type; // entities hit by it take 'throw' damage (core/damage.js impactEntity)
  PW.addBody(body);
  statics(wp.x, P.y, wp.z);
  const th = {
    type,
    body,
    mesh: m,
    t: 0,
    level: it.level,
    broken: false,
    ember: em,
  };
  body.addEventListener('collide', (e) => {
    const v = Math.abs(e.contact.getImpactVelocityAlongNormal());
    impactSound(e);
    if (type == 'chai' && !th.broken && v > 3) th.breakAt = v;
    if (type == 'cig' && v > 1.5) th.spark = v;
  });
  THROWN.push(th);
  HELD[type] = null;
  src.visible = false;
  thud('miss');
  if (THROWN.length > 30) {
    const o = THROWN.shift();
    if (o.body) PW.removeBody(o.body);
    scene.remove(o.mesh);
  }
}
const CHAI_HIT = [
    'Aaah! Garam chai!!',
    'Meri shirt!!',
    'Bhai, yeh kya tha?!',
    'Laundry ka paisa tu dega?',
    'Chai peene ke liye hoti hai!',
  ],
  CIG_HIT = ['Oye! Jal gaya!', 'Sutta phenk ke maarega?!', 'Aag lagayega kya?', 'Ashtray hoon main?'];
function thrownHits(th) {
  const b = th.body,
    q = b.position;
  if (th.hitDone || b.velocity.lengthSquared() < 6) return;
  const near = (x, bb, z, top) => Math.hypot(q.x - x, q.z - z) < 0.33 && q.y > bb + 0.25 && q.y < bb + top;
  let who = null;
  for (const a of ACTORS)
    if ((a.st == 'ok' || a.st == 'hit') && near(a.x, a.b, a.z, 1.85)) {
      who = a;
      break;
    }
  if (!who)
    for (const r of PEOPLE)
      if (!r.actor && near(r.x, r.b, r.z, r.seat ? 1.6 : 1.85)) {
        who = r;
        break;
      }
  if (!who) return;
  th.hitDone = true;
  const line = pick(th.type == 'chai' ? CHAI_HIT : CIG_HIT);
  let a = who.root ? who : null;
  if (!a && !who.seat && !who.noHit) a = convert(who);
  if (a) {
    a.st = 'hit';
    a.t = 0;
    a.tv -= 3;
    a.hv += (R() - 0.5) * 10;
    a.flail = 1;
    a.yaw = Math.atan2(P.x - a.x, P.z - a.z);
    react(a, th.type);
    if (a.entity) hurtPerson(a.entity, { kind: 'throw', power: 1, by: 'throw', item: th.type }, false);
    else relieve(1.5, 0);
  } else {
    const ps = {
      x: who.x,
      b: who.b,
      z: who.z,
      st: 'ok',
      colors: who.c,
      noHit: who.noHit,
    };
    react(ps, th.type);
  }
  if (th.type == 'chai') th.breakAt = 4;
  else {
    b.velocity.scale(-0.25, b.velocity);
    th.spark = 3;
  }
}
function tinkle(v) {
  if (!state.AC2) return;
  try {
    const t0 = state.AC2.currentTime;
    for (let k = 0; k < 6; k++) {
      const o = state.AC2.createOscillator(),
        g = state.AC2.createGain(),
        tt = t0 + k * 0.025 + Math.random() * 0.03;
      o.type = 'sine';
      o.frequency.value = 2400 + Math.random() * 3200;
      g.gain.setValueAtTime(0.0001, tt);
      g.gain.exponentialRampToValueAtTime(Math.min(0.12, 0.02 * v), tt + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.25 + Math.random() * 0.2);
      o.connect(g);
      g.connect(state.AC2.destination);
      o.start(tt);
      o.stop(tt + 0.5);
    }
    const n = state.AC2.sampleRate * 0.2,
      bf = state.AC2.createBuffer(1, n, state.AC2.sampleRate),
      d = bf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 5);
    const s2 = state.AC2.createBufferSource(),
      fl = state.AC2.createBiquadFilter(),
      g = state.AC2.createGain();
    s2.buffer = bf;
    fl.type = 'highpass';
    fl.frequency.value = 2500;
    g.gain.value = 0.25;
    s2.connect(fl);
    fl.connect(g);
    g.connect(state.AC2.destination);
    s2.start();
  } catch (_) {}
}
function shatter(th) {
  const b = th.body,
    q = b.position,
    v = b.velocity;
  th.broken = true;
  tinkle(th.breakAt || 4);
  PW.removeBody(b);
  scene.remove(th.mesh);
  for (let i = 0; i < 9; i++) {
    const sh = new THREE.Mesh(UB, shardM);
    const sx = 0.012 + Math.random() * 0.025,
      sy = 0.003 + Math.random() * 0.004,
      sz = 0.01 + Math.random() * 0.02;
    sh.scale.set(sx * 2, sy * 2, sz * 2);
    scene.add(sh);
    const bb = new CANNON.Body({
      mass: 0.01,
      material: pmat('shard'),
    });
    bb.addShape(new CANNON.Box(new CANNON.Vec3(sx, sy, sz)));
    bb.position.set(q.x + (Math.random() - 0.5) * 0.05, q.y + 0.02, q.z + (Math.random() - 0.5) * 0.05);
    bb.velocity.set(
      v.x * 0.3 + (Math.random() - 0.5) * 2.5,
      1 + Math.random() * 1.8,
      v.z * 0.3 + (Math.random() - 0.5) * 2.5,
    );
    bb.angularVelocity.set(
      (Math.random() - 0.5) * 20,
      (Math.random() - 0.5) * 20,
      (Math.random() - 0.5) * 20,
    );
    bb.sleepSpeedLimit = 0.1;
    PW.addBody(bb);
    THROWN.push({
      type: 'shard',
      body: bb,
      mesh: sh,
      t: 0,
    });
  }
  const fl = floorUnder(q.x, q.y, q.z);
  if (th.level > 0.03) {
    const n = Math.round(12 + th.level * 22);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        r = 0.3 + Math.random() * 1.1;
      emit(
        q.x,
        q.y + 0.02,
        q.z,
        Math.cos(a) * r + v.x * 0.12,
        0.5 + Math.random() * 1.3,
        Math.sin(a) * r + v.z * 0.12,
        0.012 + Math.random() * 0.012,
        0,
        2,
        0.95,
        1,
        [0.47, 0.29, 0.13],
        1,
        fl + 0.01,
      );
    }
    const g = new THREE.Group();
    g.position.set(q.x, fl + 0.032, q.z);
    scene.add(g);
    const pm = new THREE.MeshBasicMaterial({
      color: 0x6b3f1c,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    const sz = 0.1 + 0.2 * th.level;
    for (let k = 0; k < 4; k++) {
      const c = new THREE.Mesh(new THREE.CircleGeometry(sz * (0.5 + Math.random() * 0.6), 16), pm);
      c.rotation.x = -Math.PI / 2;
      c.position.set((Math.random() - 0.5) * sz * 1.3, k * 0.0005, (Math.random() - 0.5) * sz * 1.3);
      c.scale.set(1, 0.7 + Math.random() * 0.6, 1);
      g.add(c);
    }
    g.scale.setScalar(0.05);
    PUDDLES.push({
      g,
      t: 0,
    });
    if (PUDDLES.length > 12) scene.remove(PUDDLES.shift().g);
  }
}
const SPECKS = [],
  SPG = new THREE.CircleGeometry(1, 10),
  SPM = new THREE.MeshBasicMaterial({
    color: 0x6b3f1c,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  });
function speck(x, y, z) {
  const m = new THREE.Mesh(SPG, SPM);
  m.rotation.x = -Math.PI / 2;
  const r = 0.008 + Math.random() * 0.012;
  m.scale.set(r, r * (0.7 + Math.random() * 0.5), 1);
  m.position.set(x, y + 0.024, z);
  scene.add(m);
  SPECKS.push(m);
  if (SPECKS.length > 80) scene.remove(SPECKS.shift());
}

function updThrown(dt) {
  if (THROWA) {
    THROWA.t += dt;
    if (!THROWA.done && THROWA.t > 0.16) {
      THROWA.done = true;
      releaseThrow(THROWA.type);
    }
    if (THROWA.t > 0.4) THROWA = null;
  }
  for (const pd of PUDDLES)
    if (pd.t < 1) {
      pd.t += dt;
      pd.g.scale.setScalar(0.05 + 0.95 * Math.min(1, pd.t / 0.7));
    }
  for (const th of THROWN.slice()) {
    th.t += dt;
    if ((th.type == 'chai' || th.type == 'cig') && !th.broken && th.body) thrownHits(th);
    if (th.breakAt && !th.broken) {
      shatter(th);
      THROWN.splice(THROWN.indexOf(th), 1);
      continue;
    }
    if (th.broken || !th.body) continue;
    th.mesh.position.copy(th.body.position);
    th.mesh.quaternion.copy(th.body.quaternion);
    if (th.type == 'cig' && th.ember) {
      const life = Math.max(0, 1 - th.t / 8);
      th.ember.material.color.setRGB(1, 0.25 + 0.4 * life * (0.7 + 0.3 * Math.sin(th.t * 9)), 0.05);
      if (life > 0 && Math.random() < 0.5 * life) {
        th.ember.getWorldPosition(V);
        emit(
          V.x,
          V.y + 0.005,
          V.z,
          (R() - 0.5) * 0.02,
          0.1 + R() * 0.04,
          (R() - 0.5) * 0.02,
          0.012,
          0.05,
          1.8,
          0.35 * life,
          0.85,
        );
      }
      if (th.spark) {
        th.ember.getWorldPosition(V);
        for (let i = 0; i < Math.min(14, th.spark * 4); i++)
          emit(
            V.x,
            V.y,
            V.z,
            (Math.random() - 0.5) * 2,
            0.5 + Math.random() * 1.5,
            (Math.random() - 0.5) * 2,
            0.012,
            0,
            0.35 + Math.random() * 0.3,
            1,
            1,
            [1, 0.55, 0.15],
            1,
          );
        th.spark = 0;
      }
    }
    if ((th.type == 'shard' && th.t > 25) || (th.type == 'page' && th.t > 40)) {
      PW.removeBody(th.body);
      scene.remove(th.mesh);
      THROWN.splice(THROWN.indexOf(th), 1);
    }
  }
}

// ---------- everyday details: tapri mosquitoes, wet-floor housekeeping, the printer that always jams ----------

export { THROWA, THROWN, speck, throwItem, updThrown };
