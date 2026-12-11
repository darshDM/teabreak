---
id: T23
title: Fire extinguisher foam
type: object
zone: office
status: todo
entity: fire-extinguisher
anchor: office.f2.extinguisher
depends: []
touches: [src/entities/objects/fire-extinguisher.js, src/world/zones/office-tower.js (anchor)]
---

## What

Red extinguisher on the wall. Punch it and it goes off.

## Feel

- Break: spins around on the floor spraying white foam particles for 4 s, foam puddles are slippery.

## Acceptance

- [ ] Not a weapon: the player cannot pick it up (until T32 decides otherwise).
- [ ] Spawns at `office.f2.extinguisher` in the game and alone in `sandbox.html?e=fire-extinguisher`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
