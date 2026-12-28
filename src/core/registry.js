// Entity registry: finds every file in src/entities/** (each does
//   export default defineEntity({ id: 'water-cooler', kind: 'object', ... })  -- see core/entity.js)
// spawns them at their anchors, updates them, and picks what the player is aiming at.
// Files are discovered automatically (no shared list to edit). See docs/ENTITY_GUIDE.md.
import * as THREE from 'three';
import { anchor } from './anchors.js';
import { scene } from './engine.js';

/** @typedef {import('./types').EntityDef} EntityDef */
/** @typedef {import('./types').Entity} Entity */

export const ENTITY_DEFS = new Map();
/** @type {Entity[]} live entity instances */
export const INSTANCES = [];
let uidN = 0;

export function registerEntity(def) {
  if (!def || !def.__entity) throw new Error('registerEntity: pass the result of defineEntity()');
  if (ENTITY_DEFS.has(def.id)) throw new Error(`Entity id "${def.id}" is used by two files`);
  ENTITY_DEFS.set(def.id, def);
}

/** Load every src/entities/**\/*.js (files starting with _ are ignored). */
export function loadEntityDefs() {
  if (ENTITY_DEFS.size) return ENTITY_DEFS;
  const mods = import.meta.glob(['../entities/**/*.js', '!../entities/**/_*.js'], { eager: true });
  for (const [path, mod] of Object.entries(mods)) {
    if (!mod.default || !mod.default.__entity)
      throw new Error(`${path} must "export default defineEntity({...})"`);
    registerEntity(mod.default);
  }
  return ENTITY_DEFS;
}

const _box = new THREE.Box3();

/**
 * Create one instance of an entity at an anchor name or at { x, y, z, facing, ...extra }.
 * @returns {Entity}
 */
export function spawn(ctx, id, at) {
  const def = ENTITY_DEFS.get(id);
  if (!def) throw new Error(`spawn: unknown entity "${id}". Known: ${[...ENTITY_DEFS.keys()].join(', ')}`);
  let a;
  if (typeof at === 'string') a = anchor(at);
  else if (at && typeof at.anchor === 'string') a = { ...anchor(at.anchor), ...at };
  else a = { y: 0, facing: 0, ...at };
  const group = new THREE.Group();
  group.position.set(a.x, a.y || 0, a.z);
  group.rotation.y = a.facing || 0;
  scene.add(group);
  /** @type {Entity} */
  const self = {
    uid: ++uidN,
    id,
    def,
    at: a,
    x: a.x,
    y: a.y || 0,
    z: a.z,
    yaw: a.facing || 0,
    group,
    hp: def.hp,
    hpMax: def.hp,
    stage: 0,
    broken: false,
    alive: true,
    data: {},
    colliders: [],
    t: 0,
    box: new THREE.Box3(),
  };
  group.userData.entity = self;
  def.build(ctx, self, a);
  refreshBounds(self);
  INSTANCES.push(self);
  return self;
}

/** Recompute the world bounding box (call after an entity moves or changes shape a lot). */
export function refreshBounds(self) {
  self.group.updateMatrixWorld(true);
  _box.setFromObject(self.group);
  if (_box.isEmpty())
    _box.setFromCenterAndSize(
      new THREE.Vector3(self.x, self.y + 0.5, self.z),
      new THREE.Vector3(0.5, 1, 0.5),
    );
  self.box.copy(_box);
}

/** Spawn every registered entity at every anchor listed in its spawns. One bad entity never stops the game. */
export function spawnAll(ctx) {
  for (const def of ENTITY_DEFS.values())
    for (const s of def.spawns)
      try {
        spawn(ctx, def.id, s);
      } catch (e) {
        console.error(`[entity ${def.id}] failed to spawn at ${typeof s === 'string' ? s : s.anchor}:`, e);
      }
}

export function despawn(ctx, self) {
  self.alive = false;
  ctx.removeColliders(self);
  scene.remove(self.group);
  const i = INSTANCES.indexOf(self);
  if (i >= 0) INSTANCES.splice(i, 1);
}

const _v = new THREE.Vector3();
/** Distance from a point to the entity's bounding box (0 when inside). */
export function distTo(self, x, y, z) {
  return self.box.distanceToPoint(_v.set(x, y, z));
}

export function updEntities(ctx, dt) {
  const P = ctx.player;
  for (const self of INSTANCES) {
    self.t += dt;
    if (!self.def.update || !self.alive) continue;
    if (distTo(self, P.x, P.y + 1, P.z) > self.def.activeRange) continue;
    try {
      self.def.update(ctx, self, dt);
    } catch (e) {
      console.error(`[entity ${self.id}] update failed:`, e);
      self.def = { ...self.def, update: null }; // stop spamming; the rest of the game keeps running
    }
  }
}

const ray = new THREE.Raycaster();
ray.layers.enableAll(); // batched meshes live on another layer (core/autobatch.js)
/**
 * What object entity is the camera looking at, within reach?
 * @returns {{self: Entity, distance: number, point: THREE.Vector3} | null}
 */
export function pickEntity(origin, dir, reach = 2.3) {
  ray.set(origin, dir);
  ray.far = reach;
  let best = null;
  for (const self of INSTANCES) {
    if (self.def.kind !== 'object' || !self.alive || (self.broken && !self.def.hitWhenBroken)) continue;
    if (self.box.distanceToPoint(origin) > reach) continue;
    const hit = ray
      .intersectObject(self.group, true)
      .find((h) => h.object.visible && !h.object.userData.noHit);
    if (hit && (!best || hit.distance < best.distance))
      best = { self, distance: hit.distance, point: hit.point };
  }
  return best;
}

/** Context actions (buttons) offered by nearby entities: [['ent:<uid>:<id>', label], ...] */
export function entityOptions(ctx) {
  const P = ctx.player,
    out = [];
  for (const self of INSTANCES) {
    if (!self.alive || !self.def.interact.length) continue;
    const d = distTo(self, P.x, P.y + 1, P.z);
    for (const it of self.def.interact) {
      if (self.broken && !it.whenBroken) continue;
      if (d > (it.range ?? 1.4) || Math.abs(P.y - self.y) > 1.2) continue;
      if (it.when && !it.when(ctx, self)) continue;
      out.push([`ent:${self.uid}:${it.id}`, typeof it.label === 'function' ? it.label(ctx, self) : it.label]);
    }
  }
  return out;
}

export function runEntityAction(ctx, code) {
  const [, uid, id] = code.split(':');
  const self = INSTANCES.find((s) => s.uid === +uid);
  const it = self && self.def.interact.find((i) => i.id === id);
  if (it) it.run(ctx, self);
}
