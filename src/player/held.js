// Chai glass and cigarette held in hand: buying, sipping, smoking.
import { say } from '../core/audio.js';
import { $ } from '../core/dom.js';
import { cam } from '../core/engine.js';
import { R } from '../core/math.js';
import { emit } from '../core/particles.js';
import { state } from '../core/state.js';
import { V, V2, ash, chaiG, cigG, ember, emberM, foam, liquid, paper } from './hands.js';
import { DLG } from '../ui/dialogue.js';
import { toast } from '../ui/hud.js';

const HELD = {
  chai: null,
  cig: null,
};
let money = 200;

function buy(type) {
  if (HELD[type]) {
    toast(type == 'chai' ? 'Ek chai haath mein hai already.' : 'Ek cigarette chal rahi hai already.');
    return;
  }
  const price = type == 'chai' ? 10 : 20;
  if (money < price) {
    toast('Wallet khaali hai!');
    return;
  }
  if (type == 'cig' && state.WEP === 'pistol') state.WEP = 'fists'; // needs that hand
  money -= price;
  $('wallet').textContent = 'Wallet ₹' + money;
  HELD[type] = {
    level: 1,
    u: 0,
    e: 0,
    hold: 0,
    exh: 0,
    amt: 0,
    st: 0,
  };
  (type == 'chai' ? chaiG : cigG).visible = true;
  const bl = type == 'chai' ? 'Garam garam cutting, saab!' : 'Ek sutta, ready. Maachis yeh rahi.';
  toast('Bhaiya: "' + bl + '"');
  say(bl, 'Bhaiya');
}
function exhale(a) {
  const n = Math.min(30, (6 + a * 16) | 0);
  cam.getWorldDirection(V2);
  cam.getWorldPosition(V);
  for (let i = 0; i < n; i++) {
    const sp = 0.45 + R() * 0.5;
    emit(
      V.x + V2.x * 0.5,
      V.y - 0.08 + V2.y * 0.5,
      V.z + V2.z * 0.5,
      V2.x * sp + (R() - 0.5) * 0.25,
      V2.y * sp + 0.04 + (R() - 0.5) * 0.12,
      V2.z * sp + (R() - 0.5) * 0.25,
      0.04 + a * 0.03,
      0.18 + a * 0.1,
      2.2 + R(),
      0.2,
      0.92,
    );
  }
}
function blend(it, on, dt) {
  it.u += ((on && !DLG ? 1 : 0) - it.u) * Math.min(1, dt * 6);
  it.e = it.u * it.u * (3 - 2 * it.u);
  it.st += dt;
  return it.e;
}
function updItem(dt, t) {
  const ch = HELD.chai;
  if (ch) {
    const e = blend(ch, state.useL, dt);
    const h = Math.max(0.0005, 0.08 * ch.level);
    liquid.scale.y = h;
    liquid.position.y = -0.042 + h / 2;
    foam.position.y = -0.041 + h;
    foam.visible = ch.level > 0.03;
    if (e > 0.75) ch.level -= dt * 0.11;
    if (ch.level > 0 && ch.st > 0.1) {
      ch.st = 0;
      foam.getWorldPosition(V);
      emit(
        V.x,
        V.y + 0.01,
        V.z,
        (R() - 0.5) * 0.02,
        0.12,
        (R() - 0.5) * 0.02,
        0.025,
        0.06,
        1,
        0.28 * Math.max(0.3, ch.level),
        1,
      );
    }
    if (ch.level <= 0) {
      HELD.chai = null;
      chaiG.visible = false;
      toast('Chai khatam. Glass waapis Bhaiya ko.');
    }
  }
  const cg = HELD.cig;
  if (cg) {
    const e = blend(cg, state.useR, dt);
    const L = 0.065 * Math.max(0, cg.level);
    paper.scale.y = Math.max(0.0005, L);
    paper.position.y = 0.022 + L / 2;
    ember.position.y = 0.022 + L + 0.003;
    ash.position.y = 0.022 + L + 0.0075;
    const glow = e > 0.75 ? 1 : 0.35 + 0.12 * Math.sin(t * 7);
    emberM.color.setRGB(1, 0.2 + glow * 0.45, 0.05 + glow * 0.1);
    cg.level -= dt * 0.004;
    if (e > 0.75) {
      cg.level -= dt * 0.075;
      cg.hold += dt;
    }
    if (!state.useR && cg.hold > 0) {
      cg.exh = 0.4;
      cg.amt = cg.hold;
      cg.hold = 0;
    }
    if (cg.exh > 0) {
      cg.exh -= dt;
      if (cg.exh <= 0) exhale(cg.amt);
    }
    if (cg.st > 0.06) {
      cg.st = 0;
      ember.getWorldPosition(V);
      emit(
        V.x,
        V.y + 0.005,
        V.z,
        (R() - 0.5) * 0.02,
        0.1 + R() * 0.04,
        (R() - 0.5) * 0.02,
        0.012,
        0.05,
        2,
        0.4,
        0.85,
      );
    }
    if (cg.level <= 0) {
      if (cg.exh > 0 || cg.hold > 0) exhale(cg.amt || cg.hold);
      HELD.cig = null;
      cigG.visible = false;
      toast('Cigarette khatam. Butt dustbin mein.');
    }
  }
}

// ---------- street life: walkers + traffic (add more entries to WALK / CARS) ----------

export { HELD, buy, updItem };
