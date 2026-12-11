---
id: T30
title: Xerox machine
type: object
zone: market
status: todo
entity: xerox-machine
anchor: market.xer.back
depends: []
touches: [src/entities/objects/xerox-machine.js, src/world/props.js]
---

## What

The photocopier at the back of the xerox shop.

## Feel

- Interact: 'Xerox your face' → a page with a blocky face flies out.
- Break: lid flies off, paper storm, toner smoke.

## Acceptance

- [ ] Spawns at `market.xer.back` in the game and alone in `sandbox.html?e=xerox-machine`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
