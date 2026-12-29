// What is in your right hand: fists or the pistol, plus the chai / cigarette as things to throw.
// The pistol is hitscan (core/raycast.js). Slapstick rules still hold: no blood, people fly, see stars
// and get back up, and nobody on the never-hittable list (vendors, tapri gang) can be hit.
import * as THREE from 'three';
import { clump } from '../core/clump.js';
import { hittable } from '../core/actors.js';
import { attack, strikePerson } from '../core/combat.js';
import { hurt } from '../core/damage.js';
import { ENV } from '../core/env.js';
import { cam, scene } from '../core/engine.js';
import { settings } from '../core/gfx.js';
import { gb } from '../core/mesh.js';
import { emit } from '../core/particles.js';
import { hitThing } from '../core/wreck.js';
import { castBullet, rayPerson } from '../core/raycast.js';
import { floorUnder } from '../core/collision.js';
import { relieve } from '../core/score.js';
import { sfx } from '../core/sfx.js';
import { ACTORS, state } from '../core/state.js';
import { SURF } from '../core/surface.js';
import { coarse } from '../core/view.js';
import { DLG } from '../ui/dialogue.js';
import { toast } from '../ui/hud.js';
import { flashAt } from '../world/sky.js';
import { scare } from '../world/street-life.js';
import { HR_ } from './hands.js';
import { HELD } from './held.js';
import { P } from './player.js';
import { throwItem } from './throwing.js';

export const MAG = 12;
/** Pistol state. ads / draw are 0..1 blends; rec is the recoil spring. */
export const GUN = {
  ammo: MAG,
  cool: 0,
  reload: 0,
  trigger: false,
  aim: false,
  ads: 0,
  draw: 0,
  rec: 0,
  bloom: 0,
  shots: 0,
};
const RELOAD = 1.25;
state.WEP = 'fists';

/** Everything the weapon menu can offer right now. */
export function weaponList() {
  const l = [
    { id: 'fists', label: 'Fists', sub: 'Punch · slap', icon: 'fist' },
    HELD.cig
      ? { id: 'pistol', label: 'Pistol', sub: 'Finish the cigarette first', icon: 'pistol', disabled: true }
      : { id: 'pistol', label: 'Pistol', sub: `${GUN.ammo} / ${MAG}`, icon: 'pistol' },
  ];
  if (HELD.chai) l.push({ id: 'chai', label: 'Throw chai', sub: 'Garam!', icon: 'chai' });
  if (HELD.cig) l.push({ id: 'cig', label: 'Throw cigarette', sub: 'Sparks', icon: 'cig' });
  return l;
}
export function setWeapon(id) {
  const w = weaponList().find((x) => x.id === id);
  if (!w) return;
  if (w.disabled) return toast('Pehle cigarette khatam karo, phir pistol.');
  if (state.WEP === id) return;
  state.WEP = id;
  GUN.reload = 0;
  GUN.aim = GUN.trigger = false;
  if (id === 'pistol') {
    sfx.tone(null, { f0: 900, f1: 500, sec: 0.05, type: 'square', gain: 0.03 });
    sfx.burst(null, { sec: 0.09, freq: 2600, type: 'bandpass', gain: 0.25, delay: 0.12 });
  }
}
export function cycleWeapon(dir) {
  const l = weaponList().filter((w) => !w.disabled);
  const i = l.findIndex((w) => w.id === state.WEP);
  setWeapon(l[(i + dir + l.length) % l.length].id);
}
/** Main button: punch, fire (hold to keep firing) or throw. */
export function primary(down) {
  if (state.WEP === 'pistol') {
    GUN.trigger = down;
    if (down) fire();
  } else if (down) {
    if (state.WEP === 'fists') attack('punch');
    else {
      throwItem(state.WEP);
      state.WEP = 'fists';
    }
  }
}
/** Second button: slap, or aim down the sights. */
export function secondary(down, toggle) {
  if (state.WEP === 'pistol') GUN.aim = toggle ? (down ? !GUN.aim : GUN.aim) : down;
  else if (down) attack('slap');
}
export function reload() {
  if (state.WEP !== 'pistol' || GUN.reload > 0 || GUN.ammo === MAG) return;
  GUN.reload = RELOAD;
  GUN.aim = false;
  sfx.burst(null, { sec: 0.06, freq: 1800, type: 'bandpass', gain: 0.35, delay: 0.12 });
  sfx.burst(null, { sec: 0.08, freq: 900, type: 'bandpass', gain: 0.5, delay: 0.7 });
  sfx.burst(null, { sec: 0.09, freq: 2600, type: 'bandpass', gain: 0.4, delay: 1.0 });
}

// ---------- the model (built on first use) ----------
let G = null;
function gun() {
  if (G) return G;
  const root = new THREE.Group(),
    slide = new THREE.Group(),
    mag = new THREE.Group();
  const M = 0x34383e,
    D = 0x1b1d20,
    ME = SURF.METAL,
    RU = SURF.RUBBER;
  root.add(slide, mag);
  // frame of reference: grip centre at the origin, barrel along -z, up +y
  clump(root, [
    ['soft', 0, 0, 0.006, 0.029, 0.108, 0.05, D, RU, [-0.2, 0, 0]],
    ['box', 0, 0.056, -0.038, 0.025, 0.02, 0.155, M, ME],
    ['box', 0, 0.041, -0.082, 0.02, 0.014, 0.06, D, ME], // rail
    ['box', 0, 0.018, -0.052, 0.009, 0.005, 0.05, D, ME], // trigger guard
    ['box', 0, 0.03, -0.077, 0.009, 0.028, 0.005, D, ME],
    ['box', 0, 0.034, -0.043, 0.006, 0.024, 0.006, 0xa7adb5, ME, [0.25, 0, 0]], // trigger
    ['box', 0.0135, 0.058, 0.012, 0.004, 0.008, 0.03, 0x8d939b, ME],
  ]);
  clump(slide, [
    ['soft', 0, 0.083, -0.045, 0.027, 0.034, 0.188, M, ME],
    ['cyl', 0, 0.084, -0.1395, 0.013, 0.005, 0.013, 0x050505, RU, [Math.PI / 2, 0, 0]],
    ['box', 0, 0.103, -0.13, 0.004, 0.007, 0.006, 0xf2f2f2, SURF.GLOW],
    ['box', -0.0075, 0.103, 0.04, 0.006, 0.008, 0.007, D, ME],
    ['box', 0.0075, 0.103, 0.04, 0.006, 0.008, 0.007, D, ME],
    ['box', 0.012, 0.088, -0.03, 0.005, 0.014, 0.034, 0x9aa1aa, ME], // ejection port
    ...[0, 1, 2, 3, 4].map((i) => ['box', 0, 0.083, 0.018 + i * 0.006, 0.0285, 0.026, 0.0022, D, ME]),
  ]);
  clump(mag, [['soft', 0, -0.05, 0.017, 0.022, 0.02, 0.046, D, ME, [-0.2, 0, 0]]]);
  root.rotation.z = Math.PI / 2; // cancels the hand's roll, so the pose below keeps the gun upright
  root.position.set(0.004, -0.031, -0.072);
  HR_.g.add(root);
  // muzzle flash: two crossed sprites
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.translate(32, 32);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283,
      r = 16 + ((i * 7) % 5) * 3.5,
      gr = g.createLinearGradient(0, 0, Math.cos(a) * r, Math.sin(a) * r);
    gr.addColorStop(0, 'rgba(255,250,220,1)');
    gr.addColorStop(0.5, 'rgba(255,180,70,.8)');
    gr.addColorStop(1, 'rgba(255,110,20,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(Math.cos(a + 1.5) * 5, Math.sin(a + 1.5) * 5);
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    g.lineTo(Math.cos(a - 1.5) * 5, Math.sin(a - 1.5) * 5);
    g.fill();
  }
  const fm = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(c),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const flash = new THREE.Group();
  flash.position.set(0, 0.084, -0.17);
  const f1 = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), fm),
    f2 = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), fm);
  f2.rotation.y = Math.PI / 2;
  f2.position.z = -0.06;
  flash.add(f1, f2);
  flash.visible = false;
  root.add(flash);
  root.traverse((o) => (o.castShadow = false));
  return (G = { root, slide, mag, flash });
}

// ---------- marks and shells (pooled) ----------
const N = 48;
function markMesh(draw) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  draw(c.getContext('2d'));
  const m = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      side: THREE.DoubleSide,
    }),
    N,
  );
  m.count = 0;
  m.frustumCulled = false;
  m.renderOrder = 2;
  scene.add(m);
  return { m, i: 0 };
}
let holes = null,
  stars = null;
const _o = new THREE.Object3D(),
  _v = new THREE.Vector3();
function mark(pool, p, n, size) {
  _o.position.set(p.x + n[0] * 0.006, p.y + n[1] * 0.006, p.z + n[2] * 0.006);
  _o.lookAt(_v.set(p.x + n[0], p.y + n[1], p.z + n[2]));
  _o.rotateZ(Math.random() * 6.28);
  _o.scale.setScalar(size);
  _o.updateMatrix();
  pool.m.setMatrixAt(pool.i, _o.matrix);
  pool.i = (pool.i + 1) % N;
  pool.m.count = Math.min(N, pool.m.count + 1);
  pool.m.instanceMatrix.needsUpdate = true;
}
function pools() {
  if (holes) return;
  holes = markMesh((g) => {
    const r = g.createRadialGradient(32, 32, 3, 32, 32, 30);
    r.addColorStop(0, 'rgba(8,8,8,.95)');
    r.addColorStop(0.28, 'rgba(18,16,14,.9)');
    r.addColorStop(0.4, 'rgba(120,112,100,.45)');
    r.addColorStop(1, 'rgba(60,55,50,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
  stars = markMesh((g) => {
    g.strokeStyle = 'rgba(245,252,255,.9)';
    g.fillStyle = 'rgba(10,14,18,.7)';
    for (let i = 0; i < 13; i++) {
      const a = i * 0.483,
        r = 14 + ((i * 11) % 7) * 2.6;
      g.lineWidth = 1 + (i % 2) * 0.7;
      g.beginPath();
      g.moveTo(32, 32);
      g.lineTo(32 + Math.cos(a) * r * 0.5 + (i % 3) - 1, 32 + Math.sin(a) * r * 0.5);
      g.lineTo(32 + Math.cos(a + 0.1) * r, 32 + Math.sin(a + 0.1) * r);
      g.stroke();
    }
    g.beginPath();
    g.arc(32, 32, 3.4, 0, 7);
    g.fill();
  });
}
const shells = [];
function eject() {
  const g = gun();
  let s = shells.length < 10 ? null : shells.shift();
  if (!s) {
    s = { m: new THREE.Group() };
    clump(s.m, [['cyl', 0, 0, 0, 0.011, 0.022, 0.011, 0xd9a441, SURF.METAL]]);
    scene.add(s.m);
  }
  g.slide.updateWorldMatrix(true, false);
  s.m.position.set(0.016, 0.09, -0.03).applyMatrix4(g.slide.matrixWorld);
  const c = Math.cos(P.yaw),
    n = Math.sin(P.yaw),
    r = 1.3 + Math.random() * 0.7;
  s.v = [c * r + P.vx, 1.6 + Math.random() * 0.8, -n * r + P.vz];
  s.w = [Math.random() * 30, Math.random() * 30];
  s.t = 0;
  s.m.visible = true;
  shells.push(s);
}
const tracers = [];

// ---------- firing ----------
const vec = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const rgb = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
export function fire() {
  if (state.WEP !== 'pistol' || GUN.cool > 0 || GUN.reload > 0 || GUN.draw < 0.7 || P.sit || DLG) return;
  if (GUN.ammo <= 0) {
    sfx.tone(null, { f0: 1700, f1: 900, sec: 0.03, type: 'square', gain: 0.04 });
    GUN.cool = 0.25;
    reload();
    return;
  }
  GUN.ammo--;
  GUN.shots++;
  GUN.cool = 0.15;
  pools();
  const g = gun();
  cam.updateMatrixWorld();
  const o = cam.getWorldPosition(_v).toArray(),
    f = cam.getWorldDirection(new THREE.Vector3());
  const spread = (0.004 + GUN.bloom * 0.02 + Math.min(1, P.speed / 8) * 0.012) * (1 - GUN.ads * 0.85);
  const a = Math.random() * 6.28,
    q = Math.sqrt(Math.random()) * spread;
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion),
    up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  let d = f
    .clone()
    .addScaledVector(right, Math.cos(a) * q)
    .addScaledVector(up, Math.sin(a) * q)
    .normalize();
  if (coarse) d = assist(o, d);
  const hit = castBullet(o, d.toArray(), 140, vec);
  // recoil, light, noise
  GUN.rec = 1;
  GUN.bloom = Math.min(1, GUN.bloom + 0.3);
  P.kick = (P.kick || 0) + 0.02 - GUN.ads * 0.007;
  P.yaw += (Math.random() - 0.5) * 0.006;
  P.shake = Math.max(P.shake || 0, 0.012);
  g.flash.visible = true;
  g.flash.rotation.z = Math.random() * 6.28;
  g.flash.scale.setScalar(0.75 + Math.random() * 0.5);
  GUN.flash = 0.05;
  const m = g.flash.getWorldPosition(new THREE.Vector3());
  flashAt(m.x, m.y + 0.1, m.z);
  bang();
  eject();
  for (let i = 0; i < 5; i++)
    emit(
      m.x,
      m.y,
      m.z,
      d.x * (0.6 + i * 0.3) + rnd(0.3),
      0.15 + rnd(0.2),
      d.z * (0.6 + i * 0.3) + rnd(0.3),
      0.03,
      0.22,
      0.7,
      0.16,
      0.85,
    );
  tracer(m, hit.point);
  ENV.uPanic.value = 1;
  ENV.uPanicPos.value.set(P.x, P.y, P.z);
  scare(P.x, P.z);
  impact(hit, d.toArray());
  if (GUN.ammo === 0) setTimeout(reload, 350);
}
const rnd = (a) => (Math.random() - 0.5) * a;
/** Thumbs are not mice: bend the shot a little towards someone almost in the crosshair. */
function assist(o, d) {
  if (rayPerson(o, d.toArray(), 60)) return d;
  let best = null,
    bc = Math.cos(0.055);
  // the few people near the crosshair at all
  const some = ACTORS.filter((a) => {
    if (!hittable(a)) return false;
    const v = new THREE.Vector3(a.x - o[0], a.b + 1 - o[1], a.z - o[2]),
      l = v.length();
    return l < 45 && v.dot(d) > l * Math.cos(0.06 + 1.1 / l);
  });
  if (!some.length) return d;
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion),
    up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  for (let i = 0; i < 24; i++) {
    const r = i < 8 ? 0.02 : i < 16 ? 0.036 : 0.052,
      a = (i / 8) * 6.283,
      e = d
        .clone()
        .addScaledVector(right, Math.cos(a) * r)
        .addScaledVector(up, Math.sin(a) * r)
        .normalize();
    const p = rayPerson(o, e.toArray(), 45, some);
    if (p && !p.who.noHit && e.dot(d) > bc) {
      bc = e.dot(d);
      best = e;
    }
  }
  return best || d;
}
function tracer(from, to) {
  const v = vec([to.x - from.x, to.y - from.y, to.z - from.z]),
    len = v.length();
  if (len < 3) return;
  let t = tracers.find((x) => !x.on);
  if (!t) {
    const mesh = gb(scene, 0, 0, 0, 0.012, 0.012, 1, 0xffe2a0, true);
    mesh.material = new THREE.MeshBasicMaterial({
      color: 0xffdf9a,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    tracers.push((t = { mesh }));
  }
  Object.assign(t, { on: true, t: 0, from: from.clone(), dir: v.normalize(), len });
  t.mesh.quaternion.setFromUnitVectors(_v.set(0, 0, 1), t.dir);
  t.mesh.visible = true;
}
function puff(p, n, color, sparks) {
  const c = rgb(color ?? 0xb0a898).map((x) => 0.3 + x * 0.6);
  for (let i = 0; i < 7; i++)
    emit(
      p.x,
      p.y,
      p.z,
      n[0] * (0.5 + Math.random()) + rnd(0.7),
      n[1] * 0.7 + 0.25 + rnd(0.6),
      n[2] * (0.5 + Math.random()) + rnd(0.7),
      0.05,
      0.3,
      0.55 + Math.random() * 0.4,
      0.4,
      1,
      c,
    );
  const fl = floorUnder(p.x, p.y, p.z);
  for (let i = 0; i < 8; i++)
    emit(
      p.x,
      p.y,
      p.z,
      n[0] * 2 + rnd(2.4),
      n[1] * 2 + 1 + rnd(2),
      n[2] * 2 + rnd(2.4),
      0.016,
      0,
      0.5,
      1,
      1,
      sparks ? [1, 0.75, 0.3] : [0.65, 0.6, 0.55],
      1,
      fl,
    );
}
function impact(h, d) {
  for (const g of h.glass) {
    mark(stars, g.point, g.normal, 0.34 + Math.random() * 0.14);
    sfx.tone([g.point.x, g.point.y, g.point.z], { f0: 3600, f1: 2500, sec: 0.12, gain: 0.05 });
    relieve(0.4, 1500);
  }
  const p = h.point,
    n = h.normal,
    at = [p.x, p.y, p.z];
  switch (h.type) {
    case 'wall':
      mark(holes, p, n, 0.055 + Math.random() * 0.02);
      puff(p, n, h.color);
      sfx.burst(at, { sec: 0.09, freq: 1500, type: 'bandpass', gain: 0.35 });
      relieve(0.05, 200);
      break;
    case 'prop':
    case 'dyn':
      puff(p, n, h.color);
      hitThing(h.target, d, 'shot', at);
      sfx.burst(at, { sec: 0.12, freq: 900, gain: 0.4 });
      hitMark();
      break;
    case 'vehicle':
      puff(p, n, 0xd0d4d8, true);
      sfx.tone(at, { f0: 1900, f1: 700, sec: 0.16, type: 'triangle', gain: 0.12 });
      hitThing(h.target, d, 'shot', at);
      hitMark();
      break;
    case 'entity':
      if (h.target.def.noHit) {
        if (h.target.def.noHit !== true) toast(h.target.def.noHit);
        break;
      }
      puff(
        p,
        d.map((v) => -v),
        0xc8c8c8,
        true,
      );
      hurt(h.target, { kind: 'shot', power: 1, dir: d, point: p, by: 'player' });
      hitMark();
      break;
    case 'rag': {
      const b = h.body;
      b.wakeUp();
      b.velocity.x += (d[0] * 26) / b.mass;
      b.velocity.y += (d[1] * 26 + 8) / b.mass;
      b.velocity.z += (d[2] * 26) / b.mass;
      puff(
        p,
        d.map((v) => -v),
        0xffffff,
      );
      relieve(0.3, 0);
      hitMark();
      break;
    }
    case 'person': {
      const w = h.target;
      if (w.noHit) {
        toast('Tapri aur thele waalon pe goli nahi, bhai.');
        break;
      }
      puff(
        p,
        d.map((v) => -v),
        0xffffff,
      ); // chalk dust, never blood
      strikePerson(w, 'shot');
      hitMark(true);
      break;
    }
  }
}
function hitMark(person) {
  const x = document.getElementById('cross');
  x.classList.remove('hit', 'hitp');
  void x.offsetWidth; // restart the animation
  x.classList.add(person ? 'hitp' : 'hit');
}
function bang() {
  const inside = P.inside;
  sfx.burst(null, { sec: 0.05, freq: 5200, type: 'highpass', gain: 0.55, shape: 2 });
  sfx.burst(null, { sec: 0.22, freq: 1300, gain: 1.1, shape: 5 });
  sfx.tone(null, { f0: 170, f1: 42, sec: 0.16, gain: 0.6 });
  // the room, or the street, answers
  sfx.burst(null, {
    sec: inside ? 0.5 : 1.3,
    freq: inside ? 900 : 480,
    gain: inside ? 0.28 : 0.22,
    shape: 3,
    delay: 0.05,
  });
  if (!inside) sfx.burst(null, { sec: 0.7, freq: 380, gain: 0.12, shape: 3, delay: 0.34 });
}

// ---------- per frame ----------
const ease = (v) => v * v * (3 - 2 * v);
export function updWeapon(dt) {
  if (HELD.cig && state.WEP === 'pistol') setWeapon('fists');
  if ((state.WEP === 'chai' && !HELD.chai) || (state.WEP === 'cig' && !HELD.cig)) state.WEP = 'fists';
  const on = state.WEP === 'pistol' && !P.sit;
  GUN.cool = Math.max(0, GUN.cool - dt);
  GUN.bloom = Math.max(0, GUN.bloom - dt * 2.4);
  GUN.rec = Math.max(0, GUN.rec - dt * 6.5);
  GUN.draw += ((on ? 1 : 0) - GUN.draw) * Math.min(1, dt * 11);
  const aim = on && GUN.aim && GUN.reload <= 0 && !DLG;
  GUN.ads += ((aim ? 1 : 0) - GUN.ads) * Math.min(1, dt * 13);
  if (GUN.reload > 0) {
    GUN.reload -= dt;
    if (GUN.reload <= 0) GUN.ammo = MAG;
  }
  if (GUN.trigger && on && GUN.ammo > 0 && GUN.cool <= 0) {
    GUN.cool = 0;
    if ((GUN.auto = (GUN.auto || 0) + dt) > 0.1) {
      GUN.auto = 0;
      fire();
    }
  }
  if (on || G) {
    const g = gun();
    g.root.visible = GUN.draw > 0.12 && !P.sit;
    if (GUN.flash > 0) GUN.flash -= dt;
    else g.flash.visible = false;
    const rl = GUN.reload > 0 ? 1 - GUN.reload / RELOAD : -1;
    // slide: snaps back with every shot, held open while the magazine is out
    g.slide.position.z =
      GUN.ammo === 0 || (rl >= 0 && rl < 0.82) ? 0.03 : 0.034 * Math.max(0, GUN.rec * 2 - 1);
    g.mag.position.y =
      rl < 0
        ? 0
        : rl < 0.45
          ? -0.35 * ease(Math.min(1, rl / 0.3))
          : -0.35 * (1 - ease(Math.min(1, (rl - 0.45) / 0.2)));
    g.mag.visible = !(rl > 0.3 && rl < 0.45);
  }
  for (const s of shells) {
    if (!s.m.visible) continue;
    s.t += dt;
    if (s.t > 6) s.m.visible = false;
    const p = s.m.position;
    if (s.rest) continue;
    s.v[1] -= 9.8 * dt;
    p.x += s.v[0] * dt;
    p.y += s.v[1] * dt;
    p.z += s.v[2] * dt;
    s.m.rotation.x += s.w[0] * dt;
    s.m.rotation.z += s.w[1] * dt;
    const f = floorUnder(p.x, p.y + 0.3, p.z) + 0.006;
    if (p.y < f && s.v[1] < 0) {
      p.y = f;
      if (s.v[1] < -1.2)
        sfx.tone([p.x, p.y, p.z], { f0: 4200 + Math.random() * 900, f1: 3400, sec: 0.07, gain: 0.03 });
      s.v = [s.v[0] * 0.5, -s.v[1] * 0.35, s.v[2] * 0.5];
      s.w = s.w.map((w) => w * 0.5);
      if (s.v[1] < 0.25) s.v = [0, 0, 0];
    }
  }
  for (const t of tracers) {
    if (!t.on) continue;
    t.t += dt;
    const head = Math.min(t.len, t.t * 190 + 2),
      tail = Math.max(0, head - 5);
    if (tail >= t.len - 0.2 || t.t > 0.6) {
      t.on = t.mesh.visible = false;
      continue;
    }
    t.mesh.position.copy(t.from).addScaledVector(t.dir, (head + tail) / 2);
    t.mesh.scale.z = head - tail;
  }
}
/** Hand poses with the pistol out, blended over the empty-hand poses. */
export function gunPose(R0, L0, sway, t) {
  const k = ease(Math.min(1, Math.max(0, GUN.draw))),
    a = ease(GUN.ads);
  if (k < 0.01) return null;
  const mix = (A, C, u) => ({
    p: A.p.map((v, i) => v + (C.p[i] - v) * u),
    r: A.r.map((v, i) => v + (C.r[i] - v) * u),
    c: A.c + (C.c - A.c) * u,
    f: C.f,
    th: (A.th || 0) + ((C.th || 0) - (A.th || 0)) * u,
  });
  const rl = GUN.reload > 0 ? 1 - GUN.reload / RELOAD : 0,
    dip = GUN.reload > 0 ? Math.sin(Math.min(1, rl) * Math.PI) : 0;
  const x = 0.17 + (0.031 - 0.17) * a,
    y = -0.2 + (-0.102 + 0.2) * a + Math.sin(t * 1.3) * 0.0015 * (1 - a) - sway * (1 - a * 0.8),
    z = -0.4 + (-0.36 + 0.4) * a;
  const kick = GUN.rec * GUN.rec;
  const run = Math.min(1, Math.max(0, (P.speed || 0) - 6) / 2) * (1 - a);
  const R1 = {
    p: [x - dip * 0.03, y + kick * 0.012 - run * 0.05, z + kick * 0.05 + dip * 0.05 + run * 0.04],
    r: [
      kick * 0.17 + dip * 0.35 - run * 0.5,
      0.03 * (1 - a) + dip * 0.25,
      -Math.PI / 2 + dip * 0.35 + run * 0.15,
    ],
    c: 1.42,
    f: [GUN.trigger ? -0.65 : -0.85, 0, 0, 0],
    th: 0.2,
  };
  const out = { R: mix(R0, R1, k), snap: true, L: L0 };
  if (!HELD.chai) {
    // left hand cups the right one; during a reload it goes for the next magazine
    const go = GUN.reload > 0 ? Math.sin(Math.min(1, rl / 0.75) * Math.PI) : 0;
    const L1 = {
      p: [R1.p[0] - 0.052 - go * 0.05, R1.p[1] - 0.028 - go * 0.2, R1.p[2] + 0.004 + go * 0.08],
      r: [R1.r[0] + 0.05 + go * 0.5, -0.42, Math.PI / 2 - 0.12],
      c: 1.25,
      th: 0.3,
    };
    out.L = mix(L0, L1, k);
  }
  return out;
}
/** Look speed multiplier (slower while aiming). */
export const lookScale = () => settings.sens * (1 - GUN.ads * 0.5);
