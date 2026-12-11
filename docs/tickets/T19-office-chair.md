---
id: T19
title: Office chair spin + launch
type: object
zone: office
status: todo
entity: office-chair
anchor: office.f2.desk-1.chair
depends: []
touches: [src/entities/objects/office-chair.js]
---

## What

Spinny office chairs that spin when slapped and roll away when punched.

## Feel

- Slap: spins (yaw velocity), squeaks.
- Punch: rolls off and tips over; seat pops off on break.

## Acceptance

- [ ] Spawns at `office.f2.desk-1.chair` in the game and alone in `sandbox.html?e=office-chair`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
