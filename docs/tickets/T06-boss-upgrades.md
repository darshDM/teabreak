---
id: T06
title: Boss upgrades: begs, runs, hides
type: person
zone: office
status: todo
entity: boss-khanna
anchor: office.f2.cabin.boss
depends: [T02]
touches: [src/entities/people/boss-khanna.js, src/data/reactions.js]
---

## What

Make Khanna sir react to a beating instead of just standing there.

## Feel

- Under 50% hp: begs with new lines ('Ok ok, hike de dunga!', 'Appraisal mein A+ pakka!').
- After a knock-down: 40% chance he runs for the cabin door, then around the floor.
- Sometimes hides under his desk (crouch) until you leave.

## Acceptance

- [ ] New lines are text pops; list them in Notes for voice recording later.
- [ ] Never leaves floor 2 (stays inside the office.f2 bounds).
- [ ] Spawns at `office.f2.cabin.boss` in the game and alone in `sandbox.html?e=boss-khanna`.
- [ ] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [ ] Respects the tone rules in AGENTS.md.
- [ ] Ticket `status: done`, with a screenshot path or note below.

## Notes
