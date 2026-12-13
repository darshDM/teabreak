---
id: T20
title: Water cooler
type: object
zone: office
status: done
entity: water-cooler
anchor: office.f1.pantry.cooler
depends: []
touches: [src/entities/objects/water-cooler.js, src/world/zones/office-tower.js, src/core/debris.js, src/legacy/cleaner.js]
---

## What

The pantry water cooler. Glug glug.

## Feel

- Hit: the bottle wobbles, glug sound.
- Break: bottle flies off, big slippery puddle (debris.spill) that makes you slip.

## Acceptance

- [x] Spawns at `office.f1.pantry.cooler` in the game and alone in `sandbox.html?e=water-cooler`.
- [x] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [x] Respects the tone rules in AGENTS.md.
- [x] Ticket `status: done`, with a screenshot path or note below.

## Notes

- Spawns on floors 1–3 (`office.f{1,2,3}.pantry.cooler`); the static cooler boxes in the pantry are gone.
- hp 3, stage at 50%, ₹7,500, relief 5. Hits: the bottle wobbles on a spring, water sloshes out of
  the top and the level drops, glug + bubbles. Stage: the bottle crazes and drips for 6 s (a small
  puddle). Break: the bottle topples off sideways and a 1.1 m slippery flood spreads in front.
- "Paani piyo" interaction: a glug, a little stress relief, toast "Thanda paani. Thoda better laga."
- Core fix: slippery puddles only worked on the ground floor. `debris.spill` puddles now carry their
  floor `y` and radius `r`, and the slip check in `legacy/cleaner.js` uses them (the cleaner's own
  puddles are unchanged; the cleaner only shouts "Floor geela hai" when nearby).
- The collider covers the dispenser only (to 1.05 m): one round the bottle trapped the flying bottle.
- New line for recording: "Thanda paani. Thoda better laga."
- Checked 2026-12-13: sandbox shots (`node scripts/shots.mjs --sandbox water-cooler`); in game on
  floor 2: four punches break it (₹7,800 with dents), walking into the flood slips you (camera drops
  to 0.38 m), "Paani piyo" lowers stress.
