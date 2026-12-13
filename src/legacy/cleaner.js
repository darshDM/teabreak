// Housekeeping bhaiya mops the lobby; wet floor makes you slip (to be migrated to entities).
import * as THREE from 'three';
import { actorFrom, makeBody } from '../core/actors.js';
import { thud } from '../core/audio.js';
import { scene } from '../core/engine.js';
import { R } from '../core/math.js';
import { gb } from '../core/mesh.js';
import { say2 } from '../core/reactions.js';
import { MOS } from './mosquito.js';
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
  const P2 = makeBody(c, {
    noBadge: 1,
    extra: (body) => {
      const m = new THREE.Group();
      m.position.set(0.24, 0, 0.38);
      body.add(m);
      const st = gb(m, 0, 0.62, 0, 0.03, 1.3, 0.03, 0x8b5a2b);
      st.rotation.x = 0.38;
      gb(m, 0, 0.04, 0.25, 0.34, 0.05, 0.12, 0xd1d5db);
      body.userData.mop = m;
    },
  });
  const a = actorFrom(P2, -11, 0, 3, Math.PI / 2, 2, c, {
    noBadge: 1,
  });
  Object.assign(a, {
    kind: 'walk',
    dir: 1,
    sp: 0.55,
    x0: -12.2,
    x1: 8,
    ph: 0,
    mop: P2.body.userData.mop,
    lastWet: -99,
  });
  LIFE.push(a);
  CLEANER = a;
}
function updWet(dt) {
  const a = CLEANER;
  if (a && a.st == 'ok') {
    if (a.mop) a.mop.rotation.y = Math.sin(MOS.t * 3) * 0.5;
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
          CLEANER.saidT = 0;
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
