---
id: T24
title: Meeting room whiteboard
type: object
zone: office
status: todo
entity: whiteboard
anchor: office.f1.meeting.whiteboard
depends: []
touches: [src/entities/objects/whiteboard.js, src/world/zones/office-tower.js (anchor)]
---

## What

Whiteboard covered in a 'Q3 roadmap'.

## Feel

- Hit: marker scribbles get messier (redraw canvas).
- Break: board falls off the wall, markers scatter.

## Acceptance

- [ ] Spawns at `office.f1.meeting.whiteboard` in the game and alone in `sandbox.html?e=whiteboard`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
