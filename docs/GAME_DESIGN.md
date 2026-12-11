# Game design

## Pitch

You had a terrible week. Your manager sent a "quick sync" invite for 7 pm on a Friday. Clock in at
Blockworks, grab a chai at the tapri, and take it out on the office, the boss, his car and the
neighbourhood, one satisfying crunch at a time. Ten minutes later you feel better.

## Pillars

1. **Instant catharsis.** Every input does something: a hit always gets a sound, a wobble, a reaction.
   No menus, no fail states, no timers.
2. **A place you recognise.** An Indian tech-park street: chai tapri, auto stand, xerox shop, society
   garden, traffic cop. Small, dense, and full of details worth wrecking.
3. **Slapstick, not violence.** Cartoon physics, dizzy stars, ragdolls that get back up, Hinglish
   one-liners. Never blood, never weapons. (Full rules: AGENTS.md.)
4. **Plays anywhere.** A phone in landscape is a first-class target; one tap to start, no downloads.

## Loop

Walk → find something (or someone) annoying → hit it → it reacts, cracks, breaks → **Stress** drops,
**Nuksaan ₹** climbs → find the next, bigger thing. Stress hits 0: "Stress-free! Ab chai pe chalein?"
and a 20-second calm, then a new email from the boss sets it back to 100. The best bill is kept on
the device.

## Scoring

| Event | Stress | Bill |
|---|---|---|
| Punch/slap a colleague | −1 (−3 knock-down) | — |
| Hit the boss | −2.5 per hit, −12 when he goes down | — |
| Throw chai at someone | −1.5 | — |
| Knock a prop flying | −1.2 | monitor ₹9,000 · chair ₹4,500 · plant ₹1,200 … |
| Damage an entity | `hitRelief` (default −0.6) | 2% of its value per hit |
| Break an entity | `relief` (printer −8, glass −6, car −25) | its `value` (printer ₹45,000, car ₹8,50,000) |

Values are tuned for feel, not realism: bigger and more personal things should feel better.

## Controls

| | PC | Phone (landscape) |
|---|---|---|
| Move / look | WASD + mouse | left / right joystick |
| Punch / slap | R / T | Punch / Slap buttons |
| Action (sit, buy, print, talk, lift…) | E (first button) | the buttons in the middle |
| Sip chai / puff | Q / F (hold) | Sip / Puff (hold) |
| Throw chai / cigarette | H / G | Throw buttons |

Actions appear as buttons near what they belong to; entities add their own (`interact`).

## Tone guide for content

- Targets are things and situations, not groups of people. The boss is a cartoon of a type, not a
  real person.
- Lines are short, Hinglish, workplace-funny: "Yeh appraisal mein jayega!", "Quick sync baad mein!"
- People always recover: they get up rubbing their head, sometimes angrier, never hurt.
- Protected: animals, the chaiwala and tapri gang, street vendors.

## Content roadmap

The first city slice and its tickets are in `docs/CITY_PLAN.md`. Priorities: things in the office
and around the boss first (highest catharsis), then the campus, then the neighbourhood characters.
