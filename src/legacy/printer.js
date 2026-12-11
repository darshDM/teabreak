// The Floor 2 printer that always jams (to be migrated to an entity).
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { thud } from '../core/audio.js';
import { bc, col } from '../core/builders.js';
import { scene } from '../core/engine.js';
import { R } from '../core/math.js';
import { gb } from '../core/mesh.js';
import { PW, pmat, statics } from '../core/physics.js';
import { state } from '../core/state.js';
import { place, sign } from '../core/textures.js';
import { P } from '../player/player.js';
import { THROWN } from '../player/throwing.js';
import { toast } from '../ui/hud.js';

// the shared printer on Floor 2
const PRN = {
  x: -6.4,
  b: 8,
  z: 4.75,
  st: 'ready',
  c: null,
  t: null,
  shown: '',
};
function prnDisplay(txt, col) {
  if (!PRN.c) return;
  const g = PRN.c.getContext('2d');
  g.fillStyle = '#0b1a12';
  g.fillRect(0, 0, 256, 96);
  g.fillStyle = col || '#7CFC9A';
  g.font = '700 30px system-ui,sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(txt, 128, 50);
  PRN.t.needsUpdate = true;
}
function buildPrinter() {
  const { x, b, z } = PRN;
  bc(x, b + 0.36, z, 0.72, 0.72, 0.58, 0x9aa0a6);
  bc(x, b + 0.97, z, 0.68, 0.5, 0.56, 0xe5e7eb);
  bc(x, b + 1.235, z, 0.66, 0.04, 0.52, 0x374151);
  bc(x, b + 0.84, z - 0.3, 0.5, 0.03, 0.06, 0x9ca3af);
  bc(x + 0.22, b + 1.12, z - 0.285, 0.05, 0.05, 0.01, 0x22c55e, 'b');
  col(x - 0.37, x + 0.37, b, b + 1.3, z - 0.3, z + 0.3);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  PRN.c = c;
  PRN.t = new THREE.CanvasTexture(c);
  const d = new THREE.Mesh(
    new THREE.PlaneGeometry(0.2, 0.075),
    new THREE.MeshBasicMaterial({
      map: PRN.t,
    }),
  );
  d.position.set(x - 0.12, b + 1.12, z - 0.282);
  d.rotation.y = Math.PI;
  scene.add(d);
  prnDisplay('READY');
  place(sign('PRINTER', 0.42, 0.09, '#1f2a44', '#ffffff'), x, b + 1.34, z - 0.29, Math.PI);
}
function beep(n, f = 1250) {
  if (!state.AC2) return;
  try {
    for (let i = 0; i < n; i++) {
      const t0 = state.AC2.currentTime + i * 0.18,
        o = state.AC2.createOscillator(),
        g = state.AC2.createGain();
      o.type = 'square';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.05, t0);
      g.gain.setValueAtTime(0, t0 + 0.09);
      o.connect(g);
      g.connect(state.AC2.destination);
      o.start(t0);
      o.stop(t0 + 0.1);
    }
  } catch (_) {}
}
function whir(sec) {
  if (!state.AC2) return;
  try {
    const n = state.AC2.sampleRate * sec,
      bf = state.AC2.createBuffer(1, n, state.AC2.sampleRate),
      d = bf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin(i / 900));
    const s2 = state.AC2.createBufferSource(),
      f = state.AC2.createBiquadFilter(),
      g = state.AC2.createGain();
    s2.buffer = bf;
    f.type = 'bandpass';
    f.frequency.value = 380;
    f.Q.value = 2;
    g.gain.value = 0.12;
    s2.connect(f);
    f.connect(g);
    g.connect(state.AC2.destination);
    s2.start();
  } catch (_) {}
}
function page() {
  if (!PW) return;
  const m = gb(scene, 0, 0, 0, 0.21, 0.003, 0.297, 0xfafafa);
  const b = new CANNON.Body({
    mass: 0.005,
    material: pmat('paper'),
  });
  b.addShape(new CANNON.Box(new CANNON.Vec3(0.105, 0.0015, 0.148)));
  b.position.set(PRN.x + (R() - 0.5) * 0.1, PRN.b + 0.88, PRN.z - 0.42);
  b.velocity.set((R() - 0.5) * 0.6, 0.6 + R() * 0.4, -1.2 - R() * 0.8);
  b.angularVelocity.set((R() - 0.5) * 3, (R() - 0.5) * 3, (R() - 0.5) * 3);
  b.linearDamping = 0.75;
  b.angularDamping = 0.6;
  PW.addBody(b);
  statics(PRN.x, PRN.b, PRN.z - 1);
  THROWN.push({
    type: 'page',
    body: b,
    mesh: m,
    t: 0,
  });
}
function printJob() {
  if (PRN.st == 'busy') return;
  if (PRN.st == 'jam') {
    beep(3, 900);
    toast('Printer: PAPER JAM · TRAY 2. Still.');
    return;
  }
  PRN.st = 'busy';
  prnDisplay('PRINTING…', '#facc15');
  whir(1.6);
  setTimeout(() => {
    if (R() < 0.8) {
      PRN.st = 'jam';
      prnDisplay('PAPER JAM', '#f87171');
      beep(3, 900);
      toast('Printer: Paper jam in Tray 2. Again.');
    } else {
      PRN.st = 'ready';
      prnDisplay('READY');
      page();
      toast('1 page printed. It is blank.');
    }
  }, 1600);
}
function hitPrinter(kind) {
  if (Math.abs(P.y - PRN.b) > 0.6) return false;
  const dx = PRN.x - P.x,
    dz = PRN.z - P.z,
    d = Math.hypot(dx, dz);
  if (d > 1.5) return false;
  const fx = -Math.sin(P.yaw),
    fz = -Math.cos(P.yaw);
  if ((dx * fx + dz * fz) / d < 0.75) return false;
  thud(kind);
  P.shake = 0.05;
  if (PRN.st == 'jam') {
    PRN.st = 'busy';
    prnDisplay('PRINTING…', '#facc15');
    whir(1.2);
    setTimeout(() => {
      PRN.st = 'ready';
      prnDisplay('READY');
      for (let i = 0; i < 3; i++) setTimeout(page, i * 260);
      toast('Percussive maintenance works.');
    }, 700);
  } else {
    PRN.st = 'jam';
    prnDisplay('ERROR 49', '#f87171');
    beep(2, 700);
    toast('Printer: Error 49. Please restart.');
  }
  return true;
}

// ---------- spatial audio: reaction voices, office + street ambience ----------

export { PRN, buildPrinter, hitPrinter, printJob };
