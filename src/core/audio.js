// Web Audio: procedural sounds (horn, thuds) and spatial output. Nobody speaks: lines are captions.
import * as THREE from 'three';
import { cam } from './engine.js';
import { state } from './state.js';

function horn() {
  if (!state.AC2) return;
  try {
    const t0 = state.AC2.currentTime,
      g = state.AC2.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.07, t0 + 0.02);
    g.gain.setValueAtTime(0.07, t0 + 0.18);
    g.gain.linearRampToValueAtTime(0, t0 + 0.22);
    g.gain.linearRampToValueAtTime(0.07, t0 + 0.3);
    g.gain.setValueAtTime(0.07, t0 + 0.5);
    g.gain.linearRampToValueAtTime(0, t0 + 0.55);
    g.connect(state.AC2.destination);
    for (const f of [415, 520]) {
      const o = state.AC2.createOscillator();
      o.type = 'square';
      o.frequency.value = f;
      o.connect(g);
      o.start(t0);
      o.stop(t0 + 0.6);
    }
  } catch (_) {}
}

// ---------- reactions: punch / slap anyone (except the tapri gang) ----------

function thud(kind) {
  if (!state.AC2) return;
  if (kind == 'punch' || kind == 'slap') {
    try {
      const t0 = state.AC2.currentTime,
        o = state.AC2.createOscillator(),
        g = state.AC2.createGain();
      o.frequency.setValueAtTime(kind == 'punch' ? 95 : 180, t0);
      o.frequency.exponentialRampToValueAtTime(40, t0 + 0.14);
      g.gain.setValueAtTime(kind == 'punch' ? 0.55 : 0.25, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
      o.connect(g);
      g.connect(state.AC2.destination);
      o.start(t0);
      o.stop(t0 + 0.2);
    } catch (_) {}
  }
  try {
    const n = state.AC2.sampleRate * 0.18,
      bf = state.AC2.createBuffer(1, n, state.AC2.sampleRate),
      d = bf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, kind == 'slap' ? 6 : 3);
    const s2 = state.AC2.createBufferSource(),
      f = state.AC2.createBiquadFilter(),
      g = state.AC2.createGain();
    s2.buffer = bf;
    f.type = kind == 'slap' ? 'highpass' : 'lowpass';
    f.frequency.value = kind == 'slap' ? 1800 : kind == 'miss' ? 900 : 420;
    g.gain.value = kind == 'miss' ? 0.12 : 0.5;
    s2.connect(f);
    f.connect(g);
    g.connect(state.AC2.destination);
    s2.start();
  } catch (_) {}
}

function panAt(x, y, z, ref = 1.5, roll = 1.1) {
  const p2 = state.AC2.createPanner();
  p2.panningModel = 'HRTF';
  p2.distanceModel = 'inverse';
  p2.refDistance = ref;
  p2.rolloffFactor = roll;
  p2.maxDistance = 60;
  if (p2.positionX) {
    p2.positionX.value = x;
    p2.positionY.value = y;
    p2.positionZ.value = z;
  } else p2.setPosition(x, y, z);
  p2.connect(state.AC2.destination);
  return p2;
}
function updListener() {
  if (!state.AC2) return;
  const L2 = state.AC2.listener,
    cp = cam.position,
    f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion),
    u = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  try {
    if (L2.positionX) {
      L2.positionX.value = cp.x;
      L2.positionY.value = cp.y;
      L2.positionZ.value = cp.z;
      L2.forwardX.value = f.x;
      L2.forwardY.value = f.y;
      L2.forwardZ.value = f.z;
      L2.upX.value = u.x;
      L2.upY.value = u.y;
      L2.upZ.value = u.z;
    } else {
      L2.setPosition(cp.x, cp.y, cp.z);
      L2.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z);
    }
  } catch (_) {}
}

export { horn, panAt, thud, updListener };
