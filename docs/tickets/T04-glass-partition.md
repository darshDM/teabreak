---
id: T04
title: Glass partition (meeting rooms + boss cabin)
type: object
zone: office
status: done
entity: glass-partition
anchor: office.f2.cabin.glass-front-a
depends: []
touches: [src/entities/objects/glass-partition.js, src/world/zones/office-tower.js]
---

## What

Replace the static glass walls of the meeting rooms (F1, F3) and the boss cabin (F2) with breakable panels.

## Feel

- Hits crack it (crack lines drawn on the pane, glass tick sound).
- Break: shatters into pooled shards with a crash, collider removed so you can walk through.
- Each panel ₹18,000-ish, scaled by size.

## Acceptance

- [x] Every panel is an anchor with its size (w, h) published by office-tower.js.
- [x] Thrown chai and flying chairs also crack it.
- [x] Spawns at `office.f2.cabin.glass-front-a` (and the other 14 panels) in the game and alone in `sandbox.html?e=glass-partition`.
- [x] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [x] Respects the tone rules in AGENTS.md.
- [x] Ticket `status: done`, with a screenshot path or note below.

## Notes

- 15 panels: `office.f{1,3}.meeting.glass-*` and `office.f2.cabin.glass-*` (`front-a/b/c`, `side-a/b`),
  each anchor carries `w`, `h` and (cabin only) `blinds`. The static glass and the cabin blinds loop
  were removed from `office-tower.js`.
- hp 2.6 (three punches; thrown chai takes 0.35), stage at 50% spreads the cracks. Price per panel is
  `self.value` = ₹1,800 per m² (₹18,200 for a 2.7 × 3.75 m pane); `core/damage.js` now honours a
  per-instance `self.value`.
- Cracks are drawn on a transparent canvas at the hit point; the break throws shards (and the boss's
  blinds) the way the blow went, removes the collider and you can walk into the cabin.
- Checked 2026-12-11: sandbox shots (`node scripts/shots.mjs --sandbox glass-partition`), in-game
  punch through the cabin front (bill +₹18,200, walked through), thrown chai cracks it.
