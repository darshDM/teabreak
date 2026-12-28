// Damage for entities: HP, break stages, breaking. Player strikes, thrown items and flying props
// (chairs, monitors, ragdolled colleagues!) all end up in hurt().
import { ctx } from './ctx.js';
import { disableCollider } from './physics.js';
import { relieve, score } from './score.js';

/** Base damage per hit kind (before `power`). An entity can override with def.damage(hit). */
export const BASE_DAMAGE = { punch: 1, slap: 0.6, kick: 1.4, throw: 0.5, shot: 1.5, impact: 1, script: 1 };

function stageOf(self) {
  const f = self.hp / self.hpMax;
  let s = 0;
  for (const th of self.def.stages) if (f <= th) s++;
  return s;
}

/**
 * Apply a hit to an entity.
 * @param {import('./types').Entity} self
 * @param {import('./types').Hit} hit
 * @returns {boolean} true if the entity took the hit
 */
export function hurt(self, hit) {
  const def = self.def;
  if (!self.alive || (self.broken && !def.hitWhenBroken)) return false;
  hit.kind = hit.kind || 'punch';
  hit.power = hit.power ?? 1;
  let dmg = def.damage ? def.damage(hit, self) : (hit.amount ?? (BASE_DAMAGE[hit.kind] ?? 1) * hit.power);
  if (!(dmg > 0)) dmg = 0;
  const was = self.stage;
  if (Number.isFinite(self.hpMax)) self.hp = Math.max(0, self.hp - dmg);
  self.stage = Number.isFinite(self.hpMax) ? stageOf(self) : 0;
  self.lastHit = hit;
  if (def.onHit) def.onHit(ctx, self, hit);
  if (self.stage !== was && def.onStage) def.onStage(ctx, self, self.stage, hit);
  if (self.hp <= 0 && !self.broken) breakEntity(self, hit);
  else if (dmg > 0) relieve(def.hitRelief, def.hitValue ?? Math.round((self.value ?? def.value) * 0.02));
  return true;
}

/** Break an entity now (also used by scripts/tests). Removes its colliders unless keepCollidersOnBreak. */
export function breakEntity(self, hit = { kind: 'script', power: 1 }) {
  if (self.broken) return;
  self.broken = true;
  self.hp = 0;
  if (!self.def.keepCollidersOnBreak) for (const ci of self.colliders) disableCollider(ci);
  if (self.def.onBreak) self.def.onBreak(ctx, self, hit);
  score.breaks++;
  relieve(self.def.relief, self.value ?? self.def.value, self.def.label || null); // self.value: per-instance price (set in build)
}

/** Called by physics when a dynamic body (prop, ragdoll part, thrown item, debris) hits an entity collider. */
export function impactEntity(self, v, body) {
  const now = performance.now();
  if (now - (self.lastImpact || 0) < 150) return;
  const m = body ? body.mass : 1;
  let amount = Math.min(4, (0.5 * m * v * v) / 40);
  if (body && body.thrown) amount = Math.max(amount, 0.35);
  if (amount < 0.06) return;
  self.lastImpact = now;
  const vel = body ? body.velocity : null,
    sp = vel ? Math.hypot(vel.x, vel.y, vel.z) || 1 : 1;
  hurt(self, {
    kind: body && body.thrown ? 'throw' : 'impact',
    amount,
    power: v,
    dir: vel ? [vel.x / sp, vel.y / sp, vel.z / sp] : [0, 0, 0],
    point: body ? { x: body.position.x, y: body.position.y, z: body.position.z } : null,
    by: body && body.thrown ? 'throw' : 'physics',
  });
}

/**
 * Person entities are actors: core combat moves/ragdolls them. This adds the entity's own reaction
 * (def.onHit) and stress relief on top.
 */
export function hurtPerson(self, hit, down) {
  if (!self.alive) return;
  self.lastHit = hit;
  if (self.def.onHit) self.def.onHit(ctx, self, hit);
  relieve(down ? self.def.relief : self.def.hitRelief, 0);
}
