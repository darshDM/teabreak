---
id: T06
title: Boss upgrades: begs, runs, hides
type: person
zone: office
status: done
entity: boss-khanna
anchor: office.f2.cabin.boss
depends: [T02]
touches: [src/entities/people/boss-khanna.js, src/world/zones/office-tower.js (anchors)]
---

## What

Make Khanna sir react to a beating instead of just standing there.

## Feel

- Under 50% hp: begs with new lines ('Ok ok, hike de dunga!', 'Appraisal mein A+ pakka!').
- After a knock-down: 40% chance he runs for the cabin door, then around the floor.
- Sometimes hides under his desk (crouch) until you leave.

## Acceptance

- [x] New lines are text pops; list them in Notes for voice recording later.
- [x] Never leaves floor 2 (stays inside the office.f2 bounds).
- [x] Spawns at `office.f2.cabin.boss` in the game and alone in `sandbox.html?e=boss-khanna`.
- [x] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [x] Respects the tone rules in AGENTS.md.
- [x] Ticket `status: done`, with a screenshot path or note below.

## Notes

- Moods in `update()`, only while core has him standing (`actor.st === 'ok'`):
  - **normal**: walks up to you in his cabin; if the desk blocks him he goes round it by
    `office.f2.cabin.side`.
  - **beg** (hp ≤ 50%): hands folded, a nervous bob, shuffles after you (stays in punching range).
    The first line is the voiced `b3` ("Ok ok, hike de dunga!"), then text pops every ~3 s.
  - **run** (40% after a knock-down): out of the cabin door and round the loop
    `office.f2.run-1..4`, then back to his chair. Clamped to `office.f2.floor`; skips a waypoint
    after 1.5 s stuck.
  - **hide** (30% after a knock-down): crouches behind his desk with his hands over his head,
    peeks now and then, stands up once you have been out of the cabin for 4 s. Hitting him flushes
    him out into beg.
- Lines live in the entity file (not `data/reactions.js`, which expects voice clips).
- New lines for recording:
  - beg: "Appraisal mein A+ pakka!", "Bonus double! Promise!", "Roz work from home! Roz!",
    "Main toh mazaak kar raha tha!", "Friday ko half day, done!"
  - run: "Bachaooo! Security!", "HR! HR ko bulao!", "Main toh bas quick sync bol raha tha!"
  - hide: "Main meeting mein hoon...", "Shhh... out of office hoon.", "Yahan koi nahi hai..."
  - flushed out: "Theek hai, theek hai! Nikal raha hoon!"; back up: "Chalo... ab sab normal hai na?"
- Checked 2026-12-13 in the game (scripted): punched into beg (pops seen), a full run lap
  (no sample off floor 2, back in his chair), crouched behind the desk and peeking; boss smoke test
  and entity test pass.
