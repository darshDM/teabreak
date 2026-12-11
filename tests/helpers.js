// Shared helpers for the Playwright specs.

/** Collect page errors and console errors (GPU driver warnings are ignored). */
export function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  return errors;
}

/** Open a page, wait for the boot to finish and press the start button. */
export async function boot(page, url) {
  await page.goto(url);
  await page.waitForFunction(() => window.__dbg && !document.getElementById('go').disabled, null, {
    timeout: 90_000,
  });
  await page.click('#go');
  await page.waitForTimeout(800);
}

/** Teleport the player and aim (yaw 0 looks north / -z). */
export async function teleport(page, x, y, z, yaw = 0, pitch = 0) {
  await page.evaluate(
    ([x, y, z, yaw, pitch]) => Object.assign(window.__dbg.P, { x, y, z, yaw, pitch, vy: 0 }),
    [x, y, z, yaw, pitch],
  );
}
