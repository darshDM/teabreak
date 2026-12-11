---
id: T11
title: Traffic cop on the island
type: person
zone: junction
status: todo
entity: traffic-cop
anchor: junction.cop
depends: [T37]
touches: [src/entities/people/traffic-cop.js]
---

## What

Havaldar on the traffic island waving traffic through.

## Feel

- Arm-wave animation that matches the signal phase.
- Hitting him: whistle blast + 'Challan katega!' toast; he blows the whistle at you for 10 s.
- He can be knocked over, but always climbs back onto the island.

## Acceptance

- [ ] Stands at y 0.5 on the island.
- [ ] Spawns at `junction.cop` in the game and alone in `sandbox.html?e=traffic-cop`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
