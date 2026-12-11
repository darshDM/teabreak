---
id: T29
title: Sweet shop display counter
type: object
zone: market
status: todo
entity: sweet-display
anchor: market.swt.counter
depends: []
touches: [src/entities/objects/sweet-display.js, src/world/props.js]
---

## What

The glass sweets counter inside Gupta Sweets.

## Feel

- Glass cracks then shatters, laddoos roll out (orange chunks).
- Shopkeeper (T16) reacts if present.

## Acceptance

- [ ] Spawns at `market.swt.counter` in the game and alone in `sandbox.html?e=sweet-display`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
