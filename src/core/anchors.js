// Named anchor points. Zones publish where things go ("office.f2.printer", "campus.parking.boss-slot");
// entities spawn by anchor name, so agents never guess coordinates and never collide with each other.
//
// Axes: x = east, y = up, z = towards the main road (south). 1 unit = 1 metre. Office floor height = 4.
// facing = yaw in radians: the entity's local front (+z) is turned to face world direction
// (sin(facing), 0, cos(facing)). 0 faces the road (+z), Math.PI faces the office (-z),
// Math.PI/2 faces +x (east), -Math.PI/2 faces -x (west). Keep facings to multiples of 90°.
//
// An anchor can carry extra fields an entity understands (e.g. { w: 5.4, h: 3.7 } for a glass panel).

const ANCHORS = new Map();

/**
 * Register anchors for a zone. Names must be unique and should start with the zone prefix.
 * @param {string} zone e.g. 'office'
 * @param {Record<string, {x:number,y?:number,z:number,facing?:number,[k:string]:any}>} map
 */
export function defineAnchors(zone, map) {
  for (const [name, a] of Object.entries(map)) {
    if (ANCHORS.has(name)) throw new Error(`Anchor "${name}" is defined twice (zone ${zone}).`);
    if (typeof a.x !== 'number' || typeof a.z !== 'number')
      throw new Error(`Anchor "${name}" needs numeric x and z.`);
    ANCHORS.set(name, Object.freeze({ y: 0, facing: 0, ...a, name, zone }));
  }
}

/** Look up an anchor; throws a helpful error listing similar names when it does not exist. */
export function anchor(name) {
  const a = ANCHORS.get(name);
  if (a) return a;
  const pre = name.split('.').slice(0, 2).join('.');
  const near = [...ANCHORS.keys()].filter((k) => k.startsWith(pre)).slice(0, 12);
  throw new Error(
    `Unknown anchor "${name}". ${near.length ? 'Did you mean: ' + near.join(', ') : 'Known zones: ' + [...new Set([...ANCHORS.values()].map((v) => v.zone))].join(', ')}`,
  );
}

/** All anchors whose name matches a glob-ish prefix, e.g. anchors('office.f1.meeting.glass') */
export function anchors(prefix = '') {
  return [...ANCHORS.values()].filter((a) => a.name.startsWith(prefix));
}

export function hasAnchor(name) {
  return ANCHORS.has(name);
}
