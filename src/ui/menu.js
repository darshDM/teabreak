// Dropdown menus. Native <select> lists open unrotated on a phone held upright (the whole UI is
// turned 90 degrees, see core/view.js), so these are plain buttons positioned inside #app.
import { $ } from '../core/dom.js';
import { VH, VW } from '../core/view.js';
import { icon } from './icons.js';

let open = null; // { el, btn, items, pick, at }
export const menuOpen = () => !!open;
export function closeMenu() {
  if (!open) return;
  open.el.remove();
  open.btn.setAttribute('aria-expanded', 'false');
  open = null;
}
/** Position of an element inside #app, in the UI's own (unrotated) coordinates. */
function place(btn) {
  let x = 0,
    y = 0;
  for (let e = btn; e && e.id !== 'app'; e = e.offsetParent) {
    x += e.offsetLeft - (e === btn ? 0 : e.scrollLeft);
    y += e.offsetTop - (e === btn ? 0 : e.scrollTop);
    const t = getComputedStyle(e).transform; // centred bars use translateX(-50%)
    if (t && t !== 'none') {
      const m = new DOMMatrixReadOnly(t);
      x += m.m41;
      y += m.m42;
    }
  }
  return { x, y, w: btn.offsetWidth, h: btn.offsetHeight };
}
/**
 * Toggle a dropdown under (or above) a button.
 * items: [{ id, label, sub?, icon?, sel?, disabled? }], pick(id) runs on choose.
 */
export function dropdown(btn, items, pick) {
  if (open && open.btn === btn) return closeMenu();
  closeMenu();
  const el = document.createElement('div');
  el.className = 'menu';
  el.setAttribute('role', 'menu');
  items.forEach((it, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mi' + (it.sel ? ' sel' : '');
    b.dataset.id = it.id;
    b.setAttribute('role', 'menuitemradio');
    b.setAttribute('aria-checked', !!it.sel);
    if (it.disabled) b.setAttribute('aria-disabled', 'true');
    b.innerHTML = `${it.icon ? icon(it.icon) : ''}<span></span><kbd>${i < 9 ? i + 1 : ''}</kbd>${it.sel ? icon('check') : ''}`;
    const t = b.querySelector('span');
    t.textContent = it.label;
    if (it.sub) {
      const s = document.createElement('small');
      s.textContent = it.sub;
      t.appendChild(s);
    }
    b.addEventListener('click', () => choose(i));
    el.appendChild(b);
  });
  $('app').appendChild(el);
  btn.setAttribute('aria-expanded', 'true');
  open = {
    el,
    btn,
    items,
    pick,
    at: Math.max(
      0,
      items.findIndex((i) => i.sel),
    ),
  };
  const p = place(btn),
    w = Math.max(el.offsetWidth, p.w),
    up = p.y > VH / 2;
  el.style.minWidth = p.w + 'px';
  el.style.left = Math.max(8, Math.min(VW - w - 8, p.x + p.w / 2 > VW * 0.6 ? p.x + p.w - w : p.x)) + 'px';
  if (up) el.style.bottom = VH - p.y + 6 + 'px';
  else el.style.top = p.y + p.h + 6 + 'px';
  el.style.maxHeight = Math.max(120, (up ? p.y : VH - p.y - p.h) - 16) + 'px';
  mark();
}
function mark() {
  [...open.el.children].forEach((b, i) => b.classList.toggle('cur', i === open.at));
  open.el.children[open.at].scrollIntoView({ block: 'nearest' });
}
function choose(i) {
  const it = open && open.items[i];
  if (!it) return;
  const { pick } = open;
  closeMenu();
  pick(it.id);
}
/** Keyboard while a menu is open. Returns true when the key was used. */
export function menuKey(code) {
  if (!open) return false;
  const n = open.items.length;
  if (code === 'ArrowDown' || code === 'ArrowUp') {
    open.at = (open.at + (code === 'ArrowDown' ? 1 : n - 1)) % n;
    mark();
  } else if (code === 'Enter' || code === 'Space' || code === 'KeyE') choose(open.at);
  else if (code === 'Escape') closeMenu();
  else if (/^Digit[1-9]$/.test(code)) choose(+code.slice(5) - 1);
  else return false;
  return true;
}
addEventListener(
  'pointerdown',
  (e) => {
    if (open && !open.el.contains(e.target) && !open.btn.contains(e.target)) closeMenu();
  },
  true,
);
