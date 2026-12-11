---
id: T18
title: Canteen table flip
type: object
zone: campus
status: todo
entity: canteen-table
anchor: campus.canteen.table-1
depends: []
touches: [src/entities/objects/canteen-table.js, src/world/zones/campus.js]
---

## What

Flip the canteen tables. Plates and glasses go everywhere.

## Feel

- Punch: table flips over (rotate group, keep a collider), plates fly (chunks), spill puddle.
- Can be flipped back with an interaction 'Set table right'.

## Acceptance

- [ ] Remove the static tables from campus.js once the entity spawns at table-1..3.
- [ ] Spawns at `campus.canteen.table-1` in the game and alone in `sandbox.html?e=canteen-table`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
