# Architecture

Plain JavaScript ES modules, bundled by Vite. three.js r128 for rendering, cannon-es for physics.
No framework, no assets except pre-generated voice clips: everything is boxes, canvas textures and
procedural sound, so the whole game is small enough for phones.

## Boot (src/main.js)

1. `build()` (`src/world/build.js`) runs every zone builder: main street, market lane, campus, society
   park, junction, office tower shell / stairs + lift / offices, your desk. Builders push static
   boxes into batches and colliders into `cols`, walkable floors into `surf`. Then `flushScreens()`
   and `flushInstances()` turn the batches into instanced meshes.
2. Street walkers, `physInit()` (cannon world), `loadEntityDefs()` + `spawnAll(ctx)` (every entity
   at every anchor in its `spawns`), the lift, the cleaner, traffic.
3. The **Clock in** button creates the AudioContext (browsers need a tap), loads voices, asks for
   fullscreen and landscape on phones.

## Frame loop order

`update` (player movement, actions) → `updItem` (chai/cig in hand) → `updPlayer` (hands, camera) →
`updLife` (walkers, traffic) → `updActors` (animated people; the attack swing calls `doHit` here) →
**`updEntities`** → `stepPhys` (cannon step, ragdolls, props) → **`updDebris`** → mosquito, wet floor,
ambience, lift → speech pops → particles → screen redraws → render.

`dt` is clamped to 50 ms, so slow devices (and headless tests) run slower instead of skipping.

## Static world

- `core/builders.js`: `box`/`bc` push axis-aligned boxes into `B.l` (lit), `B.b` (unlit / glowing),
  `B.g` (glass). `col` adds a collider (also indexed in a 4 m grid, `forColsNear`). `sf` adds a
  walkable surface. `lframe`/`mk` build in a facade's local frame (used by `apt` and shops).
  `pmark`/`pend` record a range of boxes as a **prop** (`PROPLIST`) that physics can detach.
- `world/build.js` `flushInstances`: one `InstancedMesh` per 32 m chunk per batch, each with its own
  bounding sphere, so frustum culling works. `IM.l/b/g` are proxies that map an old global box index
  to its chunk (used to hide a box when a prop or a seated person comes alive).
- Zones live in `world/zones/*.js` and export one `build…()` each plus their anchors
  (`defineAnchors` at module load). Layout constants: `world/city.js`. Map: `docs/CITY_PLAN.md`.

## People

- Static people (`world/people.js`) are instanced boxes recorded in `PEOPLE`. When hit they are
  converted (`core/actors.js` `convert`) into **actors**: a small rig of meshes with states
  `ok → hit → down → up` or `rag` (cannon ragdoll, `core/ragdoll.js`).
- Person entities create their actor with `ctx.people.actor()` and get combat for free. The boss is
  the reference.
- Reactions: `core/reactions.js` picks a line from `data/reactions.js` and plays its voice clip.

## Combat and damage

`core/combat.js` `doHit(kind)`: mosquito swat → `pickEntity` (camera ray against object entities)
vs `findTarget` (nearest legacy person/prop in a cone) → closer one wins. Entities go through
`core/damage.js` `hurt` → `onHit` → `onStage` → `breakEntity` → `onBreak`; legacy props are launched
(`launchProp`); people are knocked about and ragdolled. Physics impacts reach entities through their
colliders: each static cannon body made from an entity collider carries `body.entity`, and
`impactSound` forwards impacts to `impactEntity`. Everything reports to `core/score.js` `relieve()`.

## Entity framework

| Module | Role |
|---|---|
| `core/entity.js` | `defineEntity` validation + defaults (no engine imports, safe for entity files) |
| `core/registry.js` | auto-discovery (`import.meta.glob`), `spawn`, `spawnAll`, `updEntities`, `pickEntity`, `entityOptions` (action buttons), `runEntityAction` |
| `core/ctx.js` | the only API entities use (see ENTITY_GUIDE.md) |
| `core/anchors.js` | named placement points published by zones |
| `core/damage.js` | hp, stages, breaking, physics impacts, person hits |
| `core/debris.js` | pooled shards / chunks / paper (≤ 110 bodies), sparks, smoke, spills |
| `core/sfx.js` | procedural sounds |
| `core/score.js` | stress meter + damage bill HUD, best bill in localStorage |
| `core/types.d.ts` | editor types for the contract |

## Pages

- `index.html` + `src/main.js`: the game.
- `sandbox.html` + `src/sandbox.js`: one entity on a floor (`?e=<id>`), real player controls, buttons
  for punch / hit / break / reset. Registers zone anchors without building the city.

## Debug handle

`window.__dbg` (game and sandbox): player, ctx, entity instances, score, debris, `attack`, `hurt`,
`breakEntity`, `spawn`. Tests drive the game through it.

## Legacy

`src/legacy/` holds systems that predate the entity framework (mosquito, cleaner + wet floor). Migrate
them through tickets; don't extend them.
