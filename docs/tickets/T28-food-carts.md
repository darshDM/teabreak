---
id: T28
title: Food carts
type: object
zone: street
status: todo
entity: food-cart
anchor: street.cart.panipuri
depends: []
touches: [src/entities/objects/food-cart.js, src/world/zones/main-street.js]
---

## What

Pani puri and fruit carts on the footpath.

## Feel

- Hit: cart rocks, fruit rolls off (chunks).
- Break: glass box shatters, puris everywhere.
- The vendor is not hittable (tone rule: street vendors are friends).

## Acceptance

- [ ] Spawns at `street.cart.panipuri` in the game and alone in `sandbox.html?e=food-cart`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
