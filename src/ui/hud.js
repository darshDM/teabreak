// HUD helpers: toast line and the yellow pop-up over someone's head.
import { $ } from '../core/dom.js';
import { cam } from '../core/engine.js';
import { setScoreToast } from '../core/score.js';
import { VH, VW } from '../core/view.js';
import { BV } from './dialogue.js';

function toast(t) {
  const el = $('toast');
  el.textContent = t;
  el.style.opacity = 1;
  clearTimeout(toast.h);
  toast.h = setTimeout(() => (el.style.opacity = 0), 2600);
}

let POP = null;
function pop(a, t) {
  POP = {
    a,
    t,
    until: performance.now() + 1700,
  };
  const el = $('pop');
  el.textContent = t;
  el.style.display = 'block';
}
function placePop() {
  const el = $('pop');
  if (!POP || performance.now() > POP.until) {
    el.style.display = 'none';
    POP = null;
    return;
  }
  const a = POP.a;
  BV.set(a.x, a.b + (a.st == 'down' ? 0.6 : 2.15), a.z).project(cam);
  if (BV.z > 1) {
    el.style.display = 'none';
    return;
  }
  el.style.display = 'block';
  el.style.left = Math.max(60, Math.min(VW - 60, (BV.x * 0.5 + 0.5) * VW)) + 'px';
  el.style.top = Math.max(40, (-BV.y * 0.5 + 0.5) * VH) + 'px';
}

setScoreToast(toast);

export { placePop, pop, toast };
