---
id: T05
title: Boss's car in the reserved bay
type: object
zone: campus
status: doing
entity: boss-car
anchor: campus.parking.boss-slot
depends: [T02]
touches: [src/entities/objects/boss-car.js]
---

## What

Khanna sir's shiny sedan in parking bay 1. The single most satisfying thing in the game.

## Feel

- Hits dent panels (they shift and darken), side mirrors and bumper pop off.
- Windows shatter one by one (debris shatter), headlights crack.
- Car alarm (sfx.alarm) + blinking hazard lights once damaged; break = everything off, ₹8,50,000.
- If the boss is near (or anywhere), he yells about his car (text pop).

## Acceptance

- [ ] Stays solid after breaking (keepCollidersOnBreak).
- [ ] Alarm stops after ~25 s.
- [ ] Spawns at `campus.parking.boss-slot` in the game and alone in `sandbox.html?e=boss-car`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
