---
id: T03
title: Traffic signal
type: object
zone: junction
status: done
entity: traffic-signal
anchor: junction.signal.nw
depends: []
touches: [src/entities/objects/traffic-signal.js]
---

## What

Signal poles on the four junction corners, lights cycling in sync.

## Feel

- Hit: the pole wobbles with a metal bang.
- Half HP: malfunction, blinking amber.
- Break: head flies off, coloured lens chunks, pole stays bent. ₹60,000.

## Acceptance

- [x] Done.
- [x] Spawns at `junction.signal.nw` in the game and alone in `sandbox.html?e=traffic-signal`.
- [x] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [x] Respects the tone rules in AGENTS.md.
- [x] Ticket `status: done`, with a screenshot path or note below.

## Notes
