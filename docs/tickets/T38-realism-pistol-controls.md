---
id: T38
title: Realistic rendering, momentum movement, pistol, dropdown controls
type: core
zone: core
status: done
entity: 
anchor: 
depends: []
touches: [src/core/, src/player/, src/ui/, src/world/, tests/]
---

## What

Requested by the owner: textures and shaders with dynamic light, shadows, reflections, clouds and fog;
faster, physical movement; a pistol; selection menus instead of a growing row of buttons; playable on a phone.

## Feel

- Run 5.2 m/s, sprint 8 m/s, jump, momentum; loose props and people react when you run into them.
- The pistol is slapstick: chalk dust, people fly and get back up.

## Acceptance

- [x] `npm run build` passes; tests cover movement, pistol, menus and touch controls.
- [x] Docs updated (AGENTS, ARCHITECTURE, ENTITY_GUIDE, GAME_DESIGN).

## Notes

- Draw calls in the main pass on Medium at 915 × 412: street 212, road 188, office floor 190, junction 27,
  park 26. The ≤ 150 budget is still missed on the street and in the office: canvas signs (one call each)
  and people are the largest groups left. Real phone fps has not been measured, see T35.
- New lines to record: "Arre, dekh ke!", "Oye, dhakka mat do!", "Line mein aao bhai!", "Aaram se!".
