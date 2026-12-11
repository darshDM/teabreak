---
id: T26
title: Gate 2 boom barrier
type: object
zone: campus
status: todo
entity: boom-barrier
anchor: campus.gate.barrier
depends: []
touches: [src/entities/objects/boom-barrier.js]
---

## What

The red-white striped barrier arm at Gate 2.

## Feel

- Interact: 'Lift barrier' raises it for 5 s.
- Hit: arm bounces; break: arm snaps in half and hangs.

## Acceptance

- [ ] Anchor has length 3.4 (arm length).
- [ ] Spawns at `campus.gate.barrier` in the game and alone in `sandbox.html?e=boom-barrier`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
