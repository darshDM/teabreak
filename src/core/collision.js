// Box collision for walkers and the floor height under a point.
import { forColsNear, surf } from './builders.js';

function hitsS(x, z, y) {
  const r = 0.28,
    y0 = y + 0.35,
    y1 = y + 1.75;
  return forColsNear(
    x - r,
    x + r,
    z - r,
    z + r,
    (c) => x + r > c[0] && x - r < c[1] && z + r > c[4] && z - r < c[5] && y1 > c[2] && y0 < c[3],
  );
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

export { floorUnder, hitsS };
