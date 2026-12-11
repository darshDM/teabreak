---
id: T07
title: HR ma'am
type: person
zone: office
status: todo
entity: hr-maam
anchor: office.f1.hr-desk
depends: []
touches: [src/entities/people/hr-maam.js, src/world/zones/office-tower.js (anchor)]
---

## What

The HR lady at her floor 1 desk who threatens policy at you.

## Feel

- Hit lines: 'Yeh POSH training mein aayega!', 'Exit interview abhi karte hain!'
- Second hit: she pulls out a giant rubber stamp and bonks you (camera shake, no damage).

## Acceptance

- [ ] Add anchor office.f1.hr-desk (the only edit allowed in office-tower.js).
- [ ] Keep it slapstick.
- [ ] Spawns at `office.f1.hr-desk` in the game and alone in `sandbox.html?e=hr-maam`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
