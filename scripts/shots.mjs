#!/usr/bin/env node
// Screenshots of the running build (needs `npm run build` + `npx vite preview --port 4173` running).
//   node scripts/shots.mjs                          default tour of every zone  -> shots/*.png
//   node scripts/shots.mjs --sandbox boss-car       entity alone: spawned, hit x3, broken
//   node scripts/shots.mjs --at -11,8,7,0,-0.1      one view: x,y,z,yaw,pitch (yaw 0 looks north)
//   options: --out <dir> (default shots), --url http://localhost:4173, --phone
import fs from 'node:fs';
import { chromium, devices } from '@playwright/test';

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf('--' + k);
  return i >= 0 ? args[i + 1] : d;
};
const url = opt('url', 'http://localhost:4173');
const out = opt('out', 'shots');
const TOUR = [
  ['street', -5, 0, 17, 0, 0],
  ['tapri', -9, 0, 18.2, Math.PI, -0.1],
  ['office-f2', -10, 8, -3, -Math.PI / 2, -0.15],
  ['boss-cabin', -8.2, 8, 7.2, Math.PI / 2, -0.1],
  ['campus-gate', 17.7, 0, 26, 0, -0.05],
  ['campus-parking', 18.2, 0, 17.5, 0.35, -0.12],
  ['canteen', -4, 0, -10.9, 0.5, -0.15],
  ['market-sweets', -10.2, 0, 38, 3.3, -0.2],
  ['junction', 50, 0, 21.5, -2.2, -0.08],
  ['society-park', -8, 0, -22, 0.15, -0.05],
];

fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage(
  args.includes('--phone')
    ? { ...devices['Pixel 7'], viewport: { width: 915, height: 412 } }
    : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 },
);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const sandbox = opt('sandbox');
await page.goto(sandbox ? `${url}/sandbox.html?e=${sandbox}` : url);
await page.waitForFunction(() => window.__dbg && !document.getElementById('go').disabled, null, {
  timeout: 90000,
});
await page.click('#go');
await page.waitForTimeout(1200);
const snap = async (name) => {
  await page.screenshot({ path: `${out}/${name}.png` });
  console.log(`${out}/${name}.png`);
};
if (sandbox) {
  await snap(`${sandbox}-1-spawned`);
  for (let i = 0; i < 3; i++)
    await page.evaluate(() =>
      window.__dbg.hurt(window.__dbg.self, { kind: 'punch', power: 1, by: 'player', dir: [0, 0, -1] }),
    );
  await page.waitForTimeout(900);
  await snap(`${sandbox}-2-hit`);
  await page.evaluate(() =>
    window.__dbg.breakEntity(window.__dbg.self, { kind: 'punch', power: 1, by: 'player', dir: [0, 0, -1] }),
  );
  await page.waitForTimeout(1500);
  await snap(`${sandbox}-3-broken`);
} else {
  const at = opt('at');
  const views = at ? [['view', ...at.split(',').map(Number)]] : TOUR;
  for (const [name, x, y, z, yaw = 0, pitch = 0] of views) {
    await page.evaluate(
      ([x, y, z, yaw, pitch]) => Object.assign(window.__dbg.P, { x, y, z, yaw, pitch, vy: 0 }),
      [x, y, z, yaw, pitch],
    );
    await page.waitForTimeout(1300);
    await snap(name);
  }
}
if (errors.length) console.log('ERRORS:\n  ' + errors.join('\n  '));
await browser.close();
process.exit(errors.length ? 1 : 0);
