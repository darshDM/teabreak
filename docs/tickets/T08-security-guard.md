---
id: T08
title: Security guard who chases you
type: person
zone: campus
status: todo
entity: security-guard
anchor: campus.gate.guard
depends: [T26]
touches: [src/entities/people/security-guard.js]
---

## What

Gupta ji at Gate 2. Ignores you until the damage bill crosses ₹1,00,000, then gives chase blowing his whistle.

## Feel

- Whistle sfx (sfx.tone) while chasing, stops at the campus walls.
- If he catches you: toast 'Pakda gaya!' and he walks you back to the gate (teleport), no penalty.
- Can be knocked over like anyone else (he gets up angrier).

## Acceptance

- [ ] Reads ctx.score.bill. Uses ctx.blocked() to path around.
- [ ] Spawns at `campus.gate.guard` in the game and alone in `sandbox.html?e=security-guard`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
