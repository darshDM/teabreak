// Smoke test: the game boots, you can clock in and play for a few seconds without errors,
// entities spawned, and key spots render (screenshots are attached to the report).
import { expect, test } from '@playwright/test';
import { boot, teleport, watchErrors } from './helpers.js';

const SPOTS = [
  ['street', -5, 0, 17, 0, 0],
  ['office-floor-2', -10, 8, -3, -Math.PI / 2, -0.15],
  ['campus-parking', 18.2, 0, 17.5, 0.35, -0.12],
  ['junction', 50, 0, 21.5, -2.2, -0.08],
  ['society-park', -8, 0, -22, 0.15, -0.05],
];

test('boots, clocks in and runs without errors', async ({ page }, info) => {
  const errors = watchErrors(page);
  await boot(page, '/');
  await expect(page.locator('#start')).toBeHidden();
  await expect(page.locator('#stress')).toBeVisible();
  const n = await page.evaluate(() => window.__dbg.INSTANCES.length);
  expect(n, 'entities spawned').toBeGreaterThanOrEqual(3);
  // walk forward for a bit
  await page.keyboard.down('w');
  await page.waitForTimeout(2500);
  await page.keyboard.up('w');
  const moved = await page.evaluate(() => window.__dbg.P.z);
  expect(moved, 'player walked forward (north)').toBeLessThan(17);
  for (const [name, ...at] of SPOTS) {
    await teleport(page, ...at);
    await page.waitForTimeout(1200);
    await info.attach(name, { body: await page.screenshot(), contentType: 'image/png' });
  }
  expect(errors).toEqual([]);
});

test('punching the boss knocks him over and lowers stress', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page, '/');
  await teleport(page, -11, 8, 6.9, 0, -0.2);
  await page.waitForTimeout(1200);
  const res = await page.evaluate(async () => {
    const d = window.__dbg;
    for (let i = 0; i < 16 && d.BOSSA.st !== 'rag' && d.BOSSA.st !== 'down'; i++) {
      d.P.yaw = Math.atan2(-(d.BOSSA.x - d.P.x), -(d.BOSSA.z - d.P.z));
      d.attack('punch');
      await new Promise((r) => setTimeout(r, 1300));
    }
    return { st: d.BOSSA.st, stress: d.score.stress };
  });
  expect(['rag', 'down', 'up']).toContain(res.st);
  expect(res.stress).toBeLessThan(100);
  expect(errors).toEqual([]);
});
