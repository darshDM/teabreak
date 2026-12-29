# Architecture

Plain JavaScript ES modules, bundled by Vite. three.js r128 for rendering, cannon-es for physics.
No framework, no downloaded assets: everything is boxes, canvas textures and
procedural sound, so the whole game is small enough for phones.

## Boot (src/main.js)

1. `build()` (`src/world/build.js`) runs every zone builder: main street, market lane, campus, society
   park, junction, office tower shell / stairs + lift / offices, your desk. Builders push static
   boxes into batches and colliders into `cols`, walkable floors into `surf`. Then `flushScreens()`
   and `flushInstances()` turn the batches into instanced meshes.
2. Street walkers, `physInit()` (cannon world), `loadEntityDefs()` + `spawnAll(ctx)` (every entity
   at every anchor in its `spawns`), the lift, the cleaner, traffic.
3. The **Clock in** button creates the AudioContext (browsers need a tap) and asks for
   fullscreen and landscape on phones.

## Frame loop order

`update` (player movement, actions) → `updItem` (chai/cig in hand) → `updPlayer` (hands, camera) →
`updLife` (walkers, traffic) → `updActors` (animated people; the attack swing calls `doHit` here) →
**`updEntities`** → `stepPhys` (cannon step, ragdolls, props) → `updWreck` → **`updDebris`** → wet floor,
ambience, lift → speech pops → particles → screen redraws → `updStream` → `updCull` → `updSky` → `renderFrame`.

World `dt` is clamped to 50 ms, so slow devices (and headless tests) run slower instead of skipping. The
player's own movement gets up to 100 ms, so walking speed holds on a slow phone.

## Rendering

- `core/surface.js`: one shader for everything lit. A colour picks a surface kind (`SURF`: wood, tile,
  asphalt, fabric, skin…) with its own procedural texture layer, bump, roughness, metalness and
  reflection. It does its own tone mapping (`core/env.js` `ENV_GLSL`). Signs and screens stay unlit.
- `world/sky.js`: day cycle, sun, clouds, fog, rain, street lamps, the live reflection cube and the one
  shadow light (the sun outdoors, the ceiling light indoors). Objects with `userData.noReflect` are left
  out of reflections.
- `core/gfx.js`: quality presets, saved settings and adaptive resolution (`adapt`). `core/post.js`:
  bloom and vignette on High only.

## Player movement and weapons

- `player/player.js` `move()`: momentum, sprint, jump, step smoothing, standing on collider tops. Running
  into a loose prop detaches it (`shove` in physics.js); a kinematic body pushes debris and ragdolls.
- `player/weapons.js`: weapon selection, pistol model, recoil, tracers, marks. `core/raycast.js`
  `castBullet` finds the first thing on the line of fire, plus the glass it passed through.

## Controls and menus

`core/input.js` maps keys, mouse and touch to `primary` / `secondary` / `jump` / `doAct`. `ui/controls.js`
draws the buttons, `ui/menu.js` is the one dropdown component (keyboard, touch, works in the rotated
phone layout), `ui/settings.js` the settings panel.

## Static world

- `core/batch.js` (re-exported by `builders.js`): `box`/`bc` push axis-aligned boxes, `shaped`/`model` rounded and turned parts, into `B.l` (lit), `B.b` (unlit / glowing),
  `B.g` (glass). `col` adds a collider (also indexed in a 4 m grid, `forColsNear`). `sf` adds a
  walkable surface. `lframe`/`mk` build in a facade's local frame (used by `apt` and shops).
  `pmark`/`pend` record a range of boxes as a **prop** (`PROPLIST`) that physics can detach;
  `loose(kind, build)` does the same for boxes, colliders, signs and lamp heads together.
- `world/build.js` `flushInstances(batch)`: one `InstancedMesh` per 32 m chunk, shape and material with real
  bounds, so frustum culling works. Each entry then knows its mesh (`e.im`, `e.ij`), which is how one box
  is hidden (`physics.js` `hide`, `meshOf`). `core/cull.js` hides chunks and knick-knacks by distance.
- Zones live in `world/zones/*.js` and export one `build…()` each plus their anchors
  (`defineAnchors` at module load). Layout constants: `world/city.js`. Map: `docs/CITY_PLAN.md`.

## People

- Everyone is an **actor** (`core/actors.js` `addActor`): one skinned mesh (`world/figure.js`, 15 bones) with
  states `ok → hit → down → up` or `rag` (cannon ragdoll, `core/ragdoll.js`). `core/pose.js` moves the
  bones: feet are planted, so the stride follows however far the actor really travelled. Set `a.x / a.z /
  a.yaw` to walk, `a.pose` / `a.habit` / `a.held` / `a.seat` for the rest.
- `core/cull.js` `present()` puts people in the scene only when they can be seen.
- Person entities create their actor with `ctx.people.actor()` and get combat for free. The boss is
  the reference.
- Reactions: `core/reactions.js` picks a line from `data/reactions.js` and shows it as text.

## The endless city

`world/stream.js` continues the road grid (`world/city.js` `GRID`) for ever around the hand-built zones
(`TAKEN`). It works in quarter blocks (64 × 52 m), each laid out from a seed made of its coordinates.
Quarters within ~125 m (95 m on Low) of the player exist; one step (lay out, draw or unload) runs per
frame. Unloading frees meshes, colliders, signs and people and remembers which props were destroyed.
The grass and the skyline follow the player. `world/street-life.js` keeps walkers and traffic in a ring
around the player, on the nearest roads; traffic lights everywhere follow `light(axis)` in `city.js`.

## Wrecking things

`core/kinds.js` says what each kind is worth, weighs, how many hits it takes and how it ends.
`core/wreck.js` `hitThing(r, dir, kind, point)` is the one way in for punches, bullets and throws: light
things fly at once; heavy ones dent, rock and shed bits, then `tumble` (physics body), `topple` (scripted
fall about the foot) or `burst`. Traffic uses the same records (`a.r`): the rider comes off and the
wreck is replaced once it is far away.

## Combat and damage

`core/combat.js` `doHit(kind)`: `pickEntity` (camera ray against object entities)
vs `findTarget` (nearest legacy person/prop in a cone) → closer one wins. Entities go through
`core/damage.js` `hurt` → `onHit` → `onStage` → `breakEntity` → `onBreak`; loose things go to
`core/wreck.js` `hitThing`; people are knocked about and ragdolled. Physics impacts reach entities through their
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

`src/legacy/` holds systems that predate the entity framework (cleaner + wet floor). Migrate
them through tickets; don't extend them.
