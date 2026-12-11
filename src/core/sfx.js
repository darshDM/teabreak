// Procedural sound effects (no audio files needed). Every function is safe to call before audio
// starts (it just does nothing) and takes an optional world position ([x, y, z] or {x, y, z}) for 3D panning.
import { panAt } from './audio.js';
import { state } from './state.js';

const ac = () => state.AC2;
// pos is [x, y, z] or {x, y, z}
const out = (pos, ref = 2, roll = 1) =>
  !pos
    ? ac().destination
    : Array.isArray(pos)
      ? panAt(pos[0], pos[1], pos[2], ref, roll)
      : panAt(pos.x, pos.y, pos.z, ref, roll);

function noise(sec, shape = 4) {
  const A = ac(),
    n = Math.max(1, (A.sampleRate * sec) | 0),
    b = A.createBuffer(1, n, A.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, shape);
  return b;
}

function burst(
  pos,
  { sec = 0.2, shape = 4, type = 'lowpass', freq = 800, q = 0.7, gain = 0.3, delay = 0 } = {},
) {
  const A = ac();
  if (!A) return;
  try {
    const s = A.createBufferSource(),
      f = A.createBiquadFilter(),
      g = A.createGain();
    s.buffer = noise(sec, shape);
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    g.gain.value = gain;
    s.connect(f);
    f.connect(g);
    g.connect(out(pos));
    s.start(A.currentTime + delay);
  } catch (_) {}
}

function tone(pos, { f0 = 440, f1 = f0, sec = 0.2, type = 'sine', gain = 0.08, delay = 0 } = {}) {
  const A = ac();
  if (!A) return;
  try {
    const t0 = A.currentTime + delay,
      o = A.createOscillator(),
      g = A.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + sec);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + sec);
    o.connect(g);
    g.connect(out(pos));
    o.start(t0);
    o.stop(t0 + sec + 0.05);
  } catch (_) {}
}

/** Big pane of glass breaking: crash + long tinkle tail. size ~ 0.5 (small) .. 3 (huge). */
function glassCrash(pos, size = 1) {
  if (!ac()) return;
  burst(pos, { sec: 0.35, shape: 3, type: 'highpass', freq: 1800, gain: Math.min(0.6, 0.25 + size * 0.12) });
  burst(pos, { sec: 0.18, shape: 6, type: 'lowpass', freq: 500, gain: 0.25 });
  const n = Math.round(8 + size * 8);
  for (let k = 0; k < n; k++)
    tone(pos, {
      f0: 2400 + Math.random() * 3600,
      sec: 0.2 + Math.random() * 0.35,
      gain: 0.03 + Math.random() * 0.04,
      delay: 0.04 + Math.random() * (0.4 + size * 0.25),
    });
}

/** Glass cracking (not yet broken). */
function glassCrack(pos) {
  burst(pos, { sec: 0.08, shape: 8, type: 'highpass', freq: 3000, gain: 0.35 });
  tone(pos, { f0: 3200, f1: 1800, sec: 0.12, gain: 0.05 });
}

/** Wood/plastic crunch. */
function crunch(pos, size = 1) {
  burst(pos, { sec: 0.25 + size * 0.1, shape: 3, type: 'bandpass', freq: 600, q: 1.2, gain: 0.35 });
  burst(pos, { sec: 0.12, shape: 6, type: 'lowpass', freq: 250, gain: 0.3, delay: 0.03 });
}

/** Hollow metal bang (car panel, cabinet, vending machine). */
function metalBang(pos, size = 1) {
  burst(pos, { sec: 0.15, shape: 5, type: 'lowpass', freq: 900, gain: 0.35 });
  for (const f of [180, 263, 397])
    tone(pos, { f0: f / size, f1: (f * 0.9) / size, sec: 0.5, type: 'triangle', gain: 0.05 });
}

/** Electric crackle for sparks. */
function zap(pos) {
  for (let k = 0; k < 5; k++)
    burst(pos, {
      sec: 0.03,
      shape: 1,
      type: 'highpass',
      freq: 2500,
      gain: 0.2,
      delay: k * 0.05 + Math.random() * 0.03,
    });
}

function beep(n = 1, f = 1250, pos) {
  for (let i = 0; i < n; i++) tone(pos, { f0: f, sec: 0.09, type: 'square', gain: 0.05, delay: i * 0.18 });
}

function whir(sec = 1.2, pos) {
  burst(pos, { sec, shape: 0.2, type: 'bandpass', freq: 380, q: 2, gain: 0.12 });
}

/** Looping car alarm. Returns a stop() function. */
function alarm(pos) {
  const A = ac();
  if (!A) return () => {};
  try {
    const o = A.createOscillator(),
      lfo = A.createOscillator(),
      lg = A.createGain(),
      g = A.createGain();
    o.type = 'square';
    o.frequency.value = 900;
    lfo.type = 'square';
    lfo.frequency.value = 2.2;
    lg.gain.value = 350;
    lfo.connect(lg);
    lg.connect(o.frequency);
    g.gain.value = 0.05;
    o.connect(g);
    g.connect(out(pos, 3, 0.9));
    o.start();
    lfo.start();
    return () => {
      try {
        o.stop();
        lfo.stop();
      } catch (_) {}
    };
  } catch (_) {
    return () => {};
  }
}

export const sfx = { burst, tone, glassCrash, glassCrack, crunch, metalBang, zap, beep, whir, alarm };
