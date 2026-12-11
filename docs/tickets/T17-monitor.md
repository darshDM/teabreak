---
id: T17
title: Monitors crack and spark
type: object
zone: office
status: todo
entity: monitor
anchor: office.f2.desk-1.monitor
depends: []
touches: [src/entities/objects/monitor.js, src/world/zones/office-tower.js]
---

## What

Desk monitors are legacy physics props today. Make the ones on floor 2 entities that crack before they fly.

## Feel

- Hit 1: spider-web crack drawn on the screen canvas.
- Hit 2: sparks, screen goes blue (BSOD-style, fictional OS).
- Break: launches like the old prop, ₹9,000.

## Acceptance

- [ ] Coordinate with the legacy PROPLIST monitors (skip building those for desks that get the entity).
- [ ] Spawns at `office.f2.desk-1.monitor` in the game and alone in `sandbox.html?e=monitor`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
