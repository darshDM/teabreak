// Touch joysticks, keyboard, mouse look / pointer lock.
import { attack } from './combat.js';
import { $ } from './dom.js';
import { cv } from './engine.js';
import { state } from './state.js';
import { coarse, toLocal } from './view.js';
import { OPTS, P, doAct, nextTab } from '../player/player.js';
import { throwItem } from '../player/throwing.js';
import { DLG, closeDlg } from '../ui/dialogue.js';

// ---------- input ----------
function joy(el) {
  const k = el.querySelector('.knob'),
    st = {
      x: 0,
      y: 0,
      id: null,
    },
    RAD = 48;
  const upd = (e) => {
    const r = el.getBoundingClientRect();
    let [dx, dy] = toLocal(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
    const m = Math.hypot(dx, dy);
    if (m > RAD) {
      dx *= RAD / m;
      dy *= RAD / m;
    }
    st.x = dx / RAD;
    st.y = dy / RAD;
    k.style.transform = `translate(${dx}px,${dy}px)`;
  };
  el.addEventListener('pointerdown', (e) => {
    st.id = e.pointerId;
    try {
      el.setPointerCapture(e.pointerId);
    } catch (_) {}
    upd(e);
    e.preventDefault();
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId === st.id) upd(e);
  });
  const end = (e) => {
    if (e.pointerId !== st.id) return;
    st.id = null;
    st.x = st.y = 0;
    k.style.transform = '';
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  return st;
}
const JL = joy($('jl')),
  JR = joy($('jr')),
  keys = {};
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code == 'KeyE' && !e.repeat) doAct(OPTS[0] && OPTS[0][0]);
  if (e.code == 'KeyN') nextTab();
  if (e.code == 'KeyF') state.useR = true;
  if (e.code == 'KeyG') throwItem('cig');
  if (e.code == 'KeyH') throwItem('chai');
  if (e.code == 'KeyQ') state.useL = true;
  if (e.code == 'KeyR') attack('punch');
  if (e.code == 'KeyT') attack('slap');
  if (e.code == 'Escape' && DLG) closeDlg();
});
addEventListener('keyup', (e) => {
  keys[e.code] = false;
  if (e.code == 'KeyF') state.useR = false;
  if (e.code == 'KeyQ') state.useL = false;
});
$('bx').addEventListener('click', closeDlg);
for (const [id, k] of [
  ['bP', 'punch'],
  ['bS', 'slap'],
])
  $(id).addEventListener('pointerdown', (e) => {
    e.preventDefault();
    attack(k);
  });
$('thL').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  throwItem('chai');
});
$('thR').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  throwItem('cig');
});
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
const locked = () => document.pointerLockElement === cv;
cv.addEventListener('click', (e) => {
  if (coarse || locked() || DLG) return;
  try {
    const r = cv.requestPointerLock();
    if (r && r.catch) r.catch(() => {});
  } catch (_) {}
});
document.addEventListener('mousemove', (e) => {
  if (!locked()) return;
  P.yaw -= e.movementX * 0.0024;
  P.pitch -= e.movementY * 0.0024;
});
cv.addEventListener('mousedown', (e) => {
  if (!locked()) return;
  if (e.button == 0) attack('punch');
  if (e.button == 2) attack('slap');
});
cv.addEventListener('contextmenu', (e) => e.preventDefault());
const SENS = [['Medium', 1]],
  si = 0;
let drag = null;
cv.addEventListener('pointerdown', (e) => {
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
  };
  try {
    cv.setPointerCapture(e.pointerId);
  } catch (_) {}
});
cv.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId || locked()) return;
  const [dx, dy] = toLocal(e.clientX - drag.x, e.clientY - drag.y);
  const k = (e.pointerType === 'mouse' ? 0.0035 : 0.0042) * SENS[si][1];
  P.yaw -= dx * k;
  P.pitch -= dy * k;
  drag.x = e.clientX;
  drag.y = e.clientY;
});
const endDrag = (e) => {
  if (drag && drag.id === e.pointerId) drag = null;
};
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
const dz = (v) => (Math.abs(v) < 0.1 ? 0 : (v - Math.sign(v) * 0.1) / 0.9);
const curve = (v) => Math.sign(v) * Math.pow(Math.abs(v), 2.4);

// ---------- player ----------

export { JL, JR, SENS, curve, dz, keys, si };
