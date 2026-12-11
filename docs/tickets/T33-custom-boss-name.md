---
id: T33
title: Custom boss name (local only)
type: core
zone: core
status: todo
entity: 
anchor: 
depends: [T02]
touches: [src/core/, index.html]
---

## What

Let players type their own boss's name on the start screen, shown on the cabin sign and in pops.

## Feel

- Stored in localStorage only, never sent anywhere.
- Defaults to Khanna sir.

## Acceptance

- [ ] Sanitize to letters/spaces, 20 chars.
- [ ] `npm run build` and `npm test` pass; docs updated (ARCHITECTURE / ENTITY_GUIDE) if the contract changed.
- [ ] Ticket `status: done`.

## Notes
