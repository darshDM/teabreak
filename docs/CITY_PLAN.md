# City plan: the first slice

The game is one small Indian neighbourhood built around the Blockworks office. This page is the map
agents work from: **where every zone is, which file builds it, which anchors it publishes, and which
tickets fill it with things to break.** The zone files are the source of truth for coordinates; if you
move something, update this page in the same change.

## Axes and units

- `x` = east, `y` = up, `z` = **south** (towards the main road). 1 unit = 1 metre.
- Office floors are `H = 4` m apart: floor `k` stands at `y = 4k` (ground 0, floor 2 is `y = 8`).
- Facing (yaw) for anchors and entities: `0` faces +z (the road), `Math.PI` faces −z (the office),
  `Math.PI/2` faces +x (east), `-Math.PI/2` faces −x. Keep to multiples of 90° (colliders are boxes).
- Shared constants live in [`src/world/city.js`](../src/world/city.js) (road grid, junction, ground taken by the zones).
- The hand-built zones below take x −48…83, z −66…53. Around them the city is generated and never ends
  (`src/world/stream.js`), so a new zone must also widen `TAKEN` in `city.js`.

## Map (north is up, so −z is up; not to scale)

```
z=-66  ───────────────────── (city goes on) ─────────────────────────────  │     │
z=-58    [Neelkanth A]     [Neelkanth B]     [Neelkanth C]                  │  C  │  [apts]
z=-50  ┌──────────────── railing (gap x -2..2) ───────────────┐            │  R  │
       │  walking track loop · play area · gazebo · benches   │ SOCIETY    │  O  │
       │                                                      │ PARK       │  S  │
z=-21  └───────── Neelkanth wall (gate x -9.5..-6.5) ─────────┘            │  S  │
z=-19     [canteen]            [smoking corner] [tank]                      │     │
z=-10  ┊ Shanti ┊  ┌────── OFFICE TOWER (4 floors) ──────┐ drive ┌parking┐ │  R  │  [apts]
       ┊ Kunj   ┊  │  x -15..15, z -10..10               │  way  │bays   │ │  O  │
       ┊ wall   ┊  │  lobby · desks · cabin · pantry     │       │1 boss │ │  A  │
z=10   ┊        ┊  └─────────────────────────────────────┘       │…8     │ │  D  │
z=19.4 ══ wall ══   forecourt · scooters · tapri (x -9)    [GATE 2]+guard ══ │     │
z=19.5 ──────────────────────────── footpath ───────────────────────── ┌───┴─────┴───┐
z=24   ════════════════════════ MAIN ROAD (east-west) ═══════════════  │  JUNCTION   │ ═══
z=32   ──────────────────── footpath · bus stop (x 48) ─────────────── └───┬─────┬───┘
z=37   [shop row: med mob xer │ swt kir sal │ bak food │ …]  MARKET LANE   │     │  [apts]
z=47                                                                       │     │
       x=-47                     x=0                       x=24.8         x=56  x=64   x=70
```

## Zones

| Zone | File | Area (x, z) | What is there | Anchor prefix |
|---|---|---|---|---|
| Office tower | `src/world/zones/office-tower.js` | x −15…15, z −10…10, 4 floors | Lobby, desks, boss cabin (F2), meeting rooms (F1, F3), pantry, stairs, lift | `office.*` |
| Office campus | `src/world/zones/campus.js` | x −24.8…24.8, z −20.6…19.5 (around the tower) | Gate 2 with boom barrier + guard cabin, east parking strip (boss = bay 1), canteen and smoking corner behind the tower | `campus.*` |
| Main street | `src/world/zones/main-street.js` | x −100…56, z 10…37 | The road, footpaths, chai tapri, carts, side apartments and society walls | — (add `street.*` when needed) |
| Market lane | `src/world/zones/market-lane.js` (+ `shopUnit` in `props.js`) | x −47…52, z 37…47 | Shop-houses facing the road. **Walk-in:** mobile, xerox, sweets | `market.<kind>.*` |
| Traffic junction | `src/world/zones/junction.js` | cross road x 56…64 (z −66…100), square at z 24…32 | Signals on 4 corners, zebra crossings, cop's traffic island, cop booth, bus stop, corner buildings | `junction.*` |
| Society park | `src/world/zones/society-park.js` | x −26…26, z −50…−21 (towers to z −63) | Walking track, play area (swings, slide, see-saw), gazebo, benches, notice board, Neelkanth towers | `park.*` |

### Anchors published (summary: the zone file has the exact list)

- **office:** `office.f2.cabin` (area), `office.f2.cabin.boss|side|door|trophies`, `office.f2.printer`,
  `office.f2.run-1..4` + `office.f2.floor` (boss escape loop), `office.f{1,2,3}.pantry.cooler`,
  `office.f{1,2,3}.extinguisher`,
  `office.f{1,2,3}.…glass-*` panels (see the glass-partition entity).
- **campus:** `campus.gate.barrier` (`length` 3.4), `campus.gate.guard`, `campus.gate.cabin`,
  `campus.parking.boss-slot`, `campus.parking.bay-2` … `bay-8`, `campus.parking.lane`,
  `campus.canteen` (area), `campus.canteen.counter|cook|vending|table-1..3`, `campus.smoking.bench|ashtray`,
  `campus.back.water-tank`.
- **market:** for every shop kind (`med mob xer swt kir sal bak food`): `market.<kind>.front`
  (footpath in front), `.keeper`, `.counter`; walk-ins add `.inside`, `.shelf`, `.back`.
- **junction:** `junction.center`, `junction.signal.{nw,ne,sw,se}`, `junction.cop` (on the island,
  `y` 0.5), `junction.cop-booth`, `junction.busstop`, `junction.zebra.{w,e,n,s}`.
- **park:** `park.gate`, `park.notice`, `park.track.{sw,nw,ne,se}` (jogging loop), `park.play` (area),
  `park.swing`, `park.slide`, `park.seesaw`, `park.gazebo`, `park.bench-1..4`, `park.lawn`.

In the running game, `__dbg.ctx.anchors('campus.')` lists them with coordinates.

## Planned entities → tickets

Status lives in each ticket's frontmatter (`npm run backlog` prints the table). ✅ = shipped.

| Zone | Entity | Kind | Ticket |
|---|---|---|---|
| office | Printer ✅ | object | T01 |
| office | Khanna sir (boss) ✅ | person | T02 |
| junction | Traffic signal ✅ | object | T03 |
| office | Glass partition ✅ | object | T04 |
| campus | Boss's car ✅ | object | T05 |
| office | Boss upgrades: begs, runs, hides under desk ✅ | person | T06 |
| office | HR ma'am | person | T07 |
| campus | Security guard who chases you | person | T08 |
| office | Intern with coffee tray | person | T09 |
| office | Scrum master | person | T10 |
| junction | Traffic cop | person | T11 |
| street | Auto driver | person | T12 |
| market | Delivery boy | person | T13 |
| park | Society secretary aunty | person | T14 |
| park | Jogging uncle | person | T15 |
| market | Shopkeepers react | person | T16 |
| office | Monitor crack + sparks | object | T17 |
| campus | Canteen table flip ✅ | object | T18 |
| office | Office chair spin + launch | object | T19 |
| office | Water cooler (puddle → slip) ✅ | object | T20 |
| campus | Vending machine ✅ | object | T21 |
| office | Coffee machine | object | T22 |
| office | Fire extinguisher foam ✅ | object | T23 |
| office | Whiteboard | object | T24 |
| office | Trophy cabinet (boss cabin) ✅ | object | T25 |
| campus | Boom barrier | object | T26 |
| street | Scooter dominoes | object | T27 |
| street | Food carts | object | T28 |
| market | Sweet shop display | object | T29 |
| market | Xerox machine | object | T30 |
| park | Swings | object | T31 |
| core | Pick up and swing items | core | T32 |
| core | Custom boss name (local only) | core | T33 |
| core | three.js upgrade | core | T34 |
| core | Mobile performance pass | core | T35 |
| core | Save progress | core | T36 |
| junction | Traffic obeys signals | zone | T37 |

## Next slices (not started)

Ideas for later plans, in rough order: a second office floor plan (open bay + server room), the
market's back gully with the tea-stall uncle's godown, a metro station entrance past the junction,
the society's clubhouse. Add each one here as a new zone row before building it.
