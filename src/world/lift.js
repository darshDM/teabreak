// The working lift: call, ride, doors, indicator, lift music.
import * as THREE from 'three';
import { cols } from '../core/builders.js';
import { scene } from '../core/engine.js';
import { UB, gb, matc } from '../core/mesh.js';
import { LIFTDOORS, state } from '../core/state.js';
import { sign } from '../core/textures.js';
import { P } from '../player/player.js';
import { H } from './palette.js';

// ---------- lift ----------
let liftHum = null,
  muzT = 0;
function buildLift() {
  const g = new THREE.Group();
  scene.add(g);
  gb(g, 13, -0.05, 7, 3.4, 0.1, 5.2, 0x6b4a2f);
  gb(g, 13, 2.55, 7, 3.4, 0.06, 5.2, 0xd9d6cf);
  gb(g, 13, 2.5, 7, 1.4, 0.02, 0.5, 0xffffff, true);
  gb(g, 14.62, 1.25, 7, 0.06, 2.5, 5.1, 0x9aa3ad);
  gb(g, 14.58, 1.4, 7, 0.02, 1.4, 1.6, 0xcfe8f5, true);
  gb(g, 13, 1.25, 4.48, 3.4, 2.5, 0.06, 0xa7b0ba);
  gb(g, 13, 1.25, 9.52, 3.4, 2.5, 0.06, 0xa7b0ba);
  gb(g, 14.52, 0.95, 7, 0.05, 0.05, 4.6, 0xc8ccd2);
  gb(g, 11.7, 1.3, 9.47, 0.3, 0.6, 0.04, 0x2f343b);
  for (let i = 0; i < 4; i++) gb(g, 11.7, 1.1 + i * 0.13, 9.44, 0.08, 0.08, 0.02, 0xfff2c0, true);
  const cap = sign('MAX 8 PERSONS · 544 KG', 1, 0.22, '#2f343b', '#ffffff');
  g.add(cap);
  cap.position.set(12.6, 1.9, 9.48);
  cap.rotation.y = Math.PI;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const t = new THREE.CanvasTexture(c);
  state.LIFT = {
    g,
    y: 0,
    floor: 0,
    q: [],
    st: 'idle',
    doors: 0,
    timer: 0,
    dir: 0,
    c,
    t,
    shown: '',
  };
  for (const d of LIFTDOORS) {
    const mA = new THREE.Mesh(UB, matc(0x9aa3ad)),
      mB = new THREE.Mesh(UB, matc(0x9aa3ad));
    mA.scale.set(0.05, 2.45, 0.9);
    mB.scale.set(0.05, 2.45, 0.9);
    scene.add(mA, mB);
    d.a = mA;
    d.bm = mB;
    const ind = new THREE.Mesh(
      new THREE.PlaneGeometry(0.6, 0.3),
      new THREE.MeshBasicMaterial({
        map: t,
      }),
    );
    ind.position.set(10.89, d.b + 2.85, 7);
    ind.rotation.y = -Math.PI / 2;
    scene.add(ind);
  }
  const ind2 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.25),
    new THREE.MeshBasicMaterial({
      map: t,
    }),
  );
  ind2.position.set(11.34, 2.75, 7);
  ind2.rotation.y = Math.PI / 2;
  g.add(ind2);
  ind2.position.y = 2.75;
  ind2.position.x = 11.36;
}
function liftRequest(n) {
  const L2 = state.LIFT;
  if (L2.st == 'open' && L2.floor == n) {
    L2.timer = 5;
    return;
  }
  if (!L2.q.includes(n)) L2.q.push(n);
  if (L2.st == 'open') L2.timer = Math.min(L2.timer, 1.2);
}
function ding() {
  if (!state.AC2) return;
  try {
    const t0 = state.AC2.currentTime;
    for (const [f, dt0] of [
      [880, 0],
      [660, 0.28],
    ]) {
      const o = state.AC2.createOscillator(),
        g = state.AC2.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + dt0);
      g.gain.exponentialRampToValueAtTime(0.12, t0 + dt0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt0 + 0.9);
      o.connect(g);
      g.connect(state.AC2.destination);
      o.start(t0 + dt0);
      o.stop(t0 + dt0 + 1);
    }
  } catch (_) {}
}
function hum(on) {
  if (!state.AC2) return;
  try {
    if (on && !liftHum) {
      const o = state.AC2.createOscillator(),
        g = state.AC2.createGain();
      o.type = 'sawtooth';
      o.frequency.value = 55;
      g.gain.value = 0.015;
      const f = state.AC2.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 200;
      o.connect(f);
      f.connect(g);
      g.connect(state.AC2.destination);
      o.start();
      liftHum = o;
    }
    if (!on && liftHum) {
      liftHum.stop();
      liftHum = null;
    }
  } catch (_) {}
}
const inCar = () =>
  state.LIFT && P.x > 11.3 && P.x < 14.7 && P.z > 4.4 && P.z < 9.6 && Math.abs(P.y - state.LIFT.y) < 0.7;
function updLift(dt) {
  const L2 = state.LIFT;
  if (!L2) return;
  if (L2.st == 'idle' && L2.q.length) {
    const n = L2.q.shift();
    if (n == L2.floor) L2.st = 'opening';
    else {
      L2.st = 'moving';
      L2.dir = Math.sign(n - L2.floor);
      L2.tgt = n;
      hum(true);
    }
  }
  if (L2.st == 'moving') {
    const ty = L2.tgt * H,
      step = 1.7 * dt;
    const rid = inCar();
    L2.y += Math.sign(ty - L2.y) * Math.min(step, Math.abs(ty - L2.y));
    L2.floor = Math.round(L2.y / H);
    if (rid) P.y = L2.y;
    if (Math.abs(L2.y - ty) < 1e-4) {
      L2.y = ty;
      L2.floor = L2.tgt;
      L2.st = 'opening';
      L2.dir = 0;
      hum(false);
      ding();
    }
  } else if (L2.st == 'opening') {
    L2.doors = Math.min(1, L2.doors + dt * 1.4);
    if (L2.doors >= 1) {
      L2.st = 'open';
      L2.timer = 5;
    }
  } else if (L2.st == 'open') {
    L2.timer -= dt;
    const inDoor = P.x > 10.6 && P.x < 11.6 && P.z > 6 && P.z < 8 && Math.abs(P.y - L2.y) < 0.6;
    if (L2.timer <= 0 && !inDoor) L2.st = 'closing';
  } else if (L2.st == 'closing') {
    L2.doors = Math.max(0, L2.doors - dt * 1.4);
    if (L2.doors <= 0) L2.st = 'idle';
  }
  L2.g.position.y = L2.y;
  for (const d of LIFTDOORS) {
    const f = Math.round(d.b / H),
      o = f == L2.floor ? L2.doors : 0;
    d.a.position.set(11.2, d.b + 1.225, 6.55 - o * 0.88);
    d.bm.position.set(11.2, d.b + 1.225, 7.45 + o * 0.88);
    const c = cols[d.ci];
    if (o > 0.6) {
      c[2] = -99;
      c[3] = -98;
    } else {
      c[2] = d.b;
      c[3] = d.b + 2.5;
    }
  }
  const lbl = (L2.dir > 0 ? '▲ ' : L2.dir < 0 ? '▼ ' : '') + (L2.floor ? L2.floor : 'G');
  if (lbl !== L2.shown) {
    L2.shown = lbl;
    const g = L2.c.getContext('2d');
    g.fillStyle = '#111';
    g.fillRect(0, 0, 128, 64);
    g.fillStyle = '#ff4d2e';
    g.font = '700 40px system-ui,sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(lbl, 64, 34);
    L2.t.needsUpdate = true;
  }
  if (inCar() && state.AC2 && (muzT -= dt) < 0) {
    muzT = 0.42;
    try {
      const notes = [523, 587, 659, 784, 880, 784, 659, 587],
        f = notes[((performance.now() / 420) | 0) % notes.length],
        o = state.AC2.createOscillator(),
        g = state.AC2.createGain(),
        t0 = state.AC2.currentTime;
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.025, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.38);
      o.connect(g);
      g.connect(state.AC2.destination);
      o.start(t0);
      o.stop(t0 + 0.4);
    } catch (_) {}
  }
}

// ---------- physics: flying props + ragdolls (cannon.js) ----------

export { buildLift, inCar, liftRequest, updLift };
