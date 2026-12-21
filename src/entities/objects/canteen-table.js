// Canteen tables behind the tower (ticket T18). Punch one and it flips: plates, dal and glasses go
// everywhere, the stools go over and the dal leaves a slippery puddle. "Set table right" puts it back
// (fresh thalis included), so you can flip it again.
import { defineEntity } from '../../core/entity.js';

const TOP = 0xe8e4dc,
  STEEL = 0xc5c9ce,
  STOOL = 0xe23b3b,
  PIVOT = 0.4, // the table turns over about this height, so it lands upside down in place
  FLIP_SEC = 0.55;

const SET_RIGHT = [
  'Sorry bhaiya, galti se ho gaya.',
  'Bhaiya, ek thali aur lagana.',
  'Table seedhi. Gussa thoda kam.',
];

export default defineEntity({
  id: 'canteen-table',
  name: 'Canteen table',
  kind: 'object',
  zone: 'campus',
  spawns: ['campus.canteen.table-1', 'campus.canteen.table-2', 'campus.canteen.table-3'],
  hp: 1, // any proper punch flips it; a slap only rattles the plates
  value: 1800, // plates, glasses and somebody's lunch, every flip
  relief: 4,
  hitRelief: 0.5,
  keepCollidersOnBreak: true, // the flip swaps them for the upside-down shape (solid())
  interact: [
    {
      id: 'set-right',
      label: 'Set table right',
      range: 1.8,
      whenBroken: true,
      when: (ctx, self) => self.broken && !!self.data.flip?.done,
      run(ctx, self) {
        const d = self.data;
        d.flip = null;
        d.tilt = d.tv = 0;
        d.table.position.set(0, PIVOT, 0);
        d.table.rotation.set(0, 0, 0);
        for (const st of d.stools) {
          st.position.copy(st.userData.home);
          st.rotation.set(0, 0, 0);
        }
        d.items.traverse((m) => m.isMesh && (m.visible = true)); // fresh thalis from the counter
        self.broken = false;
        self.hp = self.hpMax;
        self.stage = 0;
        solid(ctx, self, 0);
        ctx.refreshBounds(self);
        ctx.sfx.burst(ctx.toWorld(self, 0, 0.5, 0), {
          sec: 0.15,
          shape: 4,
          type: 'lowpass',
          freq: 300,
          gain: 0.3,
        });
        ctx.hud.toast(SET_RIGHT[(d.flips - 1) % SET_RIGHT.length]);
      },
    },
  ],

  build(ctx, self) {
    const B = (p, x, y, z, w, h, d, c, br) => ctx.mesh.box(p, x, y, z, w, h, d, c, br);
    const table = new ctx.THREE.Group();
    table.position.y = PIVOT;
    self.group.add(table);
    const y = (v) => v - PIVOT; // heights from the floor, inside the pivoted group
    B(table, 0, y(0.76), 0, 1.4, 0.05, 0.8, TOP); // top
    B(table, 0, y(0.37), 0, 0.12, 0.74, 0.12, STEEL); // pedestal
    B(table, 0, y(0.015), 0, 0.62, 0.03, 0.5, STEEL); // foot
    // lunch on the table (rides with the table until the flip throws it off)
    const items = new ctx.THREE.Group();
    table.add(items);
    const s = y(0.785); // table surface
    B(items, -0.4, s + 0.01, 0.15, 0.3, 0.02, 0.3, 0xb8bec4); // thali
    B(items, -0.46, s + 0.035, 0.1, 0.1, 0.03, 0.1, 0xe0a526); // dal
    B(items, -0.33, s + 0.04, 0.2, 0.12, 0.04, 0.1, 0xfafafa); // rice
    B(items, 0.35, s + 0.01, -0.15, 0.3, 0.02, 0.3, 0xb8bec4); // thali
    B(items, 0.29, s + 0.035, -0.19, 0.1, 0.03, 0.1, 0x7cb342); // sabzi
    B(items, 0.42, s + 0.027, -0.1, 0.13, 0.014, 0.13, 0xd9a35b); // roti
    B(items, 0.08, s + 0.008, 0.22, 0.2, 0.015, 0.2, 0xf5f5f5); // vada pav plate
    B(items, 0.08, s + 0.04, 0.22, 0.09, 0.05, 0.09, 0xc98a3a); // vada pav
    B(items, -0.6, s + 0.04, -0.24, 0.06, 0.08, 0.06, 0xf5f5f5); // chai cup
    for (const [gx, gz] of [
      [-0.06, -0.22],
      [0.6, 0.24],
    ]) {
      const g = B(items, gx, s + 0.06, gz, 0.07, 0.12, 0.07, 0x9fd0ef); // steel-rim water glass
      g.material = ctx.mesh.glass(0.45, 0xbfe3f7);
    }
    const stools = [
      [-0.45, -0.7],
      [0.45, -0.7],
      [-0.45, 0.7],
      [0.45, 0.7],
    ].map(([x, z]) => {
      const st = new ctx.THREE.Group();
      st.position.set(x, 0, z);
      st.userData.home = st.position.clone();
      B(st, 0, 0.45, 0, 0.34, 0.05, 0.34, STOOL);
      B(st, 0, 0.22, 0, 0.06, 0.44, 0.06, STEEL);
      self.group.add(st);
      return st;
    });
    self.data = { table, items, stools, flip: null, tilt: 0, tv: 0, flips: 0 };
    solid(ctx, self, 0);
  },

  update(ctx, self, dt) {
    const d = self.data,
      f = d.flip;
    if (!f) {
      // plates rattle on a stiff spring
      d.tv += (-d.tilt * 90 - d.tv * 8) * dt;
      d.tilt += d.tv * dt;
      d.table.rotation.z = d.tilt;
      return;
    }
    if (f.done) return;
    f.t = Math.min(1, f.t + dt / FLIP_SEC);
    const e = f.t;
    d.table.rotation.set(f.s * Math.PI * e, f.spin * e, 0);
    d.table.position.set(0, PIVOT + 0.75 * Math.sin(Math.PI * e), f.s * 0.15 * e);
    // the stools on the far side go over, the near ones skid back
    const k = Math.min(1, Math.max(0, (e - 0.25) / 0.5));
    for (const st of d.stools) {
      const h = st.userData.home,
        far = Math.sign(h.z) === f.s;
      if (far) {
        st.rotation.x = f.s * (Math.PI / 2) * k;
        st.position.set(h.x, 0.17 * k, h.z + f.s * 0.35 * k);
      } else {
        st.rotation.y = 0.3 * k * Math.sign(h.x);
        st.position.set(h.x, 0, h.z - f.s * 0.18 * k);
      }
    }
    if (e >= 1) land(ctx, self);
  },

  onHit(ctx, self, hit) {
    if (self.hp <= 0) return; // the flip handles itself
    self.data.tv += (Math.random() < 0.5 ? -1 : 1) * 0.6;
    clink(ctx, self);
  },

  onBreak(ctx, self, hit) {
    const d = self.data;
    // flip away from the player, across the table's short side
    const c = Math.cos(self.yaw),
      sn = Math.sin(self.yaw);
    let lz = (hit.dir?.[0] || 0) * sn + (hit.dir?.[2] || 0) * c;
    if (!lz) {
      const P = ctx.player;
      lz = -((P.x - self.x) * sn + (P.z - self.z) * c);
    }
    const s = lz < 0 ? -1 : 1;
    d.flip = { t: 0, s, spin: (Math.random() - 0.5) * 0.4, done: false };
    d.flips++;
    solid(ctx, self, s); // before explode(), so the flying lunch already lands on the flipped shape
    d.table.rotation.z = d.tilt = d.tv = 0;
    // lunch goes flying, away from you and up
    const away = [sn * s, 0, c * s];
    ctx.debris.explode(d.items, { dir: [away[0] * 1.2, 0.9, away[2] * 1.2], power: 2.2, cap: 12 });
    ctx.sfx.burst(ctx.toWorld(self, 0, 0.8, 0), {
      sec: 0.35,
      shape: 1.5,
      type: 'bandpass',
      freq: 700,
      gain: 0.25,
    }); // whoosh
    ctx.hud.toast(
      d.flips === 1
        ? 'Table palat di! (╯°□°)╯︵ ┻━┻'
        : `Phir palat di! Nuksaan +₹${self.def.value.toLocaleString('en-IN')}`,
    );
  },
});

/** The table hits the ground upside down: crash, clatter, and the dal spreads out. */
function land(ctx, self) {
  const d = self.data,
    s = d.flip.s,
    p = ctx.toWorld(self, 0, 0.2, s * 0.3);
  d.flip.done = true;
  ctx.sfx.crunch(p, 0.8);
  ctx.sfx.metalBang(p, 0.7);
  clink(ctx, self);
  const w = ctx.toWorld(self, 0.1, 0, s * 1.05);
  ctx.debris.spill(w.x, self.y, w.z, { radius: 0.55, color: 0xd9a03a, opacity: 0.6, height: 0.5 });
  ctx.refreshBounds(self);
}

/**
 * Colliders for the table's shape: upright (s = 0) one box over the whole table; upside down (s = ±1,
 * the flip side) the pedestal sticking up plus the top lying face down on the floor.
 */
function solid(ctx, self, s) {
  ctx.removeColliders(self);
  if (!s) return ctx.collider(self, -0.7, 0.7, 0, 0.8, -0.4, 0.4);
  const z = s * 0.15;
  ctx.collider(self, -0.31, 0.31, 0, 0.8, z - 0.25, z + 0.25);
  ctx.collider(self, -0.7, 0.7, 0, 0.07, z - 0.4, z + 0.4);
}

/** Steel plates and glasses clinking. */
function clink(ctx, self) {
  const at = ctx.toWorld(self, 0, 0.8, 0);
  for (let i = 0; i < 4; i++)
    ctx.sfx.tone(at, {
      f0: 1800 + Math.random() * 2200,
      sec: 0.1,
      type: 'triangle',
      gain: 0.035,
      delay: i * 0.06,
    });
}
