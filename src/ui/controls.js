// The control buttons: weapon selector, fire / punch, aim / slap, reload, jump, sip / puff and the
// context actions. More than two actions collapse into a "More" dropdown so the screen stays clear.
import { $ } from '../core/dom.js';
import { state } from '../core/state.js';
import { coarse } from '../core/view.js';
import { HELD } from '../player/held.js';
import { P, doAct, jump } from '../player/player.js';
import { GUN, MAG, primary, reload, secondary, setWeapon, weaponList } from '../player/weapons.js';
import { inCar } from '../world/lift.js';
import { DLG } from './dialogue.js';
import { icon } from './icons.js';
import { closeMenu, dropdown, menuOpen } from './menu.js';
import { toggleSettings } from './settings.js';

document.body.classList.toggle('touch', coarse);
$('gear').innerHTML = icon('gear');
$('jump').innerHTML = icon('jump');
$('reload').innerHTML = icon('reload');
$('useL').innerHTML = icon('chai') + '<small>Sip</small>';
$('useR').innerHTML = icon('cig') + '<small>Puff</small>';
$('gear').addEventListener('click', toggleSettings);
const down = (id, fn) =>
  $(id).addEventListener('pointerdown', (e) => {
    e.preventDefault();
    fn();
  });
down('jump', jump);
down('reload', reload);

/** Open the weapon dropdown (button, or Tab on a keyboard). */
export function weaponMenu() {
  dropdown(
    $('wep'),
    weaponList().map((w) => ({ ...w, sel: w.id === state.WEP })),
    setWeapon,
  );
}
$('wep').addEventListener('click', weaponMenu);

const acts = $('acts');
let shown = [];
acts.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.more) actionMenu();
  else doAct(b.dataset.a);
});
/** The full list of things you can do here. Returns false when there is no menu to open. */
export function actionMenu() {
  const b = acts.querySelector('[data-more]');
  if (!b) return false;
  dropdown(
    b,
    shown.map(([id, label]) => ({ id, label })),
    doAct,
  );
  return true;
}

let sig = '',
  wsig = '';
const on = (id, v) => $(id).classList.toggle('hide', !v);
export function updControls(opts) {
  shown = opts;
  const s = opts.map((o) => o[0] + o[1]).join('|');
  if (s !== sig) {
    sig = s;
    if (menuOpen() && acts.querySelector('[aria-expanded="true"]')) closeMenu();
    acts.textContent = '';
    const lift = inCar() && opts.length > 2;
    const add = (label, set, cls = '') => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn' + cls;
      b.textContent = label;
      Object.assign(b.dataset, set);
      acts.appendChild(b);
      return b;
    };
    const direct = opts.length <= 2 ? opts : lift ? [] : opts.slice(0, 1);
    for (const [a, l] of direct) add(l, { a }, ['chai', 'cig', 'tab'].includes(a) ? ' alt' : '');
    if (opts.length > 2) {
      const b = add(lift ? 'Choose floor' : `More (${opts.length - 1})`, { more: 1 }, ' more');
      b.insertAdjacentHTML('beforeend', icon('more'));
      b.setAttribute('aria-haspopup', 'menu');
    }
  }
  const idle = P.sit || !!DLG,
    gun = state.WEP === 'pistol';
  const w = [state.WEP, gun ? GUN.ammo : '', GUN.reload > 0, GUN.aim].join();
  if (w !== wsig) {
    wsig = w;
    const it = weaponList().find((x) => x.id === state.WEP);
    $('wep').innerHTML =
      icon(it.icon) +
      `<span>${it.label}${gun ? `<small>${GUN.reload > 0 ? 'Reloading…' : `${GUN.ammo} / ${MAG}`}</small>` : ''}</span>` +
      icon('more');
    $('bP').innerHTML =
      icon(it.icon) + `<small>${{ fists: 'Punch', pistol: 'Fire' }[state.WEP] || 'Throw'}</small>`;
    $('bS').innerHTML = icon(gun ? 'aim' : 'slap') + `<small>${gun ? 'Aim' : 'Slap'}</small>`;
    $('bS').classList.toggle('on', gun && GUN.aim);
    $('cross').classList.toggle('gun', gun);
  }
  on('bP', !idle);
  on('bS', !idle);
  on('jump', !idle);
  on('reload', !idle && gun);
  on('wep', !idle);
  on('useL', HELD.chai && !DLG);
  on('useR', HELD.cig && !DLG);
  $('useL').classList.toggle('on', state.useL);
  $('useR').classList.toggle('on', state.useR);
  acts.classList.toggle('top', P.sit);
  $('jl').style.opacity = idle ? 0.3 : 1;
  const x = $('cross');
  x.style.display = P.sit ? 'none' : 'block';
  if (gun) {
    x.style.setProperty('--g', (5 + GUN.bloom * 14 + P.speed * 1.1) * (1 - GUN.ads * 0.8) + 'px');
    x.style.opacity = 1 - GUN.ads;
  } else x.style.opacity = 1;
}
/** Wire the two attack buttons; dragging a finger off the fire button keeps turning the view. */
export function wireFire(look) {
  for (const [id, press, release] of [
    ['bP', () => primary(true), () => primary(false)],
    ['bS', () => secondary(true, true), () => {}],
  ]) {
    const b = $(id);
    let last = null;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      last = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try {
        b.setPointerCapture(e.pointerId);
      } catch (_) {}
      press();
    });
    b.addEventListener('pointermove', (e) => {
      if (!last || last.id !== e.pointerId) return;
      look(e.clientX - last.x, e.clientY - last.y, e.pointerType);
      last.x = e.clientX;
      last.y = e.clientY;
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
      b.addEventListener(ev, () => {
        last = null;
        release();
      });
  }
}
