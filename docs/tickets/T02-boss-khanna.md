---
id: T02
title: Khanna sir (reference person)
type: person
zone: office
status: done
entity: boss-khanna
anchor: office.f2.cabin.boss
depends: []
touches: [src/entities/people/boss-khanna.js]
---

## What

The delivery manager in his Floor 2 cabin. Reference template for person entities.

## Feel

- Greets you when you enter his cabin, then walks up into your face.
- His voice lines come from data/reactions.js ('boss').
- 6 punches to ragdoll him; big stress relief.

## Acceptance

- [x] Done: see src/entities/people/boss-khanna.js.
- [x] Spawns at `office.f2.cabin.boss` in the game and alone in `sandbox.html?e=boss-khanna`.
- [x] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [x] Respects the tone rules in AGENTS.md.
- [x] Ticket `status: done`, with a screenshot path or note below.

## Notes
