// Tapri mosquito visits (to be migrated to an entity).
import * as THREE from 'three';
import { playClip, thud } from '../core/audio.js';
import { scene } from '../core/engine.js';
import { R } from '../core/math.js';
import { gb } from '../core/mesh.js';
import { emit } from '../core/particles.js';
import { state } from '../core/state.js';
import { RX } from '../data/reactions.js';
import { P } from '../player/player.js';
import { toast } from '../ui/hud.js';

// ---------- everyday details: tapri mosquitoes, wet-floor housekeeping, the printer that always jams ----------
const MOS = {
  visits: 0,
  away: 99,
  life: 0,
  alive: false,
  next: 10,
  kills: 0,
  t: 0,
  x: 0,
  y: 0,
  z: 0,
  bite: 10,
  osc: null,
  g: null,
  pan: null,
};
{
  const g = new THREE.Group();
  gb(g, 0, 0, 0, 0.03, 0.016, 0.05, 0x161616);
  gb(g, 0, 0.003, -0.035, 0.012, 0.012, 0.025, 0x161616);
  const w1 = gb(g, -0.03, 0.01, 0, 0.05, 0.003, 0.025, 0xd9e2ea, true),
    w2 = gb(g, 0.03, 0.01, 0, 0.05, 0.003, 0.025, 0xd9e2ea, true);
  for (const sx of [-1, 1])
    for (const sz of [-0.015, 0.015]) gb(g, sx * 0.02, -0.02, sz, 0.003, 0.03, 0.003, 0x161616);
  g.visible = false;
  scene.add(g);
  MOS.mesh = g;
  MOS.w = [w1, w2];
}
function mosBuzz(on) {
  if (!state.AC2) return;
  try {
    if (on && !MOS.osc) {
      const o = state.AC2.createOscillator(),
        l = state.AC2.createOscillator(),
        lg = state.AC2.createGain(),
        g = state.AC2.createGain(),
        pn = state.AC2.createStereoPanner ? state.AC2.createStereoPanner() : null;
      o.type = 'sawtooth';
      o.frequency.value = 560;
      l.frequency.value = 23;
      lg.gain.value = 45;
      l.connect(lg);
      lg.connect(o.frequency);
      g.gain.value = 0;
      o.connect(g);
      if (pn) {
        g.connect(pn);
        pn.connect(state.AC2.destination);
      } else g.connect(state.AC2.destination);
      o.start();
      l.start();
      MOS.osc = [o, l];
      MOS.g = g;
      MOS.pan = pn;
    }
    if (!on && MOS.osc) {
      MOS.osc.forEach((o) => o.stop());
      MOS.osc = null;
    }
  } catch (_) {}
}
function updMos(dt) {
  MOS.t += dt;
  const nearT =
    state.TAPRI && Math.hypot(P.x - state.TAPRI.x, P.z - state.TAPRI.z) < 7 && P.y < 0.5 && !P.sit;
  if (!nearT) {
    MOS.away += dt;
    if (MOS.alive) {
      MOS.alive = false;
      MOS.mesh.visible = false;
      mosBuzz(false);
    }
    return;
  }
  if (MOS.away > 15) {
    MOS.visits = 0;
    MOS.next = MOS.t + 8 + R() * 14;
  }
  MOS.away = 0;
  if (MOS.alive) {
    MOS.life -= dt;
    if (MOS.life < 0) {
      MOS.alive = false;
      MOS.mesh.visible = false;
      mosBuzz(false);
      MOS.next = MOS.t + 40 + R() * 45;
      return;
    }
  }
  if (!MOS.alive) {
    if (MOS.visits < 3 && MOS.t > MOS.next) {
      MOS.visits++;
      MOS.life = 10 + R() * 8;
      MOS.bite = 4 + R() * 5;
      MOS.alive = true;
      MOS.x = P.x + (R() - 0.5) * 3;
      MOS.y = P.y + 1.5;
      MOS.z = P.z + (R() - 0.5) * 3;
      MOS.mesh.visible = true;
      mosBuzz(true);
    }
    return;
  }
  const fx = -Math.sin(P.yaw),
    fz = -Math.cos(P.yaw),
    t = MOS.t,
    ey = P.y + 1.55;
  const tx = P.x + fx * 0.55 + Math.sin(t * 2.3) * 0.32 + Math.sin(t * 7.1) * 0.06,
    ty = ey + Math.sin(t * 3.1) * 0.16 - 0.04,
    tz = P.z + fz * 0.55 + Math.cos(t * 1.7) * 0.32 + Math.cos(t * 6.3) * 0.06;
  const k = Math.min(1, dt * 2.2);
  MOS.x += (tx - MOS.x) * k + (R() - 0.5) * 0.03;
  MOS.y += (ty - MOS.y) * k + (R() - 0.5) * 0.02;
  MOS.z += (tz - MOS.z) * k + (R() - 0.5) * 0.03;
  MOS.mesh.position.set(MOS.x, MOS.y, MOS.z);
  MOS.mesh.rotation.y = t * 3;
  const fl = Math.sin(t * 90) * 0.6;
  MOS.w[0].rotation.z = fl;
  MOS.w[1].rotation.z = -fl;
  const d = Math.hypot(MOS.x - P.x, MOS.y - ey, MOS.z - P.z);
  if (MOS.g) {
    MOS.g.gain.value = Math.min(0.05, 0.012 / Math.max(0.15, d));
    if (MOS.pan) {
      const rx = Math.cos(P.yaw),
        rz = -Math.sin(P.yaw);
      MOS.pan.pan.value = Math.max(
        -1,
        Math.min(1, ((MOS.x - P.x) * rx + (MOS.z - P.z) * rz) / Math.max(0.2, d)),
      );
    }
  }
  MOS.bite -= dt;
  if (MOS.bite < 0) {
    MOS.bite = 12 + R() * 8;
    toast('Ouch! Machhar ne kaata.');
    P.shake = 0.02;
    const e = RX.me.m0;
    playClip(e.m, null, {
      gain: 0.8,
    });
  }
}
function swatMos(kind) {
  if (!MOS.alive) return false;
  const cp = Math.cos(P.pitch),
    f = [-Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp],
    v = [MOS.x - P.x, MOS.y - P.y - 1.6, MOS.z - P.z],
    d = Math.hypot(...v);
  if (d > 1.1 || (v[0] * f[0] + v[1] * f[1] + v[2] * f[2]) / d < 0.8) return false;
  if (R() < (kind == 'slap' ? 0.65 : 0.35)) {
    MOS.alive = false;
    MOS.mesh.visible = false;
    mosBuzz(false);
    MOS.kills++;
    MOS.next = MOS.t + 40 + R() * 40;
    thud('slap');
    for (let i = 0; i < 8; i++)
      emit(
        MOS.x,
        MOS.y,
        MOS.z,
        (Math.random() - 0.5) * 0.6,
        (Math.random() - 0.2) * 0.6,
        (Math.random() - 0.5) * 0.6,
        0.012,
        0,
        0.5,
        0.9,
        1,
        [0.55, 0.05, 0.05],
        1,
        -99,
      );
    toast('Machhar maara! (' + MOS.kills + ')');
  } else {
    thud('miss');
    MOS.x += (R() - 0.5) * 1.2;
    MOS.y += 0.3;
    toast('Bach gaya machhar...');
  }
  return true;
}

// housekeeping bhaiya mops the lobby; run over the wet floor and you slip

export { MOS, swatMos, updMos };
