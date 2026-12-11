// Who says what when hit (role-based voice reactions).
import { playClip } from './audio.js';
import { R, pick } from './math.js';
import { RX } from '../data/reactions.js';
import { CLEANER } from '../legacy/cleaner.js';
import { pop } from '../ui/hud.js';

function roleOf(a) {
  if (a.boss) return 'boss';
  if (a === CLEANER) return 'cleaner';
  const c = a.colors || {};
  if (c.sh === 0x23395d && c.pa === 0x23395d) return 'guard';
  if (a.kind == 'walk') return 'street';
  if (Math.abs(a.x) < 15.2 && Math.abs(a.z) < 10.2) return 'office';
  if (a.z > 34) return 'shop';
  return 'street';
}
function say2(a, grp, id) {
  const set = RX[grp];
  if (!set) return '';
  const e = set[id] || set[pick(Object.keys(set))];
  const g = a.colors && a.colors.longH ? 'f' : 'm';
  const u = e[g] || e.m || e.f;
  a.vr = a.vr || 0.93 + R() * 0.16;
  const now = performance.now();
  if (!(a.saidT > now)) {
    playClip(u, [a.x, a.b + 1.6, a.z], {
      rate: a.vr,
      ref: 2,
      roll: 1,
    });
    a.saidT = now + 1100;
  }
  return e.t;
}
function react(a, kind) {
  let grp, t;
  if (kind == 'down') grp = 'down';
  else if (kind == 'chai' || kind == 'cig') {
    if (a.boss) {
      t = say2(a, 'boss', kind == 'chai' ? 'b7' : 'b8');
      pop(a, t);
      return;
    }
    grp = kind;
  } else {
    const r = roleOf(a);
    grp = R() < 0.4 && r !== 'boss' ? 'pain' : r;
  }
  if (a.noHit || (a.rec && a.rec.noHit)) grp = 'tapri';
  t = say2(a, grp, a.boss && grp == 'boss' ? pick(['b0', 'b1', 'b2', 'b3', 'b4', 'b5']) : null);
  if (t) pop(a, t);
}

// ambience

export { react, say2 };
