// Movement, pistol and menus: the parts of the game that are not entities.
import { expect, test } from '@playwright/test';
import { boot, teleport, watchErrors } from './helpers.js';

const FAST = '/?q=low&time=noon';
test.use({ viewport: { width: 800, height: 450 } }); // software WebGL: fewer pixels, more frames
const wait = (page, fn, arg) => page.waitForFunction(fn, arg, { timeout: 60_000, polling: 100 });

test('running, sprinting and jumping', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page, FAST);
  await teleport(page, -5, 0, 17, -Math.PI / 2);
  await page.keyboard.down('w');
  await wait(page, () => window.__dbg.P.speed > 4.5);
  await page.keyboard.down('Shift');
  await wait(page, () => window.__dbg.P.speed > 6.8);
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
  await wait(page, () => window.__dbg.P.speed === 0);
  const y = await page.evaluate(() => window.__dbg.P.y);
  await page.keyboard.press('Space');
  await wait(page, (y0) => window.__dbg.P.y > y0 + 0.3, y);
  await wait(page, () => window.__dbg.P.ground);
  expect(await page.evaluate(() => window.__dbg.P.y)).toBeCloseTo(y, 1);
  expect(errors).toEqual([]);
});

test('running into an empty chair sends it rolling', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page, FAST);
  const n = await page.evaluate(() => {
    // an empty chair with a clear run-up of 1.6 m
    const d = window.__dbg;
    window.__chair = d.PROPLIST.find((r) => {
      if (r.kind !== 'chair' || r.sitter || r.ci < 0) return false;
      for (const yaw of [0, 1.571, 3.142, 4.712]) {
        const at = (k) => [r.x + Math.sin(yaw) * k, r.z + Math.cos(yaw) * k, r.b];
        if ([0.75, 1, 1.3, 1.6].some((k) => d.ctx.blocked(...at(k)))) continue;
        const [x, z, y] = at(1.6);
        Object.assign(d.P, { x, y, z, yaw, vx: 0, vz: 0 });
        return true;
      }
      return false;
    });
    return !!window.__chair;
  });
  expect(n, 'there is an empty chair to run into').toBe(true);
  await page.keyboard.down('w');
  await wait(page, () => !!window.__chair.dyn);
  await page.keyboard.up('w');
  expect(errors).toEqual([]);
});

test('pistol: pick it from the menu, fire, reload', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page, FAST);
  await teleport(page, -11, 8, 6.9, 0, -0.2);
  await page.locator('#wep').click();
  await expect(page.locator('.menu .mi')).toHaveCount(2);
  await page.locator('.menu .mi[data-id="pistol"]').click();
  await expect(page.locator('.menu')).toHaveCount(0);
  await expect(page.locator('#wep')).toContainText('12 / 12');
  await wait(page, () => window.__dbg.GUN.draw > 0.95);
  // aim at the boss and fire until he goes flying
  const st = await page.evaluate(async () => {
    const d = window.__dbg,
      b = d.BOSSA;
    for (let i = 0; i < 9 && (b.st === 'ok' || b.st === 'hit'); i++) {
      const dx = b.x - d.P.x,
        dz = b.z - d.P.z;
      d.P.yaw = Math.atan2(-dx, -dz);
      d.P.pitch = Math.atan2(b.b + 1.2 - (d.P.y + 1.6), Math.hypot(dx, dz));
      await new Promise((r) => setTimeout(r, 250));
      d.primary(true);
      d.primary(false);
      await new Promise((r) => setTimeout(r, 700));
    }
    return b.st;
  });
  expect(['rag', 'down', 'up']).toContain(st);
  expect(await page.evaluate(() => window.__dbg.score.stress)).toBeLessThan(100);
  expect(await page.evaluate(() => window.__dbg.GUN.ammo)).toBeLessThan(12);
  await page.keyboard.press('r');
  await wait(page, () => window.__dbg.GUN.ammo === 12);
  expect(errors).toEqual([]);
});

test('pistol leaves vendors and animals alone', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page, FAST);
  const bad = await page.evaluate(async () => {
    const d = window.__dbg,
      sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    d.setWeapon('pistol');
    while (d.GUN.draw < 0.95) await sleep(100);
    let n = 0;
    const down = [];
    for (const r of d.PEOPLE.filter((r) => r.noHit && Math.abs(r.b) < 1).slice(0, 5)) {
      for (let k = 0; k < 8 && n < 3; k++) {
        // walk round them until there is a clear line of fire
        const x = r.x + Math.sin(k * 0.785) * 2.6,
          z = r.z + Math.cos(k * 0.785) * 2.6,
          o = [x, r.b + 1.6, z],
          l = Math.hypot(r.x - x, -0.35, r.z - z),
          dir = [(r.x - x) / l, -0.35 / l, (r.z - z) / l];
        if (d.castBullet(o, dir)?.target !== r) continue;
        Object.assign(d.P, { x, y: r.b, z, yaw: Math.atan2(-dir[0], -dir[2]), pitch: Math.asin(dir[1]) });
        await sleep(400);
        const before = d.GUN.shots;
        d.primary(true);
        d.primary(false);
        if (d.GUN.shots > before) n++;
        await sleep(400);
        if (r.actor && r.actor.st !== 'ok') down.push([r.x, r.z]);
        break;
      }
    }
    return { n, out: down };
  });
  expect(bad.n).toBeGreaterThan(0);
  expect(bad.out).toEqual([]);
  expect(errors).toEqual([]);
});

test('settings menu changes graphics, time and weather', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page, FAST);
  await page.locator('#gear').click();
  for (const [key, id] of [
    ['time', 'night'],
    ['weather', 'rain'],
    ['quality', 'medium'],
  ]) {
    await page.locator(`.pick[data-key="${key}"]`).click();
    await page.locator(`.menu .mi[data-id="${id}"]`).click();
  }
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('officeblock.gfx')))).toMatchObject({
    time: 'night',
    weather: 'rain',
    quality: 'medium',
  });
  await page.locator('#settings .x').click();
  await expect(page.locator('#settings')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('lift floors are a dropdown', async ({ page }) => {
  const errors = watchErrors(page);
  await boot(page, FAST);
  await page.evaluate(() => {
    const d = window.__dbg,
      L = d.state.LIFT;
    Object.assign(d.P, { x: 13, z: 7, y: L.y, vy: 0 });
  });
  await expect(page.locator('#acts [data-more]')).toHaveCount(1);
  await page.keyboard.press('e');
  await expect(page.locator('.menu .mi').first()).toBeVisible();
  await page.locator('.menu .mi').nth(2).click();
  await wait(page, () => window.__dbg.state.LIFT.y > 0.5);
  expect(errors).toEqual([]);
});
