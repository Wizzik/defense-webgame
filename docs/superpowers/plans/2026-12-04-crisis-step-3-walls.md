# Crisis step 3: walls (2026-12-04)

> Spec: `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, section 3 "Hrad a hradby" and "Nepřátelé";
> roadmap row 3 of `2026-12-03-crisis-rebuild-roadmap.md`. Branch `claude/crisis-step-3-walls` from
> `claude/crisis-step-2-heroes` (PR #66, not merged); rebase onto `main` once #66 merges.

**Petr, 2026-12-04 (mid-step):** "Ta prohra při 50 - to nedělej zatím, nech tam hrad s 10 000 hp". So the castle keeps
its hp (58 000 -> 10 000), the run is lost when it falls as before, and the inside count is only shown in the HUD
(no countdown, no loss). The rows of the table below about the loss at 50, the warnings and moving the castle's
item effects to the barricades are postponed until he decides.

**Goal (spec):** the castle has no hp. A ring wall of radius 700 with three gates (N, E, W) stands around it, one barricade
in each gate. Enemies go to the nearest gate and break its barricade; every enemy inside the wall counts (common 1,
elite 3, boss 10); at 50 a 5 s countdown starts and the run is lost when it runs out. Done when a run is lost by 50
inside and the autopilot defends. Worlds 2-5 are locked (no wall for them yet); saved progress stays.

## Rules (approved by the spec; numbers marked [tune] are mine and may change after Petr plays)

| rule | value |
|---|---|
| ring wall | radius 700 (segment axis), thickness 90, gates N (0, 700), E (700, 0), W (-700, 0), each 300 wide [tune: 300 so the 100-cell flow grid keeps a free cell in the gap] |
| barricade | a circle of radius 180 in each gate, hp 20000 [tune], x (1 + 0.25 per extra player, the castle's old co-op step), regenerates 1 % of max hp a minute while it stands (the castle's old regen) |
| broken barricade | stays open in step 3; repair for gold comes in step 4 |
| heroes | walk through barricades (they are ours); the wall stops everybody |
| enemies outside | siegers walk the static flow field to the castle (it leads to the nearest open gate by path length); an enemy whose target lies inside the wall and who stands within 300 [tune] of the live barricade nearest to it attacks the barricade (melee and ranged alike, its reach to the circle's edge) |
| hunters | go for heroes as today (`hunterShare`); a hero inside makes them break a barricade too |
| enemies inside | go for the nearest hero standing inside; with none inside they go for the castle and hit it (Petr: castle 10 000 hp) |
| `heroDefendRange` | removed; siegers still turn to a hero within `siegerAggroRange` (250) and leave him beyond `leashRange` |
| inside | an enemy whose centre is within 700 - 45 of the castle; weights common 1, faction elite 3, boss 10; recounted every step, so a killed or pushed-out enemy stops counting |
| loss | inside >= 50: a countdown of 5 s; below 50 it stops and starts again from 5 s next time; at 0 the run is lost (`result: "castle"`, end text "The walls were overrun") |
| warnings | an event when the count first reaches 25 and 40 (again after it has fallen below that line); the HUD counter is always shown |
| castle effects of items and spells | now act on the barricades: `castle_ward` = barricades take that share less; `gold_heals_castle` heals the most damaged standing barricade; the shield spell and item make barricades immune and autocast when an attacked barricade is low; slams and strikes that reached the castle wall now hurt a barricade in their circle |
| worlds 2-5 | locked in the world screen (a world without `map.castleWall`); the sim still runs them (tests) |

## Tasks (TDD, one commit each, `npm run check` before each)

1. **Data.** `design/worlds.yaml` world 1: `map.castleWall { radius, gates, gateWidth }` (thickness is `feature.thickness`),
   the ring's segments added to `feature.segments` (computed by a scratch script: 15° arcs, gaps of 300 at the
   gates), paths redrawn to the three gates, `clear.castle` 1000. `design/rules.yaml`: `castle { radius }` only;
   new `walls { barricade: { hp, radius, regenPercentPerMinute, aggroRange }, inside: { loseAt, countdownSeconds,
   warnAt, weights: { common, elite, boss } } }`; `heroDefendRange` and `coop.perPlayer.castleHp` go
   (`barricadeHp` in its place). Schemas, fixtures and the generated json by the data-build rule (copied 1:1).
2. **Barricades in the sim** (`sim/walls.ts`): typed state (x, y, hp, maxHp, lastHitTick, per gate), built from the
   world in `Run`; `damageBarricade` (ward, shield), regen, a `BarricadeBroken` event; `pushOutBarricades` for
   enemies; the hash mixes their hp.
3. **Enemy targets** (`sim/enemy-ai.ts`): the rules of the table; castle damage removed (`damageCastle` becomes
   `damageBarricade`), slams and strikes hit a barricade in reach.
4. **Inside counter and loss** (`sim/walls.ts` `updateInside`, `checkEnd`): weights, countdown, warning events;
   `castle.hp` and `regenCastle` removed; items and shield moved to barricades.
5. **Autopilot** (`sim/bot.ts`): a bot-only defend range in place of `heroDefendRange`; threats inside first; the
   chest walk needs inside < 10 in place of castle hp. `sim:run` reports `inside` peaks and barricades left.
6. **Client:** HUD counter `Inside N / 50` (amber from 25, red from 40, countdown at 50) in place of the castle bar;
   barricade look (a wooden fence per gate, hp bar, gone when broken); the castle-attacked banner reads "Barricade
   under attack"; end screen text; worlds 2-5 locked; `window.__game` gets `inside` and `barricades`; the net
   protocol version goes up.
7. **Checks:** digest, `sim:run --hero all --seeds 1-5` before and after (table in STATUS), e2e, DECISIONS and STATUS.

## Not in this step
Repair, towers and build speed (step 4); new chests and crises (step 5); the boss's phases (step 6).
