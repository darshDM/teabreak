---
id: T39
title: Endless city, everything outdoors breakable, new people, no voices
type: core
zone: core
status: done
entity: 
anchor: 
depends: []
touches: [src/core/, src/world/, src/player/, tests/]
---

## What

Requested by the owner: an open world that renders what is visible or reachable; better looking people who
move naturally; the red block at the entrance gone; no fly, dog, cow or voices; every item and vehicle
outdoors breakable.

## Notes

- City: `world/stream.js`. Wrecking: `core/kinds.js`, `core/wreck.js`, `loose()` in `core/builders.js`.
- People: `world/figure.js` (shape), `core/pose.js` (walk, idle, sitting), one draw call each.
- The red block was a box built for the delivery person's bag; the bag is now part of the figure.
- Fixed on purpose: buildings, compound walls and the tapri counter (it sells chai).
- Tests: `tests/city.spec.js`.
- Traffic obeys the signals everywhere, which also covers T37.
