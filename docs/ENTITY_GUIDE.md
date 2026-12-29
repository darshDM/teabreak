# Entity guide

An **entity** is anything the player can interact with: a printer, a glass wall, the boss's car, the
boss himself. Each one is a single file in `src/entities/objects/` or `src/entities/people/` that
default-exports `defineEntity({...})`. The registry imports every file automatically (files starting
with `_` are ignored, which is where the templates live).

Start from a template with `npm run new-entity -- <id> --kind object --zone <zone> --anchor <name>`,
then open `http://localhost:5173/sandbox.html?e=<id>` and iterate.

Reference implementations, from simplest to richest:
[`printer.js`](../src/entities/objects/printer.js) (object, action, stages),
[`traffic-signal.js`](../src/entities/objects/traffic-signal.js) (object, per-frame update, multi-spawn),
[`glass-partition.js`](../src/entities/objects/glass-partition.js) (object, anchor-sized, shatter),
[`boss-car.js`](../src/entities/objects/boss-car.js) (object, many parts, alarm, stays solid),
[`boss-khanna.js`](../src/entities/people/boss-khanna.js) (person, behaviour in update).

## The definition

```js
import { defineEntity } from '../../core/entity.js';

export default defineEntity({
  id: 'water-cooler',          // kebab-case, unique, same as the file name
  kind: 'object',              // 'object' | 'person'
  name: 'Water cooler',
  label: 'Water cooler',       // "<label> toot gaya! Nuksaan +₹…" toast when it breaks
  zone: 'office',
  spawns: ['office.f1.pantry.cooler'],   // anchor names; or { anchor, ...overrides }
  hp: 3,                       // punch 1, slap 0.6, kick 1.4, thrown chai ≥ 0.35; Infinity = unbreakable
  stages: [0.66, 0.33],        // hp fractions → onStage(ctx, self, 1), then 2
  value: 6000,                 // ₹ added to the bill when it breaks (each hit adds 2% unless hitValue)
  relief: 5,                   // stress removed on break   (hitRelief: per damaging hit, default 0.6)
  keepCollidersOnBreak: false, // true if the wreck should stay solid (a car)
  noHit: false,                // true or a toast string: refuses hits (tone rules)
  activeRange: 45,             // update() runs only while the player is this close (metres)
  interact: [{ id: 'drink', label: 'Drink water', range: 1.4, when: (ctx, self) => !self.broken, run(ctx, self) {} }],

  build(ctx, self, at) {},             // required: make meshes in self.group, add colliders
  update(ctx, self, dt) {},            // optional, every frame while active
  onHit(ctx, self, hit) {},            // after hp is reduced (also on the hit that breaks it)
  onStage(ctx, self, stage, hit) {},   // when hp crosses a stages threshold
  onBreak(ctx, self, hit) {},          // once, when hp reaches 0
  damage(hit, self) { return 1; },     // optional custom damage per hit
});
```

`defineEntity` validates all of this at load time and throws a clear error naming the file.

## The instance (`self`)

`build` and the hooks receive `self`: `uid, id, def, at` (the anchor with any extra fields),
`x, y, z, yaw` (placement), `group` (a THREE.Group already at the anchor and rotated to its facing),
`hp, hpMax, stage, broken, alive, t` (seconds alive), `colliders`, `box` (world bounds),
`lastHit`, and **`data`: put your own state here.** Set `self.value` in `build` to give one
instance its own price (the glass partition scales its price by panel size).

## Local space

Inside `build`, work in the entity's local space: metres, `y = 0` is the floor under the anchor,
**local +z is the front** (the anchor's facing). `ctx.mesh.box(self.group, x, y, z, w, h, d, color)`
adds a box centred at (x, y, z). `ctx.collider(self, x0, x1, y0, y1, z0, z1)` adds a solid box in the
same local space (turned to world space for you). Anchors face in multiples of 90°, so colliders stay
axis-aligned.

## Hits

Every hit becomes a `Hit`: `{ kind, power, amount?, dir: [x,y,z], point, by }`.

| Source | kind | by | damage |
|---|---|---|---|
| Player punch / slap (aimed at the entity's meshes) | `punch` / `slap` | `player` | 1 / 0.6 |
| Pistol (hitscan, `core/raycast.js`) | `shot` | `player` | 1.5 |
| Thrown chai or cigarette hits a collider | `throw` | `throw` | ≥ 0.35 |
| A flying prop, ragdolled colleague or debris hits a collider | `impact` | `physics` | ½mv² based, ≤ 4 |
| `ctx.hurt(self, {...})` / `ctx.breakEntity(self)` from code | anything | `script` | as given |

The player's swing goes to whichever is closer along the aim: an entity, or a legacy
person or prop. Object entities are hit when the camera ray touches any visible mesh in `group` (set
`mesh.userData.noHit = true` to exclude one). For **people**, combat moves the actor, knocks them down
and ragdolls them; `onHit` gets `hit.down = true` on the knock-down.

## ctx: what an entity may use

| Area | API |
|---|---|
| Basics | `THREE`, `CANNON`, `scene`, `cam`, `world` (cannon), `player` (x, y, z, yaw…), `now()`, `rng.R()` (deterministic, layout only), `rng.pick`, `rng.lerp` |
| Anchors | `anchor(name)`, `anchors(prefix)` |
| Meshes | `mesh.box(parent, x,y,z, w,h,d, color, bright?)`, `mesh.round(…, kind?)` (soft corners), `mesh.cyl(parent, x,y,z, r, len, axis, color, kind?)`, `mesh.mat(color, bright?)`, `mesh.glass(opacity, color)`, `mesh.sign(text, w, h, bg, fg)`, `mesh.canvas(cw, ch, w, h, draw)`; re-parent signs/canvases with `self.group.add(m)` |
| Traffic lights | `light('x' \| 'z')`: 0 green, 1 amber, 2 red for that road direction |
| Space | `collider(self, …)`, `removeColliders(self)`, `toWorld(self, x, y, z)`, `center(self)`, `refreshBounds(self)`, `distToPlayer(self)`, `blocked(x, z, y)`, `floorAt(x, z)` |
| Damage | `hurt(self, hit)`, `breakEntity(self, hit?)` |
| Debris | `debris.shatter(center, w, h, yaw, {count, dir, power, color})`, `debris.explode(group, {dir, power, cap, keep})`, `debris.chunks(x,y,z, n, color, {power, size})`, `debris.sparks`, `debris.smoke`, `debris.spill(x, floorY, z, {color, radius, slippery})`, `debris.paper` |
| Sound | `sfx.glassCrash`, `glassCrack`, `crunch`, `metalBang`, `zap`, `beep(n, freq)`, `whir(sec)`, `alarm(pos) → stop()`, `burst`, `tone`; all take a world position. `audio.clip(url, pos)`, `audio.thud(kind)` |
| HUD | `hud.toast(text)`, `hud.pop(actorOrPoint, text)` |
| Score | `score.relieve(stress, rupees, label?)`, `score.stress`, `score.bill` (usually automatic) |
| People | `people.actor(self, {colors, look, hp})`, `people.say(actor, group, id)`, `actor.pose = 'beg' \| 'flap' \| 'cower' \| null` (walking animates itself when you move `actor.x/z/yaw`), `people.boss` |

Effects that must look random each time use `Math.random()`. `rng.R()` is seeded for the world layout:
don't call it from hooks.

## Patterns

- **Stages that look damaged:** keep references in `self.data` during `build`, then swap materials,
  move or hide meshes in `onStage`. Draw cracks on a canvas texture.
- **Things that fly off:** `ctx.debris.explode(subGroup, …)` hides the meshes in a sub-group and
  throws physics copies. Put the part in its own `THREE.Group` first.
- **Glass:** hide the pane mesh, then `debris.shatter(center, w, h, yaw)` plus `sfx.glassCrash`.
- **Lingering effects:** count down in `update` (alarm, smoke, blinking). Clean up sounds you start
  (`alarm()` returns a stop function).
- **People behaviour:** move `a.x / a.z / a.yaw` only while `a.st === 'ok'`; use `ctx.blocked` to
  avoid walls; set `a.root.position` / `a.root.rotation.y` afterwards.

## Testing

`tests/entities.spec.js` finds every entity file and, for each one, opens the sandbox, hits it until
it breaks (objects with finite hp) or goes down (people), and checks the bill, the stress meter and
the console. You get this for free; add a dedicated spec only for special behaviour.
