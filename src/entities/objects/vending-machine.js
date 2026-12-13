// KHAO-PIYO snack vending machine by the canteen (ticket T21). It ate your ₹20 yesterday.
// Hits rock it and sometimes a packet finally drops; at half hp the glass cracks and the lights
// flicker; broken: the front shatters, packets everywhere, sparks, and it leans over, dead.
import { defineEntity } from '../../core/entity.js';

const RED = 0xc62828,
  PACKS = ['#f59e0b', '#ef4444', '#22c55e', '#3b82f6', '#a855f7', '#f97316', '#eab308', '#14b8a6'],
  PACK_HEX = PACKS.map((c) => parseInt(c.slice(1), 16)),
  ROWS = 4,
  COLS = 5;

export default defineEntity({
  id: 'vending-machine',
  name: 'Vending machine',
  label: 'Vending machine',
  kind: 'object',
  zone: 'campus',
  spawns: ['campus.canteen.vending'],
  hp: 6,
  stages: [0.5],
  value: 120000,
  relief: 9,
  hitRelief: 1.2,
  keepCollidersOnBreak: true, // a dead machine is still a big box

  build(ctx, self) {
    const B = (p, x, y, z, w, h, d, c, br) => ctx.mesh.box(p, x, y, z, w, h, d, c, br);
    // everything on a rig that pivots at the floor, so it can rock and lean
    const rig = new ctx.THREE.Group();
    self.group.add(rig);
    B(rig, 0, 0.94, 0, 0.95, 1.8, 0.8, RED); // cabinet
    B(rig, 0, 0.03, 0, 0.97, 0.06, 0.82, 0x1f2937); // plinth
    B(rig, 0.32, 0.94, 0.405, 0.24, 1.1, 0.012, 0x2b2f36); // control panel
    B(rig, 0.32, 0.86, 0.414, 0.12, 0.2, 0.01, 0x9ca3af); // keypad
    B(rig, 0.32, 0.66, 0.414, 0.08, 0.012, 0.01, 0x111111); // coin slot
    B(rig, -0.12, 0.3, 0.405, 0.6, 0.22, 0.02, 0x111111); // pickup flap
    const light = B(rig, -0.12, 1.706, 0.41, 0.6, 0.022, 0.02, 0xf8fafc, true); // strip over the window
    // stock: one canvas for all the packets (and the cracks later)
    const slots = Array.from(
      { length: ROWS * COLS },
      (_, i) => PACKS[(i * 3 + ((i / COLS) | 0)) % PACKS.length],
    );
    const stock = ctx.mesh.canvas(256, 512, 0.58, 1.13, () => {}, {});
    stock.position.set(-0.12, 1.12, 0.403);
    rig.add(stock);
    const glass = B(rig, -0.12, 1.12, 0.418, 0.6, 1.15, 0.012, 0x9fd0ef);
    glass.material = ctx.mesh.glass(0.22, 0xcfe8f7);
    glass.renderOrder = 2;
    const brand = ctx.mesh.sign('KHAO-PIYO', 0.9, 0.12, '#7f1d1d', '#fde047');
    brand.position.set(0, 1.78, 0.402);
    rig.add(brand);
    const lcd = ctx.mesh.sign('INSERT ₹20', 0.2, 0.06, '#052e16', '#4ade80');
    lcd.position.set(0.32, 1.25, 0.413);
    rig.add(lcd);
    const sticker = ctx.mesh.sign('Out of order? Thoda maaro', 0.22, 0.09, '#fde047', '#111111');
    sticker.position.set(0.32, 0.47, 0.413);
    sticker.rotation.z = 0.12;
    rig.add(sticker);
    self.data = { rig, light, stock, glass, lcd, slots, cracks: [], tilt: 0, tv: 0, drops: 0, miss: 0 };
    draw(self);
    ctx.collider(self, -0.48, 0.48, 0, 1.9, -0.41, 0.42);
  },

  update(ctx, self, dt) {
    const d = self.data;
    d.tv += (-d.tilt * 55 - d.tv * 5) * dt;
    d.tilt += d.tv * dt;
    d.rig.rotation.x = d.tilt + (self.broken ? 0.09 : 0);
    if (self.stage >= 1 && !self.broken) {
      // bad wiring: the light stutters
      const on = Math.random() > 0.12;
      if (on !== d.lit) {
        d.lit = on;
        d.light.material = ctx.mesh.mat(on ? 0xf8fafc : 0x4b5563, on);
      }
    }
  },

  onHit(ctx, self, hit) {
    const d = self.data;
    // rock away from the blow (forward/back only)
    const c = Math.cos(self.yaw),
      s = Math.sin(self.yaw),
      lz = (hit.dir?.[0] || 0) * s + (hit.dir?.[2] || 0) * c;
    d.tv += (lz <= 0 ? -1 : 1) * (hit.kind === 'slap' ? 0.6 : 1.1);
    const at = ctx.toWorld(self, 0, 1.0, 0.4);
    ctx.sfx.metalBang(at, 1.3);
    if (self.hp > 0) dropMaybe(ctx, self);
  },

  onStage(ctx, self) {
    const d = self.data;
    // [u, v, seed]: the seed keeps each crack's shape when the canvas is redrawn
    d.cracks.push(
      [0.3 + Math.random() * 0.4, 0.3 + Math.random() * 0.3, Math.random()],
      [0.6, 0.65, Math.random()],
    );
    draw(self);
    const p = ctx.toWorld(self, -0.12, 1.2, 0.42);
    ctx.sfx.glassCrack(p);
    ctx.debris.sparks(p.x, p.y + 0.5, p.z, 10);
    ctx.sfx.zap(p);
    d.lcd.visible = false; // display dies
  },

  onBreak(ctx, self, hit) {
    const d = self.data,
      p = ctx.toWorld(self, -0.12, 1.12, 0.45);
    const dir = hit.dir && (hit.dir[0] || hit.dir[2]) ? hit.dir : [Math.sin(self.yaw), 0, Math.cos(self.yaw)];
    d.glass.visible = false;
    ctx.debris.shatter(p, 0.6, 1.15, self.yaw, { dir: [-dir[0], 0.2, -dir[2]], power: 1.6, count: 14 });
    // packets everywhere, out towards the player
    const out = [Math.sin(self.yaw), 0.4, Math.cos(self.yaw)];
    ctx.debris.chunks(p.x, p.y, p.z, 20, PACK_HEX, { power: 2.4, size: 0.07, dir: out });
    d.slots = d.slots.map((s, i) => (i % 4 === 0 ? s : null)); // a few stuck on the spirals
    d.cracks = [];
    draw(self);
    ctx.sfx.glassCrash(p, 0.7);
    ctx.debris.sparks(p.x, p.y + 0.6, p.z, 20);
    ctx.sfx.zap(p);
    ctx.debris.smoke(p.x, p.y + 0.8, p.z, 5);
    d.light.material = ctx.mesh.mat(0x374151);
    d.lcd.visible = false;
    d.tv += 2;
  },
});

/** 25% a packet drops (better odds every miss: the machine owes you). */
function dropMaybe(ctx, self) {
  const d = self.data;
  if (Math.random() > 0.25 + d.miss * 0.12) {
    d.miss++;
    return;
  }
  const full = d.slots.map((s, i) => (s ? i : -1)).filter((i) => i >= 0);
  if (!full.length) return;
  d.miss = 0;
  const i = full[(Math.random() * full.length) | 0],
    color = parseInt(d.slots[i].slice(1), 16);
  d.slots[i] = null;
  draw(self);
  const p = ctx.toWorld(self, -0.12, 0.32, 0.5);
  ctx.debris.chunks(p.x, p.y, p.z, 1, color, { power: 0.5, size: 0.09 });
  ctx.sfx.burst(p, { sec: 0.12, shape: 4, type: 'lowpass', freq: 400, gain: 0.3, delay: 0.25 }); // thunk
  ctx.score.relieve(2, 0);
  ctx.hud.toast(d.drops++ ? 'Ek aur free! Aaj machine ka mood accha hai.' : 'Finally! Mera ₹20 wala packet!');
}

/** Draw the shelves, the packets still in stock and any cracks onto the stock canvas. */
function draw(self) {
  const { g, t } = self.data.stock.userData,
    W = g.canvas.width,
    H = g.canvas.height,
    d = self.data;
  g.fillStyle = '#1f2937';
  g.fillRect(0, 0, W, H);
  const rowH = H / ROWS,
    colW = W / COLS;
  for (let r = 0; r < ROWS; r++) {
    const y = r * rowH;
    g.fillStyle = '#6b7280';
    g.fillRect(0, y + rowH - 10, W, 6); // shelf
    for (let c = 0; c < COLS; c++) {
      const col = d.slots[r * COLS + c],
        x = c * colW;
      // spiral
      g.strokeStyle = '#9ca3af';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x + 8, y + rowH - 14);
      g.lineTo(x + colW - 8, y + rowH - 22);
      g.stroke();
      if (!col) continue;
      g.fillStyle = col;
      g.fillRect(x + 7, y + 22, colW - 14, rowH - 44);
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.fillRect(x + 7, y + 40, colW - 14, 10); // label stripe
      g.fillStyle = '#fde047';
      g.font = '700 13px system-ui,sans-serif';
      g.fillText('₹20', x + 10, y + rowH - 26);
    }
  }
  // cracks in the glass (drawn here: the glass in front is plain)
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineCap = 'round';
  for (const [u, v, seed] of d.cracks) {
    let s = seed * 233280;
    const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const cx = u * W,
      cy = v * H;
    for (let i = 0; i < 9; i++) {
      let a = (i / 9) * Math.PI * 2 + rnd() * 0.5,
        x = cx,
        y = cy;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        a += (rnd() - 0.5) * 0.7;
        x += Math.cos(a) * 16 * (0.6 + rnd());
        y += Math.sin(a) * 16 * (0.6 + rnd());
        g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  t.needsUpdate = true;
}
