// Static (instanced) people: seated at desks or standing; name tags and talkable NPCs.
import * as THREE from 'three';
import { B } from '../core/batch.js';
import { col, cols, mk, pend, pmark } from '../core/builders.js';
import { scene } from '../core/engine.js';
import { R, pick } from '../core/math.js';
import { NPCS, PEOPLE } from '../core/state.js';
import { foreArm, headParts, shin, thigh, torsoParts, upperArm } from './figure.js';
import { CHAI, CHAIR, DARK, HR, PA, SH, SK } from './palette.js';

function person(L, seat, o = {}) {
  const sh = o.sh ?? pick(SH),
    sk = pick(SK),
    hr = pick(HR),
    pa = o.pa ?? pick(PA),
    longH = R() < 0.4,
    kurta = !o.sh && R() < 0.25;
  const c = { sh, sk, hr, pa, longH, kurta };
  // one body part placed in the person's frame; sway: 1 body, 2 head, 3 typing hand (see surface.js)
  const add = (parts, ox, oy, oz, sway = 0, tip = 0) => {
    const ct = Math.cos(tip),
      st = Math.sin(tip);
    for (const [shape, x, y, z, w, h, d, col, kind] of parts) {
      const yy = y * ct - z * st,
        zz = y * st + z * ct; // limbs only ever tip by a right angle, so boxes stay axis-aligned
      const e = tip ? L(ox + x, oy + yy, oz + zz, w, d, h, col) : L(ox + x, oy + y, oz + z, w, h, d, col);
      if (shape !== 'box') e.shape = shape;
      e.kind = kind;
      e.sway = sway;
    }
  };
  const Q = Math.PI / 2;
  if (seat) {
    for (const s of [-1, 1]) {
      add(thigh(c), s * 0.1, 0.6, 0.12, 0, -Q);
      add(shin(c), s * 0.1, 0.24, 0.35);
      add(upperArm(c), s * 0.27, 1.02, -0.04, 1);
      add(foreArm(c), s * 0.25, 0.83, 0.14, 3, -Q);
    }
    add(torsoParts(c, o), 0, 0.94, -0.07, 1);
    add(headParts(c, o), 0, 1.42, -0.05, 2);
  } else {
    for (const s of [-1, 1]) {
      add(thigh(c), s * 0.1, 0.64, 0);
      add(shin(c), s * 0.1, 0.215, 0);
      add(upperArm(c), s * 0.28, 1.24, 0, 1);
      if (s > 0 && (o.chai || o.cig)) add(foreArm(c), 0.28, 1.08, 0.13, 1, -Q);
      else add(foreArm(c), s * 0.28, 0.95, 0.01, 1);
    }
    add(torsoParts(c, o), 0, 1.13, 0, 1);
    add(headParts(c, o), 0, 1.6, 0, 2);
  }
  if (o.chai) L(0.28, 1.13, 0.31, 0.05, 0.09, 0.05, CHAI).sway = 1;
  if (o.cig) {
    L(0.28, 1.12, 0.35, 0.012, 0.012, 0.08, 0xf5f5f5);
    L(0.28, 1.12, 0.31, 0.013, 0.013, 0.025, 0xd98b3a);
    L(0.28, 1.12, 0.395, 0.014, 0.014, 0.01, 0xff5a1a, 'b');
  }
  return {
    sh,
    sk,
    hr,
    pa,
    longH,
    kurta,
  };
}
/** Give the boxes added since i0 their idle motion around the person at x, z. */
function enliven(i0, x, z) {
  const phase = Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43.7) % 6.28;
  for (let i = i0; i < B.l.length; i++) if (B.l[i].sway) B.l[i].life = [x, z, phase, B.l[i].sway];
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
    enliven(i0, x, cz);
    chair.sitter = 1; // occupied: running into it does not send it rolling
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
    c = person(mk(x, b, z, fx, fz), false, o);
  enliven(i0, x, z);
  const r = {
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
