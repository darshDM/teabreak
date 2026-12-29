---
id: T37
title: Traffic obeys the signals
type: zone
zone: junction
status: done
entity: 
anchor: 
depends: [T03]
touches: [src/world/street-life.js, src/entities/objects/traffic-signal.js]
---

## What

Vehicles stop at the stop lines on red and go on green.

## Feel

- Expose the signal phase (e.g. ctx.junction.phase(group)) via a small core addition.
- Broken signal = chaos: vehicles honk and crawl.

## Acceptance

- [x] `npm run build` and `npm test` pass; docs updated (ARCHITECTURE / ENTITY_GUIDE) if the contract changed.
- [x] Ticket `status: done`.

## Notes

Done with T39: `light(axis)` in `world/city.js` drives lights and traffic. Not done: chaos at a broken signal
(vehicles keep following the timing).
