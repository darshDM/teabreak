// Box collision for walkers and the floor height under a point.
import { forColsNear, surf } from './builders.js';

/** Index of the collider that stopped the last hitsS() call. */
let hitCol = -1;
const lastHitCol = () => hitCol;
function hitsS(x, z, y) {
  const r = 0.28,
    y0 = y + 0.35,
    y1 = y + 1.75;
  hitCol = -1;
  return forColsNear(
    x - r,
    x + r,
    z - r,
    z + r,
    (c, ci) =>
      x + r > c[0] &&
      x - r < c[1] &&
      z + r > c[4] &&
      z - r < c[5] &&
      y1 > c[2] &&
      y0 < c[3] &&
      ((hitCol = ci), true),
  );
}

/** Highest collider top you can stand on at x, z: within `step` above y (car roofs, desks, walls). */
function topUnder(x, z, y, step = 0.3) {
  let best = -1e9;
  forColsNear(x - 0.16, x + 0.16, z - 0.16, z + 0.16, (c) => {
    if (
      !c.dyn &&
      x + 0.16 > c[0] &&
      x - 0.16 < c[1] &&
      z + 0.16 > c[4] &&
      z - 0.16 < c[5] &&
      c[3] <= y + step &&
      c[3] > best
    )
      best = c[3];
  });
  return best;
}
function floorUnder(x, y, z) {
  let best = 0;
  for (const s2 of surf)
    if (x >= s2.x0 && x <= s2.x1 && z >= s2.z0 && z <= s2.z1) {
      const h = s2.h(x, z);
      if (h <= y + 0.05 && h > best) best = h;
    }
  return best;
}

export { floorUnder, hitsS, lastHitCol, topUnder };
