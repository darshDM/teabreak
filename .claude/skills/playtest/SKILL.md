---
name: playtest
description: Build Office Block, run its tests and take screenshots of the game or of one entity in the sandbox, then look at them. Use to check a change visually, before marking a ticket done, or when asked to playtest, screenshot or run the game.
---

# Playtest

1. Build and serve the production build (leave the server running in the background):
   ```bash
   npm run build
   ```
   ```bash
   npx vite preview --port 4173 --strictPort
   ```
2. Screenshots (writes PNGs to `shots/`, prints the paths, exits non-zero on console errors):
   - Whole tour of the city: `node scripts/shots.mjs`
   - One entity alone (spawned → hit → broken): `node scripts/shots.mjs --sandbox <entity-id>`
   - One view: `node scripts/shots.mjs --at x,y,z,yaw,pitch` (yaw 0 looks north / −z, `Math.PI`
     looks south towards the road; office floor k is y = 4k)
   - Phone viewport: add `--phone`
3. Open every PNG with the Read tool and check: the thing is visible, sits on the floor, isn't inside
   a wall, the break looks satisfying, the HUD (Stress / Nuksaan) changed.
4. Tests:
   ```bash
   npm test
   ```
   Headless WebGL is software-rendered: tests take a minute or two. On failure, rerun just that test
   with `--trace on` and read `test-results/`.
5. Report what you saw (with the PNG paths) and the test results. `shots/` and `test-results/` are
   not committed.
