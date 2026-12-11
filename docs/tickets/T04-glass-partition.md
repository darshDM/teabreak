---
id: T04
title: Glass partition (meeting rooms + boss cabin)
type: object
zone: office
status: doing
entity: glass-partition
anchor: office.f2.cabin.glass-front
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

- [ ] Every panel is an anchor with its size (w, h) published by office-tower.js.
- [ ] Thrown chai and flying chairs also crack it.
- [ ] Spawns at `office.f2.cabin.glass-front` in the game and alone in `sandbox.html?e=glass-partition`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
