// The player: movement, collision, floors, sitting at your desk, context actions.
import { say } from '../core/audio.js';
import { surf } from '../core/builders.js';
import { hitsS } from '../core/collision.js';
import { $ } from '../core/dom.js';
import { cam, sun } from '../core/engine.js';
import { JL, JR, SENS, curve, dz, keys, si } from '../core/input.js';
import { pScale } from '../core/resize.js';
import { ACTORS, NPCS, state } from '../core/state.js';
import { layout } from '../core/view.js';
import { SLIP, slipCam } from '../legacy/cleaner.js';
import { PRN, printJob } from '../legacy/printer.js';
import { atkCam } from './hands.js';
import { HELD, buy } from './held.js';
import { DLG, closeDlg, placeBubble, talk } from '../ui/dialogue.js';
import { toast } from '../ui/hud.js';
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
  yr: 0,
  pr: 0,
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
function hits(x, z, y) {
  if (hitsS(x, z, y)) return true;
  for (const a of ACTORS) {
    if (a.st == 'down' || a.st == 'up' || Math.abs(a.b - y) > 1) continue;
    if ((x - a.x) ** 2 + (z - a.z) ** 2 < 0.3) return true;
  }
  return false;
}
let OPTS = [],
  NEARN = null,
  optSig = '';
const acts = $('acts');
acts.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) doAct(b.dataset.a);
});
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
  else if (a == 'print') printJob();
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
    say('Haan saab, kya doon? Chai ya sutta?', 'Bhaiya');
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
  if (Math.abs(P.y - PRN.b) < 0.4 && Math.hypot(P.x - PRN.x, P.z - PRN.z) < 1.6)
    o.push(['print', PRN.st == 'jam' ? 'Print (jammed)' : PRN.st == 'busy' ? 'Printing…' : 'Print']);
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
    P.yaw = 0;
    P.pitch = -0.08;
    state.myScreen.typed = 0;
    state.myScreen.tab = 0;
    state.myScreen.tabT = 0;
  }
  layout();
}
function update(dt) {
  const sens = SENS[si][1],
    lx = dz(JR.x),
    ly = dz(JR.y);
  const ty = -curve(lx) * 1.7 * sens,
    tp = -curve(ly) * 1.15 * sens,
    sm = Math.min(1, dt * 7);
  P.yr += (ty - P.yr) * sm;
  P.pr += (tp - P.pr) * sm;
  P.yaw += P.yr * dt;
  P.pitch += P.pr * dt;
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
    const sp = (keys.ShiftLeft ? 6 : 3.8) * dt,
      s = Math.sin(P.yaw),
      c = Math.cos(P.yaw),
      f = -my;
    const dx = (-s * f + c * mx) * sp,
      dzz = (-c * f - s * mx) * sp;
    if (!hits(P.x + dx, P.z, P.y)) P.x += dx;
    if (!hits(P.x, P.z + dzz, P.y)) P.z += dzz;
    P.x = Math.max(-47, Math.min(47, P.x));
    P.z = Math.max(-43, Math.min(52, P.z));
    const g = groundAt(P.x, P.z, P.y);
    if (P.y - g < 0.25 && P.vy <= 0) {
      P.y = g;
      P.vy = 0;
    } else {
      P.vy -= 22 * dt;
      P.y += P.vy * dt;
      if (P.y < g) {
        P.y = g;
        P.vy = 0;
      }
    }
    if (inCar()) P.y = Math.max(P.y, state.LIFT.y);
    if (P.y < -5) {
      P.x = -5;
      P.y = 0;
      P.z = 17;
      P.vy = 0;
    }
    const moving = Math.min(1, Math.hypot(mx, my));
    P.bob += dt * 9 * moving;
    P.mv = moving;
    const sc = slipCam(),
      ac = atkCam();
    tx = P.x;
    tyy = P.y + 1.6 + Math.sin(P.bob) * 0.04 * moving + (sc ? sc.dy : 0);
    tz = P.z;
    if (ac) {
      tx -= Math.sin(P.yaw) * ac.fwd;
      tz -= Math.cos(P.yaw) * ac.fwd;
    }
    P.fov += (70 - P.fov) * Math.min(1, dt * 4);
  }
  const k = P.sit ? Math.min(1, dt * 5) : 1;
  cam.position.x += (tx - cam.position.x) * k;
  cam.position.y += (tyy - cam.position.y) * k;
  cam.position.z += (tz - cam.position.z) * k;
  sun.position.set(P.x + 30, P.y + 70, P.z + 25);
  sun.target.position.set(P.x, P.y, P.z);
  sun.target.updateMatrixWorld();
  P.shake = Math.max(0, (P.shake || 0) - dt * 0.4);
  {
    const sc = slipCam(),
      ac = atkCam();
    cam.rotation.set(
      P.pitch + (sc ? sc.pitch : 0) + (Math.random() - 0.5) * P.shake,
      P.yaw + (ac ? ac.yaw : 0) + (Math.random() - 0.5) * P.shake,
      (sc ? sc.roll : 0) + (ac ? ac.roll : 0),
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
      ? 'OUTSIDE'
      : onStairs && Math.abs(P.y - fi * 4) > 0.3
        ? 'STAIRS'
        : 'FLOOR ' + (fi ? fi : 'G');
  if ($('fl').textContent !== txt) $('fl').textContent = txt;
  OPTS = options();
  const sig = OPTS.map((o) => o[1]).join('|');
  if (sig !== optSig) {
    optSig = sig;
    acts.innerHTML = OPTS.map(
      ([a, l]) =>
        `<button class="btn${a == 'chai' || a == 'cig' || a == 'tab' ? ' alt' : ''}" data-a="${a}">${l}</button>`,
    ).join('');
  }
  $('thL').style.display = HELD.chai && !DLG ? 'block' : 'none';
  $('thR').style.display = HELD.cig && !DLG ? 'block' : 'none';
  acts.classList.toggle('top', P.sit);
  for (const id of ['bP', 'bS']) $(id).style.display = P.sit || DLG ? 'none' : 'block';
  $('useL').style.display = HELD.chai && !DLG ? 'block' : 'none';
  $('useL').classList.toggle('on', state.useL);
  $('useR').style.display = HELD.cig && !DLG ? 'block' : 'none';
  $('useR').classList.toggle('on', state.useR);
  placeBubble();
  if (DLG && Math.hypot(P.x - DLG.n.x, P.z - DLG.n.z) > 3.2) closeDlg();
  $('jl').style.opacity = P.sit || DLG ? 0.3 : 1;
  $('cross').style.display = P.sit ? 'none' : 'block';
}

// ---------- loop ----------

export { OPTS, P, doAct, nextTab, update };
