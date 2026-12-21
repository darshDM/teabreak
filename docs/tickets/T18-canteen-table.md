---
id: T18
title: Canteen table flip
type: object
zone: campus
status: done
entity: canteen-table
anchor: campus.canteen.table-1
depends: []
touches: [src/entities/objects/canteen-table.js, src/world/zones/campus.js]
---

## What

Flip the canteen tables. Plates and glasses go everywhere.

## Feel

- Punch: table flips over (rotate group, keep a collider), plates fly (chunks), spill puddle.
- Can be flipped back with an interaction 'Set table right'.

## Acceptance

- [x] Remove the static tables from campus.js once the entity spawns at table-1..3.
- [x] Spawns at `campus.canteen.table-1` in the game and alone in `sandbox.html?e=canteen-table`.
- [x] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [x] Respects the tone rules in AGENTS.md.
- [x] Ticket `status: done`, with a screenshot path or note below.

## Notes

- The three static canteen tables (and their stools) are gone from `campus.js`; the entity spawns at
  `campus.canteen.table-1..3`. Each: table (top, pedestal, foot), 4 red stools and lunch (2 thalis
  with dal, rice, sabzi and roti, a vada pav plate, a chai cup, 2 glasses of water). 22 meshes.
- hp 1: a punch, kick or throw flips it; a slap only rattles the plates. ₹1,800 a flip, relief 4.
- Flip: the table hops, turns over away from you and lands upside down where it stood, the far stools
  go over and the near ones skid back. The lunch flies off as physics chunks (12), a slippery dal
  puddle spreads on the flip side, with a whoosh, a crash and steel plates clattering. The collider
  is swapped for the upside-down shape (pedestal sticking up, top face down on the floor), so the
  flying plates land on the real table.
- "Set table right" (shown once it has landed) puts the table and stools back with fresh thalis, and
  you can flip it again; every flip adds to the bill. The entity flips `self.broken` back itself.
- New lines for recording (toasts): "Table palat di! (╯°□°)╯︵ ┻━┻", "Phir palat di! Nuksaan
  +₹1,800", "Sorry bhaiya, galti se ho gaya.", "Bhaiya, ek thali aur lagana.", "Table seedhi. Gussa
  thoda kam."
- Checked 2026-12-21: sandbox shots (`node scripts/shots.mjs --sandbox canteen-table`); in game
  table-1 flipped on the first punch (+₹1,800) and ended upside down (rotation −π), the "Set table
  right" button in the action bar put it back unbroken, a second punch flipped it again (+₹1,800),
  walking across the dal puddle made the player slip, and it blocks the player both ways up.
