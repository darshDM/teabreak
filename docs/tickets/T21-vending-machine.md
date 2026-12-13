---
id: T21
title: Vending machine
type: object
zone: campus
status: done
entity: vending-machine
anchor: campus.canteen.vending
depends: []
touches: [src/entities/objects/vending-machine.js, src/world/zones/campus.js (anchor)]
---

## What

A snack vending machine by the canteen that ate your ₹20 yesterday.

## Feel

- Hit: rocks, sometimes drops a free snack (toast 'Finally!').
- Break: glass front shatters, snack packets everywhere. ₹1,20,000.

## Acceptance

- [x] Spawns at `campus.canteen.vending` in the game and alone in `sandbox.html?e=vending-machine`.
- [x] `npm run build` and `npm test` pass (tests/entities.spec.js covers it automatically).
- [x] Respects the tone rules in AGENTS.md.
- [x] Ticket `status: done`, with a screenshot path or note below.

## Notes

- Fictional brand "KHAO-PIYO", red cabinet beside the canteen kitchen facing the tables
  (`campus.canteen.vending`, x −2.2, z −18.62). 20 packets drawn on one canvas (one mesh), with
  shelves, spirals and ₹20 tags; LCD "INSERT ₹20" and a sticker "Out of order? Thoda maaro".
- hp 6, stage at 50%, ₹1,20,000 (₹2,400 a hit), relief 9; stays solid when broken.
- Hits rock it on a spring (forward/back) with a clunk. A packet drops into the tray 25% of the time,
  +12% for every miss (the machine owes you): it leaves an empty slot, a little stress relief and a
  toast ("Finally! Mera ₹20 wala packet!" the first time, then "Ek aur free! Aaj machine ka mood
  accha hai.").
- Stage: cracks on the glass (kept when the canvas is redrawn), sparks, the display dies, the light
  strip flickers. Break: the glass shatters, about 20 packets spray out, sparks and smoke, the light
  goes dark and the machine leans over.
- New lines for recording: the two toasts above.
- Checked 2026-12-13: sandbox shots (`node scripts/shots.mjs --sandbox vending-machine`); in game a
  packet dropped on the second punch, it broke on the sixth (+₹1,20,000) and stayed solid; placement
  checked against the canopy post and kitchen in a screenshot.
