// Static (instanced) people: seated at desks or standing; name tags and talkable NPCs.
import * as THREE from 'three';
import { B, col, cols, mk, pend, pmark } from '../core/builders.js';
import { scene } from '../core/engine.js';
import { R, pick } from '../core/math.js';
import { NPCS, PEOPLE } from '../core/state.js';
import { CHAI, CHAIR, DARK, HR, PA, SH, SK } from './palette.js';

function person(L, seat, o = {}) {
  const sh = o.sh ?? pick(SH),
    sk = pick(SK),
    hr = pick(HR),
    pa = o.pa ?? pick(PA),
    longH = R() < 0.4,
    kurta = !o.sh && R() < 0.25;
  const by = seat ? 0 : 0.16,
    fz = seat ? 0.04 : 0.121;
  if (seat) {
    L(0, 0.62, 0.1, 0.36, 0.16, 0.5, pa);
    L(0, 0.32, 0.33, 0.36, 0.5, 0.15, pa);
    L(0, 0.04, 0.4, 0.38, 0.08, 0.24, 0x1f1f1f);
    if (kurta) L(0, 0.72, 0.05, 0.43, 0.06, 0.42, sh);
  } else {
    L(-0.1, 0.42, 0, 0.16, 0.84, 0.2, pa);
    L(0.1, 0.42, 0, 0.16, 0.84, 0.2, pa);
    L(0, 0.04, 0.04, 0.42, 0.08, 0.28, 0x1f1f1f);
    if (kurta) L(0, 0.78, 0, 0.46, 0.32, 0.26, sh);
  }
  const ty = seat ? 0.97 : 1.13,
    ay = seat ? 0.98 : 1.1;
  L(0, ty, seat ? -0.08 : 0, 0.42, 0.56, 0.24, sh);
  if (!o.noBadge) {
    L(0, ty + 0.06, seat ? fz : fz, 0.035, 0.32, 0.012, 0x1d4ed8);
    L(0, ty - 0.15, seat ? fz + 0.004 : fz + 0.004, 0.1, 0.13, 0.012, 0xffffff);
  }
  for (const sx of [-1, 1]) {
    if (seat) {
      L(sx * 0.27, ay, -0.06, 0.12, 0.4, 0.14, sh);
      L(sx * 0.27, 0.8, 0.17, 0.11, 0.11, 0.36, sk);
    } else {
      L(sx * 0.28, ay, 0, 0.12, 0.58, 0.14, sh);
      L(sx * 0.28, 0.76, 0, 0.11, 0.12, 0.13, sk);
    }
  }
  if (o.chai) L(0.28, 0.86, 0.1, 0.06, 0.09, 0.06, CHAI);
  if (o.cig) {
    L(0.28, 0.84, 0.14, 0.012, 0.012, 0.08, 0xf5f5f5);
    L(0.28, 0.84, 0.1, 0.013, 0.013, 0.025, 0xd98b3a);
    L(0.28, 0.84, 0.185, 0.014, 0.014, 0.01, 0xff5a1a, 'b');
  }
  const hy = seat ? 1.42 : 1.6,
    hz = seat ? -0.06 : 0;
  L(0, hy, hz, 0.3, 0.3, 0.3, sk);
  L(0, hy + 0.17, hz, 0.32, 0.06, 0.32, hr);
  L(0, hy + 0.04, hz - 0.15, 0.32, 0.26, 0.04, hr);
  if (longH) L(0, hy - 0.12, hz - 0.17, 0.3, 0.4, 0.05, hr);
  L(-0.07, hy + 0.02, hz + 0.152, 0.05, 0.04, 0.01, 0x1b1b1b);
  L(0.07, hy + 0.02, hz + 0.152, 0.05, 0.04, 0.01, 0x1b1b1b);
  return {
    sh,
    sk,
    hr,
    pa,
    longH,
    kurta,
  };
}
function seated(x, b, cz, d, isP, collide = true) {
  const L = mk(x, b, cz, 0, d),
    m = pmark();
  L(0, 0.03, 0, 0.5, 0.06, 0.5, DARK);
  L(0, 0.27, 0, 0.06, 0.42, 0.06, DARK);
  L(0, 0.5, 0, 0.5, 0.08, 0.5, CHAIR);
  L(0, 0.86, -0.27, 0.48, 0.6, 0.07, CHAIR);
  const ci = collide ? col(x - 0.3, x + 0.3, b, b + 1.2, cz - 0.3, cz + 0.3) : -1;
  if (ci >= 0) cols[ci].dyn = 1;
  const chair = pend(m, {
    kind: 'chair',
    mass: 9,
    b,
    ci,
  });
  if (isP) {
    const i0 = B.l.length,
      c = person(L, true);
    PEOPLE.push({
      x,
      b,
      z: cz,
      fx: 0,
      fz: d,
      seat: 1,
      i0,
      i1: B.l.length,
      c,
      ci: -1,
      chair,
    });
  }
}
function standing(x, b, z, fx, fz, o) {
  const i0 = B.l.length,
    c = person(mk(x, b, z, fx, fz), false, o),
    r = {
      x,
      b,
      z,
      fx,
      fz,
      seat: 0,
      i0,
      i1: B.l.length,
      c,
      ci: cols.length,
      o: o || {},
    };
  PEOPLE.push(r);
  cols[col(x - 0.3, x + 0.3, b, b + 1.8, z - 0.3, z + 0.3)].dyn = 1;
  return r;
}

function tag(txt, x, y, z) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 56;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(18,24,34,.78)';
  g.fillRect(0, 0, 256, 56);
  g.fillStyle = '#ffcc33';
  g.font = '700 30px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(txt, 128, 30);
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(c),
    }),
  );
  sp.scale.set(0.8, 0.175, 1);
  sp.position.set(x, y, z);
  scene.add(sp);
  return sp;
}
function npc(name, x, b, z, talk) {
  NPCS.push({
    name,
    x,
    b,
    z,
    talk,
    i: 0,
    tag: tag(name, x, b + 2.05, z),
  });
}
const handAt = (x, b, z, fx, fz, lz, y) => ({
  x: x - fz * 0.28 + fx * lz,
  y: b + y,
  z: z + fx * 0.28 + fz * lz,
});

// local frame: u = right, v = forward (out of the facade), y = up

export { handAt, npc, seated, standing, tag };
