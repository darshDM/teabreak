// The people who live here: seated at desks or standing about, name tags and talkable NPCs.
import * as THREE from 'three';
import { addActor } from '../core/actors.js';
import { col, cols, mk, pend, pmark } from '../core/builders.js';
import { scene } from '../core/engine.js';
import { R, pick } from '../core/math.js';
import { ACTORS, NPCS } from '../core/state.js';
import { CHAIR, DARK, HR, PA, SH, SK } from './palette.js';

/** Random clothes, skin and hair. o.sh / o.pa fix the shirt and trousers. */
function clothes(o = {}) {
  const longH = R() < 0.4,
    kurta = !o.sh && R() < 0.25;
  return { sh: o.sh ?? pick(SH), sk: pick(SK), hr: pick(HR), pa: o.pa ?? pick(PA), longH, kurta };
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
  if (!isP) return;
  chair.sitter = 1; // occupied: running into it does not send it rolling
  const a = addActor({ x, b, z: cz, yaw: Math.atan2(0, d), colors: clothes() });
  a.seat = { y: 0.65, desk: 1.09, reach: 0.37 }; // heights as in core/pose.js sit() / reach()
  a.chair = chair;
}
/** Someone standing at x, z facing (fx, fz). o: clothes, look options, held / habit, noHit. */
function standing(x, b, z, fx, fz, o = {}) {
  const a = addActor({
    x,
    b,
    z,
    yaw: Math.atan2(fx, fz),
    hp: 1 + ((R() * 2) | 0),
    colors: { ...clothes(o), ...o.colors },
    look: o,
  });
  if (o.noHit) a.noHit = 1;
  return a;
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
  const n = { name, x, b, z, talk, i: 0, tag: tag(name, x, b + 2.05, z) };
  NPCS.push(n);
  ACTORS.find((a) => a.x === x && a.z === z && a.b === b).npc = n;
}
/** Where the right hand of someone standing at x, z holds a glass (steam, smoke). */
const handAt = (x, b, z, fx, fz, lz, y) => ({
  x: x - fz * 0.28 + fx * lz,
  y: b + y,
  z: z + fx * 0.28 + fz * lz,
});

export { clothes, handAt, npc, seated, standing, tag };
