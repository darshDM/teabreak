---
id: T13
title: Delivery boy on a scooter
type: person
zone: market
status: todo
entity: delivery-boy
anchor: market.food.front
depends: []
touches: [src/entities/people/delivery-boy.js]
---

## What

Rides up to the Chinese fast food shop, parks, runs in, runs out.

## Feel

- Hit the scooter: it tips over (dominoes with T27 if nearby).
- Hit him: food parcel bursts (noodle chunks), 'Rating 1 star dunga!'

## Acceptance

- [ ] Spawns at `market.food.front` in the game and alone in `sandbox.html?e=delivery-boy`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
