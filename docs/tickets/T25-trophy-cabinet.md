---
id: T25
title: Trophy cabinet in the boss cabin
type: object
zone: office
status: done
entity: trophy-cabinet
anchor: office.f2.cabin.trophies
depends: [T04]
touches: [src/entities/objects/trophy-cabinet.js, src/world/zones/office-tower.js (anchor)]
---

## What

Khanna sir's 'Best Manager 2019' trophies in a glass cabinet.

## Feel

- Glass doors shatter, trophies tumble out as physics chunks.
- The boss gasps (text pop) if he is standing.

## Acceptance

- [x] Spawns at `office.f2.cabin.trophies` in the game and alone in `sandbox.html?e=trophy-cabinet`.
- [x] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [x] Respects the tone rules in AGENTS.md.
- [x] Ticket `status: done`, with a screenshot path or note below.

## Notes

- Stands on the west wall of the boss cabin beside the bookshelf (`office.f2.cabin.trophies`,
  x −14.6, z 9.0, facing into the cabin). Wood frame, 2 shelves + the base, glass doors with a gold
  strip, a plaque "KHANNA SIR · ACHIEVEMENTS" and 7 trophies in gold, silver and bronze (the big one is
  Best Manager 2019). 27 meshes.
- hp 4, stage at 50%, ₹45,000 (₹900 a hit), relief 8; the frame stays solid when broken.
- Hits rattle the cabinet on a spring with a wooden thud and a clink, and knock a trophy over onto its
  side. Stage: crack stars on both doors. Break: both doors shatter, the trophies tumble out into the
  cabin as physics chunks, plus a little glitter on the floor.
- Khanna sir reacts with a text pop if he is up (not knocked down) on floor 2 within 15 m.
- New lines for recording: boss "Arre arre, trophy ko nahi!" (glass cracks), boss "MERI TROPHIES!
  2019 ki thi!!" (break); toast "Best Manager 2019… ab Best Manager zero."
- Checked 2026-12-21: sandbox shots (`node scripts/shots.mjs --sandbox trophy-cabinet`); in game the
  boss popped both lines, the cabinet broke on the fourth landed punch (+₹45,000, 32 debris pieces
  incl. glass) and the frame still blocks; `ctx.blocked` is clear in front of it.
