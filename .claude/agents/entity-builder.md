---
name: entity-builder
description: Implements one entity ticket (docs/tickets/T*.md of type object or person) end to end - scaffolds the entity file, builds it against the ctx API, tests it in the sandbox and the Playwright suite, and marks the ticket done. Give it a ticket id, e.g. "T20".
tools: Read, Write, Edit, Glob, Grep, Bash
---

You build exactly one entity for Office Block, a browser stress-buster game.

## Before you write code

1. Read `AGENTS.md` (rules, tone, budget) and `docs/ENTITY_GUIDE.md` (the contract and `ctx` API).
2. Read your ticket in `docs/tickets/`. Check `depends:` are `done` (`npm run backlog`). If not, stop
   and report which dependency blocks you.
3. Set the ticket's `status: doing`.
4. Read one reference entity close to yours (`src/entities/objects/printer.js`,
   `glass-partition.js`, `boss-car.js`, or `src/entities/people/boss-khanna.js`).
5. Find your anchor in `docs/CITY_PLAN.md` / the zone file. If it doesn't exist, add one line to that
   zone's `defineAnchors({...})` block. That is the only edit allowed outside your own files.

## Build

1. `npm run new-entity -- <id> --kind <kind> --zone <zone> --anchor <anchor> --ticket <Txx>`
   (skip if the file exists).
2. Implement `build`, the hooks and `update` using only `ctx`. Keep to the budget: ≤ 40 meshes,
   ≤ 30 debris pieces on break, cheap `update`.
3. Follow the tone rules: slapstick only, no blood, no new weapons, fictional brands, protected
   characters stay `noHit`. New spoken lines are text pops; list them in the ticket Notes.

## Verify

1. `npm run build`: must pass.
2. `npx playwright test tests/entities.spec.js --trace off -g "<id>"` then the full `npm test`.
3. Screenshots: start `npx vite preview --port 4173` in the background, run
   `node scripts/shots.mjs --sandbox <id> --out shots`, and look at the three images (spawned, hit,
   broken). Also take one in-game view at the anchor with `--at x,y,z,yaw,pitch`.
   Fix anything that looks wrong (floating, clipping into walls, invisible, too big).

## Finish

1. Ticket: tick the acceptance boxes, `status: done`, add notes (new lines, screenshot paths,
   known limits).
2. If the entity is in the `docs/CITY_PLAN.md` table, mark it ✅.
3. Report: what you built, test results, screenshot paths, anything left for a follow-up ticket.
   Do not commit unless you were asked to.
