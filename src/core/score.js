// Stress meter + damage bill ("Nuksaan"). Every hit and break relieves stress and adds rupees.
// The whole game reports here through relieve(); the HUD chip is #stress in index.html.
import { $ } from './dom.js';

const KEY = 'officeblock.bestBill';
export const score = { stress: 100, bill: 0, best: 0, breaks: 0, hits: 0, calmUntil: 0 };
try {
  score.best = +localStorage.getItem(KEY) || 0;
} catch (_) {}

const fmt = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
let toastFn = null;
/** ui/hud.js registers its toast here (avoids an import cycle). */
export function setScoreToast(fn) {
  toastFn = fn;
}

function render() {
  const v = $('stv'),
    b = $('stb'),
    bl = $('bill');
  if (!v) return;
  const s = Math.max(0, Math.round(score.stress));
  v.textContent = s + '%';
  b.style.width = s + '%';
  b.style.background = s > 66 ? '#ef4444' : s > 33 ? '#f59e0b' : '#34d399';
  bl.textContent = fmt(score.bill);
}

/**
 * Report something satisfying.
 * @param {number} stress  stress points removed (e.g. punch 1, break a glass wall 6)
 * @param {number} rupees  damage added to the bill
 * @param {string} [what]  optional short label shown as a toast when rupees are big (e.g. 'Glass wall')
 */
export function relieve(stress = 0, rupees = 0, what) {
  score.bill += rupees;
  if (stress > 0) score.hits++;
  if (performance.now() > score.calmUntil) score.stress = Math.max(0, score.stress - stress);
  if (score.bill > score.best) {
    score.best = score.bill;
    try {
      localStorage.setItem(KEY, String(Math.round(score.best)));
    } catch (_) {}
  }
  if (what && rupees >= 1000 && toastFn) toastFn(`${what} toot gaya! Nuksaan +${fmt(rupees)}`);
  if (score.stress <= 0 && performance.now() > score.calmUntil) {
    score.calmUntil = performance.now() + 20000;
    toastFn && toastFn('Stress-free! Ab chai pe chalein? ☕');
    setTimeout(() => {
      score.stress = 100;
      render();
      toastFn && toastFn('Khanna sir ka naya email aaya hai... Stress 100%');
    }, 20000);
  }
  render();
}

export function resetScore() {
  score.stress = 100;
  score.bill = 0;
  score.breaks = 0;
  score.hits = 0;
  render();
}

export { fmt as rupees, render as renderScore };
