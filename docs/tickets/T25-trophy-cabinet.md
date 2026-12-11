---
id: T25
title: Trophy cabinet in the boss cabin
type: object
zone: office
status: todo
entity: trophy-cabinet
anchor: office.f2.cabin.trophies
depends: [T04]
touches: [src/entities/objects/trophy-cabinet.js, src/world/zones/office-tower.js (anchor)]
---

## What

Khanna sir's 'Best Manager 2019' trophies in a glass cabinet.

## Feel

- Glass doors shatter, trophies tumble out as physics chunks.
- The boss gasps (text pop) if he is standing.

## Acceptance

- [ ] Spawns at `office.f2.cabin.trophies` in the game and alone in `sandbox.html?e=trophy-cabinet`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
