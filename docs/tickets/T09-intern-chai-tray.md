---
id: T09
title: Intern with a chai tray
type: person
zone: office
status: todo
entity: intern-chai-tray
anchor: office.f2.pantry
depends: []
touches: [src/entities/people/intern-chai-tray.js, src/world/zones/office-tower.js (anchor)]
---

## What

An intern who walks between the pantry and the desks carrying a tray of chai glasses.

## Feel

- Hit him: the tray flies, glasses shatter (debris.shatter small), chai spill puddle (slippery).
- He apologises to YOU ('Sorry sir! Main naya hoon!').

## Acceptance

- [ ] Patrol between two anchors on floor 2.
- [ ] Spawns at `office.f2.pantry` in the game and alone in `sandbox.html?e=intern-chai-tray`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
