# Castles of worlds 2-5 (2026-12-05)

Petr: "can you produce next maps according to what we learnt at our first? Also I dont want to have every other the
same size of castle. Buď inovativní, zkus navrhnout tvary, které budou bavit, klidně víc bran, méně bran, víc věží,
méně věží, hranatý tvar nebo něco zajímavého."

## What world 1 taught (kept for every castle)
- The heroes live inside; enemies spawn on the ring 2200-2600 and break the gates' palisades; crises stand on the
  gates' axes 1700-2600 out. So a castle stays within about 1850 of the centre (wall face included) and every gate
  stays within about 1650, at least 250 inside the nearest crisis spot.
- Every gate is covered by at least one tower spot: the point 250 outside the gate's middle is within 1300 (the Frost
  and Lightning range) of a spot.
- A spot's build ring never touches a palisade's repair ring (distance over 360), and a spot stands at least 120 off
  the wall's face.
- Gates at least 400 wide (the 100-unit flow grid needs a free cell); paths lead from the castle out through each gate.
- No islands inside the castle (`clear.castle` = its farthest point + half the wall + 100); the hero's start
  (0, 500) is inside.

## The five castles (each different in size, gates and towers)
| World | Castle | Shape | Gates (width) | Towers | What it plays like |
|---|---|---|---|---|---|
| 1 Silver March | the ring (unchanged) | circle r 1500 | 3 N/E/W (900) | 4 diagonals | the baseline |
| 2 Red Waste | Clan Longhall | rectangle 3000 x 1400 | 2 E/W at the short ends (900) | 4, two by each gate | few gates, big pushes, a 3000 run between them |
| 3 Shadewood | Thorn Crown | five-pointed star of ancient trees, tips 1800, recesses 1150 | 5 in the recesses (500) | 5, one in each point | many narrow gates, each a pocket under two towers' crossfire |
| 4 Frostreach | Frost Spike | triangle pointing north, corners 1750, sides 875 out | 3 in the sides' middles (600) | 3 in the corners | the gates right by the castle, towers far in the corners at the edge of their reach |
| 5 Blightscar | Shattered Citadel | hexagon, corners 1650 | 4 breaches in the slanted sides (500); first 6, one per side | 6, one in every corner (first 3) | the most towers; the north and south sides whole, so packs from there walk round to a breach |

- The castle's wall is the world's feature, drawn in the world's style: Red Waste a wall of red stone (its river is
  gone), Shadewood a wall of ancient trees, Frostreach an ice ridge (thickness 150), Blightscar a broken wall. The old
  features (river, tree ring, ice horseshoe, octagon) are dropped: they stood where the castles now stand.
- Shadewood's thornbrake zones move out of the castle (five zones outside the star's points).
- Gate order (`gates`): gates 1 and 2 are the pair of the choice crisis (ram + caravan), as world 1's east and west.
  With two gates (Red Waste) the choice takes gates 0 and 1.

## Code
- `castleWall` takes either `radius` (world 1's circle, unchanged) or `outline` (a polygon of the wall's axis,
  counter-clockwise). Gates lie on the outline's edges; a palisade spans the gate along its edge.
- `isInside`: inside the outline and at least half the wall's thickness from it (the circle as before).
- The fire reaches the wall at the outline's distance along its direction (`wallReach`), + `wallMargin`.
- Gate names come from the gate's direction (north, north-east, ...), not its index.
- World 1 is unchanged, so the determinism digest stays.
- Worlds 2-5 open in the world screen (they have a castle now) and get crises, towers and repairs like world 1.

## Not in this step
- Balance per world (autopilot runs per world come after Petr has played them).

![The five castles](2026-12-05-castles-worlds-2-5.png)
