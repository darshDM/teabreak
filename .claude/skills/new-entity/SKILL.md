---
name: new-entity
description: Add a new interactive person or object to Office Block (one file in src/entities/), from a ticket or an idea. Use when asked to add, build or implement an entity, a destructible, a character or a ticket like T18.
---

# New entity

1. Read `AGENTS.md` and `docs/ENTITY_GUIDE.md` if they are not already in context.
2. Pick or create the ticket:
   - From a ticket id: read `docs/tickets/<id>-*.md`, check `depends` with `npm run backlog`.
   - From an idea: choose a zone and anchor from `docs/CITY_PLAN.md`; `npm run new-entity` will
     create the ticket for you.
3. Set the ticket `status: doing`, then scaffold:
   ```bash
   npm run new-entity -- <id> --kind object --zone <zone> --anchor <anchor> --ticket <Txx>
   ```
4. Implement against `ctx` only (see the reference entities listed in the guide). Need a new spot?
   Add one line to the zone's `defineAnchors` block.
5. Verify:
   ```bash
   npm run build
   ```
   ```bash
   npx playwright test tests/entities.spec.js --trace off -g "<id>"
   ```
   Then run the `/playtest` skill for screenshots of the sandbox and the in-game spot, and look at them.
6. Finish the ticket (`status: done`, ticked acceptance, notes with any new lines and screenshot
   paths) and mark the CITY_PLAN table row ✅ if it has one.

Parallel work: hand each ticket to the `entity-builder` agent (`.claude/agents/entity-builder.md`);
tickets marked `[ready]` in `npm run backlog -- --ready` don't touch each other's files.
