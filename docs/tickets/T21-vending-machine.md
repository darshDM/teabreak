---
id: T21
title: Vending machine
type: object
zone: campus
status: todo
entity: vending-machine
anchor: campus.canteen.vending
depends: []
touches: [src/entities/objects/vending-machine.js, src/world/zones/campus.js (anchor)]
---

## What

A snack vending machine by the canteen that ate your ₹20 yesterday.

## Feel

- Hit: rocks, sometimes drops a free snack (toast 'Finally!').
- Break: glass front shatters, snack packets everywhere. ₹1,20,000.

## Acceptance

- [ ] Spawns at `campus.canteen.vending` in the game and alone in `sandbox.html?e=vending-machine`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
