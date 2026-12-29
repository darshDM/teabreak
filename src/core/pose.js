// How people move: a rig of bones and the poses written into it every frame.
// Walking is worked out from the feet up. Each foot is planted on the ground while it carries weight and
// swings forward when it does not; the legs reach for the feet (two-bone IK), the hips ride on top and the
// arms counter-swing. So the stride always matches the speed, whatever moves the person.
import * as THREE from 'three';
import { ENV } from './env.js';
import { ANKLE, BONES, FORE, HIP, SHIN, THIGH, UPPER } from '../world/figure.js';

const { sin, cos, PI, max, min, abs, hypot } = Math;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;
const DOWN = new THREE.Vector3(0, -1, 0);
const LEG0 = [0.09, ANKLE + SHIN + THIGH - HIP, 0], // hip joint from the hips bone
  ARM0 = [0.185, 1.405, 0]; // shoulder in bind space
const SPINE_Y = 1.08;

/** Skeleton as plain Object3Ds under a root. The mesh is added when the person is first seen. */
export function makeRig() {
  const root = new THREE.Group(),
    body = new THREE.Group(), // tips over in a fall
    by = {},
    bones = [];
  root.add(body);
  for (const [name, par, x, y, z] of BONES) {
    const b = new THREE.Bone(),
      q = par ? BONES.find((r) => r[0] === par) : [0, 0, 0, 0, 0];
    b.position.set(x - q[2], y - q[3], z - q[4]);
    (par ? by[par] : body).add(b);
    by[name] = b;
    bones.push(b);
  }
  const pair = (n) => [by[n + 'l'], by[n + 'r']];
  return {
    root,
    body,
    bones,
    hips: by.hips,
    spine: by.spine,
    head: by.head,
    arms: pair('arm'),
    elbows: pair('elbow'),
    hands: pair('hand'),
    legs: pair('leg'),
    knees: pair('knee'),
    feet: pair('foot'),
  };
}

const n = new THREE.Vector3(),
  p = new THREE.Vector3(),
  d1 = new THREE.Vector3(),
  d2 = new THREE.Vector3(),
  v = new THREE.Vector3(),
  qa = new THREE.Quaternion(),
  qb = new THREE.Quaternion(),
  qc = new THREE.Quaternion(),
  E = new THREE.Euler();
/** Bend bones A and B so B's end reaches t (relative to A's joint, in A's parent space); pole = where the joint points. */
function ik(A, B, t, pole, L1, L2, w = 1) {
  const D = clamp(t.length(), 0.08, (L1 + L2) * 0.9985);
  n.copy(t).normalize();
  const a = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
  p.copy(pole).addScaledVector(n, -pole.dot(n)).normalize();
  d1.copy(n).multiplyScalar(cos(a)).addScaledVector(p, sin(a));
  d2.copy(n).multiplyScalar(D).addScaledVector(d1, -L1).normalize();
  qa.setFromUnitVectors(DOWN, d1);
  qb.setFromUnitVectors(DOWN, d2).premultiply(qc.copy(qa).invert());
  if (w >= 1) {
    A.quaternion.copy(qa);
    B.quaternion.copy(qb);
  } else {
    A.quaternion.slerp(qa, w);
    B.quaternion.slerp(qb, w);
  }
}
const tgt = new THREE.Vector3(),
  pole = new THREE.Vector3();
/** Put hand i (0 left, 1 right) at a point given in upright body space (metres, x mirrored: + = outwards). */
function reach(a, i, x, y, z, w = 1, up = 0) {
  const s = i ? 1 : -1;
  tgt.set(s * (x - ARM0[0]), y - ARM0[1], z);
  pole.set(s * (0.45 + up), up ? up : -1, -0.35);
  ik(a.arms[i], a.elbows[i], tgt, pole, UPPER, FORE + 0.03, w);
}
/** Turn hand i: pitch, yaw (palm), roll. */
const turnHand = (a, i, x, y, z = 0, w = 1) => {
  const s = i ? 1 : -1;
  a.hands[i].quaternion.slerp(qc.setFromEuler(E.set(x, y * s, z * s, 'XYZ')), w);
};
/** Foot i on the ground at (x, y, z) in root space, toes turned out by `out`, heel raised by `pitch`. */
function plant(a, i, x, y, z, pitch, out) {
  const h = a.hips,
    s = i ? 1 : -1;
  qc.copy(h.quaternion).invert();
  tgt.set(x, y, z).sub(h.position).applyQuaternion(qc);
  tgt.x -= s * LEG0[0];
  tgt.y -= LEG0[1];
  pole.set(s * 0.12, 0, 1).applyQuaternion(qc);
  ik(a.legs[i], a.knees[i], tgt, pole, THIGH, SHIN);
  qa.copy(h.quaternion).multiply(a.legs[i].quaternion).multiply(a.knees[i].quaternion).invert();
  a.feet[i].quaternion.copy(qa.multiply(qb.setFromEuler(E.set(pitch, s * out, 0, 'YXZ'))));
}

/** Remember the current pose and glide from it into whatever is posed next. */
export function crossfade(a, sec = 0.25) {
  const f = a.fade || (a.fade = { q: a.bones.map(() => new THREE.Quaternion()), p: new THREE.Vector3() });
  a.bones.forEach((b, i) => f.q[i].copy(b.quaternion));
  f.p.copy(a.hips.position);
  f.t = 0;
  f.sec = sec;
}
function fade(a, dt) {
  const f = a.fade;
  if (!f || f.t >= f.sec) return;
  f.t += dt;
  const w = 1 - smooth(0, 1, f.t / f.sec);
  a.bones.forEach((b, i) => b.quaternion.slerp(f.q[i], w));
  a.hips.position.lerp(f.p, w);
}

// ---------- the pieces of a pose ----------
/** Legs and trunk for standing, walking and running. Speed and direction come from a.mv. */
function stride(a, dt) {
  const m = a.mv,
    sp = hypot(m.f, m.s),
    turn = min(1.2, abs(m.turn)) * 0.3,
    run = smooth(2.1, 3.4, sp),
    k = smooth(0.04, 0.75, sp + turn);
  const L = run ? mix(0.82 + 0.3 * sp, 1.2 + 0.36 * sp, run) : 0.82 + 0.3 * sp; // metres per two steps
  a.ph = (a.ph + ((sp + turn) * dt) / L) % 1;
  const stance = mix(0.61, 0.36, run),
    S = stance * L * smooth(0, 0.5, sp),
    fx = sp > 0.01 ? m.s / sp : 0,
    fz = sp > 0.01 ? m.f / sp : 1;
  const c1 = cos(a.ph * 2 * PI),
    s1 = sin(a.ph * 2 * PI),
    c2 = cos((a.ph - run * 0.18) * 4 * PI);
  // idle: the weight rests on one leg, then the other
  a.shift += ((sin(a.life * 0.21 + a.seed * 7) > 0 ? 1 : -1) - a.shift) * min(1, dt * 1.4);
  const idle = (1 - k) * (1 - (a.squat || 0)),
    sh = a.shift * idle,
    breath = sin(a.life * 1.7 + a.seed * 5),
    squat = a.squat || 0,
    lean = 0.02 + 0.05 * k + 0.13 * run + clamp(m.acc * 0.03, -0.12, 0.12);
  const H = a.hips;
  H.position.set(
    sh * 0.024 - s1 * 0.016 * k,
    HIP - 0.008 - 0.022 * k - 0.02 * run - abs(sh) * 0.007 - c2 * k * mix(0.014, 0.032, run) - squat * 0.46,
    0.01 - squat * 0.12,
  );
  H.rotation.set(
    lean * 0.4 + squat * 0.35,
    c1 * (0.1 + 0.06 * run) * k * fz + a.shift * 0.05 * idle,
    s1 * 0.035 * k - sh * 0.055,
  );
  a.spine.rotation.set(
    lean * 0.6 + 0.012 * breath + squat * 0.55,
    -c1 * (0.2 + 0.14 * run) * k * fz - a.shift * 0.04 * idle,
    -s1 * 0.04 * k + sh * 0.07,
  );
  a.spine.scale.setScalar(1);
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1,
      ph = (a.ph + i * 0.5) % 1;
    let along,
      y = ANKLE,
      pitch;
    if (ph < stance) {
      const u = ph / stance; // on the ground, moving back under the body
      along = (0.5 - u) * S;
      const heel = smooth(0.55, 1, u);
      pitch = -0.3 * (1 - smooth(0, 0.2, u)) * (1 - run) + heel * (0.75 + 0.3 * run);
      y += heel * 0.075 + 0.02 * (1 - smooth(0, 0.2, u)) * (1 - run);
      along += heel * 0.045;
    } else {
      const u = (ph - stance) / (1 - stance),
        e = u * u * (3 - 2 * u); // in the air, swinging through
      along = (e - 0.5) * S + 0.045 * (1 - e);
      const lift = sin(PI * min(1, u * 1.08));
      y += 0.075 * (1 - smooth(0, 0.6, u)) + max(0, lift) * mix(0.045, 0.2, run) + 0.02 * u * (1 - run);
      pitch = mix(0.75 + 0.3 * run, -0.3 * (1 - run), smooth(0.05, 0.9, u));
    }
    const w = mix(0.105 + 0.02 * squat, 0.075 - 0.02 * run, k),
      stag = i ? a.stag : -a.stag;
    plant(
      a,
      i,
      s * w + fx * along * k,
      mix(ANKLE, y, k),
      fz * along * k + stag * (1 - k),
      pitch * k * (fz < -0.3 ? -0.4 : 1),
      0.16 - 0.08 * k,
    );
    // arms swing against the legs, elbows lag behind
    const sw = cos((ph - 0.03) * 2 * PI) * fz,
      amp = mix(0.31, 0.72, run) * k;
    a.arms[i].rotation.set(
      sw * amp - 0.1 * k * (1 - run) - 0.02 + run * 0.15 + lean * -0.5,
      0,
      s * (0.09 + 0.05 * run + 0.01 * breath) - sh * 0.05,
    );
    a.elbows[i].rotation.set(-0.2 - 0.16 * k - max(0, -sw) * 0.35 * k - run * (1.15 - sw * 0.25), 0, 0);
    a.hands[i].rotation.set(-0.08, 0, s * -0.05);
  }
}
/** Sitting on something whose hips are at height y; the feet stay on the floor in front. */
function sit(a, y, z = -0.05) {
  const t = a.life + a.seed * 20,
    lean = sin(t * 0.13) * 0.05;
  a.hips.position.set(sin(t * 0.17) * 0.012, y, z);
  a.hips.rotation.set(-0.1 + lean * 0.4, 0, 0);
  a.spine.rotation.set(0.14 + lean + 0.012 * sin(t * 1.7), sin(t * 0.21) * 0.06, 0);
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1;
    plant(a, i, s * (0.11 + 0.03 * a.seed), ANKLE, 0.32 + 0.05 * s * (a.seed - 0.5), 0, 0.12);
  }
}
/** Seconds into the current small action (0..1 envelope): one happens every `every` seconds. */
const now = (a, every, len, off = 0) => {
  const t = (a.life + a.seed * 31 + off) % every;
  return t > len ? 0 : smooth(0, 0.18, t / len) * (1 - smooth(0.82, 1, t / len));
};
/** What the hands do while standing about. */
function hands(a) {
  const t = a.life + a.seed * 10,
    b = sin(a.life * 1.7 + a.seed * 5) * 0.004;
  if (a.held) {
    // a glass of chai or a cigarette in the right hand, up to the mouth now and then
    const sip = now(a, a.held === 'cig' ? 7 : 9, 2.2);
    reach(a, 1, mix(0.16, 0.035, sip), mix(1.13, 1.515, sip) + b, mix(0.27, 0.17, sip));
    turnHand(a, 1, mix(-0.1, -0.5, sip), 0.5, 0);
  }
  if (a.spd > 0.3) return;
  const w = a.still ?? 1;
  switch (a.habit) {
    case 'fold': // arms crossed
      reach(a, 0, -0.03, 1.2 + b, 0.2, w, 0.25);
      reach(a, 1, -0.02, 1.165 + b, 0.165, w, 0.25);
      turnHand(a, 0, 0.55, -1.4, 0, w);
      turnHand(a, 1, 0.35, -1.4, 0, w);
      break;
    case 'waist': // hands on hips
      for (const i of [0, 1]) {
        reach(a, i, 0.17, 1.03, 0.03, w, 0.6);
        turnHand(a, i, 0.3, 0, -0.9, w);
      }
      break;
    case 'back': // hands clasped behind
      for (const i of [0, 1]) reach(a, i, 0.015, 1.0, -0.155, w);
      break;
    case 'phone':
      reach(a, 1, 0.075, 1.22 + b, 0.27, w);
      turnHand(a, 1, -0.5, -0.8, 0.2, w);
      break;
    case 'cook': // busy over a counter
      for (const i of [0, 1])
        reach(
          a,
          i,
          0.12 + 0.05 * sin(t * 2.1 + i * 2),
          1.09 + 0.03 * sin(t * 3.3 + i),
          0.33 + 0.05 * sin(t * 2.7 + i * 3),
        );
      break;
    case 'talk': {
      // hands help the story along
      for (const i of a.held ? [0] : [0, 1]) {
        const g = now(a, 5.5, 2.6, i * 2.1) * w;
        if (g) {
          reach(a, i, 0.17 + 0.05 * sin(t * 3 + i), 1.17 + 0.05 * sin(t * 4.3 + i * 2), 0.29, g);
          turnHand(a, i, -0.3, -0.9 + 0.4 * sin(t * 4.3), 0, g);
        }
      }
      break;
    }
  }
}
/** Named poses an entity can ask for: actor.pose = 'beg' | 'flap' | 'cower' | null */
function act(a) {
  const t = a.life;
  if (a.pose === 'beg')
    for (const i of [0, 1]) {
      reach(a, i, 0.012, 1.3 + sin(t * 9) * 0.012, 0.24);
      turnHand(a, i, -0.9, 0, 0);
    }
  else if (a.pose === 'flap')
    for (const i of [0, 1])
      reach(a, i, 0.22 + 0.1 * sin(t * 19 + i * 3), 1.78 + 0.1 * sin(t * 22 + i * 3), 0.12, 1, 0.5);
  if (a.pose === 'beg') a.spine.rotation.x += 0.16;
  const c = a.squat || 0;
  if (c > 0.05 && a.st === 'ok') for (const i of [0, 1]) reach(a, i, 0.06, 1.72, 0.05, c, 0.6);
}
/** Head: glances about in quick, settled moves, or keeps its eyes on (yaw, pitch) of interest. */
function look(a, dt, yaw, pitch, keen) {
  a.glance -= dt;
  if (a.glance < 0) {
    a.glance = 1.2 + Math.random() * 3.5;
    a.gy = a.spd > 0.3 ? (Math.random() - 0.5) * 0.5 : (Math.random() - 0.5) * 1.3;
    a.gp = (Math.random() - 0.4) * 0.22;
  }
  let y = keen ? yaw : a.gy,
    x = keen ? pitch : a.gp;
  if (!keen && a.habit === 'phone' && a.spd < 0.3) [y, x] = [0.1, 0.48];
  if (!keen && a.seat) [y, x] = [a.gy * 0.35, 0.12];
  const q = 1 - Math.exp(-dt * (keen ? 7 : 5));
  a.ly += (y - a.ly) * q;
  a.lp += (x - a.lp) * q;
  // the shoulders follow a little, the head cancels what the trunk does
  a.spine.rotation.y += a.ly * 0.22;
  a.head.rotation.set(
    a.lp - a.spine.rotation.x * 0.75 - a.hips.rotation.x * 0.7 + a.hpi,
    a.ly * 0.78 - (a.spine.rotation.y - a.ly * 0.22) * 0.9 - a.hips.rotation.y * 0.9 + a.hy,
    -a.spine.rotation.z * 0.8 - a.hips.rotation.z * 0.6,
  );
}

/**
 * Pose person a for this frame. keen = { yaw, pitch } of the player's face when they are looking at you.
 * a.st: ok | hit | up. (Ragdolls are posed by physics.)
 */
export function pose(a, dt, keen) {
  a.life += dt;
  const scared = a.noPanic
    ? 0
    : ENV.uPanic.value *
      smooth(24, 12, hypot(a.x - ENV.uPanicPos.value.x, a.z - ENV.uPanicPos.value.z)) *
      (abs(a.b - ENV.uPanicPos.value.y) < 2.2 ? 1 : 0);
  const want = max(a.pose === 'cower' ? 1 : 0, a.spd > 0.4 || a.seat ? 0 : smooth(0, 0.5, scared) * 0.8);
  a.squat += (want - a.squat) * min(1, dt * 9);
  if (a.st === 'up') {
    // push up from the floor: a deep crouch that straightens
    const u = clamp(a.t / a.upT),
      c = 1 - smooth(0.35, 1, u),
      h = smooth(0, 0.3, u) * (1 - smooth(0.45, 0.75, u));
    a.squat = c * 1.25;
    stride(a, dt);
    a.spine.rotation.x += c * 0.25;
    reach(a, 1, 0.26, 0.62, 0.2, h);
    reach(a, 0, 0.12, 0.95, 0.24, h);
  } else if (a.ride) {
    sit(a, a.ride.y, a.ride.z);
    a.spine.rotation.set(a.ride.lean ?? 0.1, 0, 0);
    a.hips.rotation.set(0, 0, 0);
    for (const i of [0, 1]) {
      const s = i ? 1 : -1;
      plant(a, i, s * a.ride.feet[0], a.ride.feet[1], a.ride.feet[2], 0, 0.1);
      reach(a, i, ...a.ride.bars);
      turnHand(a, i, -0.9, 0, 0);
    }
  } else if (a.seat) {
    sit(a, a.seat.y);
    const t = a.life * 9 + a.seed * 50,
      typing = sin(a.life * 0.35 + a.seed * 9) > -0.5;
    for (const i of [0, 1]) {
      reach(
        a,
        i,
        0.1 + 0.012 * sin(t * 0.37 + i * 2),
        a.seat.desk + (typing ? 0.012 * max(0, sin(t * 1.7 + i * 2.3)) : 0),
        a.seat.reach,
      );
      turnHand(a, i, -0.15 + (typing ? 0.12 * sin(t * 2.3 + i * 1.7) : 0), 1.35, 0);
    }
  } else {
    stride(a, dt);
    if (a.st === 'ok') {
      a.still = 1 - smooth(0.05, 0.3, a.spd);
      if (a.pose || a.squat > 0.05) act(a);
      else hands(a);
    }
  }
  // blows: the trunk whips back on a spring, arms fly up
  a.hips.rotation.x += clamp(a.tilt, -0.9, 0.5) * 0.35;
  a.spine.rotation.x += clamp(a.tilt, -0.9, 0.5) * 0.75;
  if (a.flail > 0.02)
    for (const i of [0, 1])
      reach(
        a,
        i,
        0.42 + 0.08 * sin(a.t * 25 + i * 2),
        1.5 + 0.1 * sin(a.t * 21 + i * 3),
        0.24,
        smooth(0, 0.5, a.flail),
        0.3,
      );
  look(a, dt, keen ? keen.yaw : 0, keen ? keen.pitch : 0, !!keen);
  if (a.busy) a.busy(a, dt); // props with their own ideas (the mop)
  fade(a, dt);
}
export { reach, turnHand };
