---
id: T35
title: Mobile performance pass
type: core
zone: core
status: todo
entity: 
anchor: 
depends: []
touches: [src/core/, src/world/]
---

## What

Hit 50+ fps on a mid-range phone in landscape.

## Feel

- Measure draw calls and triangles with renderer.info.
- Lower shadow map size on phones, pixel ratio cap, fewer particles.

## Acceptance

- [ ] Budgets in AGENTS.md.
- [ ] `npm run build` and `npm test` pass; docs updated (ARCHITECTURE / ENTITY_GUIDE) if the contract changed.
- [ ] Ticket `status: done`.

## Notes

- T38 added culling, shared batches (`core/autobatch.js`), low-poly distance shapes and adaptive resolution.
  Left: put canvas signs in an atlas, one draw call per person, and measure fps on a real phone.
