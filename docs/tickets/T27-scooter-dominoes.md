---
id: T27
title: Scooter dominoes
type: object
zone: street
status: todo
entity: scooter-row
anchor: street.scooters.front
depends: []
touches: [src/entities/objects/scooter-row.js, src/world/zones/main-street.js]
---

## What

The row of parked scooters in the forecourt. Kick one, they all go down like dominoes.

## Feel

- Each scooter tips into the next with a delay, horn beeps, mirrors pop off.

## Acceptance

- [ ] Replace the static scooters at z 14.5 with this entity.
- [ ] Spawns at `street.scooters.front` in the game and alone in `sandbox.html?e=scooter-row`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
