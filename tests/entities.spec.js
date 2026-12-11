// One test per entity file: spawn it alone in the sandbox, hit it, and check it reacts.
// Objects with finite hp must end up broken and add to the damage bill; people must go down.
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { boot, watchErrors } from './helpers.js';

function entityIds(dir = 'src/entities') {
  const out = [];
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) out.push(...entityIds(p));
    else if (f.name.endsWith('.js') && !f.name.startsWith('_')) {
      const m = /\bid:\s*'([a-z0-9-]+)'/.exec(fs.readFileSync(p, 'utf8'));
      if (m) out.push(m[1]);
    }
  }
  return out.sort();
}

for (const id of entityIds()) {
  test(`entity ${id}: spawns, takes hits, breaks or goes down`, async ({ page }, info) => {
    const errors = watchErrors(page);
    await boot(page, `/sandbox.html?e=${id}`);
    const kind = await page.evaluate(() => window.__dbg.self && window.__dbg.self.def.kind);
    expect(kind, 'entity spawned in the sandbox').toBeTruthy();
    await info.attach(`${id}-spawned`, { body: await page.screenshot(), contentType: 'image/png' });
    const res = await page.evaluate(async () => {
      const d = window.__dbg,
        s = d.self,
        wait = (ms) => new Promise((r) => setTimeout(r, ms));
      if (s.def.kind === 'person') {
        const a = d.ACTORS.find((x) => x.entity === s);
        for (let i = 0; i < 20 && a && !['rag', 'down', 'up'].includes(a.st); i++) {
          const dx = a.x - d.P.x,
            dz = a.z - d.P.z,
            dist = Math.hypot(dx, dz) || 1;
          if (dist > 1.4) Object.assign(d.P, { x: a.x - (dx / dist) * 1.2, z: a.z - (dz / dist) * 1.2 }); // follow them after knock-backs
          d.P.yaw = Math.atan2(-(a.x - d.P.x), -(a.z - d.P.z));
          d.attack('punch');
          await wait(1300);
        }
        return { kind: 'person', actor: !!a, st: a && a.st, stress: d.score.stress };
      }
      const bill0 = d.score.bill;
      d.hurt(s, { kind: 'punch', power: 1, by: 'player', dir: [0, 0, -1] }); // one real hit path
      for (let i = 0; i < 80 && !s.broken && Number.isFinite(s.hpMax); i++) {
        d.hurt(s, { kind: 'punch', power: 1, by: 'player', dir: [0, 0, -1] });
        await wait(40);
      }
      await wait(1500); // let debris fly and update() run after breaking
      return {
        kind: 'object',
        broken: s.broken,
        finite: Number.isFinite(s.hpMax),
        value: s.value ?? s.def.value, // per-instance price if build() set one
        bill: d.score.bill - bill0,
      };
    });
    if (res.kind === 'person') {
      expect(res.actor, 'person entities make an actor with ctx.people.actor()').toBe(true);
      expect(['rag', 'down', 'up']).toContain(res.st);
      expect(res.stress).toBeLessThan(100);
    } else if (res.finite) {
      expect(res.broken, 'breaks when hp runs out').toBe(true);
      if (res.value > 0) expect(res.bill).toBeGreaterThanOrEqual(res.value);
    }
    await info.attach(`${id}-after`, { body: await page.screenshot(), contentType: 'image/png' });
    expect(errors).toEqual([]);
  });
}
