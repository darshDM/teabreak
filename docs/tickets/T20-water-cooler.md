---
id: T20
title: Water cooler
type: object
zone: office
status: todo
entity: water-cooler
anchor: office.f1.pantry.cooler
depends: []
touches: [src/entities/objects/water-cooler.js, src/world/zones/office-tower.js (anchor)]
---

## What

The pantry water cooler. Glug glug.

## Feel

- Hit: the bottle wobbles, glug sound.
- Break: bottle flies off, big slippery puddle (debris.spill) that makes you slip.

## Acceptance

- [ ] Spawns at `office.f1.pantry.cooler` in the game and alone in `sandbox.html?e=water-cooler`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
