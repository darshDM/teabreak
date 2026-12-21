---
id: T23
title: Fire extinguisher foam
type: object
zone: office
status: done
entity: fire-extinguisher
anchor: office.f2.extinguisher
depends: []
touches: [src/entities/objects/fire-extinguisher.js, src/world/zones/office-tower.js (anchor)]
---

## What

Red extinguisher on the wall. Punch it and it goes off.

## Feel

- Break: spins around on the floor spraying white foam particles for 4 s, foam puddles are slippery.

## Acceptance

- [x] Not a weapon: the player cannot pick it up (until T32 decides otherwise).
- [x] Spawns at `office.f2.extinguisher` in the game and alone in `sandbox.html?e=fire-extinguisher`.
- [x] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [x] Respects the tone rules in AGENTS.md.
- [x] Ticket `status: done`, with a screenshot path or note below.

## Notes

- One on each office floor 1-3 (the ticket named floor 2): on the office face of the stairwell wall
  near the stairs exit (`office.f{1,2,3}.extinguisher`, x 10.9, z −4.6), with a "FIRE" sign above.
  Red can with label, valve, handle, gauge, hose and nozzle on a bracket. 11 meshes.
- hp 2, ₹6,000, relief 6. It is an entity, not a prop, so it can't be picked up or swung.
- Hit: swings on its hook with a metal clank and a little "pssht" puff of foam.
- Break: it is knocked off the bracket, tips over as it falls and hits the floor, then spins on the
  tiles for 4 s (slowing down, skittering inside a small box in front of the wall) with a hiss,
  spraying white foam particles sideways out of the nozzle. Foam aimed at the wall splatters back off
  it. Every 0.5 s a slippery foam puddle lands where the spray hits the floor (8 in all, always on
  the office side). Then it lies still. Its wall collider goes when it falls.
- New line for recording (toast): "Pssshhhh! Foam party! Nuksaan +₹6,000".
- Checked 2026-12-21: sandbox shots (`node scripts/shots.mjs --sandbox fire-extinguisher`); in game on
  floor 2 it broke on the second landed punch (+₹6,000), fell, spun for 4 s (about 29 rad in all)
  and left 8 foam puddles, all in front of the wall; walking into the foam made the player slip.
