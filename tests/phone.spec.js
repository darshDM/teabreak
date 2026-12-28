// Touch controls (phone project only): joystick, drag to look, fire button, layout.
import { expect, test } from '@playwright/test';
import { boot, teleport, watchErrors } from './helpers.js';

test('touch: walk with the stick, look by dragging, fire with the button', async ({ page }, info) => {
  const errors = watchErrors(page);
  await boot(page, '/?q=low&time=noon');
  await teleport(page, -5, 0, 17, -Math.PI / 2);
  await expect(page.locator('#hints')).toBeHidden();
  // a thumb: pointer events of type touch, dispatched where the finger is
  const thumb = (sel, type, x, y, id) =>
    page.evaluate(
      ([sel, type, x, y, id]) =>
        document
          .querySelector(sel)
          .dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              cancelable: true,
              pointerId: id,
              pointerType: 'touch',
              clientX: x,
              clientY: y,
            }),
          ),
      [sel, type, x, y, id],
    );
  await thumb('#jz', 'pointerdown', 200, 250, 5);
  await thumb('#jz', 'pointermove', 200, 160, 5);
  await expect(page.locator('#jl')).toHaveClass(/sprint/);
  await page.waitForFunction(() => window.__dbg.P.speed > 5.5, null, { timeout: 60_000 });
  await thumb('#jz', 'pointerup', 200, 160, 5);
  await page.waitForFunction(() => window.__dbg.P.speed === 0, null, { timeout: 60_000 });
  const yaw = await page.evaluate(() => window.__dbg.P.yaw);
  await thumb('#c', 'pointerdown', 600, 200, 6);
  await thumb('#c', 'pointermove', 500, 200, 6);
  await thumb('#c', 'pointerup', 500, 200, 6);
  expect(await page.evaluate(() => window.__dbg.P.yaw)).toBeGreaterThan(yaw + 0.3);
  await page.locator('#wep').tap();
  await page.locator('.menu .mi[data-id="pistol"]').tap();
  await page.waitForFunction(() => window.__dbg.GUN.draw > 0.95, null, { timeout: 60_000 });
  const b = await page.locator('#bP').boundingBox();
  await thumb('#bP', 'pointerdown', b.x + 30, b.y + 30, 7);
  await page.waitForFunction(() => window.__dbg.GUN.shots >= 2, null, { timeout: 60_000 }); // held: repeats
  await thumb('#bP', 'pointerup', b.x + 30, b.y + 30, 7);
  // nothing overlaps: every visible control is on screen and clear of the others
  const clash = await page.evaluate(() => {
    const els = ['jl', 'bP', 'bS', 'jump', 'reload', 'wep', 'gear', 'floor', 'stress'].map((id) => {
      const r = document.getElementById(id).getBoundingClientRect();
      return { id, r };
    });
    const out = [];
    for (const a of els) {
      if (a.r.left < 0 || a.r.top < 0 || a.r.right > innerWidth || a.r.bottom > innerHeight)
        out.push(a.id + ' off screen');
      if (
        ['bP', 'bS', 'jump', 'reload', 'wep', 'gear'].includes(a.id) &&
        Math.min(a.r.width, a.r.height) < 44
      )
        out.push(a.id + ' too small');
      for (const c of els)
        if (
          a.id < c.id &&
          a.r.left < c.r.right - 2 &&
          c.r.left < a.r.right - 2 &&
          a.r.top < c.r.bottom - 2 &&
          c.r.top < a.r.bottom - 2
        )
          out.push(a.id + ' over ' + c.id);
    }
    return out;
  });
  await info.attach('phone', { body: await page.screenshot(), contentType: 'image/png' });
  expect(clash).toEqual([]);
  expect(errors).toEqual([]);
});
