---
id: T31
title: Park swings
type: object
zone: park
status: todo
entity: park-swing
anchor: park.swing
depends: []
touches: [src/entities/objects/park-swing.js]
---

## What

The two swing seats in the society garden.

## Feel

- Hit: the seat swings (pendulum) and creaks.
- Break: chain snaps, seat drops.

## Acceptance

- [ ] Kids are not in the game; the swings are empty.
- [ ] Spawns at `park.swing` in the game and alone in `sandbox.html?e=park-swing`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
