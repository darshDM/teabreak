// Ambient sound: office chatter, typing, phones; traffic, horns, crows, vendor calls.
import { panAt, playClip, updListener } from '../core/audio.js';
import { R, pick } from '../core/math.js';
import { PEOPLE, state } from '../core/state.js';
import { RX } from '../data/reactions.js';
import { HELD } from '../player/held.js';
import { P } from '../player/player.js';
import { inCar } from './lift.js';
import { H } from './palette.js';

// ambience
let AMB = null,
  ambT = {
    chat: 3,
    type: 1,
    phone: 25,
    horn: 8,
    crow: 12,
    vend: 10,
    own: 0,
  };
function noiseBuf() {
  const n = state.AC2.sampleRate * 2,
    b = state.AC2.createBuffer(1, n, state.AC2.sampleRate),
    d = b.getChannelData(0);
  let l = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    l = (l + 0.02 * w) / 1.02;
    d[i] = l * 3.5;
  }
  return b;
}
function startAmb() {
  if (!state.AC2 || AMB) return;
  try {
    const nb = noiseBuf(),
      mk = (f, q) => {
        const s2 = state.AC2.createBufferSource();
        s2.buffer = nb;
        s2.loop = true;
        const fl = state.AC2.createBiquadFilter();
        fl.type = 'lowpass';
        fl.frequency.value = f;
        fl.Q.value = q || 0.7;
        const g = state.AC2.createGain();
        g.gain.value = 0;
        s2.connect(fl);
        fl.connect(g);
        g.connect(state.AC2.destination);
        s2.start(0, Math.random() * 2);
        return g;
      };
    AMB = {
      office: mk(420),
      street: mk(260),
    };
  } catch (_) {}
}
function click(pos, gain = 0.06) {
  if (!state.AC2) return;
  try {
    const n = state.AC2.sampleRate * 0.018,
      b = state.AC2.createBuffer(1, n, state.AC2.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s2 = state.AC2.createBufferSource(),
      f = state.AC2.createBiquadFilter(),
      g = state.AC2.createGain();
    s2.buffer = b;
    f.type = 'bandpass';
    f.frequency.value = 2800 + Math.random() * 1800;
    f.Q.value = 1.2;
    g.gain.value = gain;
    s2.connect(f);
    f.connect(g);
    g.connect(pos ? panAt(pos[0], pos[1], pos[2], 1.2, 1.3) : state.AC2.destination);
    s2.start();
  } catch (_) {}
}
function ring(pos) {
  if (!state.AC2) return;
  try {
    const out = panAt(pos[0], pos[1], pos[2], 1.5, 1.1),
      t0 = state.AC2.currentTime;
    for (let r = 0; r < 2; r++) {
      const o = state.AC2.createOscillator(),
        m = state.AC2.createOscillator(),
        mg = state.AC2.createGain(),
        g = state.AC2.createGain(),
        ts = t0 + r * 1.1;
      o.frequency.value = 1300;
      m.frequency.value = 22;
      mg.gain.value = 180;
      m.connect(mg);
      mg.connect(o.frequency);
      g.gain.setValueAtTime(0, ts);
      g.gain.linearRampToValueAtTime(0.05, ts + 0.02);
      g.gain.setValueAtTime(0.05, ts + 0.7);
      g.gain.linearRampToValueAtTime(0, ts + 0.75);
      o.connect(g);
      g.connect(out);
      o.start(ts);
      m.start(ts);
      o.stop(ts + 0.8);
      m.stop(ts + 0.8);
    }
  } catch (_) {}
}
function hornAt(pos, gain = 0.5) {
  if (!state.AC2) return;
  try {
    const out = panAt(pos[0], pos[1], pos[2], 4, 1),
      t0 = state.AC2.currentTime,
      g = state.AC2.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.06 * gain, t0 + 0.02);
    g.gain.setValueAtTime(0.06 * gain, t0 + 0.25);
    g.gain.linearRampToValueAtTime(0, t0 + 0.3);
    g.connect(out);
    const f0 = 380 + Math.random() * 200;
    for (const f of [f0, f0 * 1.26]) {
      const o = state.AC2.createOscillator();
      o.type = 'square';
      o.frequency.value = f;
      o.connect(g);
      o.start(t0);
      o.stop(t0 + 0.32);
    }
  } catch (_) {}
}
function crow(pos) {
  if (!state.AC2) return;
  try {
    const out = panAt(pos[0], pos[1], pos[2], 6, 1);
    for (let k = 0; k < 3; k++) {
      const t0 = state.AC2.currentTime + k * 0.42,
        o = state.AC2.createOscillator(),
        f = state.AC2.createBiquadFilter(),
        g = state.AC2.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(640, t0);
      o.frequency.exponentialRampToValueAtTime(400, t0 + 0.28);
      f.type = 'bandpass';
      f.frequency.value = 1300;
      f.Q.value = 3;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.14, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3);
      o.connect(f);
      f.connect(g);
      g.connect(out);
      o.start(t0);
      o.stop(t0 + 0.32);
    }
  } catch (_) {}
}
function updAmb(dt) {
  if (!state.AC2) return;
  startAmb();
  updListener();
  const inB = Math.abs(P.x) < 15 && Math.abs(P.z) < 10 && !inCar();
  if (AMB) {
    AMB.office.gain.value += ((inB ? 0.05 : 0) - AMB.office.gain.value) * Math.min(1, dt * 2);
    AMB.street.gain.value += ((inB ? 0.018 : 0.07) - AMB.street.gain.value) * Math.min(1, dt * 2);
  }
  for (const k in ambT) ambT[k] -= dt;
  const lv = Math.round(P.y / H);
  const nearPeople = () =>
    PEOPLE.filter(
      (r) =>
        !r.actor &&
        Math.round(r.b / H) == lv &&
        Math.abs(r.x) < 15 &&
        Math.abs(r.z) < 10 &&
        Math.hypot(r.x - P.x, r.z - P.z) < 14,
    );
  if (inB) {
    if (ambT.chat < 0) {
      ambT.chat = (P.sit ? 2.2 : 3.2) + R() * 4;
      const L2 = nearPeople();
      if (L2.length) {
        const r = pick(L2),
          ids = Object.keys(RX.amb),
          e = RX.amb[pick(ids)];
        playClip(e.m || e.f, [r.x, r.b + 1.3, r.z], {
          gain: 0.55,
          ref: 1.2,
          roll: 1.2,
          lp: 3200,
          rate: 0.95 + R() * 0.1,
        });
      }
    }
    if (ambT.type < 0) {
      ambT.type = 0.8 + R() * 2;
      const L2 = nearPeople();
      if (L2.length) {
        const r = pick(L2),
          n = 4 + ((R() * 10) | 0);
        for (let i = 0; i < n; i++) setTimeout(() => click([r.x, r.b + 0.8, r.z], 0.05), i * (70 + R() * 90));
      }
    }
    if (ambT.phone < 0) {
      ambT.phone = 30 + R() * 35;
      const L2 = nearPeople();
      if (L2.length) {
        const r = pick(L2);
        ring([r.x, r.b + 0.9, r.z]);
      }
    }
    if (P.sit && !HELD.cig && !HELD.chai && ambT.own < 0) {
      ambT.own = 0.08 + R() * 0.14;
      click(null, 0.035);
    }
  } else {
    if (ambT.horn < 0) {
      ambT.horn = 6 + R() * 10;
      hornAt([P.x + (R() - 0.5) * 90, 1, R() < 0.5 ? 26.4 : 29.6], 0.6);
    }
    if (ambT.crow < 0) {
      ambT.crow = 14 + R() * 18;
      crow([P.x + (R() - 0.5) * 40, 14 + R() * 6, P.z + (R() - 0.5) * 40]);
    }
    if (ambT.vend < 0) {
      ambT.vend = 13 + R() * 14;
      const V2 = [
        [4, 21.5, 'v0'],
        [13, 21.5, 'v1'],
        [-9, 22.3, 'v2'],
      ].filter((v) => Math.hypot(v[0] - P.x, v[1] - P.z) < 30);
      if (V2.length) {
        const v = pick(V2),
          e = RX.vendor[v[2]];
        playClip(e.m, [v[0], 1.6, v[1]], {
          gain: 0.9,
          ref: 2.5,
          roll: 1,
        });
      }
    }
  }
}

// ---------- dialogue ----------

export { updAmb };
