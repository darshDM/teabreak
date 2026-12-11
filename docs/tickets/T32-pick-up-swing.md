---
id: T32
title: Pick up and swing items
type: core
zone: core
status: todo
entity: 
anchor: 
depends: []
touches: [src/core/, src/player/]
---

## What

Let the player pick up light things (keyboard, stapler, file) and swing them for extra damage.

## Feel

- Hold a picked item instead of chai/cig; swing = attack with kind 'swing' and power 1.5.
- Items break after a few swings.

## Acceptance

- [ ] Core change: update docs/ENTITY_GUIDE.md (new hit kind) and BASE_DAMAGE.
- [ ] Tone: office supplies only; no weapons.
- [ ] `npm run build` and `npm test` pass; docs updated (ARCHITECTURE / ENTITY_GUIDE) if the contract changed.
- [ ] Ticket `status: done`.

## Notes
