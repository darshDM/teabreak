// Screen layout: phones held upright get the whole UI rotated to landscape.
import { $ } from './dom.js';

// ---------- layout / rotation ----------
const app = $('app');
let ROT = false,
  VW = 1,
  VH = 1;
const coarse = matchMedia('(pointer:coarse)').matches;
function layout() {
  ROT = coarse && innerHeight > innerWidth;
  VW = ROT ? innerHeight : innerWidth;
  VH = ROT ? innerWidth : innerHeight;
  app.classList.toggle('rot', ROT);
  app.style.width = VW + 'px';
  app.style.height = VH + 'px';
}
const toLocal = (sx, sy) => (ROT ? [sy, -sx] : [sx, sy]);

// ---------- renderer ----------

export { VH, VW, coarse, layout, toLocal };
