---
id: T12
title: Auto driver who refuses every ride
type: person
zone: street
status: todo
entity: auto-driver
anchor: street.auto-stand
depends: []
touches: [src/entities/people/auto-driver.js, src/world/zones/main-street.js (anchor)]
---

## What

Sits in the parked auto by the office. Talk: 'Wahan nahi jaayega.' Every time.

## Feel

- Interact 'Ask for a ride' → random refusal line.
- Hit: he honks and drives off down the road, returns after a minute.

## Acceptance

- [ ] Add anchor street.auto-stand near the parked autos at x -14..-18, z 24.75.
- [ ] Spawns at `street.auto-stand` in the game and alone in `sandbox.html?e=auto-driver`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
