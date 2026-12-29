# AGENTS.md: how to work on Office Block

Office Block is a first-person stress-buster that runs in the browser on PC and phones. You walk around
a small Indian neighbourhood (an IT office, its campus, a market lane, a traffic junction, a society
park) and let off steam: punch the boss, smash printers, shatter glass, dent his car. Every hit lowers
the **Stress** meter and adds to the **Nuksaan ₹** damage bill.

The game is built so that many agents can add things in parallel: **one interactive person or object
= one file in `src/entities/`, one ticket in `docs/tickets/`.** Read this page, then
[`docs/ENTITY_GUIDE.md`](docs/ENTITY_GUIDE.md) before your first entity.

## Commands

```bash
npm install            # once
npm run dev            # game at http://localhost:5173, sandbox at /sandbox.html?e=<entity-id>
npm run build          # production build into dist/ (must pass)
npm test               # Playwright: smoke test (desktop + phone) + one test per entity
npm run test:entities  # only the entity tests (fast)
npm run backlog        # ticket table; --ready shows tickets you can start now
npm run new-entity -- <id> --kind object|person --zone <zone> --anchor <anchor> [--ticket T18]
npm run format         # Prettier (printWidth 110, single quotes)
```

Headless tests use software WebGL; they are slow but reliable. Pass `--trace off` (already in the
npm scripts) unless you are debugging a failure.

## Repo map

| Path | What |
|---|---|
| `index.html`, `src/main.js` | Game page (HUD markup) and boot + frame loop |
| `sandbox.html`, `src/sandbox.js` | One entity on an empty floor, with hit / break / reset buttons |
| `src/core/` | Engine: renderer, builders, physics, ragdolls, audio, input, combat, **entity framework** (`entity.js`, `registry.js`, `ctx.js`, `damage.js`, `debris.js`, `sfx.js`, `score.js`, `anchors.js`, `types.d.ts`) |
| `src/entities/objects/`, `src/entities/people/` | **Interactive things, one per file** (auto-discovered) |
| `src/world/zones/` | Static city zones; each publishes named anchors |
| `src/world/` | Props, people builders, the streamed city (`stream.js`), street life, lift, palette, `city.js` constants |
| `src/player/` | First-person player and movement, hands, weapons (fists, pistol), chai/cigarette, throwing |
| `src/ui/` | HUD, control buttons, dropdown menus, settings panel |
| `src/legacy/` | Older systems not yet migrated (cleaner) |
| `src/data/` | Dialogue and reaction lines (text) |
| `docs/` | `CITY_PLAN.md` (map + anchors), `ARCHITECTURE.md`, `GAME_DESIGN.md`, `ENTITY_GUIDE.md`, `tickets/` |
| `tests/` | Playwright specs |
| `scripts/` | `new-entity.mjs`, `backlog.mjs` |

## Golden rules

1. **One entity per file.** New people and objects go in `src/entities/{people,objects}/<id>.js` and
   `export default defineEntity({...})`. The registry finds them; never add them to a list by hand.
2. **Place things by anchor, never by guessing coordinates.** Zones publish anchors
   (`campus.parking.boss-slot`). If you need a new spot, add one line to that zone's
   `defineAnchors(...)` block. That is the only edit an entity ticket may make outside its own files.
3. **Use `ctx`, not engine internals.** Entity files import only `../../core/entity.js`. Everything
   else (meshes, colliders, debris, sound, HUD, score, people) comes through `ctx`. If `ctx` lacks
   something, that is a `core` ticket: don't reach around it.
4. **Core and zone changes need a `core`/`zone` ticket.** Files outside `src/entities/` are shared;
   keep entity tickets inside their own files so parallel agents don't conflict.
5. **Tickets are the source of truth for status.** Set `status: doing` when you start and `done` when
   you finish, and add notes or a screenshot path. One ticket per change.
6. **Keep it running.** `npm run build` and `npm test` must pass before you call anything done. A
   broken entity must never stop the game: the registry catches errors in `build`/`update`, so don't
   swallow errors yourself; let them surface in the console and the tests.

## Definition of done (entity ticket)

- [ ] File in `src/entities/...`, spawns at its anchor(s) in the game.
- [ ] Works alone in `sandbox.html?e=<id>`: hit reactions, stages, break.
- [ ] `npm run build` and `npm test` pass (the entity spec picks up new entities automatically).
- [ ] A screenshot looked at (sandbox or in-game; `/playtest` skill), path noted in the ticket.
- [ ] Ticket frontmatter `status: done`; `docs/CITY_PLAN.md` table marked ✅ if listed there.

## Tone rules (non-negotiable)

- **Slapstick only.** Things wobble, dent, shatter, spill and fly; people stagger, get dizzy stars,
  ragdoll and get back up. **No blood, no gore, no injuries shown.** Office supplies and food are fine.
- **One gun, played for laughs.** The pistol is a cartoon prop: hits puff chalk dust, people fly and get
  back up. No other real weapons (knives, bats, rifles), and it never harms the protected list below.
- **Never hittable:** the chaiwala and the tapri gang, street vendors.
  Children and animals are not in the game. Use `noHit: true` or a toast string for things that refuse.
- **Fictional names and brands only.** Shops, companies, logos and people are made up. No real
  companies, politicians or celebrities.
- Hindi/Hinglish lines are welcome; keep them light and workplace-funny, never slurs or abuse.

## No voices

People do not speak aloud: reactions and dialogue are **text** (a yellow pop over the person via
`ctx.hud.pop`, a speech bubble or a toast) plus short procedural sound (`ctx.sfx`). Add no voice audio.

## Everything outdoors can be wrecked

Anything loose a zone builds goes through `loose(kind, () => { ...boxes, colliders, signs... })`
(`core/builders.js`). The kind comes from `core/kinds.js` (value, mass, hits, how it ends); the rest is
handled by `core/wreck.js`. Only buildings, compound walls and the tapri counter stay put.

## Performance budget (phones first)

| Thing | Budget |
|---|---|
| Draw calls in a typical view | ≤ 150 |
| Meshes per entity | ≤ 40 (merge or use fewer boxes; static scenery goes through the instanced builders) |
| Live physics debris | capped at 110 by `core/debris.js`; keep a break under ~30 pieces |
| `update()` work | cheap, every frame, only while the player is within `activeRange` (default 45 m) |
| Surfaces | colours pick a material (`core/surface.js`); add one with `registerSurfaces`, not a new texture |
| Textures | canvas textures ≤ 512 px; no image downloads |
| Sound | procedural `ctx.sfx` or existing clips; no new audio files |

Static scenery is instanced per 32 m chunk with frustum culling; colliders live in a 4 m grid. Don't
create a mesh per static box in zone code: use `box`/`bc`/`col` from `core/builders.js`.

## Coordinates in one breath

x = east, y = up, z = south (towards the main road), metres. Floor k of the office is at y = 4k.
Facing 0 looks +z (the road), `Math.PI` looks −z (the office). Details and the map:
[`docs/CITY_PLAN.md`](docs/CITY_PLAN.md).

## Debugging

In the browser console: `__dbg` has the player (`P`), `ctx`, `INSTANCES`, `ent('printer')`,
`spawn(id, at)`, `hurt`, `breakEntity`, `score`, `attack('punch')`, `setWeapon('pistol')`,
`primary(true)`, `GUN`, `renderer`. URL options: `?q=low|medium|high`, `?time=noon|evening|night`, `?weather=rain`. `__dbg.ctx.anchors('office.')`
lists anchors. In the sandbox, `__dbg.self` is the entity under test.
