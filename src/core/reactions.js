// Who says what when hit (role-based captions).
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
/** A line for the actor from RX[grp] (random unless id is given). */
function say2(a, grp, id) {
  const set = RX[grp];
  if (!set) return '';
  const e = set[id] || set[pick(Object.keys(set))];
  return e;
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
  if (a.noHit) grp = 'tapri';
  t = say2(a, grp, a.boss && grp == 'boss' ? pick(['b0', 'b1', 'b2', 'b3', 'b4', 'b5']) : null);
  if (t) pop(a, t);
}

// ambience

export { react, say2 };
