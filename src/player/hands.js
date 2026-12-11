// First-person hands + body: idle, walking, sipping, smoking, punch and slap animation.
import * as THREE from 'three';
import { cam, scene } from '../core/engine.js';
import { lerp } from '../core/math.js';
import { UB, gb, matc } from '../core/mesh.js';
import { state } from '../core/state.js';
import { HELD } from './held.js';
import { P } from './player.js';
import { THROWA } from './throwing.js';
import { DLG } from '../ui/dialogue.js';

// ---------- held chai / cigarette ----------
scene.add(cam);
const V = new THREE.Vector3(),
  V2 = new THREE.Vector3();

const HANDM = new THREE.MeshLambertMaterial({
  color: 0xb57a4a,
});
const chaiG = new THREE.Group(),
  glassM = new THREE.MeshLambertMaterial({
    color: 0xcfe6f2,
    emissive: 0x1d2a33,
    transparent: true,
    opacity: 0.58,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
const shardM = new THREE.MeshBasicMaterial({
  color: 0xeaf7ff,
  transparent: true,
  opacity: 0.85,
  side: THREE.DoubleSide,
});
chaiG.add(new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.026, 0.09, 16, 1, true), glassM));
{
  const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.006, 16), glassM);
  bm.position.y = -0.042;
  chaiG.add(bm);
}
{
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0345, 0.0345, 0.004, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
    }),
  );
  rim.position.y = 0.044;
  chaiG.add(rim);
  const base2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.027, 0.027, 0.008, 16),
    new THREE.MeshLambertMaterial({
      color: 0xbcd9e6,
    }),
  );
  base2.position.y = -0.041;
  chaiG.add(base2);
}
const liquid = new THREE.Mesh(
  new THREE.CylinderGeometry(0.031, 0.025, 1, 16),
  new THREE.MeshLambertMaterial({
    color: 0xa86f36,
  }),
);
chaiG.add(liquid);
const foam = new THREE.Mesh(
  new THREE.CylinderGeometry(0.0315, 0.0315, 0.002, 16),
  new THREE.MeshLambertMaterial({
    color: 0xd8b48a,
  }),
);
chaiG.add(foam);
const cigG = new THREE.Group();
const paper = new THREE.Mesh(
  new THREE.CylinderGeometry(0.0045, 0.0045, 1, 10),
  new THREE.MeshLambertMaterial({
    color: 0xf7f7f2,
  }),
);
cigG.add(paper);
{
  const fm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0047, 0.0047, 0.022, 10),
    new THREE.MeshLambertMaterial({
      color: 0xd98b3a,
    }),
  );
  fm.position.y = 0.011;
  cigG.add(fm);
}
const emberM = new THREE.MeshBasicMaterial({
    color: 0xff5a1a,
  }),
  ember = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.0046, 0.006, 10), emberM);
cigG.add(ember);
const ash = new THREE.Mesh(
  new THREE.CylinderGeometry(0.0043, 0.0043, 0.004, 10),
  new THREE.MeshLambertMaterial({
    color: 0x8a8a8a,
  }),
);
cigG.add(ash);
cigG.scale.setScalar(1.25);
chaiG.visible = cigG.visible = false;

// ---------- the player: first-person hands + body ----------

const ME = {
  skin: 0xb57a4a,
  shirt: 0x2f6fd6,
  pants: 0x2f3542,
};
function makeHand(side) {
  const g = new THREE.Group();
  cam.add(g);
  gb(g, 0, 0, -0.045, 0.08, 0.03, 0.09, ME.skin);
  gb(g, 0, 0.016, -0.05, 0.072, 0.004, 0.07, 0xa86f42);
  gb(g, 0, -0.0155, -0.047, 0.076, 0.003, 0.084, 0x9a6238);
  for (let i = 0; i < 4; i++) gb(g, side * (-0.03 + i * 0.02), 0.0175, -0.086, 0.015, 0.006, 0.012, 0x9e6640);
  gb(g, 0, 0.012, -0.004, 0.07, 0.004, 0.008, 0x9e6640);
  const fingers = [];
  for (let i = 0; i < 4; i++) {
    const p1 = new THREE.Group();
    p1.position.set(side * (-0.03 + i * 0.02), 0, -0.088);
    g.add(p1);
    gb(p1, 0, 0, -0.017, 0.017, 0.02, 0.034, ME.skin);
    const p2 = new THREE.Group();
    p2.position.z = -0.034;
    p1.add(p2);
    gb(p2, 0, 0, -0.014, 0.016, 0.018, 0.028, ME.skin);
    gb(p2, 0, 0.0095, -0.022, 0.012, 0.002, 0.01, 0xe9c3a8);
    fingers.push([p1, p2]);
  }
  const th = new THREE.Group();
  th.position.set(side * -0.042, -0.006, -0.022);
  th.rotation.y = side * 0.7;
  g.add(th);
  gb(th, 0, 0, -0.022, 0.021, 0.021, 0.044, ME.skin);
  if (side < 0) {
    gb(g, 0, 0, 0.012, 0.088, 0.04, 0.03, 0x1b1b1b);
    gb(g, 0, 0.021, 0.012, 0.04, 0.002, 0.03, 0x9ad0ff, true);
  } else gb(g, 0, 0, 0.018, 0.086, 0.036, 0.016, 0xc8ccd2);
  const fore = new THREE.Mesh(UB, matc(ME.skin));
  cam.add(fore);
  const slv = new THREE.Mesh(UB, matc(ME.shirt));
  cam.add(slv);
  return {
    g,
    fingers,
    th,
    fore,
    slv,
    side,
    elbow: new THREE.Vector3(side * 0.3, -0.48, -0.08),
    pose: {
      p: [side * 0.19, -0.31, -0.36],
      r: [-0.3, side * 0.1, -side * 1.35],
      c: 0.35,
    },
  };
}
const HR_ = makeHand(1),
  HL_ = makeHand(-1);
cam.traverse((o) => (o.castShadow = false));
HL_.g.add(chaiG);
HR_.g.add(cigG);
chaiG.position.set(0, -0.046, -0.055);
chaiG.rotation.set(0, 0, -Math.PI / 2);
cigG.position.set(-0.02, -0.032, -0.125);
cigG.rotation.set(0, 0, 0);
cam.near = 0.02;
cam.updateProjectionMatrix();
const ZV = new THREE.Vector3(0, 0, 1),
  TV = new THREE.Vector3(),
  CE = new THREE.Euler(),
  CO = new THREE.Vector3();
function applyHand(h, tp, dt, tap, snap) {
  const q = h.pose,
    k = snap ? 1 : Math.min(1, dt * 10);
  for (let i = 0; i < 3; i++) {
    q.p[i] += (tp.p[i] - q.p[i]) * k;
    q.r[i] += (tp.r[i] - q.r[i]) * k;
  }
  q.c += (tp.c - q.c) * k;
  h.g.position.set(...q.p);
  h.g.rotation.set(...q.r);
  const fc = tp.f || [0, 0, 0, 0];
  h.fingers.forEach(([a, b2], i) => {
    const c = q.c + fc[i] + (tap ? Math.max(0, Math.sin(tap + i * 1.9)) * 0.5 : 0);
    a.rotation.x = -c * 0.95;
    b2.rotation.x = -c * 1.15;
  });
  h.th.rotation.x = -(q.c + (tp.th || 0)) * 0.45;
  h.g.updateMatrix();
  TV.set(0, 0, 0.03).applyMatrix4(h.g.matrix);
  const d = TV.clone().sub(h.elbow),
    len = d.length();
  d.normalize();
  h.fore.position.copy(h.elbow).addScaledVector(d, len / 2);
  h.fore.quaternion.setFromUnitVectors(ZV, d);
  h.fore.scale.set(0.066, 0.06, len);
  h.slv.position.copy(h.elbow).addScaledVector(d, len * 0.12);
  h.slv.quaternion.copy(h.fore.quaternion);
  h.slv.scale.set(0.1, 0.095, len * 0.3);
}
const rig = new THREE.Group();
scene.add(rig);
const legL = new THREE.Group(),
  legR = new THREE.Group();
legL.position.set(-0.1, 0.84, 0.12);
legR.position.set(0.1, 0.84, 0.12);
rig.add(legL, legR);
for (const lg of [legL, legR]) {
  gb(lg, 0, -0.42, 0, 0.16, 0.84, 0.2, ME.pants);
  gb(lg, 0, -0.8, -0.04, 0.17, 0.08, 0.28, 0x1f1f1f);
}
gb(rig, 0, 1.1, 0.2, 0.44, 0.56, 0.24, ME.shirt);
gb(rig, 0, 1.1, 0.077, 0.035, 0.3, 0.012, 0x1d4ed8);
gb(rig, 0, 0.93, 0.075, 0.1, 0.13, 0.012, 0xffffff);
gb(rig, 0, 0.84, 0.17, 0.45, 0.05, 0.3, 0x3a2a1e);
{
  const sh = new THREE.Mesh(
    new THREE.CircleGeometry(0.38, 20),
    new THREE.MeshBasicMaterial({
      color: 0,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    }),
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.04;
  rig.add(sh);
}
function updPlayer(dt, t, moving) {
  rig.position.set(P.x, P.y, P.z);
  rig.rotation.y = P.yaw;
  rig.visible = !P.sit;
  const sw = Math.sin(P.bob) * 0.55 * moving;
  legL.rotation.x = sw;
  legR.rotation.x = -sw;
  const bob = Math.sin(P.bob),
    wk = moving * (P.sit ? 0 : 1),
    ch = HELD.chai,
    cg = HELD.cig;
  let R0,
    L0,
    tapR = 0,
    tapL = 0;
  if (P.sit) {
    R0 = {
      p: [0.12, -0.185, -0.43],
      r: [-0.6, 0, 0],
      c: 0.35,
    };
    L0 = {
      p: [-0.12, -0.185, -0.43],
      r: [-0.6, 0, 0],
      c: 0.35,
    };
    tapR = t * 13;
    tapL = t * 11 + 1;
  } else {
    R0 = {
      p: [0.21, -0.26 + Math.abs(bob) * -0.015 * wk, -0.34 - bob * 0.07 * wk],
      r: [-0.15, 0.15, -1.3],
      c: 0.45,
    };
    L0 = {
      p: [-0.21, -0.26 + Math.abs(bob) * -0.015 * wk, -0.34 + bob * 0.07 * wk],
      r: [-0.15, -0.15, 1.3],
      c: 0.45,
    };
  }
  const sway = Math.abs(bob) * 0.012 * wk;
  if (ch) {
    const e = ch.e || 0;
    L0 = {
      p: [lerp(-0.17, -0.04, e), lerp(-0.2, -0.155, e) - sway, lerp(-0.38, -0.24, e)],
      r: [lerp(0, 1, e), 0, Math.PI / 2],
      c: 1.25,
    };
    tapL = 0;
  }
  if (cg) {
    const e = cg.e || 0,
      rr = [lerp(0.35, Math.PI / 2 + 0.2, e), lerp(-0.25, -0.6, e), lerp(-0.8, -Math.PI, e)];
    CE.set(...rr);
    CO.set(-0.02, -0.032, -0.125).applyEuler(CE);
    const px = -0.005 - CO.x,
      py = -0.07 - CO.y,
      pz = -0.11 - CO.z;
    R0 = {
      p: [lerp(0.17, px, e), lerp(-0.2, py, e) - sway * (1 - e), lerp(-0.38, pz, e)],
      r: rr,
      c: 0.1,
      f: [0, 0, 1.1, 1.2],
      th: 0.8,
    };
    tapR = 0;
  }
  if (DLG) {
    if (!cg) R0.p[1] -= 0.04;
    if (!ch) L0.p[1] -= 0.04;
  }
  if (THROWA) {
    const right = THROWA.type == 'cig',
      u = THROWA.t < 0.16 ? THROWA.t / 0.16 : Math.max(0, 1 - (THROWA.t - 0.16) / 0.24),
      base = right ? R0 : L0,
      sg = right ? 1 : -1;
    const tp = {
      p: [
        lerp(base.p[0], sg * 0.12, u),
        lerp(base.p[1], THROWA.t < 0.1 ? -0.05 : -0.1, u),
        lerp(base.p[2], THROWA.t < 0.1 ? -0.2 : -0.6, u),
      ],
      r: base.r.map((v, i) => lerp(v, [-0.5, 0, base.r[2]][i], u)),
      c: base.c,
      f: base.f,
      th: base.th,
    };
    if (right) R0 = tp;
    else L0 = tp;
  }
  let snapR = false,
    snapL = false;
  if (state.ATK) {
    const s2 = state.ATK.hand,
      t = state.ATK.t,
      cl = (v) => Math.max(0, Math.min(1, v)),
      ease = (v) => v * v * (3 - 2 * v),
      base = s2 > 0 ? R0 : L0,
      other = s2 > 0 ? L0 : R0;
    const mix = (A, B2, u) => ({
      p: A.p.map((v, i) => lerp(v, B2.p[i], u)),
      r: A.r.map((v, i) => lerp(v, B2.r[i], u)),
      c: lerp(A.c, B2.c, u),
      th: lerp(A.th || 0, B2.th || 0, u),
      f: A.f,
    });
    let wind, strike, u1, u2, u3;
    if (state.ATK.kind == 'punch') {
      wind = {
        p: [s2 * 0.21, -0.27, -0.22],
        r: [0.25, s2 * 0.1, -s2 * 0.35],
        c: 1.75,
        th: 1.2,
      };
      strike = {
        p: [s2 * 0.035, -0.115, -0.66],
        r: [-0.08, -s2 * 0.06, -s2 * 0.08],
        c: 1.8,
        th: 1.2,
      };
      u1 = ease(cl(t / 0.07));
      u2 = ease(cl((t - 0.07) / 0.06));
      u3 = ease(cl((t - 0.18) / 0.22));
    } else {
      wind = {
        p: [s2 * 0.4, -0.06, -0.27],
        r: [0, -s2 * 0.25, -s2 * 1.35],
        c: 0.05,
        th: 0,
      };
      strike = {
        p: [-s2 * 0.2, -0.09, -0.46],
        r: [0.12, -s2 * 1.05, -s2 * 1.6],
        c: 0.08,
        th: 0,
      };
      u1 = ease(cl(t / 0.08));
      u2 = ease(cl((t - 0.08) / 0.08));
      u3 = ease(cl((t - 0.2) / 0.2));
    }
    let tp = mix(base, wind, u1);
    tp = mix(tp, strike, u2);
    tp = mix(tp, base, u3);
    if (s2 > 0) {
      R0 = tp;
      snapR = true;
    } else {
      L0 = tp;
      snapL = true;
    }
    const oh = s2 > 0 ? HELD.chai : HELD.cig;
    if (state.ATK.kind == 'punch' && !oh) {
      const w = u1 * (1 - u3),
        gd = {
          p: [-s2 * 0.12, -0.19, -0.33],
          r: [0.3, s2 * 0.2, s2 * 0.4],
          c: 1.7,
          th: 1.1,
        };
      const og = mix(other, gd, w);
      if (s2 > 0) L0 = og;
      else R0 = og;
    }
  }
  applyHand(HR_, R0, dt, tapR, snapR);
  applyHand(HL_, L0, dt, tapL, snapL);
}
function atkCam() {
  if (!state.ATK) return null;
  const t = state.ATK.t,
    w = Math.sin(Math.PI * Math.max(0, Math.min(1, (t - 0.04) / 0.3)));
  return state.ATK.kind == 'punch'
    ? {
        yaw: -state.ATK.hand * 0.045 * w,
        roll: state.ATK.hand * 0.015 * w,
        fwd: 0.07 * w,
      }
    : {
        yaw: state.ATK.hand * 0.05 * w,
        roll: -state.ATK.hand * 0.035 * w,
        fwd: 0.02 * w,
      };
}

export { V, V2, ash, atkCam, chaiG, cigG, ember, emberM, foam, glassM, liquid, paper, shardM, updPlayer };
