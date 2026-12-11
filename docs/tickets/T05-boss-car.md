---
id: T05
title: Boss's car in the reserved bay
type: object
zone: campus
status: done
entity: boss-car
anchor: campus.parking.boss-slot
depends: [T02]
touches: [src/entities/objects/boss-car.js]
---

## What

Khanna sir's shiny sedan in parking bay 1. The single most satisfying thing in the game.

## Feel

- Hits dent panels (they shift and darken), side mirrors and bumper pop off.
- Windows shatter one by one (debris shatter), headlights crack.
- Car alarm (sfx.alarm) + blinking hazard lights once damaged; break = everything off, ₹8,50,000.
- If the boss is near (or anywhere), he yells about his car (text pop).

## Acceptance

- [x] Stays solid after breaking (keepCollidersOnBreak).
- [x] Alarm stops after ~25 s.
- [x] Spawns at `campus.parking.boss-slot` in the game and alone in `sandbox.html?e=boss-car`.
- [x] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [x] Respects the tone rules in AGENTS.md.
- [x] Ticket `status: done`, with a screenshot path or note below.

## Notes

- Reverse-parked, nose out towards the driveway: the anchor now faces `-PI/2`.
- hp 10, stages at 75 / 50 / 25 %. Every hit dents the panel nearest the blow (pushed in, skewed,
  darker) or, on glass, cracks the window (milky) and shatters it on the second hit. Stage 1: a mirror
  pops off and the headlights die; stage 2: front bumper and windscreen; stage 3: the other mirror,
  rear bumper and two more windows. Break: the remaining glass goes, hood flies open, smoke and sparks,
  the car sags; the alarm dies with a wheeze and the hazards go dark.
- Alarm + blinking hazards start on the first hit and stop 25 s after the last one.
- ₹8,000 per dent (`hitValue`) and ₹8,50,000 on break; relief 20, the biggest in the game.
- The boss yells over his head if he is within 15 m on the same level, otherwise as a toast "Khanna
  sir (khidki se): …" (rate-limited to one line per 3.5 s).
- New lines for recording (text only for now):
  - "MERI GAADI!! Abhi EMI bhi baaki hai!"
  - "Haath mat lagao! Kal hi polish karwayi thi!"
  - "Yeh company car nahi hai, MERI hai!"
  - "Security! SECURITY!"
  - "Insurance claim phir se?!"
  - "Mirror! Mera side mirror!"
  - "Ab main auto se office aaunga?!" (on break)
- Checked 2026-12-11: sandbox shots (`node scripts/shots.mjs --sandbox boss-car`), in-game punches
  from the nose and the side (windows, hood dents, mirror + bumper, hazards, toast), thrown chai.
