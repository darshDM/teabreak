---
id: T16
title: Shopkeepers react
type: person
zone: market
status: todo
entity: shopkeeper
anchor: market.swt.keeper
depends: []
touches: [src/entities/people/shopkeeper.js, src/world/props.js]
---

## What

Turn the static shopkeepers into one reusable entity spawned at every market.<kind>.keeper.

## Feel

- Each kind has its own lines (sweets: 'Kaju katli toot gayi!').
- Breaking things in their shop makes them shout and throw you out (push).

## Acceptance

- [ ] Remove the static F.st() keepers in props.js shopUnit once the entity spawns at all keepers.
- [ ] Spawns at `market.swt.keeper` in the game and alone in `sandbox.html?e=shopkeeper`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
