---
id: T22
title: Coffee machine
type: object
zone: office
status: todo
entity: coffee-machine
anchor: office.f2.pantry.coffee
depends: []
touches: [src/entities/objects/coffee-machine.js, src/world/zones/office-tower.js (anchor)]
---

## What

The pantry coffee machine that only makes 'hot water'.

## Feel

- Interact: 'Make coffee' → hot water, steam.
- Break: steam burst, brown spill, sparks.

## Acceptance

- [ ] Spawns at `office.f2.pantry.coffee` in the game and alone in `sandbox.html?e=coffee-machine`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
