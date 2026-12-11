// City layout constants shared by zones, the player and docs/CITY_PLAN.md (keep them in sync).
// Axes: x = east, y = up, z = south (towards the main road). 1 unit = 1 metre.

/** Main road (east-west): asphalt z 24..32, lanes at z 26.4 (eastbound) and 29.6 (westbound). */
export const ROAD = { z0: 24, z1: 32, laneE: 26.4, laneW: 29.6 };
/** Junction cross road (north-south): asphalt x 56..64. */
export const JX0 = 56,
  JX1 = 64;
/** Where the player may walk. */
export const BOUNDS = { x0: -47, x1: 70, z0: -64, z1: 52 };
