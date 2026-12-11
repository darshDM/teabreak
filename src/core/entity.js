// defineEntity(): the one import an entity file needs. Kept free of engine imports on purpose:
// the registry imports every entity file eagerly, so entity files must not import the registry.
/** @typedef {import('./types').EntityDef} EntityDef */

const ID_RE = /^[a-z][a-z0-9-]*$/;
const FN_KEYS = ['build', 'update', 'onHit', 'onStage', 'onBreak', 'damage'];

/**
 * Declare an entity type. Validates the definition and fills in defaults.
 * @param {EntityDef} def
 * @returns {EntityDef}
 */
export function defineEntity(def) {
  const where = `defineEntity(${def && def.id ? `'${def.id}'` : '?'})`;
  const fail = (m) => {
    throw new Error(`${where}: ${m}. See docs/ENTITY_GUIDE.md`);
  };
  if (!def || typeof def !== 'object') fail('pass an object');
  if (typeof def.id !== 'string' || !ID_RE.test(def.id)) fail('id must be kebab-case, e.g. "water-cooler"');
  if (def.kind !== 'object' && def.kind !== 'person') fail('kind must be "object" or "person"');
  if (typeof def.build !== 'function') fail('build(ctx, self, at) is required');
  for (const k of FN_KEYS)
    if (def[k] !== undefined && typeof def[k] !== 'function') fail(`${k} must be a function`);
  if (def.hp !== undefined && !(def.hp > 0)) fail('hp must be > 0 (use Infinity for unbreakable)');
  if (def.stages !== undefined) {
    if (!Array.isArray(def.stages) || def.stages.some((s) => !(s > 0 && s < 1)))
      fail('stages must be hp fractions between 0 and 1, e.g. [0.66, 0.33]');
  }
  if (def.spawns !== undefined && !Array.isArray(def.spawns)) fail('spawns must be an array of anchor names');
  for (const s of def.spawns || [])
    if (typeof s !== 'string' && !(s && typeof s.anchor === 'string'))
      fail('each spawn is an anchor name or { anchor, ...overrides }');
  for (const it of def.interact || []) {
    if (!it || typeof it.id !== 'string' || typeof it.run !== 'function' || !it.label)
      fail('interact items need { id, label, run }');
  }
  return Object.freeze({
    name: def.id,
    zone: '',
    spawns: [],
    hp: 3,
    stages: [],
    value: 0,
    relief: 4,
    hitRelief: 0.6,
    interact: [],
    activeRange: 45,
    keepCollidersOnBreak: false,
    ...def,
    __entity: true,
  });
}
