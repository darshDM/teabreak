// The open city: streaming around the player, and wrecking what stands and drives outdoors.
import { expect, test } from '@playwright/test';
import { boot, teleport, watchErrors } from './helpers.js';

const FAST = '/?q=low&time=noon';
test.use({ viewport: { width: 640, height: 360 } });
const settled = (page) =>
  page.waitForFunction(
    () => {
      const { CITY, P } = window.__dbg,
        here = Math.floor((P.x - 60) / 64) + ',' + Math.floor((P.z - 28) / 52);
      return CITY.quarters.has(here) && !CITY.busy;
    },
    null,
    { timeout: 90_000, polling: 200 },
  );

test('the city streams in ahead, is thrown away behind and remembers damage', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page, FAST);
  await teleport(page, 150, 0, 28, -Math.PI / 2);
  await settled(page);
  const here = await page.evaluate(() => {
    const d = window.__dbg,
      car = d.PROPLIST.find((r) => r.kind === 'car' && r.x > 120);
    for (let i = 0; i < 20 && !car.dead; i++) d.hitThing(car, [1, 0, 0], 'punch');
    window.__spot = [car.x, car.z];
    return { cols: d.PROPLIST.length, dead: car.dead };
  });
  expect(here.dead).toBeTruthy();
  await teleport(page, 1430, 0, 444);
  await settled(page);
  expect(await page.evaluate(() => window.__dbg.PROPLIST.some((r) => r.x > 1330))).toBe(true);
  expect(await page.evaluate(() => window.__dbg.CITY.quarters.size)).toBeLessThan(40);
  await teleport(page, 150, 0, 28, -Math.PI / 2);
  await settled(page);
  const again = await page.evaluate(() => {
    const [x, z] = window.__spot;
    return window.__dbg.PROPLIST.find((r) => r.kind === 'car' && Math.hypot(r.x - x, r.z - z) < 0.1).dead;
  });
  expect(again).toBeTruthy();
  expect(errors).toEqual([]);
});

test('every kind of thing in the street can be wrecked, traffic too', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page, FAST);
  const left = await page.evaluate(() => {
    const d = window.__dbg,
      seen = new Set(),
      left = [];
    for (const r of d.PROPLIST.filter((r) => r.hp && Math.abs(r.x) < 90)) {
      if (seen.has(r.kind)) continue;
      seen.add(r.kind);
      const y = r.y;
      for (let i = 0; i < 8 && r.hp > 0 && !r.dead && !r.dyn; i++)
        d.hitThing(r, [1, 0, 0], 'punch', [r.x, y, r.z]);
      if (!r.dead && !r.dyn) left.push(r.kind);
    }
    for (const k of ['car', 'pole', 'tree', 'lamp', 'cart', 'scooter'])
      if (!seen.has(k)) left.push('no ' + k);
    const v = d.LIFE.find((a) => a.t === 'bike');
    for (let i = 0; i < 2; i++) d.hitThing(v.r, [1, 0, 0], 'punch');
    if (!v.wreck || v.rider.ride) left.push('bike');
    return left;
  });
  expect(left).toEqual([]);
  expect(await page.evaluate(() => window.__dbg.score.bill)).toBeGreaterThan(200000);
  await page.waitForTimeout(2500); // falls, tumbles and ragdolls run without errors
  expect(errors).toEqual([]);
});

test('a punch reaches a parked car', async ({ page }) => {
  await boot(page, FAST);
  await teleport(page, 16, 0, 33.2, 0); // south of the white car, looking at it
  await page.evaluate(() => window.__dbg.attack('punch'));
  await page.waitForFunction(
    () => window.__dbg.PROPLIST.some((r) => r.kind === 'car' && r.hp < r.hpMax),
    null,
    { timeout: 60_000 },
  );
});
