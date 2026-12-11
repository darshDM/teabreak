---
id: T10
title: Scrum master in the meeting room
type: person
zone: office
status: todo
entity: scrum-master
anchor: office.f1.meeting
depends: []
touches: [src/entities/people/scrum-master.js, src/world/zones/office-tower.js (anchor)]
---

## What

Stands at the whiteboard in the floor 1 meeting room running a stand-up that never ends.

## Feel

- Idle lines: 'Quick 2 minute stand-up', 'Let's take this offline'.
- Hit: sticky notes burst off him (debris.paper in yellow).

## Acceptance

- [ ] Works with the whiteboard (T24) if present.
- [ ] Spawns at `office.f1.meeting` in the game and alone in `sandbox.html?e=scrum-master`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
