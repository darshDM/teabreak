// The Floor 2 printer that always jams. Reference template for an `object` entity:
// build meshes into self.group, add a collider, react to hits, offer an action, break apart.
import { defineEntity } from '../../core/entity.js';

const GREEN = '#7CFC9A',
  AMBER = '#facc15',
  RED = '#f87171';

/** Redraw the little LCD on the front. */
function show(self, text, color = GREEN) {
  const lcd = self.data.lcd;
  if (!lcd || self.data.shown === text + color) return;
  const { g, t } = lcd.userData;
  g.fillStyle = '#0b1a12';
  g.fillRect(0, 0, 256, 96);
  g.fillStyle = color;
  g.font = '700 30px system-ui,sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 50);
  t.needsUpdate = true;
  self.data.shown = text + color;
}

/** Spit pages out of the front tray. */
function pages(ctx, self, n) {
  const fx = Math.sin(self.yaw),
    fz = Math.cos(self.yaw);
  for (let i = 0; i < n; i++)
    setTimeout(() => {
      const p = ctx.toWorld(self, (Math.random() - 0.5) * 0.1, 0.88, 0.42);
      const s = 1.2 + Math.random() * 0.8;
      ctx.debris.paper(p.x, p.y, p.z, [
        fx * s + (Math.random() - 0.5) * 0.6,
        0.6 + Math.random() * 0.4,
        fz * s,
      ]);
    }, i * 260);
}

export default defineEntity({
  id: 'printer',
  name: 'Office printer',
  label: 'Printer',
  kind: 'object',
  zone: 'office',
  spawns: ['office.f2.printer'],
  hp: 6,
  stages: [0.5], // stage 1 at half HP: ERROR 49 + smoke
  value: 45000,
  relief: 8,

  build(ctx, self) {
    const B = (x, y, z, w, h, d, c, bright) => ctx.mesh.box(self.group, x, y, z, w, h, d, c, bright);
    // local +z is the front (tray, display, sign)
    B(0, 0.36, 0, 0.72, 0.72, 0.58, 0x9aa0a6);
    B(0, 0.97, 0, 0.68, 0.5, 0.56, 0xe5e7eb);
    B(0, 1.235, 0, 0.66, 0.04, 0.52, 0x374151);
    B(0, 0.84, 0.3, 0.5, 0.03, 0.06, 0x9ca3af);
    self.data.led = B(-0.22, 1.12, 0.285, 0.05, 0.05, 0.01, 0x22c55e, true);
    const lcd = ctx.mesh.canvas(256, 96, 0.2, 0.075, () => {});
    lcd.position.set(0.12, 1.12, 0.282);
    self.group.add(lcd);
    self.data.lcd = lcd;
    const sign = ctx.mesh.sign('PRINTER', 0.42, 0.09, '#1f2a44', '#ffffff');
    sign.position.set(0, 1.34, 0.29);
    self.group.add(sign);
    ctx.collider(self, -0.37, 0.37, 0, 1.3, -0.3, 0.3);
    self.data.st = 'ready'; // ready | busy | jam | dead
    show(self, 'READY');
  },

  interact: [
    {
      id: 'print',
      label: (ctx, self) =>
        self.data.st === 'jam' ? 'Print (jammed)' : self.data.st === 'busy' ? 'Printing…' : 'Print',
      range: 1.3,
      run(ctx, self) {
        const d = self.data,
          at = ctx.center(self);
        if (d.st === 'busy') return;
        if (d.st === 'jam') {
          ctx.sfx.beep(3, 900, at);
          ctx.hud.toast('Printer: PAPER JAM · TRAY 2. Still.');
          return;
        }
        d.st = 'busy';
        show(self, 'PRINTING…', AMBER);
        ctx.sfx.whir(1.6, at);
        setTimeout(() => {
          if (self.broken) return;
          if (Math.random() < 0.8) {
            d.st = 'jam';
            show(self, 'PAPER JAM', RED);
            ctx.sfx.beep(3, 900, at);
            ctx.hud.toast('Printer: Paper jam in Tray 2. Again.');
          } else {
            d.st = 'ready';
            show(self, self.stage ? 'ERROR 49' : 'READY', self.stage ? RED : GREEN);
            pages(ctx, self, 1);
            ctx.hud.toast('1 page printed. It is blank.');
          }
        }, 1600);
      },
    },
  ],

  onHit(ctx, self, hit) {
    const d = self.data,
      at = ctx.center(self);
    if (self.hp <= 0) return; // onBreak takes over
    ctx.sfx.metalBang(at, 0.6);
    if (hit.by !== 'player') return;
    // the classic: a good whack un-jams it
    if (d.st === 'jam') {
      d.st = 'busy';
      show(self, 'PRINTING…', AMBER);
      ctx.sfx.whir(1.2, at);
      setTimeout(() => {
        if (self.broken) return;
        d.st = 'ready';
        show(self, self.stage ? 'ERROR 49' : 'READY', self.stage ? RED : GREEN);
        pages(ctx, self, 3);
        ctx.hud.toast('Percussive maintenance works.');
      }, 700);
    } else if (d.st === 'ready') {
      d.st = 'jam';
      show(self, 'ERROR 49', RED);
      ctx.sfx.beep(2, 700, at);
      ctx.hud.toast('Printer: Error 49. Please restart.');
    }
  },

  onStage(ctx, self) {
    const at = ctx.center(self);
    show(self, 'ERROR 49', RED);
    self.data.led.material = ctx.mesh.mat(0xef4444, true);
    ctx.debris.sparks(at.x, at.y + 0.5, at.z, 10);
    ctx.sfx.zap(at);
  },

  onBreak(ctx, self, hit) {
    const at = ctx.center(self);
    self.data.st = 'dead';
    show(self, '', '#000');
    ctx.debris.explode(self.group, { dir: hit.dir, power: 3.2, cap: 10, kind: 'chair' });
    ctx.debris.sparks(at.x, at.y + 0.3, at.z, 22);
    ctx.debris.smoke(at.x, at.y + 0.6, at.z, 8);
    for (let i = 0; i < 12; i++)
      ctx.debris.paper(at.x, at.y + 0.4, at.z, [
        (Math.random() - 0.5) * 4,
        1.5 + Math.random() * 2.5,
        (Math.random() - 0.5) * 4,
      ]);
    ctx.sfx.crunch(at, 1.2);
    ctx.sfx.zap(at);
  },

  update(ctx, self, dt) {
    if (!self.stage) return;
    const d = self.data;
    d.smokeT = (d.smokeT || 0) - dt;
    if (self.broken) d.deadT = (d.deadT || 0) + dt;
    if (d.smokeT <= 0 && !(d.deadT > 10)) {
      d.smokeT = self.broken ? 0.5 : 0.9;
      const p = self.broken ? self.at : ctx.toWorld(self, 0, 1.28, 0);
      ctx.debris.smoke(p.x, self.broken ? self.y + 0.3 : p.y, p.z, 1);
    }
  },
});
