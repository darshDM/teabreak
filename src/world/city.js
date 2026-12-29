// City layout constants shared by zones, the streamed city and docs/CITY_PLAN.md (keep them in sync).
// Axes: x = east, y = up, z = south (towards the main road). 1 unit = 1 metre.

/** Main road (east-west): asphalt z 24..32, lanes at z 26.4 (eastbound) and 29.6 (westbound). */
export const ROAD = { z0: 24, z1: 32, laneE: 26.4, laneW: 29.6 };
/** Junction cross road (north-south): asphalt x 56..64. */
export const JX0 = 56,
  JX1 = 64;
/** The road grid goes on for ever: north-south roads every 128 m from x 60, east-west every 104 m from z 28. */
export const GRID = { x: 60, z: 28, dx: 128, dz: 104, half: 4, lane: 1.6 };
/** The hand-built zones draw the two roads through them up to the next crossings. */
export const CORE = { x0: -64, x1: 184, z0: -72, z1: 128 };
/** Ground taken by the hand-built zones: the streamed city builds nothing here. */
export const TAKEN = { x0: -48, x1: 83, z0: -66, z1: 53 };
/** Centre line of the road nearest to v. axis 'x' = roads running along x (their z), 'z' = along z (their x). */
export const nearRoad = (axis, v) =>
  axis === 'x'
    ? GRID.z + Math.round((v - GRID.z) / GRID.dz) * GRID.dz
    : GRID.x + Math.round((v - GRID.x) / GRID.dx) * GRID.dx;
/** Traffic lights, the same everywhere: 0 green, 1 amber, 2 red for traffic along the axis. */
const CYCLE = 20;
export function light(axis, t = performance.now() / 1000) {
  const u = (t + (axis === 'z' ? CYCLE / 2 : 0)) % CYCLE;
  return u < 7.5 ? 0 : u < 9.5 ? 1 : 2;
}
