# Office Block (teabreak)

A first-person stress-buster in the browser (PC + phone): an Indian tech-park office on a busy street,
a chai tapri, colleagues venting about the manager, a working lift, an endless city around it, punch/slap
physics with ragdolls, and cat memes on every monitor.

## Run it

```bash
npm install
```

```bash
npm run dev
```

Open the printed URL (use the Network URL on your phone, same Wi-Fi).

## Build / deploy

`npm run build` writes `dist/`. Vercel runs this automatically (see `vercel.json`).

## Play

Walk around the office, its campus, the market lane, the traffic junction and the society park, then keep going: the city never ends.
Cars, traffic, carts, lamp posts and trees can all be wrecked.
Left click punches or fires, right click slaps or aims; pick fists, pistol or your hot chai from the weapon menu (Tab, 1 / 2 or the wheel). Every hit lowers your **Stress** and adds to the **Nuksaan ₹**
damage bill. On a phone: walk with the left thumb, drag anywhere on the right to look, landscape. The gear button (M) has graphics quality, time of day and weather.

## Develop

| Command | |
|---|---|
| `npm run dev` | game at `/`, entity sandbox at `/sandbox.html?e=<entity-id>` |
| `npm test` | Playwright smoke test (desktop + phone) and one test per entity |
| `npm run backlog` | ticket table (`--ready` for tickets you can start now) |
| `npm run new-entity -- <id> --kind object --zone <zone> --anchor <anchor>` | scaffold an entity + ticket |
| `node scripts/shots.mjs` | screenshots of the running preview build |

The project is organised for agents working in parallel: **one interactive person or object = one file
in `src/entities/` + one ticket in `docs/tickets/`.** Start with [AGENTS.md](AGENTS.md), then
[docs/ENTITY_GUIDE.md](docs/ENTITY_GUIDE.md), [docs/CITY_PLAN.md](docs/CITY_PLAN.md),
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md).

## Layout

- `index.html` + `src/main.js` - the game; `sandbox.html` + `src/sandbox.js` - one entity on a floor
- `src/core/` - engine, builders, physics, audio, input, combat, and the entity framework
  (`entity.js`, `registry.js`, `ctx.js`, `damage.js`, `debris.js`, `sfx.js`, `score.js`, `anchors.js`)
- `src/entities/` - interactive objects and people, one file each (auto-discovered)
- `src/world/` - the city: `zones/` (office tower, campus, main street, market lane, junction,
  society park), props, people, street life, lift
- `src/player/` - first-person player, hands, chai/cigarette, throwing
- `src/data/` - dialogue and reaction lines (text)
- `docs/` - design docs and `tickets/`; `tests/` - Playwright; `scripts/` - helpers
- `.claude/` - the `entity-builder` agent and the `new-entity` / `playtest` skills
