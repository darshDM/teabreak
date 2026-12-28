// Input: floating move joystick + drag-to-look on phones; keyboard, mouse and pointer lock on PC.
import { $ } from './dom.js';
import { cv } from './engine.js';
import { state } from './state.js';
import { coarse, toLocal } from './view.js';
import { OPTS, P, doAct, jump, nextTab } from '../player/player.js';
import { throwItem } from '../player/throwing.js';
import { cycleWeapon, lookScale, primary, reload, secondary, setWeapon } from '../player/weapons.js';
import { actionMenu, weaponMenu, wireFire } from '../ui/controls.js';
import { DLG, closeDlg } from '../ui/dialogue.js';
import { closeMenu, menuKey, menuOpen } from '../ui/menu.js';
import { closeSettings, settingsOpen, toggleSettings } from '../ui/settings.js';

const RAD = 50; // joystick travel in px; pushing well past it sprints
/** Move stick: x, y in -1..1; sprint when pushed past the ring. */
const JL = { x: 0, y: 0, id: null, sprint: false };
{
  // The stick appears where the left thumb lands (anywhere in #jz) and rests in the corner.
  const el = $('jl'),
    k = el.querySelector('.knob'),
    zone = $('jz');
  let cx = 0,
    cy = 0;
  const upd = (e) => {
    let [dx, dy] = toLocal(e.clientX - cx, e.clientY - cy);
    const m = Math.hypot(dx, dy);
    JL.sprint = m > RAD * 1.45;
    if (m > RAD) {
      dx *= RAD / m;
      dy *= RAD / m;
    }
    JL.x = dx / RAD;
    JL.y = dy / RAD;
    k.style.transform = `translate(${dx}px,${dy}px)`;
    el.classList.toggle('sprint', JL.sprint);
  };
  const start = (e) => {
    if (JL.id !== null) return;
    JL.id = e.pointerId;
    const r = el.getBoundingClientRect();
    cx = r.left + r.width / 2;
    cy = r.top + r.height / 2;
    const [dx, dy] = toLocal(e.clientX - cx, e.clientY - cy);
    if (Math.hypot(dx, dy) > RAD) {
      el.style.translate = `${dx}px ${dy}px`;
      cx = e.clientX;
      cy = e.clientY;
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (_) {}
    upd(e);
    e.preventDefault();
  };
  const end = (e) => {
    if (e.pointerId !== JL.id) return;
    Object.assign(JL, { x: 0, y: 0, id: null, sprint: false });
    k.style.transform = '';
    el.style.translate = '';
    el.classList.remove('sprint');
  };
  for (const t of [zone, el]) {
    t.addEventListener('pointerdown', start);
    t.addEventListener('pointermove', (e) => e.pointerId === JL.id && upd(e));
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) t.addEventListener(ev, end);
  }
}

const keys = {};
addEventListener('keydown', (e) => {
  if (menuKey(e.code)) return e.preventDefault();
  if (e.code == 'KeyM' && !e.repeat) toggleSettings();
  if (settingsOpen()) {
    if (e.code == 'Escape') closeSettings();
    return;
  }
  keys[e.code] = true;
  if (e.repeat) return;
  switch (e.code) {
    case 'KeyE':
      if (!actionMenu()) doAct(OPTS[0] && OPTS[0][0]);
      break;
    case 'KeyN':
      nextTab();
      break;
    case 'Space':
      e.preventDefault();
      jump();
      break;
    case 'Tab':
      e.preventDefault();
      weaponMenu();
      break;
    case 'Digit1':
      setWeapon('fists');
      break;
    case 'Digit2':
      setWeapon('pistol');
      break;
    case 'KeyF':
      state.useR = true;
      break;
    case 'KeyQ':
      state.useL = true;
      break;
    case 'KeyG':
      throwItem('cig');
      break;
    case 'KeyH':
      throwItem('chai');
      break;
    case 'KeyR':
      if (state.WEP === 'pistol') reload();
      else primary(true);
      break;
    case 'KeyT':
      if (state.WEP !== 'pistol') secondary(true);
      break;
    case 'Escape':
      if (DLG) closeDlg();
  }
});
addEventListener('keyup', (e) => {
  keys[e.code] = false;
  if (e.code == 'KeyF') state.useR = false;
  if (e.code == 'KeyQ') state.useL = false;
});
addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  primary(false);
});
$('bx').addEventListener('click', closeDlg);
for (const [id, set] of [
  ['useL', (v) => (state.useL = v)],
  ['useR', (v) => (state.useR = v)],
]) {
  const ub = $(id);
  ub.addEventListener('pointerdown', (e) => {
    set(true);
    try {
      ub.setPointerCapture(e.pointerId);
    } catch (_) {}
    e.preventDefault();
  });
  for (const ev of ['pointerup', 'pointercancel']) ub.addEventListener(ev, () => set(false));
}

/** Turn the view by a drag in screen pixels. */
function look(sx, sy, type) {
  const [dx, dy] = toLocal(sx, sy),
    k = (type === 'mouse' ? 0.0035 : 0.0056) * lookScale();
  P.yaw -= dx * k;
  P.pitch -= dy * k;
}
wireFire(look);
const locked = () => document.pointerLockElement === cv;
cv.addEventListener('click', () => {
  if (coarse || locked() || DLG || menuOpen()) return;
  try {
    const r = cv.requestPointerLock();
    if (r && r.catch) r.catch(() => {});
  } catch (_) {}
});
document.addEventListener('mousemove', (e) => {
  if (!locked()) return;
  const k = 0.0024 * lookScale();
  P.yaw -= e.movementX * k;
  P.pitch -= e.movementY * k;
});
cv.addEventListener('mousedown', (e) => {
  if (!locked()) return;
  if (e.button == 0) primary(true);
  if (e.button == 2) secondary(true);
});
addEventListener('mouseup', (e) => {
  if (!locked()) return;
  if (e.button == 0) primary(false);
  if (e.button == 2) secondary(false);
});
let wheelT = 0;
cv.addEventListener(
  'wheel',
  (e) => {
    if (e.timeStamp - wheelT < 180) return;
    wheelT = e.timeStamp;
    closeMenu();
    cycleWeapon(e.deltaY > 0 ? 1 : -1);
  },
  { passive: true },
);
cv.addEventListener('contextmenu', (e) => e.preventDefault());
let drag = null;
cv.addEventListener('pointerdown', (e) => {
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  try {
    cv.setPointerCapture(e.pointerId);
  } catch (_) {}
});
cv.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId || locked()) return;
  look(e.clientX - drag.x, e.clientY - drag.y, e.pointerType);
  drag.x = e.clientX;
  drag.y = e.clientY;
});
const endDrag = (e) => {
  if (drag && drag.id === e.pointerId) drag = null;
};
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
const dz = (v) => (Math.abs(v) < 0.1 ? 0 : (v - Math.sign(v) * 0.1) / 0.9);

export { JL, dz, keys };
