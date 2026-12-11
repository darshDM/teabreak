---
id: T01
title: Office printer (reference object)
type: object
zone: office
status: done
entity: printer
anchor: office.f2.printer
depends: []
touches: [src/entities/objects/printer.js]
---

## What

The Floor 2 printer that always jams. Reference template for object entities.

## Feel

- A good whack un-jams it (3 pages fly out) or jams it again (ERROR 49).
- Half HP: red ERROR 49, LED red, smoke puffs.
- Break: explodes into chunks, sparks, a paper storm. ₹45,000.

## Acceptance

- [x] Print action still works (jams 80% of the time).
- [x] Done: see src/entities/objects/printer.js.
- [x] Spawns at `office.f2.printer` in the game and alone in `sandbox.html?e=printer`.
- [x] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [x] Respects the tone rules in AGENTS.md.
- [x] Ticket `status: done`, with a screenshot path or note below.

## Notes
