// The player: movement, collision, floors, sitting at your desk, context actions.
import { surf } from '../core/builders.js';
import { hitsS, lastHitCol, topUnder } from '../core/collision.js';
import { strikePerson } from '../core/combat.js';
import { $ } from '../core/dom.js';
import { cam } from '../core/engine.js';
import { JL, dz, keys } from '../core/input.js';
import { ctx } from '../core/ctx.js';
import { entityOptions, runEntityAction } from '../core/registry.js';
import { shove } from '../core/physics.js';
import { pScale } from '../core/resize.js';
import { sfx } from '../core/sfx.js';
import { ACTORS, NPCS, state } from '../core/state.js';
import { layout } from '../core/view.js';
import { SLIP, slipCam } from '../legacy/cleaner.js';
import { atkCam } from './hands.js';
import { HELD, buy } from './held.js';
import { DLG, closeDlg, placeBubble, talk } from '../ui/dialogue.js';
import { pop, toast } from '../ui/hud.js';
import { updControls } from '../ui/controls.js';
import { GUN } from './weapons.js';
import { inCar, liftRequest } from '../world/lift.js';
import { H, NF } from '../world/palette.js';

// ---------- player ----------
const P = {
  x: -5,
  y: 0,
  z: 17,
  vy: 0,
  yaw: 0,
  pitch: 0,
  vx: 0,
  vz: 0,
  speed: 0, // horizontal m/s
  ground: true,
  step: 0, // eye offset that smooths stairs and kerbs
  dip: 0, // knees bending after a landing
  dipV: 0,
  kick: 0, // recoil pitch
  lean: 0, // roll while strafing
  inside: false,
  sit: false,
  bob: 0,
  fov: 70,
};
function groundAt(x, z, y) {
  let best = -1e9;
  if (state.LIFT && x > 11.3 && x < 14.7 && z > 4.4 && z < 9.6 && state.LIFT.y <= y + 0.55)
    best = state.LIFT.y;
  for (const s of surf)
    if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) {
      const h = s.h(x, z);
      if (h <= y + 0.55 && h > best) best = h;
    }
  return best;
}
/** The person in the way of a step to (x, z), if any. You can always walk away from someone. */
function personAt(x, z, y) {
  for (const a of ACTORS) {
    if (a.st == 'down' || a.st == 'up' || a.st == 'rag' || a.ride || a.seat || Math.abs(a.b - y) > 1)
      continue;
    const d = (x - a.x) ** 2 + (z - a.z) ** 2;
    if (d < 0.3 && d < (P.x - a.x) ** 2 + (P.z - a.z) ** 2) return a;
  }
  return null;
}
const RUN = 5.2, // normal pace, m/s
  SPRINT = 8,
  GRAV = 17,
  JUMP = 5.7;
let bumpT = 0,
  bumpLine = 0;
/** Something stopped you while moving along (dx, dz): shove it, or shoulder-barge the person. */
function bump(who, dx, dz) {
  if (P.speed < 2.6 || bumpT > 0) return false;
  if (!who) {
    if (!shove(lastHitCol(), dx, dz, P.speed)) return false;
    bumpT = 0.12;
    P.vx *= 0.7;
    P.vz *= 0.7;
    return true;
  }
  bumpT = 0.5;
  if (P.speed > 6.5 && !who.noHit) {
    strikePerson(who, 'bump');
    P.shake = 0.05;
  } else {
    who.tv -= 2.5;
    who.vx += dx * P.speed * 0.35;
    who.vz += dz * P.speed * 0.35;
    if (performance.now() > bumpLine) {
      bumpLine = performance.now() + 4000;
      pop(
        who,
        ['Arre, dekh ke!', 'Oye, dhakka mat do!', 'Line mein aao bhai!', 'Aaram se!'][
          (Math.random() * 4) | 0
        ],
      );
    }
  }
  return false;
}
function move(mx, my, dt) {
  const s = Math.sin(P.yaw),
    c = Math.cos(P.yaw),
    push = Math.min(1, Math.hypot(mx, my));
  const top = (keys.ShiftLeft || keys.ShiftRight || JL.sprint) && my < 0.3 && GUN.ads < 0.3 ? SPRINT : RUN;
  const sp = top * (1 - GUN.ads * 0.45);
  const wx = (s * my + c * mx) * sp,
    wz = (c * my - s * mx) * sp;
  // momentum: quick to get going, a short slide to stop, little control in the air
  const grip = P.ground ? (push > 0.05 ? 11 : 9) : 1.6,
    k = 1 - Math.exp(-dt * grip);
  P.vx += (wx - P.vx) * k;
  P.vz += (wz - P.vz) * k;
  if (push < 0.05 && P.ground && Math.hypot(P.vx, P.vz) < 0.08) P.vx = P.vz = 0;
  bumpT -= dt;
  const n = Math.max(1, Math.ceil((Math.hypot(P.vx, P.vz) * dt) / 0.14)),
    h = dt / n,
    stuck = hitsS(P.x, P.z, P.y); // spawned or landed inside something: let the player walk out
  for (let i = 0; i < n; i++) {
    for (const ax of ['x', 'z']) {
      const v = ax === 'x' ? P.vx : P.vz;
      if (!v) continue;
      const nx = P.x + (ax === 'x' ? v * h : 0),
        nz = P.z + (ax === 'z' ? v * h : 0);
      const who = personAt(nx, nz, P.y);
      if (who || (!stuck && hitsS(nx, nz, P.y))) {
        const l = Math.hypot(P.vx, P.vz) || 1;
        if (!bump(who, P.vx / l, P.vz / l)) {
          if (ax === 'x') P.vx = 0;
          else P.vz = 0;
        }
      } else {
        P.x = nx;
        P.z = nz;
      }
    }
  }
  P.speed = Math.hypot(P.vx, P.vz);
  // floors, kerbs, stairs, tops of things
  const lift = inCar(),
    g = Math.max(groundAt(P.x, P.z, P.y), lift ? -1e9 : topUnder(P.x, P.z, P.y));
  if (P.vy <= 0 && P.y - g < (P.ground ? 0.32 : 0.02)) {
    const d = g - P.y;
    if (!lift) P.step = Math.max(-0.5, Math.min(0.5, P.step - d));
    if (!P.ground) land(-P.vy);
    P.y = g;
    P.vy = 0;
    P.ground = true;
  } else {
    P.ground = false;
    P.vy -= GRAV * dt;
    if (P.vy > 0 && hitsS(P.x, P.z, P.y + P.vy * dt + 0.12) && !stuck) P.vy = 0; // bumped your head
    P.y += P.vy * dt;
    if (P.y < g) {
      land(-P.vy);
      P.y = g;
      P.vy = 0;
      P.ground = true;
    }
  }
  if (lift) P.y = Math.max(P.y, state.LIFT.y);
  if (P.y < -5) Object.assign(P, { x: -5, y: 0, z: 17, vx: 0, vy: 0, vz: 0 });
  P.step *= Math.exp(-dt * 13);
  P.dipV += (-P.dip * 190 - P.dipV * 20) * dt;
  P.dip += P.dipV * dt;
  P.lean += ((P.vx * c - P.vz * s) * 0.0022 - P.lean) * Math.min(1, dt * 8);
  const was = Math.floor(P.bob / Math.PI);
  if (P.ground) P.bob += P.speed * dt * (P.speed > 6 ? 1.75 : 2.05);
  if (P.ground && P.speed > 0.6 && Math.floor(P.bob / Math.PI) !== was) footstep();
  P.mv = P.ground ? Math.min(1, P.speed / RUN) : 0.2;
}
function land(v) {
  if (v < 1.5) return;
  P.dipV += Math.min(3.2, v * 0.32);
  footstep(Math.min(3, v / 3));
}
function jump() {
  if (!P.ground || P.sit || DLG || SLIP) return;
  P.vy = JUMP;
  P.ground = false;
  P.dipV -= 0.5;
  footstep(0.7);
}
/** Shoes on carpet, tiles, tar or grass. */
function footstep(k = 1) {
  const hard = P.inside ? P.y < 1 : Math.abs(P.z) < 40 && P.z > 8;
  const g = (0.05 + Math.min(1, P.speed / SPRINT) * 0.07) * k;
  sfx.burst(null, { sec: 0.09, freq: hard ? 950 : 420, gain: g, shape: 5 });
  if (hard) sfx.burst(null, { sec: 0.03, freq: 2600, type: 'highpass', gain: g * 0.35, shape: 3 });
}
let OPTS = [],
  NEARN = null;
function doAct(a) {
  if (!a) return;
  if (a == 'sit' || a == 'stand') toggleSit();
  else if (a == 'tab') nextTab();
  else if (a == 'chai' || a == 'cig') buy(a);
  else if (a == 'talk' && NEARN) talk(NEARN);
  else if (a == 'call') {
    const f = Math.round(P.y / H);
    liftRequest(f);
    toast(
      'Lift aa rahi hai… abhi ' + (state.LIFT.floor ? 'floor ' + state.LIFT.floor : 'ground') + ' pe hai',
    );
  } else if (a.startsWith('lf')) liftRequest(+a.slice(2));
  else if (a.startsWith('ent:')) runEntityAction(ctx, a);
}
function options() {
  const o = [];
  if (DLG) return o;
  if (P.sit) {
    o.push(['stand', 'Stand up']);
    o.push(['tab', 'Next tab']);
    return o;
  }
  if (nearSeat()) o.push(['sit', 'Sit']);
  const atT = state.TAPRI && Math.hypot(P.x - state.TAPRI.x, P.z - state.TAPRI.z) < 2.4 && P.y < 0.5;
  if (atT && !options.greeted && performance.now() - (options.gt || 0) > 20000) {
    options.greeted = 1;
    options.gt = performance.now();
    toast('Bhaiya: "Haan saab, kya doon? Chai ya sutta?"');
  }
  if (!atT) options.greeted = 0;
  if (atT) {
    if (!HELD.chai) o.push(['chai', 'Buy chai · ₹10']);
    if (!HELD.cig) o.push(['cig', 'Buy cigarette · ₹20']);
  }
  if (inCar()) {
    for (let f = 0; f < NF; f++)
      if (f !== state.LIFT.floor || state.LIFT.st !== 'open') o.push(['lf' + f, f ? 'Floor ' + f : 'Ground']);
    return o;
  }
  {
    const f = Math.round(P.y / H);
    if (
      state.LIFT &&
      Math.abs(P.y - f * H) < 0.3 &&
      P.x > 9.3 &&
      P.x < 11.1 &&
      P.z > 5.3 &&
      P.z < 8.7 &&
      !(state.LIFT.floor == f && state.LIFT.doors > 0.5)
    )
      o.push([
        'call',
        state.LIFT.q.includes(f) || (state.LIFT.st == 'moving' && state.LIFT.tgt == f)
          ? 'Lift coming…'
          : 'Call lift',
      ]);
  }
  o.push(...entityOptions(ctx));
  NEARN = null;
  let bd = 2;
  for (const n of NPCS) {
    const d = Math.hypot(P.x - n.x, P.z - n.z);
    if (d < bd && Math.abs(P.y - n.b) < 0.6) {
      bd = d;
      NEARN = n;
    }
  }
  if (NEARN) o.push(['talk', 'Talk to ' + NEARN.name]);
  return o;
}
function nearSeat() {
  return (
    state.SEAT &&
    Math.hypot(P.x - state.SEAT.x, P.z - state.SEAT.z) < 1.7 &&
    Math.abs(P.y - state.SEAT.b) < 0.6
  );
}
function nextTab() {
  if (!P.sit) return;
  state.myScreen.tab = (state.myScreen.tab + 1) % 3;
  state.myScreen.tabT = 0;
  if (state.myScreen.tab == 0) state.myScreen.typed = 0;
}
function toggleSit() {
  if (!state.SEAT) return;
  if (P.sit) {
    P.sit = false;
    P.x = state.SEAT.x;
    P.z = state.SEAT.z + 0.7;
    P.y = state.SEAT.b;
    P.pitch = 0;
  } else if (nearSeat()) {
    P.sit = true;
    P.vx = P.vz = P.speed = 0;
    P.yaw = 0;
    P.pitch = -0.08;
    state.myScreen.typed = 0;
    state.myScreen.tab = 0;
    state.myScreen.tabT = 0;
  }
  layout();
}
function update(dt) {
  if (keys.ArrowLeft) P.yaw += 1.4 * dt;
  if (keys.ArrowRight) P.yaw -= 1.4 * dt;
  P.pitch = Math.max(-1.35, Math.min(1.35, P.pitch));
  let tx, tyy, tz;
  if (P.sit) {
    P.yaw = Math.max(-1, Math.min(1, P.yaw));
    tx = state.SEAT.x;
    tyy = state.SEAT.b + 1.2;
    tz = state.SEAT.z - 0.12;
    P.fov += (58 - P.fov) * Math.min(1, dt * 4);
  } else {
    let mx = DLG || SLIP ? 0 : dz(JL.x),
      my = DLG || SLIP ? 0 : dz(JL.y);
    if (!SLIP) {
      if (keys.KeyW || keys.ArrowUp) my -= 1;
      if (keys.KeyS || keys.ArrowDown) my += 1;
      if (keys.KeyA) mx -= 1;
      if (keys.KeyD) mx += 1;
    }
    const m = Math.hypot(mx, my);
    if (m > 1) {
      mx /= m;
      my /= m;
    }
    move(mx, my, dt);
    const sc = slipCam(),
      ac = atkCam();
    tx = P.x;
    const amp = Math.min(1.25, P.speed / RUN) * (1 - GUN.ads * 0.7);
    tyy =
      P.y + 1.6 + P.step - P.dip - Math.abs(Math.sin(P.bob)) * 0.055 * amp + 0.02 * amp + (sc ? sc.dy : 0);
    tz = P.z;
    {
      const side = Math.cos(P.bob) * 0.022 * amp;
      tx += Math.cos(P.yaw) * side;
      tz -= Math.sin(P.yaw) * side;
    }
    if (ac) {
      tx -= Math.sin(P.yaw) * ac.fwd;
      tz -= Math.cos(P.yaw) * ac.fwd;
    }
    const f = 70 + Math.max(0, P.speed - RUN) * 2.2 - GUN.ads * 24;
    P.fov += (f - P.fov) * Math.min(1, dt * (GUN.ads > 0.05 ? 14 : 5));
  }
  const k = P.sit ? Math.min(1, dt * 5) : 1;
  cam.position.x += (tx - cam.position.x) * k;
  cam.position.y += (tyy - cam.position.y) * k;
  cam.position.z += (tz - cam.position.z) * k;
  P.shake = Math.max(0, (P.shake || 0) - dt * 0.4);
  P.kick *= Math.exp(-dt * 9);
  {
    const sc = slipCam(),
      ac = atkCam();
    cam.rotation.set(
      P.pitch + P.kick + (sc ? sc.pitch : 0) + (Math.random() - 0.5) * P.shake,
      P.yaw + (ac ? ac.yaw : 0) + (Math.random() - 0.5) * P.shake,
      (sc ? sc.roll : 0) + (ac ? ac.roll : 0) - P.lean,
    );
  }
  if (Math.abs(cam.fov - P.fov) > 0.05) {
    cam.fov = P.fov;
    cam.updateProjectionMatrix();
    pScale();
  }
  const inB = Math.abs(P.x) < 15 && Math.abs(P.z) < 10,
    onStairs = inB && P.x > 11 && P.z > -6 && P.z < 4;
  const fi = Math.max(0, Math.min(3, Math.round(P.y / 4)));
  const txt = inCar()
    ? 'LIFT · ' + (state.LIFT.floor ? state.LIFT.floor : 'G')
    : !inB
      ? wayBack()
      : onStairs && Math.abs(P.y - fi * 4) > 0.3
        ? 'STAIRS'
        : 'FLOOR ' + (fi ? fi : 'G');
  if ($('fl').textContent !== txt) $('fl').textContent = txt;
  OPTS = options();
  updControls(OPTS);
  placeBubble();
  if (DLG && Math.hypot(P.x - DLG.n.x, P.z - DLG.n.z) > 3.2) closeDlg();
}

/** Where you are outdoors; far away also how to get back: "OFFICE ↖ 240 m". */
function wayBack() {
  const d = Math.hypot(P.x, P.z);
  if (d < 70) return 'OUTSIDE';
  const a = Math.atan2(P.x, P.z) - P.yaw; // 0: straight ahead, counter-clockwise
  return `OFFICE ${'↑↖←↙↓↘→↗'[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8]} ${Math.round(d / 10) * 10} m`;
}

// ---------- loop ----------

export { OPTS, P, doAct, jump, nextTab, update };
