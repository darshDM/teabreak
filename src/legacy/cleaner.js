// Housekeeping bhaiya mops the lobby; wet floor makes you slip (to be migrated to entities).
import * as THREE from 'three';
import { addActor } from '../core/actors.js';
import { reach } from '../core/pose.js';
import { thud } from '../core/audio.js';
import { scene } from '../core/engine.js';
import { R } from '../core/math.js';
import { gb } from '../core/mesh.js';
import { say2 } from '../core/reactions.js';
import { P } from '../player/player.js';
import { pop } from '../ui/hud.js';
import { LIFE } from '../world/street-life.js';

// housekeeping bhaiya mops the lobby; run over the wet floor and you slip
const WET = [];
let CLEANER = null,
  SLIP = null,
  slipCool = 0;
function spawnCleaner() {
  const c = {
    sh: 0x64748b,
    pa: 0x475569,
    sk: 0x8d5524,
    hr: 0x161616,
  };
  const a = addActor({
    x: -11,
    z: 3,
    yaw: Math.PI / 2,
    colors: c,
    look: { noBadge: 1, tash: 1, half: 1, tee: 0, habit: null },
  });
  const m = (a.mop = new THREE.Group());
  gb(m, 0, 0.66, 0, 0.026, 1.3, 0.026, 0x8b5a2b);
  gb(m, 0, 0.02, 0, 0.34, 0.05, 0.12, 0xd1d5db);
  a.root.add(m);
  // both hands on the stick, pushing it to and fro in front
  a.busy = () => {
    const ok = a.st === 'ok',
      t = performance.now() * 0.003,
      x = Math.sin(t) * 0.28;
    m.visible = ok;
    if (!ok) return;
    m.position.set(x, 0.02, 0.62 + Math.cos(t * 2) * 0.05);
    m.rotation.set(-0.42, 0, x * 0.75);
    a.spine.rotation.x += 0.2;
    reach(a, 1, 0.1, 1.2, 0.2);
    reach(a, 0, -x * 0.35, 1.0, 0.32);
  };
  Object.assign(a, { kind: 'walk', dir: 1, sp: 0.55, x0: -12.2, x1: 8, lastWet: -99 });
  LIFE.push(a);
  CLEANER = a;
}
function updWet(dt) {
  const a = CLEANER;
  if (a && a.st == 'ok') {
    if (Math.abs(a.x - a.lastWet) > 0.55) {
      a.lastWet = a.x;
      const m = new THREE.Mesh(
        new THREE.CircleGeometry(0.5, 18),
        new THREE.MeshBasicMaterial({
          color: 0xd8ecf7,
          transparent: true,
          opacity: 0.32,
          depthWrite: false,
        }),
      );
      m.rotation.x = -Math.PI / 2;
      m.scale.set(1, 0.65, 1);
      m.position.set(a.x - a.dir * 0.5, 0.045, a.z + (R() - 0.5) * 0.2);
      scene.add(m);
      WET.push({
        m,
        t: 0,
        x: m.position.x,
        z: m.position.z,
      });
      if (WET.length > 40) scene.remove(WET.shift().m);
    }
  }
  for (const w of WET) {
    w.t += dt;
    w.m.material.opacity = Math.max(0, 0.32 * (1 - w.t / 30));
  }
  slipCool -= dt;
  // puddles: the cleaner's (lobby floor) or debris.spill's, which carry their floor y and radius r
  if (!SLIP && slipCool < 0 && !P.sit && (P.mv || 0) > 0.7)
    for (const w of WET)
      if (w.t < 26 && Math.abs(P.y - (w.y ?? 0)) < 0.3 && Math.hypot(P.x - w.x, P.z - w.z) < (w.r ?? 0.45)) {
        SLIP = {
          t: 0,
          s: R() < 0.5 ? 1 : -1,
        };
        slipCool = 4;
        thud('punch');
        if (CLEANER && Math.abs(CLEANER.b - P.y) < 1 && Math.hypot(CLEANER.x - P.x, CLEANER.z - P.z) < 12) {
          pop(CLEANER, say2(CLEANER, 'cleaner', 'c1'));
        }
        break;
      }
  if (SLIP) {
    SLIP.t += dt;
    if (SLIP.t > 1.9) SLIP = null;
  }
}
function slipCam() {
  if (!SLIP) return null;
  const t = SLIP.t,
    u = t < 0.32 ? Math.pow(t / 0.32, 2) : t < 1.25 ? 1 : Math.max(0, 1 - (t - 1.25) / 0.6);
  return {
    dy: -1.22 * u,
    pitch: 1.05 * u,
    roll: 0.5 * u * SLIP.s,
  };
}

// the shared printer on Floor 2

export { WET, CLEANER, SLIP, slipCam, spawnCleaner, updWet };
