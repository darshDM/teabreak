// Glass partition panels of the meeting rooms and the boss cabin (ticket T04).
// Each hit cracks the pane where it landed; the last one shatters it into shards and opens the wall.
// Panel size comes from the anchor (w, h); the cabin's panels carry the boss's blinds.
import { defineEntity } from '../../core/entity.js';

const PANES = [];
for (const [k, room] of [
  [1, 'meeting'],
  [2, 'cabin'],
  [3, 'meeting'],
])
  for (const p of ['front-a', 'front-b', 'front-c', 'side-a', 'side-b'])
    PANES.push(`office.f${k}.${room}.glass-${p}`);

const T = 0.06; // pane thickness

/** Draw a crack star on the pane's canvas at local (u, v) in metres from the pane centre. */
function crack(self, u, v, size) {
  const { g, t } = self.data.cracks.userData,
    { w, h, px } = self.data;
  const cx = (u / w + 0.5) * g.canvas.width,
    cy = (0.5 - v / h) * g.canvas.height;
  g.strokeStyle = 'rgba(255,255,255,0.85)';
  g.lineCap = 'round';
  const arms = 7 + ((Math.random() * 5) | 0);
  for (let i = 0; i < arms; i++) {
    let a = (i / arms) * Math.PI * 2 + Math.random() * 0.5,
      x = cx,
      y = cy;
    const len = size * px * (0.5 + Math.random());
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      a += (Math.random() - 0.5) * 0.7;
      x += (Math.cos(a) * len) / 5;
      y += (Math.sin(a) * len) / 5;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  // ring
  g.lineWidth = 1;
  g.beginPath();
  g.arc(cx, cy, size * px * 0.18, 0, Math.PI * 2);
  g.stroke();
  t.needsUpdate = true;
}

export default defineEntity({
  id: 'glass-partition',
  name: 'Glass partition',
  label: 'Glass wall',
  kind: 'object',
  zone: 'office',
  spawns: PANES,
  hp: 2.6, // three punches
  stages: [0.5],
  value: 18000, // per panel, scaled by size in build()
  relief: 6,
  hitRelief: 1,

  build(ctx, self, at) {
    const w = at.w || 2,
      h = at.h || 3.75;
    self.value = Math.round((1800 * w * h) / 100) * 100;
    const pane = ctx.mesh.box(self.group, 0, h / 2, 0, w, h, T, 0x9fd0ef);
    pane.material = ctx.mesh.glass(0.3, 0x9fd0ef);
    pane.renderOrder = 2;
    pane.castShadow = false;
    // cracks: transparent canvas over both faces of the pane
    const px = 120; // canvas pixels per metre
    const cracks = ctx.mesh.canvas(Math.round(w * px), Math.round(h * px), w, h, () => {}, {
      tr: true,
      ds: true,
    });
    cracks.position.set(0, h / 2, T / 2 + 0.004);
    cracks.renderOrder = 3;
    self.group.add(cracks);
    self.data = { pane, cracks, w, h, px, slats: null };
    if (at.blinds) {
      // the boss's half-closed blinds just behind the glass
      const slats = new ctx.THREE.Group();
      for (let x = -w / 2 + 0.2; x < w / 2 - 0.1; x += 0.25)
        ctx.mesh.box(slats, x, 2.2, -0.05, 0.12, 1.6, 0.02, 0xe8e4dc);
      slats.traverse((m) => m.isMesh && (m.userData.noHit = true));
      self.group.add(slats);
      self.data.slats = slats;
    }
    ctx.collider(self, -w / 2, w / 2, 0, 4, -0.1, 0.1);
  },

  onHit(ctx, self, hit) {
    const d = self.data;
    // where on the pane? (local u along the width, v up from the centre)
    let u = (Math.random() - 0.5) * d.w * 0.6,
      v = (Math.random() - 0.3) * d.h * 0.4;
    if (hit.point) {
      const dx = hit.point.x - self.x,
        dz = hit.point.z - self.z,
        c = Math.cos(self.yaw),
        s = Math.sin(self.yaw);
      u = Math.max(-d.w / 2, Math.min(d.w / 2, dx * c - dz * s));
      v = Math.max(-d.h / 2, Math.min(d.h / 2, hit.point.y - self.y - d.h / 2));
    }
    if (self.hp > 0) {
      crack(self, u, v, 0.45 + (1 - self.hp / self.hpMax) * 0.5);
      ctx.sfx.glassCrack(ctx.toWorld(self, u, d.h / 2 + v, 0));
    }
  },

  onStage(ctx, self) {
    // spider-web spreads across the whole pane
    for (let i = 0; i < 3; i++)
      crack(self, (Math.random() - 0.5) * self.data.w * 0.8, (Math.random() - 0.5) * self.data.h * 0.6, 0.8);
  },

  onBreak(ctx, self, hit) {
    const d = self.data,
      c = ctx.toWorld(self, 0, d.h / 2, 0);
    d.pane.visible = false;
    d.cracks.visible = false;
    // shards fly the way the blow went (or out of the front)
    const dir = hit.dir && (hit.dir[0] || hit.dir[2]) ? hit.dir : [Math.sin(self.yaw), 0, Math.cos(self.yaw)];
    ctx.debris.shatter(c, d.w, d.h, self.yaw, { dir, power: hit.by === 'player' ? 3 : 2 });
    ctx.sfx.glassCrash(c, (d.w * d.h) / 4);
    if (d.slats) ctx.debris.explode(d.slats, { dir, power: 1.5, cap: 6, kind: 'paper' });
    // a little glitter on the floor
    ctx.debris.chunks(c.x, self.y + 0.2, c.z, 6, 0xeaf7ff, { power: 1, size: 0.03, kind: 'shard' });
  },
});
