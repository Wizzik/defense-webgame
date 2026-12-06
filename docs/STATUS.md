# Status

Updated 2026-12-04 (crisis steps 2-4 merged to `main`; steps 5-7 on PR #69). Read this first when you resume work.

## Direction (Petr, 2026-12-03)

**Start from `docs/NEXT.md`** (the current step and next actions). Crisis rebuild: roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`; step 1 merged (below), waits for Petr's playtest;
step 2 (heroes) done in a reduced form; step 3 (walls) and step 4 (building, towers) are built (below). It replaces the open points of the order below.

## Gate bars, co-op build times, crisis circles, crises through the bosses, co-op copies (PR #85, 2026-12-06)
- Done (DECISIONS, newest section): the gate bars hide the rows of a previous world (world 4 showed five gates after
  world 3); co-op jobs a third shorter, towers and their upgrades built at once; a hero holding an obelisk stone or
  the fire's well draws 3 heavies every 4 s; crises no longer stop at 880 s, they come through every boss and the
  finale; a teammate's shadow copies show his own hero, not yours.
- Petr checks:
  - Play world 3, then world 4 in the same page: three gate bars.
  - https://wizzik.github.io/defense-webgame/?debug=1&world=4 : press 1-3 at a tower spot with gold: the tower stands
    at once, an upgrade too; in co-op a repair of 2 players takes about 6.7 s (was 10).
  - `window.__game.debug.crisis("obelisk")`, stand at a stone: heavies come at you every 4 s while you stand there.
  - A full run: crises still come during the bosses and the final boss.
  - Co-op with a Mirrorblade teammate: his Twin Shades look like his hero.
  - A boss with the shield modifier (high gear or Hell, e.g. `?debug=1&difficulty=hell`): no long hits for 1 at the
    start; only after the boss kills a hero does it get a shield (hits for 1 until it breaks), and it does not regrow.
  - The end screen (`?debug=1&phase=21`, then `window.__game.debug.killBoss()`): the loot as icons with a tooltip,
    the damage meter below with Party / Kills / Compare (with `&mate=sparkshot` or the companion).

## Fewer good drops, crises x1.5, the knight as a companion (PR #85, 2026-12-06)
- Done (DECISIONS, newest section): drops 0.2 % mythic, 1 % legendary, 5 % epic from every boss; an item from every
  2nd crisis only; every crisis but the golem x1.5 harder, the portal keeper sends packs twice as often; the saved
  knight walks and fights with the heroes and obeys pings.
- Petr checks:
  - A normal run: a handful of items at the end, mostly common and rare.
  - https://wizzik.github.io/defense-webgame/?debug=1&companion=1 then `window.__game.debug.crisis("portal")` in the
    console: the keeper's packs every 6 s, bigger.
  - The same with `window.__game.debug.crisis("knight")`: free him, bring him to his gate; then he follows you, runs at
    enemies near you; ping Retreat (G) and he goes to the castle.

## Damage meter Compare fits its panel (main, 2026-12-06)
- Fix: the Compare table had a fixed 320 px panel and spilled out with 3-4 players. The panel now grows with the
  columns (at most the screen), the columns share it evenly, names wrap in the header, long sources end in "..." with
  a tooltip.
- Petr checks: https://wizzik.github.io/defense-webgame/?debug=1&mate=sparkshot,skyweaver,serpent-shaman : N, tab
  Compare: four columns inside the panel.

## Companion as a player, boss attacks, elite spells, twice the crises (PR #84 merged at Petr's word, 2026-12-06)
- Done (DECISIONS, newest section): the solo companion counts as a second player (difficulty, castle, gates, chests)
  and deals full damage; boss auto attacks x2 (spells unchanged); every faction elite casts one boss spell (Captain
  line, Warlord nova, Bone Tyrant rain, Grove Warden ring); boss slam and strike no longer hurt the castle; Searing
  Rounds 150 -> 671 (level 1 -50 %, top unchanged); twice the crises (shorter gaps, the director holds 15 s, two
  kinds at once). Tower upgrades unchanged.
- Autopilot (companion, gear mid, seeds 1-10): Sparkshot wins 8 -> 2, Redcleaver 5 -> 4; crises a run ~6 -> ~12-13.
- Petr checks:
  - https://wizzik.github.io/defense-webgame/?debug=1&phase=3&companion=1 : the Captain lays a line of circles toward
    the hero every 6 s.
  - https://wizzik.github.io/defense-webgame/?debug=1&phase=6&companion=1 : the Warlord's nova under the hero.
  - https://wizzik.github.io/defense-webgame/?debug=1&phase=11&companion=1 : the Bone Tyrant's rain around the hero.
  - https://wizzik.github.io/defense-webgame/?debug=1&phase=16&companion=1 : the Grove Warden's ring around itself
    (step in to it or out of the band).
  - https://wizzik.github.io/defense-webgame/?debug=1&hero=sparkshot&companion=1 : Searing Rounds burns weaker at low levels, the same at level 6.
  - A normal run with the companion: about twice the crises, sometimes two at once; bosses hit harder in melee, their
    circles never hurt the castle.

## HUD: companion list under the gate bars (main, 2026-12-06)
- Fix: the co-op / companion list sat at a fixed `top: 228px` and covered the gate bars in worlds with 5 gates. It now
  lives in the HUD's left column and flows under the gate bars, whatever their number.
- Petr checks: https://wizzik.github.io/defense-webgame/?debug=1&world=3&companion=1 : "(companion)" row below the last
  gate bar, nothing overlaps.

## Castles of worlds 2-5 (branch `claude/determined-dijkstra-f09g1z`, PR #82 merged at Petr's word, 2026-12-05)
- Done: every world has its own castle (plan `docs/superpowers/plans/2026-12-05-castles-worlds-2-5.md`): Red Waste a
  long hall with 2 gates and 4 towers, Shadewood a five-pointed star of trees with 5 gates and 5 towers, Frostreach a
  triangle of ice with 3 gates by the castle and 3 towers in the corners, Blightscar a broken hexagon with 4 breaches
  and 6 towers. Worlds 2-5 are open in the world screen with crises, towers and repairs; world 1 is unchanged.
- Gate names follow the gate's direction (north-east, south, ...) in the gate bars, crisis news and warnings.
- Gear screen: an equipped item in the collection has a bright green frame, a green tint and a check badge.
- Petr checks:
  - https://wizzik.github.io/defense-webgame/?debug=1&world=2 : two gates at the ends, the run between them, towers by
    the gates reach the palisade.
  - https://wizzik.github.io/defense-webgame/?debug=1&world=3 : five narrow gates in the star's recesses, each under two
    towers; thornbrake outside the points.
  - https://wizzik.github.io/defense-webgame/?debug=1&world=4 : gates close to the castle, towers far in the corners
    (do they still reach the gates' fights?).
  - https://wizzik.github.io/defense-webgame/?debug=1&world=5 : four breaches, a tower in every corner. The autopilot loses 4 of 4 here
    (world 1's ring in world 5: 2 of 4): lower world 5's strength 1.1 to 1.0?
  - https://wizzik.github.io/defense-webgame/ menu, Gear: are equipped items easy to tell apart now?
  - In each: crises at the right gates (the news names the gate's direction), the fire stops at the wall, the choice
    crisis at two different gates (Red Waste: east and west).
- Not done: balance per world (autopilot runs per world) after Petr has played them.

## Attack speed cap, co-op drops per player, gear screen (branch `claude/gear-ui-and-attack-speed`, PR #81 merged at Petr's word, 2026-12-05)
- Done: base attacks at most 1.5/s with harder hits (same DPS); every co-op player gets his own drops; gear screen
  tabs (All / Items / Legendary / Mythic), bigger item pictures and stat icons, icons on the stat sheet, unequip
  buttons (hero, every hero, the menu's ✕). DECISIONS "Attack speed cap". Generated json edited in the cloud: rerun
  `data:build` locally.
- Petr checks: https://wizzik.github.io/defense-webgame/?debug=1&hero=stormseer : Gear: the tabs, the picture sizes,
  the icons beside every stat and its groups (Attributes, Defense, Attack, Spells, Utility), Attacks / s about 1.5-1.6 with a bigger Attack damage, ✕ Unequip all / ✕ Every hero;
  the menu's ✕ beside the hero's gear. Co-op: two players should get different items from the same boss.

## Melee damage cut 30 %, Spirit Ward and Steel Cyclone shorter (branch `claude/melee-cleave`, PR #80 merged at Petr's word, 2026-12-05)
- Done: melee heroes take 0.7 (was 0.5), Spirit Ward x0.7 long, Steel Cyclone x0.7; melee average 8.3 -> 7.6 wins of
  10 (DECISIONS "Melee damage cut 30 %"). Generated json edited in the cloud: rerun `data:build` locally.
- Petr checks: https://wizzik.github.io/defense-webgame/?debug=1&companion=1&hero=redcleaver (a melee hero feels the
  hits more), `...&hero=serpent-shaman&phase=10` (the ultimate's shield ends sooner), `...&hero=mirrorblade&phase=10`.
- Ironroar power 0.24 (was 0.16): 4 -> 8 of 10. Open: Mirrorblade and Serpent Shaman 10 of 10.

## Hero balance with the companion (branch `claude/balance-weak-heroes`, PR #79 merged at Petr's word, 2026-12-05)
- Done: Serpent Shaman as companion deals 0.45 (`rules.companion.damageOf`), six weak heroes stronger, the ten-of-ten heroes and Serpent Shaman weaker, Mirrorblade's ultimate x0.7,
  Ashsinger tougher, Radiant Pulse x2; `sim:run` prints the hero's and the companion's damage shares. Numbers and wins
  in DECISIONS ("Hero balance with the companion"). Generated json edited in the cloud: rerun `data:build` locally.
- Petr checks (a few minutes each, with the companion as in solo):
  https://wizzik.github.io/defense-webgame/?debug=1&companion=1&hero=gravecaller ,
  `...&hero=ashsinger` (she should live longer), `...&hero=lightbinder` (the pulse should now hurt),
  `...&hero=mirrorblade` (the cyclone weaker) and `...&hero=redcleaver` (Serpent Shaman as companion is weaker).
- Open: melee heroes still win about 8 of 10, ranged ones 3-7 (see DECISIONS); early losses at 4-8 min with no tower.

## Party damage meter, kills per player; upgrades to 15; the autopilot plays the crises (branch `claude/crisis-next-events`, PR #77, 2026-12-05)
- Done: the meter's Party / Kills / Compare tabs and a player's breakdown on a click; own kills in the HUD; towers and
  barricades up to 15 levels; `sim:run` always with the companion, who fills the fire's well, frees and escorts the
  knight and lights the golem's runes. Balance with the companion in DECISIONS ("Tower and barricade upgrades").
- Petr checks: https://wizzik.github.io/defense-webgame/?debug=1&companion=1&phase=4 : the meter on the right (N):
  Party bars for you and the companion, click one (its spells, "◂ Party" back), Kills, Compare; top right "Kills: n
  · team m". Towers / gates: `window.__game.debug.grantGold(50000)`, then 1/2/3 at a tower and 1 at a gate past 5.

## Forest fire, lost knight, own looks, elite health bars, autopilot builds (branch `claude/crisis-next-events`, draft PR #77, 2026-12-05)
- Done: two new pool crises (DECISIONS, same day): the forest fire (deep in the woods off the gates, ragged flames, a
  well outside) and the lost knight (free him, escort him, he guards the gate); the golem as a walking pile of rocks,
  the knight gilded with a banner; elite health bars; the autopilot builds towers and fortifies gates. Unit and e2e
  tests. Digest `4ae0d17f`.
- Balance (`--gear mid`, seeds 1-5, all heroes): wins 2 -> 8 of 115 (DECISIONS); the castle still falls in 99 of 108 losses.
- Not done: the autopilot and the companion do not beat out fires, free the knight or light the golem's runes.
- Petr checks (console `window.__game.debug.crisis("...")`):
  - Fire: https://wizzik.github.io/defense-webgame/?debug=1&phase=8 then `crisis("fire")`: the warning ring stands far
    out in the woods (off the gates), a ragged burning front creeps to the wall; stand in it (you burn, it dies out in
    2 s) or fill the well (a stone outside, 8 s); let it reach the wall: the gate loses 20 % and you 40 gold.
  - Knight: `crisis("knight")`: a gilded knight with a banner among captors far out; walk to him, then stay near: he
    walks to the gate and fights; at the gate he stays as its guard (blue ring) and strikes enemies.
  - Golem: `crisis("golem")`: a walking pile of rocks with glowing eyes, the arms slam the gate; cracked: cyan.
  - Elites (rush elites, crisis units) have a green bar with a gold edge; bosses and common enemies none.

## Stat sheet; the menu's hero from the front (branch `claude/crisis-golem`, PR #75, 2026-12-05)
- Done: the stat sheet beside the doll (gear screen, C in a run) with hover help; the menu shows the chosen hero from
  the front, without the companion.
- Petr checks: https://wizzik.github.io/defense-webgame/ (Gear; a run and C): the Stats column, hover a line.
- The doll's totals row is gone; its middle shows the hero's own model (gear screen and C).

## Revive circle, the menu's hero and gear (branch `claude/crisis-golem`, 2026-12-05)
- Done: revive radius 220 with a green ring, faster with two, a 2 s grace; the companion stays by a fallen teammate
  under attack; the menu shows the chosen hero up close and his gear.
- Petr checks: https://wizzik.github.io/defense-webgame/ (a wide window): the hero on the right, his gear below; pick
  others. In co-op (or `?debug=1&mate=stormseer`, `window.__game.debug.down(0)`): the green ring, two in it revive faster.

## The golem (branch `claude/crisis-golem`, 2026-12-05)
- Done: a new pool crisis, the golem (plan `docs/superpowers/plans/2026-12-05-crisis-golem.md`): stone skin, two runes
  that crack it for 12 s, it smashes its gate. Unit and e2e tests. The autopilot and the companion do not light runes.
- Petr checks: https://wizzik.github.io/defense-webgame/?debug=1&phase=8 , console
  `window.__game.debug.crisis("golem")`: the warning, a big golem at a gate, two rune stones; stand on both, the HUD
  shows CRACKED and it melts; leave it alone and it breaks the gate.

## In-run menu, co-op hero change, passives to level 9 (branch `claude/crisis-step-9-boss`, PR #74, 2026-12-05)
- Done: Esc opens Resume / Settings / Leave (e2e); the co-op end screen's Change hero (protocol test; not tested with
  two real windows); the six passives go to level 9 with linear rows. Digest `798f47b0`.
- Petr checks: Esc in a run (https://wizzik.github.io/defense-webgame/?debug=1); in a real co-op run lose, then Change
  hero on both windows and Again: the new heroes play; take a passive past level 5 (cards offer it up to 9).

## Two-phase bosses, cause of death, tower keys 1/2/3, barricade upgrades (branch `claude/crisis-step-9-boss`, draft PR #74, 2026-12-05)
- Done: boss phase 2 at half hp (Ring spell, faster casts, x1.15 walk, news, shake, boss-bar mark); the end screen names
  the killer; tower keys 1/2/3, upgrades 2.5 s and much stronger; barricade upgrades (key 1, 5 s, +25 % hp, 5x); no
  tower range rings; big crisis banners. Digest `7d83d14c`. `npm run check` and the e2e building/boss/end tests pass.
- Not done: elite health bars (plan rule 6), the autopilot does not fortify barricades, no balance run of the stronger
  towers (`sim:run` before / after).
- Petr checks:
  - Boss: https://wizzik.github.io/defense-webgame/?debug=1&phase=6 (the first miniboss comes at its start, 4:10: at half hp the news, the ring,
    faster casts).
  - Die on purpose (to a boss, to common enemies, let the castle fall): the end screen's orange line names the cause.
  - Towers and barricades: https://wizzik.github.io/defense-webgame/?debug=1&phase=4 (gold: `window.__game.debug.grantGold(5000)` in the console): 1/2/3 at a spot, then
    1/2/3 at the built tower (2.5 s each); 1 at a gate upgrades it (the gate bar's % falls as the max grows).
  - Crisis news is a big banner; no range rings around towers.

## Solo companion; gates' hp bars (branch `claude/crisis-step-5-crises`, draft PR)

Plan `docs/superpowers/plans/2026-12-05-solo-companion.md`; DECISIONS "Solo companion". Built: an AI companion of
the complementary role in solo runs (not counted for the difficulty, 60 % damage), steered by pings on the ping wheel (hold G, point, release: Defend holds, Assist / On my way come, Retreat back, Repair); a world-screen toggle; green gate bars in the left column. Digest unchanged
(`9e63493d`: solo runs without a companion). Not measured with `sim:run` yet (it has no companion flag).

**Petr checks:**
- A normal run (no debug): the world screen shows "Companion: on"; with Stonehorn a Serpent Shaman plays along
  ("(companion)" in the left column); with a ranged hero a Stonehorn.
- Debug: [https://wizzik.github.io/defense-webgame/?debug=1&companion=1&hero=stonehorn](https://wizzik.github.io/defense-webgame/?debug=1&companion=1&hero=stonehorn): point the mouse
  somewhere, hold G, move the mouse towards Defend, release: the companion walks there and holds it; Retreat brings it
  back; Repair at a damaged gate repairs it. The wheel shows what each ping orders it.
- The left column: North / East / West Gate with green bars, amber when low, "broken, repair it (E)" when open.

## Ranged enemies shoot through the gates (2026-12-05)

DECISIONS "Ranged enemies shoot through the gates". Digest `9e63493d`.

**Petr checks:** stand just inside a gate while shooters (musketeers, spear throwers, archers) press against the
palisade: they shoot you; the melee ones keep hitting the palisade; behind the wall away from a gate nobody shoots you.

## Build times 5 s, x the players in co-op (2026-12-05)

DECISIONS "Build times". Repair, towers and upgrades take 5 s solo, x the players in co-op (2 players 10 s); a
repair always takes its full time. Digest `1a591736`.

**Petr checks:** solo, repair a damaged gate (E) and build a tower: both take 5 s; with `&mate=stonehorn` (debug
co-op) the same jobs take 10 s for one hero, about 6 s for both heroes at the site.

## Blender heroes, stages 5-6: every hero our own model (branch `claude/festive-rubin-hxymc7`, DONE, waits for Petr, 2026-12-05)

- Petr, 2026-12-04: "namodeluj všechny postavičky, zhruba". All 24 heroes are now Blender models of our own; the
  KayKit manifest cuts no hero any more (`HEROES` is empty), `tools/blender-build/models.ts` lists all 24.
- Shared kit `tools/blender-build/lib/kit.py` (heads, hats, hoods, horns, ears, snouts, manes, beards, torso, robe,
  cape, wings, shell, tail, arms, legs, and the weapons: sword, axe, cleaver, hammer, staff with 9 tops, wand, book,
  dagger, glaive, shield, crossbow, gun, spark rifle, gauntlet); each hero is one short recipe
  `tools/blender-build/heroes/<id>.py` whose docstring says the look and which spells it comes from.
- 1300-1820 triangles and 181-226 kB a hero (KayKit cut: about 5000 and 330 kB); clips as before (Punch per hero as
  in the old manifest row, Galestrider now `Unarmed_Melee_Attack_Punch_A`: he fights with his fists). Stonehorn is
  unchanged.
- Built in the cloud container: `pip install bpy` (5.3) plus `apt-get install libegl1 libegl-mesa0` for the review
  renders; `BLENDER` points to a small wrapper that runs `build.py` with `python3` (docs/TOOLS.md).
- Checked: `tests/assets.test.ts`, the hero shots (`hero-<id>`), review renders of every clip (no tearing; robes
  follow the hips, the legs swing inside them).
- Weapons redone the same day (Petr: prettier, more striking, at most 20 % bigger): `lib/weapons.py` (edged blades,
  runes, gems, ribbons, sparks around staff tops); heroes now 1460-2314 triangles, 196-248 kB.
- **Petr checks**: each hero at game distance, e.g.
  `https://wizzik.github.io/defense-webgame/?debug=1&hero=thunderhoof&mate=stonebeard,arcfang,lightbinder`, and the
  others by swapping the ids in `hero` and `mate` (ids in docs/TOOLS.md). Tell which look is wrong for the hero's
  spells; a change is a few lines in its recipe. On Petr's computer `npm run blender:build -- <id>` rebuilds one.

## Weaker enemies, weaker gates; steps 5-8c merged (2026-12-05)

Petr: enemies' base hp and damage -15 % (`rules.enemies.base` 0.85 / 0.85, every difficulty), palisades 15 000 hp.
Digest `5d7ca3ca`. Not measured with `sim:run` (Petr asked to merge right away). PR #69 (crisis steps 5-8c) merged to
`main` at Petr's word "mergni".

**Petr checks:** a normal run feels a little easier than before (enemies die faster, hit softer); the gates break
sooner (15 000 hp).

## Crisis step 8c: four tower spots on the diagonals (branch `claude/crisis-step-5-crises`, draft PR #69)

DECISIONS "Crisis step 8c". World 1 has 3 gates (N, E, W); the towers now stand on the four diagonals (NE, NW, SW,
SE) at radius 1190, ranges 1300 / 1300 / 1450, so four towers cover 250 outside the wall all round. Digest `534a24e4`.

**Autopilot (`--gear mid`, seeds 1-3, 8b -> 8c):** Mistwarden 2 -> **1** of 3, Serpent Shaman 3 -> **2** of 3,
Frostweaver 0 (lasts 9-11 min), Stonehorn 0 (4:40-8:41). The autopilot builds four towers now and walks farther to
them; not tuned, Petr plays first.

**Petr checks** ([https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn](https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn), console `__game.debug.grantGold(5000)`): four gold tower rings inside the wall, each
between two gates (the south ones between east / west and the closed south); build one and see its faint range ring
reach well past both neighbouring gates.

## Crisis step 8b: gates 3x wider with a palisade; towers up to 5 upgrades (branch `claude/crisis-step-5-crises`, draft PR #69)

DECISIONS "Crisis step 8b". Built: gates 900 wide; the barricade is a palisade across the whole gate (repair from
anywhere along it, a stadium ring and a progress bar along it); tower spots 33 degrees off the gates, ranges 1000 /
1000 / 1200; upgrades are levels, any mix up to 5 a tower (power +40 %, speed +30 %, special a level; 250 / 350 / 500
/ 700 / 950 gold). Digest `6cb86acf`.

**Autopilot (`--gear mid`, seeds 1-3):** Mistwarden 2 of 3, Serpent Shaman 3 of 3, Frostweaver 0 of 3 (now lasts
8:36-12:39, was about 5:00), Stonehorn 0 of 3 (4:40-13:27).

**Petr checks** ([https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn](https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn), console `__game.debug.grantGold(5000)`): walk to the north gate: a wide gate, a palisade
of stakes across it, the grey repair stadium around it, the gold tower ring right of it, apart. Enemies crowd along
the whole palisade. Build a tower and buy upgrades: the prompt reads "... upgrade 1 of 5 for 250 gold: Z Power ·
X Speed · V ...", a bought one shows its level ("V +2 chain jumps 1"); five in all, any mix.

## Crisis step 8: tower spots apart from the gates, tower upgrades (branch `claude/crisis-step-5-crises`, draft PR #69)

Plan `docs/superpowers/plans/2026-12-04-crisis-step-8-tower-upgrades.md`; DECISIONS "Crisis step 8". Built: the tower
spots moved 22 degrees off the gates (their rings no longer touch the repair rings), ranges 850 / 850 / 1050 (a test
checks they reach 250 beyond the gate); upgrades at a built tower: Z Power, X Speed, V Special (Frost +1 projectile,
Lightning +3 chain jumps, Ballista splash), at most 2 a tower, 300 then 450 gold. Digest `bde2a9fc`.

**Autopilot (`--gear mid`, seeds 1-3):** Mistwarden **2 of 3** (was 1), Serpent Shaman 3 of 3, Frostweaver **0 of 3**
(was 1; loses at 4:42-5:04 before it builds), Stonehorn 0 of 3.

**Petr checks** ([https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn](https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn), console `__game.debug.grantGold(3000)`): walk to the north gate; the gold tower ring
stands right of it, apart from the grey repair ring. Build a tower (Z / X / V), wait 6-7 s, then the prompt reads
"... upgrade 1 of 2 for 300 gold: Z Power · X Speed · V ..."; press one, stay 5 s; the second costs 450; after two
the prompt lists what the tower has. Watch a Ballista with Splash hit a crowd, a Frost tower with two bolts.

## Crisis step 7c: refugees, nest, thieves (branch `claude/crisis-step-5-crises`, draft PR #69)

Plan `docs/superpowers/plans/2026-12-04-crisis-step-7-events-director.md`, section "Step 7c"; DECISIONS "Crisis step
7c" (also: no relax merchant, Petr). Built: **refugees** (escort villagers in; 3+ saved bring workers: repairs half
price and time), **nest** (a brood mother hatching ever faster hunters until killed), **thieves** (they steal a quarter
of your gold and run to the map's edge; catch them for it back x1.2). The pool now holds 9 kinds (+ the choice).
Digest unchanged (`aef46349`).

**Autopilot (`--gear mid`, seeds 1-3):** Mistwarden 1 of 3, Serpent Shaman **3 of 3**, Frostweaver 1 of 3, Stonehorn
0 of 3; refugees 2 of 3 done, nests 2 of 2 burnt, thieves 0 of 2 caught.

**Petr checks** ([https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&phase=10](https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&phase=10), console):
- `__game.debug.crisis("refugees")`: 15 s later white villagers walk to a gate with raiders behind them; at least 3
  inside: "their workers make repairs cheaper" (the repair prompt shows half the price afterwards).
- `__game.debug.crisis("nest")`: a brown ring outside a gate; 3 enemies hatch and come for you, sooner each time,
  until you kill the mother.
- `__game.debug.crisis("thieves")` after `__game.debug.grantGold(800)`: your gold drops by 200 at the start, 4 yellow
  marks run outward from a gate; each one caught: "Thief caught: +60 gold back".
- Questions: are thieves too easy to catch at phase 10, refugees too hard?

## Crisis step 7b: the obelisk; saboteurs in co-op (branch `claude/crisis-step-5-crises`, draft PR #69)

Plan `docs/superpowers/plans/2026-12-04-crisis-step-7-events-director.md`, section "Step 7b"; DECISIONS "Crisis step 7b".
Built: the obelisk (light three rune stones outside the gates within 75 s for gold, an item and a 90 s blessing:
heroes x1.25 damage, gates take half; no penalty when ignored); the autopilot splits the two saboteur groups in
co-op. Digest unchanged (`aef46349`).

**Autopilot (`--gear mid`, seeds 1-3):** wins unchanged (Mistwarden 1, Serpent Shaman 2, Frostweaver 1, Stonehorn 0
of 3); the one obelisk that came was not lit in time.

**Petr checks:** [https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&phase=10](https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&phase=10), console
`__game.debug.crisis("obelisk")`: after 15 s three grey stones with blue rings stand outside the gates; stand by one
for 5 s (its inner ring grows, then turns gold, "Rune stone lit: 1 of 3", 4 enemies come); light all three within
75 s: "The obelisk blesses you", the HUD counts the blessing's 90 s. Question: is the reward worth the walk?

## Crisis step 7: more crises, the director picks them, the rest of the director (branch `claude/crisis-step-5-crises`, draft PR #69)

Plan `docs/superpowers/plans/2026-12-04-crisis-step-7-events-director.md`; rules in `docs/DECISIONS.md`, "Crisis step 7".
Built: the director picks the crises (a peak, or 200 s after the last; 240-880 s; the choice once after 560 s);
three new crises: **saboteurs** (two groups blow up their gates), **portal** (a standing keeper sends growing packs),
**ritual** (45 s to kill the ritualist, else 10 dead rise inside the wall); **elite affixes** in a dominant peak (swift,
armored, vampiric, explosive; coloured rings), **boss modifiers** with high gear (enraged, shielded, summoner),
**pincer** packs in co-op peaks, Insane / Hell director rules. Digest `aef46349`. Not built: the relax merchant.

**Autopilot (`--gear mid`, seeds 1-3, step 6 -> step 7):** Mistwarden 1 of 3 -> 1 of 3; Serpent Shaman 1 of 3 ->
**2 of 3**; Frostweaver 1 of 3 -> 1 of 3; Stonehorn 0 of 3 -> 0 of 3 (lost at 5:54-11:17). Crises over the 12 runs:
rams 16 of 19 killed, caravans 2 of 15 saved, saboteurs 0 of 7 stopped (one hero cannot hold two gates), portals 1 of
3 closed, rituals 2 of 2 broken. Tried and reverted: escorting a caravan also while the director's stress is under 0.4
(caravans 2 of 17 saved, the same; wins unchanged).

**Petr checks** (each link starts at phase 10; open the browser console):
- Portal: [https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&phase=10](https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&phase=10), then
  `__game.debug.crisis("portal")`: after 15 s a keeper stands outside one gate in a purple ring and sends a pack every
  12 s (one bigger each time); kill it: "+200 gold" and an item.
- Ritual: same link, `__game.debug.crisis("ritual")`: a green circle with a shrinking timer ring; wait 45 s and 10
  enemies appear inside the walls; or kill the ritualist in time.
- Saboteurs: same link, `__game.debug.crisis("saboteurs")`: orange marks under 3 + 3 enemies running for two gates;
  each that reaches its gate blows a chunk out of it ("A saboteur blew up at ... gate").
- The director's picks: a normal run from the start; the first crisis comes at about 4:00-5:00, then roughly every
  2-3 minutes, never the same kind twice in a row, the ram-or-caravan choice once after 9:20.
- Elite affixes: [https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&difficulty=insane&phase=6](https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&difficulty=insane&phase=6):
  elites with coloured rings (light blue swift, grey armored, red vampiric, orange explosive: step out of the circle
  it leaves when it dies).
- Boss modifiers: [https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&difficulty=hell&phase=5](https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&difficulty=hell&phase=5):
  the boss has a wide ring (red enraged, blue shielded: its hp bar holds until the shield breaks, purple summoner:
  calls 4 foot every 15 s).
- Questions: are the crises too often or too rare? Is the ritual's punishment (10 inside) too hard or too soft?

## Crisis step 6: the intensity director, core (branch `claude/crisis-step-5-crises`, draft PR #69)

Plan `docs/superpowers/plans/2026-12-04-crisis-step-6-director.md`; rules in `docs/DECISIONS.md`, "Crisis step 6".
Built: build -> peak -> relax once a second from stress and dominance; bigger packs and extra elites in a peak,
sparser packs and held rushes and crises in a relax. `__game.director` shows `{ state, stress, dominance }`;
`sim:run` prints `director build/peak/relax` in percent. Also fixed: a late start (`?phase=`) no longer fires past
crises all at once. Digest `2319891f`. Not yet: elite affixes, boss modifiers, co-op combined attacks, the merchant.

**Autopilot (`--gear mid`, seeds 1-3, crises -> crises + director):** Mistwarden 2 of 3 won -> 1 of 3 (the losses at
19:53 and 20:02); Serpent Shaman 1 of 3 -> 1 of 3; Stonehorn lost at 4:15-9:56 -> **10:57-19:17**; Frostweaver lost
at 4:30-9:28 -> **1 of 3 won** (lost at 13:15 and 6:34). Time share: strong heroes about 65 / 17 / 18 % (build /
peak / relax; the plan's target 55-65 / 20-30 / 15-20), weak heroes relax 30-65 %. The autopilot kills most rams but
saves **no caravan** (it escorts only with nobody inside the wall).

**Petr checks:** in a normal run, browser console `__game.director` now and then: after about 2 minutes a "peak"
(more enemies), then a "relax" (a quiet break); when you are hurt badly it relaxes at once.

## Chests: rings, trinkets and neck only (branch `claude/crisis-step-5-crises`, draft PR #69)

Petr 2026-12-04: no spell chests; chests only get and raise rings, trinkets and the neck (`rules.chests.slotTypes`,
DECISIONS "Chests: only rings, trinkets and the neck"). The offer's other rules stay.

**Petr checks:** open a few chests (`?debug=1&hero=stonehorn&phase=4`, `__game.debug.grantGold(2000)`, walk to a chest):
every card is a ring, a trinket or a necklace.

## Crisis step 5: crises, rewards and pings (branch `claude/crisis-step-5-crises`, draft PR #69)

Plan `docs/superpowers/plans/2026-12-04-crisis-step-5-crises.md` ("As built"); rules and numbers in
`docs/DECISIONS.md`, "Crisis step 5". Built: a caravan (300 s), a ram (440 s) and the choice of both (640 s) in world
1, each warned 15 s ahead; the ram breaks its gate if ignored, killed it pays 150 gold to everyone and an item; the
caravan rolls to its gate only while a hero stands by it, saved it pays 300 gold to everyone and an item; an item for a
won run; pings on G + 1-6 (protocol 10); HUD line of the running crises; the autopilot fights the ram and escorts the
caravan. Not yet: spell chests (step 5b), sounds of the crises.

**Autopilot (`--gear mid`, seeds 1-3, ring only -> with crises):** Mistwarden 3 of 3 won -> 2 of 3 (lost at 10:29);
Serpent Shaman 1 of 3 -> 1 of 3; Stonehorn lost at 4:15-6:37 -> 4:15-9:56; Frostweaver 4:30-9:21 -> 4:30-9:28. The
weak heroes save neither the caravan nor the ram (Stonehorn seed 3: `crises: rams 0/1, caravans 0/1`); `sim:run`
now prints the crises' outcomes. Not tuned: Petr plays first.

**Petr checks** (once the branch is merged or on a local `npm run dev`):
1. A choice now: `https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&phase=4`, browser console
   `__game.debug.crisis("choice")`: the news names the ram's gate and the caravan's, a ring pulses at the gate, after
   15 s a log-carrying elite walks at one gate and a cart with crates stands outside the other.
2. Stand by the cart: its ring turns green, the HUD says "escorted" and it rolls to the gate; at the gate +300 gold
   and an item in the news. Leave it: it stops and the raiders hit it.
3. Ignore the ram: it breaks its gate in about half a minute. Kill it: +150 gold and an item.
4. Hold G: the ping list shows; press 2: a blue marker at the mouse and "Player 1: Defend here!" (in co-op the other
   window sees it too).
5. Is the choice real (can you do both alone)? Do 300 / 150 gold and an item feel worth the walk?

## Crisis step 5, task 0: the big castle ring and tower reach (branch `claude/crisis-step-5-crises`, draft PR #69)

Plan `docs/superpowers/plans/2026-12-04-crisis-step-5-crises.md` (crises next); numbers in `docs/DECISIONS.md`, "A big
castle ring". Built: one ring wall of radius 1500 in place of the old straight wall and the small ring (gates N / E /
W, 33 segments), tower spots beside the gates, no islands inside, the north path straight out of the north gate;
autopilot defends to 1800. Petr's report mid-step ("towers ... na nic neútočí"): they shot, but barely reached past
the gate and the shot hid behind the wall: ranges 700 / 700 / 900, the shot from the tower's top, wider, a range ring
around a built tower. Then (Petr) real tower models from the KayKit kit, higher than the wall, that fade when
your hero comes near. Digest `e0a3bf48`.

**Autopilot (`--gear mid`, seeds 1-3, step 4 -> task 0):** Mistwarden 2 of 3 won -> **3 of 3**; Serpent Shaman 3 of
3 -> 1 of 3 (the two losses late, at 20:15 castle and 20:46 hero); Stonehorn lost at 10:40-20:47 -> **4:15-6:37**;
Frostweaver 4:17-4:47 -> 4:30-9:21. The weak heroes lose sooner: the three gates are now about 2100 apart, so one
hero cannot hold them, and they break early. Not tuned yet: crises (step 5) change the pressure anyway; Petr's
playtest decides first.

**Petr checks** (once the branch is merged or on a local `npm run dev`):
1. The castle is a big ring; inside there is room to move, no rocks or trees:
   `https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&phase=4`.
2. Build a Lightning Tower at the north gate (`__game.debug.grantGold(2000)`, stand on the gold ring, X): a faint
   ring shows its reach well outside the gate, and its bolts come from the orb on top, over the wall.
3. The tower is a real tower (Frost: tower with an ice crystal, Lightning: tower with an orb, Ballista: a
   catapult tower), clearly higher than the wall; walk up to it and it turns see-through, walk away and it is solid.

## Crisis step 4: building and towers (PR #68, merged to `main` at Petr's word 2026-12-04, waits for his playtest)

Plan `docs/superpowers/plans/2026-12-04-crisis-step-4-building.md`; rules and numbers in `docs/DECISIONS.md`, Crisis
step 4. Built: **E** repairs the gate you stand by (price by the missing hp, a broken one 250 gold, up to 4 s);
by each gate a tower spot inside the wall: **Z** Frost (400), **X** Lightning (500), **V** Ballista (500), 6-7 s,
the kind stays for the run. A job runs only while a living hero stands there (2 heroes x1.6, 3 x2, 4 x2.3), stops
when you leave and decays after 10 s; the one who starts pays once (two presses in one step: only the first). A ring
at each site (grey / gold = needs work / green = building, with a progress arc), a prompt in the HUD, tower models
and shots. Protocol 9, digest `a2148d5d`, draft PR #68. Pings are moved to step 5. The autopilot repairs gates below 50 % and builds towers before chests.

**Autopilot (`--gear mid`, seeds 1-3, step 3 -> step 4):** Serpent Shaman 1 of 3 won -> **3 of 3**; Mistwarden 0 of 3
-> **2 of 3** (the third: the hero fell at 17:10); Stonehorn lost at 4:33 / 4:09 / 7:43 -> 12:05 / 10:40 / 20:47;
Frostweaver lost at 3:25-3:50 -> 4:17-4:47 (no gear upgrades early, its gates still fall). Gates open at the end:
3 in almost every run -> 0-2.

**Petr checks** (`https://wizzik.github.io/defense-webgame/`, once the Pages deploy of `main` finishes):
1. Stand at the gold ring beside the north gate, press X: the ring turns green, the arc fills, a Lightning Tower
   rises in 6 s and shoots: `https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&phase=5` (gold at once: browser console
   `__game.debug.grantGold(2000)`).
2. Leave the spot mid-build: the arc stops, after 10 s it shrinks; come back and it goes on without paying again.
3. Let a gate break (`phase=8`), stand in it, press E: "Repair" fills and the fence comes back at full hp.
4. Co-op (two windows): both stand at one spot, it builds faster; both press at once, only one pays.
5. Do the prices (250 a repair, 400-500 a tower) and times feel right? Is a Frost / Lightning / Ballista choice
   interesting, or is one clearly the best?

## Crisis step 3: walls (PR #67, merged to `main` at Petr's word 2026-12-04, waits for his playtest)

Plan `docs/superpowers/plans/2026-12-04-crisis-step-3-walls.md`; rules and numbers in `docs/DECISIONS.md`, Crisis
step 3. Petr mid-step: no loss at 50 inside for now, the castle keeps hp (10 000). Built: the ring wall of world 1
(radius 700, gates N / E / W 300 wide), a barricade in each gate (20 000 hp, heroes walk through), enemies break the
barricade of their gate and then go for the castle (or a hero inside), `heroDefendRange` dropped, the HUD shows
"Inside the walls: N" (amber 25, red 40) and the gates' hp, news when a gate opens, worlds 2-5 closed in the world
screen (debug opens them), protocol 8, digest `ec6fdee1`. The determinism cases of worlds 2-5 keep a castle of
1 000 000 hp (no ring wall there: every sieger walks at the castle).

**Autopilot (seeds 1-3, before -> after):** no gear: everybody lost before too (longest 1:00-3:51 -> 1:47-3:28).
`--gear mid`: Serpent Shaman 3 of 3 won -> 1 of 3 (lost at 13:12, 13:00); Mistwarden 3 of 3 -> 0 of 3 (lost at
8:44, 12:06, 12:46). Every gate is broken by then and the castle of 10 000 falls fast; inside peak 37-156. Repair of
barricades (step 4) is the planned answer; the barricade hp is the knob until then.

**Petr checks** (`https://wizzik.github.io/defense-webgame/`, once the Pages deploy of `main` finishes):
1. The wall and the three fences in the gates, the HUD counter and the gates' %: `https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&phase=3`.
2. Packs go to their gate and hit the fence; a broken gate is announced and the fence is gone:
   `https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&phase=8`.
3. Enemies inside go for you when you stand inside, for the castle when you are out:
   `https://wizzik.github.io/defense-webgame/?debug=1&hero=frostweaver&phase=10`.
4. Does fighting at the gates feel better than the old "everybody to the hero"? Is 20 000 per barricade and 10 000
   for the castle about right until repair comes?
5. The world screen: worlds 2-5 show the lock with "Closed while its castle walls are built."

## Crisis step 2: heroes (PR #66, reduced form, merged to `main` at Petr's word 2026-12-04, waits for his playtest)

Plan `docs/superpowers/plans/2026-12-04-crisis-step-2-heroes.md`. Petr (2026-12-04): no core mechanics for now (the
designs in plan section 1 are postponed), only a meter balance of the four pilots; then walls, building, towers,
crises and the director. The pilots: Stonehorn and Gravecaller got stronger ultimates and side spells (`power`),
Frostweaver and Arcfang were already in the band (DECISIONS, Crisis step 2: the four pilot heroes). Task A (batch 4 stage 1 quick fixes) is built, one commit each:
Wisp Ward = Serpent Totem, summon target priority, Shuriken Lane for Mirrorblade (power 0.6), Stonehorn cleave.
Numbers in `docs/DECISIONS.md`, Crisis step 2, Task A. Digest `dbaf1713`. Generated json rows were written by the
data-build rule in the cloud: rerun `data:build` and `audio:build` locally and check that nothing changes.

**Petr checks** (`https://wizzik.github.io/defense-webgame/`, once the Pages deploy of `main` finishes):
1. Mistwarden's wisps bite like serpent totems: `https://wizzik.github.io/defense-webgame/?debug=1&hero=mistwarden&phase=10`.
2. Summons go for bosses and shooters first (wards, Nightglaive's sisters, Stormseer's wolves):
   `https://wizzik.github.io/defense-webgame/?debug=1&hero=serpent-shaman&phase=5` (Iron Marshal comes about 50 s in),
   `https://wizzik.github.io/defense-webgame/?debug=1&hero=nightglaive&phase=10`.
3. Mirrorblade's Shuriken Lane (three blades in a fan, slot 3): `https://wizzik.github.io/defense-webgame/?debug=1&hero=mirrorblade&phase=10`.
4. Stonehorn's blow cleaves the crowd: `https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&phase=6`.
5. Gravecaller's skulls and stampede hit harder: `https://wizzik.github.io/defense-webgame/?debug=1&hero=gravecaller&phase=10`.

## Crisis step 1: pace and Lab (PR #65, merged to `main` at Petr's word 2026-12-04, waits for his playtest)

Plan `docs/superpowers/plans/2026-12-03-crisis-step-1-pace-lab.md`, Tasks 1-3, one commit each.
- **Pace** (`data/pace.ts`, `rules.pace`): walking x0.75 (heroes, enemies, pets), spell cooldowns x1.25, enemy attack
  pauses x1.25 (attack, heal, charge, slam, strike, raise, bloodlust, boss spell rhythm). Base attack, dash, blink,
  warning circles, enemy count and the 16:40 final boss unchanged. `?debug=1&pace=0.85|0.75|0.65` for solo runs; co-op
  always 0.75. Protocol 7, digest `f7650ec7`. Autopilot before / after in `docs/DECISIONS.md`, Crisis pace.
- **Lab** (menu button Lab, `client/ui/lab-screen.ts` on `sim/lab/measure.ts`): hero, level 1-70, his spells (level
  0 = not learned), two shared spells and four passives, "Use my gear", enemy (bosses too), count 1-100, phase,
  difficulty, trial factors. Measure shows total DPS (30 s), DPS per source with share, average hit and hits per cast,
  each spell's cooldown, range and area, first / all enemies down and hero down (up to 60 s, "> 60 s" when not),
  enemy hp and enemy DPS. Keep as A adds a "vs A" column. Changing a control greys the result out ("Settings changed.
  Measure again."). Nothing is saved; the hero stands south of the castle in world 1, no islands, no spawns.
- Not done: enemy count retune (spec: after this playtest); the generated `rules.json` pace row was added by hand
  (cloud session): rerun `data:build` locally and check that nothing changes.

**Petr checks** (live after the merge: replace `http://localhost:5173/` by `https://wizzik.github.io/defense-webgame/`,
for example `https://wizzik.github.io/defense-webgame/?debug=1&seed=7&pace=0.65`):
1. Lab: `http://localhost:5173/?debug=1` -> menu Lab -> Measure with Stonehorn against 10 Shieldbearers; then level
   20, Keep as A, add a spell, Measure: the "vs A" column. Change the count without measuring: the result greys out.
   Pick Dread Regent: "All enemies down" shows "> 60 s".
2. Pace 0.85 / 0.75 / 0.65 (the same run, compare the feel): `http://localhost:5173/?debug=1&seed=7&pace=0.85`,
   `...&pace=0.75`, `...&pace=0.65`. Is 0.75 the right one?
3. Boss circles: `http://localhost:5173/?debug=1&seed=7&phase=5` (Iron Marshal comes about 50 s in): can you still step out of
   its slam and spell circles at the slower walk? (spec: the circles keep their length, so less room to dodge.)
4. Without `debug=1` the game plays at 0.75 (the default for everyone after the merge).

## Order (Petr, 2026-11-26)

1. **Solo playtest batch** (this branch, below): defence circle, level scaling, ranged reach, Redcleaver, ultimates,
   wards, 10 spell levels, tooltip, dash charges, blink (F), weather fixed to the map. Waits for Petr's playtest.
2. **Random items** like Diablo 2 / Project Diablo 2 with game-icons.net pictures: the spec
   `docs/superpowers/specs/2026-11-26-random-items-design.md`, approved by Petr on 2026-11-27 (answers in its section 9); plan `docs/superpowers/plans/2026-11-27-random-items.md` (6 stages), to build in fresh sessions.
3. **Petr's batch 2** (2026-11-27, done in PR #43, waits for the playtest): plan `docs/superpowers/plans/2026-11-27-petr-batch-2.md` (AoE -50 %, a quarter
   of the enemies casters, Serpent Totem 100 damage + 25 % a level, F teleports to the mouse, bosses x3 hp x2
   damage with their own names and looks per world, chest cards for worn slots only as upgrades, balance target
   about 10 % autopilot wins with no gear). After stage 3 of random items, before its stage 4.
4. Then the remaining heroes of the map and better spell graphics (from the order of 2026-11-23). **Heroes: plan
   `docs/superpowers/plans/2026-11-28-new-heroes.md` (36 heroes, 9 batches of 4); batch 1 DONE on branch
   `claude/new-heroes-1` (below), batches 2-4 DONE (PRs #49, #51 and batch 4's), batch 5 next after Petr's playtest.** Spell graphics: plan `docs/superpowers/plans/2026-11-29-spell-graphics.md`, stages 1-2 (engine + pilot of 4 heroes) DONE on branch `claude/spell-graphics` (below), waits for Petr's playtest; then the other heroes in batches of 4.
5. **English only for now** (Petr, 2026-11-27): new texts need no Czech (DECISIONS, English only).
6. **Random items stage 4 and the damage meter** (PR #45, merged 2026-11-27, below).
7. **Petr's batch 3** (2026-11-27, after the 3-player playtest), DONE on `main` (below), waits for Petr's playtest:
   co-op restart, no white hit flash, weaker co-op scaling, spell levels 6 (ultimates 3, passives 5) with STR / AGI /
   INT cards after, level 60-70 at the end of a run, wards x5. Then Sentry Ward = Serpent Totem (10 s / 15 s),
   dash 3 charges from level 10, blink from 20, and random items stage 5 (balance), DONE on `main`.
   Random items stage 6 (icons) DONE on `main` (below): the random items plan is complete.
8. **Co-op gear between runs and group strength by size** (Petr, 2026-11-28; branch `claude/peaceful-galileo-qtu26s`,
   below). Then the remaining heroes of the map and better spell graphics (point 4).
9. **Named items only legendary / mythic, salvage for named items** (Petr, 2026-11-28): plan
   `docs/superpowers/plans/2026-11-28-named-items-legendary.md`, branch `claude/named-items-legendary` (from
   `claude/peaceful-galileo-qtu26s`), DONE (below), waits for Petr's playtest.
10. **Later (Petr, 2026-11-29)**, after his verdict on the Blender Stonehorn (stage 4 of
    `docs/superpowers/plans/2026-11-29-blender-heroes.md`):
    - Blender models for the rest: the other heroes, pets (summoned allies), wards and enemies.
    - **Flying dragons from 8 directions**: a new kind of enemy wave that comes at irregular times, at least 5-15
      times in one run, from minute 3 on. Needs its own plan (numbers, how they fly over walls and islands, what
      they hit, their models) before any code.

11. **Petr's batch 4 (2026-11-30)**: party meter, Wisp Ward = Serpent Totem, summon target priority, Mirrorblade
    Shuriken Lane, Stonehorn cleave, gear stat sheet, run length by world, health bars, intensity director, map
    events, a hybrid tower-defense map (generated paths from a seed, towers, traps, barricades), castle progression,
    all against Petr's design cookbook (statuses, evolutions, hero core mechanics).
    Plan `docs/superpowers/plans/2026-11-30-petr-batch-4.md` (stages 1-11 with 2b, 6b, 6c; Petr's answers in it); next: stage 1 in a
    fresh session. **Pending (2026-12-01):** Petr's revised framework
    `docs/superpowers/specs/2026-12-01-batch-4-framework.md` replaces large parts of it (sockets, no traps, vertical
    slice, stage order); to be worked into the plan later, at Petr's word.

## Co-op 25 % easier, enemy level scaling 3.5 % (pushed to `main` at Petr's word, 2026-11-30)

- Co-op's extra enemy hp, damage, pack size and elite hp per extra player x 0.75; enemies grow 3.5 % a hero level
  (was 2 %). No autopilot pass before the push (Petr: "hned"). Digest -> `0289a3b0`.
- **What Petr checks:** a co-op run with friends (Co-op in the menu) and a solo run past minute 5:
  https://wizzik.github.io/defense-webgame/?debug=1&phase=8 ; if the late game is too hard solo, the scaling is the knob.

## Co-op join hung on "Joining room" (pushed to `main` at Petr's word, 2026-11-30)

- A guest now gives up after 20 s (or at once when the link fails) with a line that says what to try, and both sides
  use more STUN / TURN servers (DECISIONS, Co-op join). The real cause on Petr's network is not known: the PeerJS
  cloud cannot be reached from the cloud container.
- **What Petr checks:** host a room on one computer, join from another (or a phone on mobile data): it joins, or after
  at most 20 s the lobby says why it did not.

## Bosses stun immunity, walking summons, co-op course choice, first-8 meter pass (branch `claude/funny-ramanujan-yvzlqg`, DONE, waits for Petr's playtest, 2026-11-29)

- Bosses froze in a chain of stuns: now after a stun a boss ignores new stuns for 3 s (stunned share 33-37 % -> 6-15 %).
- Spirit Pack wolves are pets: they walk with Stormseer and run at the enemies near him; the copies (Shadow Sisters,
  Doubles, Twin Shades, Mirror Dance) run at the enemies near their hero too. Wards stay put.
- Own looks: totem (Serpent Totem), blue eye on a post (Sentry Ward), floating light (Wisp Ward), spirit wolves; a ring
  in the owner's colour under each, a copy in its owner's colour.
- Co-op end screen: the host has "Choose world and difficulty" next to "Again (same group)".
- First eight heroes: their AoE per cast is in the band of the later ones; their meter was lopsided. A new ability
  `power` multiplier evens it out (DECISIONS, The first eight heroes by the damage meter). **Open:** measured as Petr plays
  (hero power x1.25), 13 heroes win 1-4 of 20, Serpent Shaman 12, Stormseer 8, Sparkshot 5 are above, eight won 0 and are now
  lifted to 1-4 (splash for Mistwarden, Razorwind, Rimebreaker; more power for the other five). Digest -> `e4952910`.
  Check: https://wizzik.github.io/defense-webgame/?debug=1&hero=stonebeard and https://wizzik.github.io/defense-webgame/?debug=1&hero=mistwarden
- Digest -> `65c96ee2` (then `e4952910`). Generated json edited by the data-build rule (abilities `power`, Spirit Pack `moveSpeed`,
  three hero powers, `bossStunImmuneSeconds`): rerun `data:build` locally to confirm.
- Final boss (Dread Regent) hp -25 % (770700 -> 578025).
- **What Petr checks** (after the merge):
  - final boss fight length: https://wizzik.github.io/defense-webgame/?debug=1&phase=21 (the finale at once)
  - boss under stuns: https://wizzik.github.io/defense-webgame/?debug=1&hero=thunderhoof&phase=6 (the first boss
    comes at 4:10: it should keep slamming and casting while you stun it)
  - wolves: https://wizzik.github.io/defense-webgame/?debug=1&hero=stormseer&phase=6 , in the console
    `window.__game.debug.setAbilityLevel(0, 4)`; walk around: the wolves follow and bite
  - copies: https://wizzik.github.io/defense-webgame/?debug=1&hero=mirrorblade&phase=10 and
    https://wizzik.github.io/defense-webgame/?debug=1&hero=nightglaive&phase=10 (R casts the ultimate)
  - looks side by side: https://wizzik.github.io/defense-webgame/?debug=1&hero=mistwarden&phase=6&mate=stormseer,serpent-shaman
  - co-op: host a room with a friend, lose or win, then "Choose world and difficulty" on the end screen
  - first eight: https://wizzik.github.io/defense-webgame/?debug=1&hero=tidecaller&phase=10 and
    https://wizzik.github.io/defense-webgame/?debug=1&hero=gravecaller&phase=10 , the meter (N)

## Blender heroes, stages 1-3 (merged to `main` 2026-11-29; waits for Petr's verdict, stage 4)

- Plan `docs/superpowers/plans/2026-11-29-blender-heroes.md`, pilot Stonehorn. Built on Petr's computer through his
  Blender 5.3 (official MCP extension of Blender Lab: Preferences > Add-ons > MCP > Start MCP Bridge Server, Auto
  Start on, and System > Allow Online Access on).
- `tools/blender-build/` (`lib/`, recipe `heroes/knight.py`, `build.py`, `run.ts`), `npm run blender:build -- <id>`
  (`BLENDER=Z:/Program Files/blender.exe` on Petr's computer); the KayKit passes moved to
  `tools/assets-build/glb-passes.ts` (every KayKit GLB rebuilds byte for byte the same).
- `npm run assets:fetch`, `assets:icons` and `glb-info` never ran on Windows (the `file://` check of the entry
  point); fixed with `pathToFileURL`.
- Check: the unchanged Knight through Blender, swapped in as Stonehorn, stands, runs and attacks with no console
  error (not committed: the game still ships the KayKit cut). Petr: nothing to check in the game for this stage.
- Windows only: 4 tests of `tests/assets.test.ts` fail on Petr's computer also without this branch (backslash
  paths, CRLF); `test:py` needs `python3`; Playwright browsers are not installed there. CI (Linux) runs them.
- Stage 2 DONE (same branch): Stonehorn's own body, `tools/blender-build/heroes/stonehorn.py` (gold plate, great helm
  with horns, pauldrons with spikes, red tabard and cape, our own two-handed sword), 1946 triangles, 225 kB (the KayKit
  cut: 4993, 371 kB). Shapes in `lib/shapes.py`, palette in `lib/palette.py`, skinning in `lib/skin.py`, renders in
  `render.py` (`npm run blender:build -- stonehorn --render`: `test-results/blender/stonehorn-sheet-rest.png` and
  `-sheet-clips.png`). Not in the game yet: `assets/models/heroes/stonehorn.glb` is still the KayKit cut in git.
- Stage 3 DONE (same branch): the game ships the Blender Stonehorn (`assets/models/heroes/stonehorn.glb`, 1946
  triangles, 225 kB, its own row in `assets/LICENSES.md`); the KayKit manifest no longer cuts Stonehorn, Blender
  models are listed in `tools/blender-build/models.ts`, and `npm run blender:build -- stonehorn` installs the GLB and
  its license row (`assets:build` keeps that row). Checked in the local game: stands, runs, attacks, falls (co-op
  `down`), no console error. e2e and `npm run shots` not run on Petr's computer (no Playwright browsers): CI runs e2e.
- **Petr checks** (stage 4, keep / change / drop): play Stonehorn
  `https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn` (after the merge): does he read at game distance
  (horns, gold plate, sword), does he fit beside the KayKit heroes and enemies, do running and the sword swing look
  right. A side by side with a KayKit hero: `https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&mate=redcleaver`.
  Dropping him: `git revert` of the stage 3 commit brings the KayKit cut back.

## Shared spells, Serpent Shaman, boss spells (branch `claude/loving-pasteur-ajm9lh`, DONE, waits for Petr's playtest, 2026-11-29)

- Shared spells (slots 4-5: Sentry Ward, Smite, Arc Lightning, ...) bite with power 0.4 for every hero, not the
  hero's own power: Sentry Ward now bites like a 0.4 hero's Serpent Totem for anyone. Balance and numbers in
  `docs/DECISIONS.md`, section Shared spells scale with a common power. Serpent Shaman's power 0.4 (was 0.24), so
  Serpent Totem bites as hard as Sentry Ward, and a totem lives 7.5 s (was 15); Mistwarden's power written out as 1.
  Digest -> `314a00ef` with the boss spells below.
- Open: Serpent Shaman with no gear wins 5 of 20 autopilot runs (was 2 before this branch); Mirrorblade lost wins
  (10 -> 5 with `--gear mid`). Tune only after Petr's playtest.
- Boss spells (rain, line, nova) hit for about 30 % of the hero's hp (`damageShare` 0.4 -> 1.5; was 6-9 %).
  Digest -> `314a00ef`. Autopilot wins 117 -> 108 of 240 (`--gear mid`); numbers in `docs/DECISIONS.md`.
- **What Petr checks** (after the merge):
  - a boss circle that lands takes about a third of the hp: https://wizzik.github.io/defense-webgame/?debug=1&phase=6
    (the first boss comes at 4:10)
  - Sentry Ward on a strong hero bites no more than on a weak one: https://wizzik.github.io/defense-webgame/?debug=1&hero=deadeye&phase=10
    and https://wizzik.github.io/defense-webgame/?debug=1&hero=ironroar&phase=10 , in the console
    `window.__game.debug.learn(4, "sentry-ward"); window.__game.debug.setAbilityLevel(4, 6)`, then the damage meter (N)
  - next to Serpent Totem: https://wizzik.github.io/defense-webgame/?debug=1&hero=serpent-shaman&phase=10 , the same
    console line, then both in the meter

## Spell graphics, stages 1-2: VFX engine and the pilot heroes (branch `claude/spell-graphics`, DONE, waits for Petr's playtest, 2026-11-29)

- Plan `docs/superpowers/plans/2026-11-29-spell-graphics.md`; rules in `docs/DECISIONS.md`, section Spell graphics.
- **Engine** `client/render/vfx/`: seeded noise texture, 11 TSL materials ported from the Binbun3D Free VFX packs (CC0),
  pooled instanced layers, recipes (burst, groundBlast, meteor, strike, zap, slash, swing, shockwave, cataclysm, spikes,
  flames, hitSpark, rise, orb, comet, vortex, shieldDome, castFlash).
- **Looks** `client/render/spell-looks.ts`: bespoke for Stonehorn, Gravecaller, Ashsinger, Frostweaver; the rest by kind
  in their icon's element. `AbilityFx` plays them; the grey line spikes, green projectile balls, orange blast spheres
  and glass shield bubbles are gone. Settings: Spell effects Full / Reduced. `window.__game.render.vfx` counts the live
  instances per layer; `npm run shots` writes `spells-<hero>` for the four pilots.
- Fix (Petr, 2026-11-29): attack and chain bolts flew from the world origin (the lightning bend ran after the
  instance matrix; the zigzag now lives in the geometry); a bounce now leaps from the enemy struck before. Check:
  https://wizzik.github.io/defense-webgame/?debug=1&hero=sparkshot and https://wizzik.github.io/defense-webgame/?debug=1&hero=gravecaller
- Digest unchanged (`cad1a23e`). e2e `e2e/spell-fx.spec.ts` on both game projects, all four pilots (the Gravecaller
  skip is gone: the device loss was the host's ANGLE backend, section below).
- **What Petr checks** (after the merge; set every spell high with `for (let s = 0; s < 4; s++)
  window.__game.debug.setAbilityLevel(s, 9)` in the console):
  - Stonehorn (earth: rock spikes, quake): https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&phase=10
  - Gravecaller (bone / soul: bone spikes, soul orbs, the stampede vortex): https://wizzik.github.io/defense-webgame/?debug=1&hero=gravecaller&phase=10
  - Ashsinger (fire: flame waves, the comet, the pyre, the phoenix blast): https://wizzik.github.io/defense-webgame/?debug=1&hero=ashsinger&phase=10
  - Frostweaver (frost: ice spikes, the slap's lightning, ice falling from the sky): https://wizzik.github.io/defense-webgame/?debug=1&hero=frostweaver&phase=10
  - any other hero (fallback looks in the icon's colour): https://wizzik.github.io/defense-webgame/?debug=1&hero=stormseer&phase=10
  - co-op and the Reduced setting (O: settings, Spell effects): https://wizzik.github.io/defense-webgame/?debug=1&fps=1&mate=stonehorn,gravecaller,ashsinger&hero=frostweaver&phase=15
  - Petr says which looks to keep, which are too big / too bright / too weak; then batch 1 of the other heroes.

## WebGPU device loss on SwiftShader (PR #57, merged 2026-11-29)

- Not Gravecaller and not our resources: Chromium's WebGPU on SwiftShader keeps its device only with one ANGLE backend
  per host (the GitHub runner GL, the cloud container Vulkan); with the other it drops the device at the second frame
  of every run. `playwright.config.ts` picks it by host (`PW_ANGLE` overrides), and `reportDeviceLoss` logs any
  device loss as an error. Details in `docs/DECISIONS.md`, Engineering.
- Merged as PR #57; with spell graphics (PR #56) the Gravecaller skip in `e2e/spell-fx.spec.ts` is gone.
- **What Petr checks:** nothing in the game changes on a real GPU; a lost device now shows `WebGPU device lost` in
  the browser console (F12) instead of staying silent.

## Item pictures: own colour, rarity on the frame (branch `claude/admiring-davinci-enqxge`, DONE, waits for Petr's check, 2026-11-28)

- Pictures are no longer filled with the rarity colour: each item has its own colour (by material), the rarity is
  the frame (also a new frame around the picture on chest cards). 19 named items got a picture of their slot (a belt
  for a belt, a ring for a ring, ...); list in `docs/DECISIONS.md`, section Item pictures.
- **What Petr checks** (after the merge):
  - https://wizzik.github.io/defense-webgame/?debug=1 , in the console
    `["head","waist","wrist","ring","feet","neck"].forEach(s => window.__game.debug.grantRolled(s, "epic", 6))`, then
    Gear: coloured pictures in rarity frames; unowned items stay grey.
  - chest cards: https://wizzik.github.io/defense-webgame/?debug=1&phase=8 , `window.__game.debug.grantGold(5000)`
    and walk to a chest.

## Harder enemies, reach 600, speed orb +20 %, boss spells (branch `claude/harder-bosses`, DONE, waits for Petr's playtest, 2026-11-28)

- Enemies grow with the hero level +2 % a level (was +0.9 %): about +22 % at minute 5. Hero attack range and every
  spell's cast range at most 600 (lines and cones keep their length). Speed orb x1.2 (was x2). Every boss casts
  rain, line and nova in turn every 2 s: orange circles to leave. Numbers in `docs/DECISIONS.md`, section Harder
  enemies. Digest -> `cad1a23e` (the `loot-t3` case now wears `rolled-full` and starts with 1500 gold).
- **What Petr checks** (after the merge):
  - a boss and its circles: https://wizzik.github.io/defense-webgame/?debug=1&phase=6 (the first boss comes at
    4:10, the start of phase 6)
  - ranged reach: https://wizzik.github.io/defense-webgame/?debug=1&hero=deadeye&phase=8 (shoots at 600, was 1600)
  - the speed orb: https://wizzik.github.io/defense-webgame/?debug=1 , in the console `window.__game.debug.spawnOrb("boots")`
  - the minutes 2-5 without gear: https://wizzik.github.io/defense-webgame/?hero=sparkshot

## New heroes, batch 4 (branch `claude/new-heroes-4`, on top of batch 3 / PR #51, DONE, waits for Petr's playtest, 2026-11-28)

- **Rimebreaker** (STR melee: Rime Wave, Frost Stomp stun, Glacial Cleave; ultimate Frost Colossus, a 30 s titan),
  **Arcfang** (INT ranged, bouncing shots: Forking Arc, Storm Canopy, Jolt Strike; ultimate Storm Giant),
  **Emberclaw** (AGI ranged, bouncing shots: Lava Rush, Magma Breath, Molten Growth speed aura; ultimate Molten Shell,
  a burning ring), **Galestrider** (STR melee, cleave: Haymaker, Quake Steps, Tireless Stride; ultimate Twister
  Rampage over the crowd).
- No new mechanics. Balanced by the meter and to 3-4 wins of 20; table in `docs/DECISIONS.md`, section New heroes,
  batch 4. Digest -> `114a42ed` (older cases identical).
- **What Petr checks** (after the merge):
  - the menu shows 24 heroes: https://wizzik.github.io/defense-webgame/
  - https://wizzik.github.io/defense-webgame/?debug=1&hero=rimebreaker&phase=10 (Frost Colossus: the hp bar grows)
  - https://wizzik.github.io/defense-webgame/?debug=1&hero=arcfang&phase=8
  - https://wizzik.github.io/defense-webgame/?debug=1&hero=emberclaw&phase=8 (Molten Shell after level 10)
  - https://wizzik.github.io/defense-webgame/?debug=1&hero=galestrider&phase=8

## Stat icons and tier squares (PR #52, merged 2026-11-28, waits for Petr's check)

- The "T1"-"T4" tags are now small squares in the tier colour after the row (hover one: "Tier 3 of 4"); on the chest
  cards they took a whole row each before. Every stat row starts with an icon of its own (22 stats, our glyphs and
  colours; list in `docs/DECISIONS.md`, section Stat icons and tier squares). No game rule changed, digest the same.
- **What Petr checks** (after the merge):
  - the gear screen: https://wizzik.github.io/defense-webgame/?debug=1 , in the console
    `window.__game.debug.grantRolled("mainHand", "mythic", 12)`, open Gear and hover the new weapon: one line per stat,
    an icon in front, a small coloured square behind each affix.
  - chest cards and the compare: https://wizzik.github.io/defense-webgame/?debug=1&phase=8 , in the console
    `window.__game.debug.grantGold(5000)` and walk to a chest (the pointer shows it); a card of a worn slot opens the
    keep / take compare.

## New heroes, batch 3 (branch `claude/new-heroes-3`, DONE, waits for Petr's playtest, 2026-11-28)

- **Lightbinder** (INT ranged healer: Radiant Pulse, Mending Wave, Inner Flame; ultimate Heaven's Rain),
  **Skyweaver** (INT ranged: Tempest Bolt, Seraph Hymn, Soothing Aura; ultimate Phoenix Flock), **Ironroar** (STR
  melee: Thunder Spikes, Earthhurl stun, Iron Ward armor; ultimate Roaring Axe), **Stonebeard** (STR melee: Hammer
  Wave, Rolling Thunder slow, Skull Crack; ultimate Titan Form, a 30 s titan with more hp, armor and damage).
- New mechanics: an armor aura and the timed `transform`. Balanced by the meter and to 1-4 wins of 20; table in
  `docs/DECISIONS.md`, section New heroes, batch 3. Digest -> `7b1568d5` (older cases identical).
- **What Petr checks** (after the merge):
  - the menu shows 20 heroes: https://wizzik.github.io/defense-webgame/
  - https://wizzik.github.io/defense-webgame/?debug=1&hero=lightbinder&phase=8
  - https://wizzik.github.io/defense-webgame/?debug=1&hero=skyweaver&phase=8
  - https://wizzik.github.io/defense-webgame/?debug=1&hero=ironroar&phase=8
  - https://wizzik.github.io/defense-webgame/?debug=1&hero=stonebeard&phase=10 (Titan Form: the hero's hp bar grows
    for 30 s when a crowd is near)

## New heroes, batch 2 (branch `claude/new-heroes-2`, PR #49 on top of batch 1 / PR #48, DONE, waits for Petr's playtest, 2026-11-28)

- Four more heroes of the map with our names: **Ashsinger** (INT ranged, bouncing shots: Cinder Wave, a ring of fire,
  Ember Comet; ultimate Phoenix Wrath), **Thunderhoof** (STR melee, cleaving axe: Ground Surge, Hoofstomp stun, Long
  March; ultimate Aftershock, a stunning ring after every spell), **Stormseer** (INT ranged: Spirit Pack wolves,
  Squall, Dread Call stun; ultimate Last Rites), **Mirrorblade** (AGI melee, two cleaving blades: Twin Shades and
  Mirror Dance copies, Flash Cut crits; ultimate Steel Cyclone). KayKit models of their own, our icons.
- Balanced by the damage meter as Petr asked (2026-11-28): spells 8-17 %, ultimates 15-25 %, the base attack 7-15 %,
  1-4 wins of 20 with no gear; table in `docs/DECISIONS.md`, section New heroes, batch 2. New mechanics: a
  bouncing base attack (`attack.bounce`, opt-in) and a stun on `nova`. Old heroes unchanged (the 24 older matrix cases
  are identical); digest `fa5a1ee3` -> `b04f8455`. `data/generated/` built by `npm run data:build` from v20.83.
- Then (Petr: yes to both): Nightglaive, Gravecaller, Sparkshot, Tidecaller and Frostweaver shoot bouncing shots, and
  batch 1 is retuned by the meter rule (Crossing Strike 31 %, Dawnhammer's faster attack, a stronger Ice Fall and
  Judgement); new powers in `docs/DECISIONS.md`, section Bouncing shots for the older ranged heroes. Digest ->
  `41172dce`. This PR now carries batch 1's final numbers: merge #49 (it holds #48's commits) or #48 first.
  - check the bounce: https://wizzik.github.io/defense-webgame/?debug=1&hero=sparkshot&phase=8 and
    https://wizzik.github.io/defense-webgame/?debug=1&hero=nightglaive&phase=8 (each shot leaps to 4 more enemies).
- **What Petr checks** (after the merge of #48 and this PR):
  - the menu shows 16 heroes: https://wizzik.github.io/defense-webgame/
  - Ashsinger (shots leap between enemies, a fire ring around her, a slow wide comet):
    https://wizzik.github.io/defense-webgame/?debug=1&hero=ashsinger&phase=8
  - Thunderhoof (fast cleaving chops, stomps stun, every spell sends a shock ring once the ultimate is learned):
    https://wizzik.github.io/defense-webgame/?debug=1&hero=thunderhoof&phase=8
  - Stormseer (wolves by the crowd, lightning around him, the call stuns the crowd, Last Rites):
    https://wizzik.github.io/defense-webgame/?debug=1&hero=stormseer&phase=8
  - Mirrorblade (two quick cleaving blades, copies at his side, the cyclone):
    https://wizzik.github.io/defense-webgame/?debug=1&hero=mirrorblade&phase=8 and from the start
    https://wizzik.github.io/defense-webgame/?debug=1&hero=mirrorblade
  - the damage meter in the run shows the shares above; say which spell feels too weak or strong.

## New heroes, batch 1 (branch `claude/new-heroes-1`, DONE, waits for Petr's playtest, 2026-11-28)

- Four heroes of the map with our names: **Razorwind** (AGI melee: cleave, crits, a frenzy aura; ultimate Crossing
  Strike), **Dawnhammer** (STR melee: Holy Burst, Judgement, Fan of Light; ultimate Dominion), **Frostweaver** (INT
  ranged: Frost Slice, Frost Slap chain, Chill Field slow aura; ultimate Ice Fall), **Deadeye** (AGI ranged: spread
  shots, Blasting Powder stuns, Hot Blood; ultimate Doubles, up to 6 copies). KayKit models of their own, our icons.
- New spell mechanics: critical strike and cleave on `on_hit`, a slowing `aura`. Old heroes unchanged (the 20 older
  matrix cases are identical); digest `82150491` -> `fa5a1ee3` (four new cases). Numbers and the balance table:
  `docs/DECISIONS.md`, section New heroes, batch 1 (2-4 autopilot wins of 20 with no gear each).
- `data/generated/` was built by `npm run data:build` from the v20.83 export in the cloud (`constants.json`
  `mapVersion` v20.75 -> v20.83, nothing else changed for the older data).
- **What Petr checks** (after the merge):
  - the menu shows 12 heroes: https://wizzik.github.io/defense-webgame/
  - Razorwind: two quick blades, cleave around the target, crit numbers, the ultimate hits the crowd:
    https://wizzik.github.io/defense-webgame/?debug=1&hero=razorwind and later
    https://wizzik.github.io/defense-webgame/?debug=1&hero=razorwind&phase=8
  - Dawnhammer: https://wizzik.github.io/defense-webgame/?debug=1&hero=dawnhammer&phase=8
  - Frostweaver (enemies near you walk slower with Chill Field, the frost hand leaps):
    https://wizzik.github.io/defense-webgame/?debug=1&hero=frostweaver&phase=8
  - Deadeye (each shot hits more enemies, copies at the ultimate):
    https://wizzik.github.io/defense-webgame/?debug=1&hero=deadeye&phase=8
  - each hero with no gear should be hard, like the older ones; say which kit feels dull or too strong. The spells
    reuse the older effects and sounds until the spell graphics task.

## Named items only legendary / mythic, salvage for named items (branch `claude/named-items-legendary`, DONE, 2026-11-28)

- The 70 named items are 48 legendary and 22 mythic (every slot type has both); new stats by the budget, an effect on
  every item, five new effect kinds (heal on kill, nova when hit, elite slayer, death burst, castle ward); random
  mythics roll them too. Old saves keep id and level, the item shows its new rarity and is stronger.
- **Salvage** takes named items too (any item no hero wears): gold = rarity's salvage gold x level (legendary 90,
  mythic 150 per level; the bank holds 500). A salvaged named item can drop again.
- `sim:run --gear mid` = a legendary named item of level 1 per slot. Balance numbers: `docs/DECISIONS.md`, section
  Named items only legendary / mythic. The named full set is stronger than a random mythic set (world 3 hell: 33 vs
  23 autopilot wins of 80); Petr: the named items stay the top, the random mythic budget stays 34.
- Digest `62622e34` -> `82150491`. `data/generated/items.json` and `rules.json` edited in the cloud by the data-build
  rule: **run `npm run data:build` locally and check that nothing changes.**
- **What Petr checks** (after the merge, https://wizzik.github.io/defense-webgame/):
  - the gear screen: https://wizzik.github.io/defense-webgame/?debug=1 then in the console
    `__game.debug.grantItem("travelers-hood", 1); __game.debug.grantItem("hood-of-the-night-watch", 3)` and open
    Gear: the hood is Legendary, the night watch Mythic, the tooltip has 4 / 5 rows and an effect line;
    the rarity filters L / M show all 70 items, C / R / E none of them;
  - the new effects in a run: https://wizzik.github.io/defense-webgame/?debug=1&hero=redcleaver&phase=8 then
    `__game.debug.wear("hands", "masons-grip")` (heal every 10th kill), `__game.debug.wear("back", "banner-cloak-of-the-keep")`
    (mythic nova when hit), `__game.debug.wear("wrist", "bindings-of-the-high-tide")` (mythic death burst),
    `__game.debug.wear("legs", "trackers-leggings")` (elite slayer), `__game.debug.wear("chest", "bulwark-plate")`
    (mythic castle ward): the damage meter (N) shows the item row grow; C shows the effect lines;
  - **salvage a named item**: https://wizzik.github.io/defense-webgame/?debug=1 then
    `__game.debug.grantItem("skysplitter", 2)`, Gear, Salvage, hover Skysplitter ("Salvage: 180 gold"), click it:
    "Bank: 180 gold", the item is no longer owned; without `debug=1` the bank goes into the next run;
  - an old save: your own collection in the browser (without debug) shows the former common / rare / epic items as
    legendary / mythic with the same levels.

## Co-op gear between runs and group strength by size (branch `claude/peaceful-galileo-qtu26s`, DONE, 2026-11-28)

- The end screen of a co-op run has **Gear for the next run** (host and guests): wear what the run dropped, Back
  returns to the end screen; the host's Again starts the next run with everyone's new gear (protocol version 6).
- `rules.coop.extraPlayers` [1, 1.7, 2.4]: 3 and 4 players count as 1.7 and 2.4 extra players (was 2 and 3).
  Autopilot wins without gear: 2 players 20 %, 3 players 9 % -> 25 %, 4 players 1 % -> 16-25 %, solo 25 %.
  Numbers: `docs/DECISIONS.md`, section Co-op gear between runs and group strength by size.
- `data/generated/rules.json` edited in the cloud (one new row, `coop.extraPlayers`): **run `npm run data:build`
  locally and check that nothing changes.**
- **What Petr checks** (after the merge, https://wizzik.github.io/defense-webgame/):
  - co-op with a friend (both pages need the new version, protocol 6): play until the run ends; both end screens show
    **Gear for the next run**; the guest wears another item, goes Back, the host presses **Again (same group)**: the
    guest's new run wears the new item (C in the run shows it);
  - 3 and 4 players without gear on normal feel about as hard as 2 players, not much harder.

## Petr's batch 3 (straight to `main`, DONE, 2026-11-27)

Plan `docs/superpowers/plans/2026-11-27-petr-batch-3.md`; rulings and numbers in `docs/DECISIONS.md`, section Petr's
batch 3. `npm run check` (1434 tests) on every commit, e2e `webgl2-fallback`, `npm run shots`.

- **Done:**
  - no white flash on hit (task 2);
  - co-op **Again (same group)** for the host after a run ended; guests wait ("Waiting for the host...") or Leave
    (task 1); tested by hand in two windows over a local PeerServer, no desync;
  - spells 6 levels, ultimates 3, passives 5, level 1 and top unchanged; a full kit offers STR, AGI, INT in that
    order (task 4);
  - wards x5: Serpent Totem 20-30, Sentry Ward 5-15 alive (task 6);
  - XP curve with a square term (`xpQuad` 0.3): a won run ends at level 65-69; co-op XP x 1 / pack-size multiplier,
    the same curve, a won 3-player run ends near 66 (task 5);
  - balance pass by hero `power`: 2-4 autopilot wins of 20 per hero with no gear (task 7);
  - co-op enemies per extra player hp +0.5, damage +0.22 (was 0.9 / 0.45): 3 players without gear win about as often
    as one hero (task 3).
  - Digest `f0490b01` -> `4d1136d4`.
- **Generated data edited in the cloud** (no `data-source/`): `abilities.json`, `heroes.json`, `rules.json` by the
  data-build rule. **Petr: run `npm run data:build` locally and check that `data/generated/` does not change.**
- **Not done / open:** a guest keeps the gear of the last start on Again (to change gear he leaves and joins again);
  2 players are easier (35 % autopilot wins) than 3 (18 %) and 4 (8 %) with one linear rule.
- **What Petr checks** (https://wizzik.github.io/defense-webgame/):
  - enemies hit by spells: no white flash, the type colours and the red bloodlust stay:
    https://wizzik.github.io/defense-webgame/?debug=1&phase=3
  - co-op: Host, two friends join, play until everyone is down; the host's end screen shows "Again (same group)",
    the guests "Waiting for the host"; Again starts a fresh run with the same heroes in every window; a guest who
    pressed Leave is not in it. Locally: https://wizzik.github.io/defense-webgame/?debug=1&mate=gravecaller,tidecaller
    then `__game.debug.down(0); __game.debug.down(1); __game.debug.down(2)` and Play again;
  - spell tooltips show "Level N / 6" (ultimates / 3, passives / 5); maxed spells feel as strong as before; late
    level-ups offer STR, AGI, INT in that order: https://wizzik.github.io/defense-webgame/?debug=1&phase=18
  - Serpent Shaman holds many more totems (up to 30), Sentry Ward up to 15:
    https://wizzik.github.io/defense-webgame/?debug=1&hero=serpent-shaman&phase=10
  - level at the end of a run about 60-70 (solo and in 3-player co-op), far fewer clicks;
  - 3-player co-op without gear on normal is winnable, with full gear easy.

## Petr's batch 2 (branch `claude/petr-batch-2`, PR #43, DONE, waits for Petr's playtest, 2026-11-27)

Plan `docs/superpowers/plans/2026-11-27-petr-batch-2.md`; rulings and the autopilot tables in `docs/DECISIONS.md`,
section Petr's batch 2. `npm run check` passes on every commit of the branch.

- **Done:**
  - task 1, AoE -50 %: `design/scaling.yaml` `abilities.areaScale: 0.5` (radius, hitRadius, width, endWidth of every
    ability);
  - task 3, Serpent Totem: 100, 125 ... 325 over the ten levels;
  - task 4, blink: F teleports to the mouse at any distance (`rules.hero.blink.aheadDistance` without a mouse
    point), a flash at both ends, no streak; e2e "F teleports the hero ...";
  - task 5, first half: bosses x3 hp, x2 damage (`enemies.bossHp`, `bossDamage` in scaling.yaml);
  - task 6, chests: a card never offers a rarity at or below what its slot wears (Level card with
    `rules.loot.upgradeShare` 0.5, else it moves to a slot where it is an upgrade; mythic slots only Level);
    fix on the way: enemies push out of islands with at most `PASS_MARGIN`, so a big boss no longer sticks in a gap;
  - task 5, second half: worlds 2-5 have their own four bosses (`design/worlds.yaml` `bosses`: name, borrowed model,
    tint, size, ring colour; `client/render/boss-looks.ts`, `client/ui/boss-name.ts`); the sim type per slot and
    `rules.drops` stay (keyed by the slot's type); `window.__game.boss.name`.
  - task 2, casters: Battle Mage, Fire Caller, Bone Acolyte, Moon Priestess (`caster: true`, skirmish, own KayKit
    models, faction-coloured spell bolts and cues), 25-28 % of the phase mix from phase 3 (`data/generated.test.ts`);
    model budget 10 -> 11 MB;
  - the autopilot kites (Petr, mid-session): ranged heroes keep 60 % of their reach (max 450) from the nearest enemy,
    run to the emptiest side (every enemy within 1000, weight 1/d^2) and sideways towards the castle, dash out of a
    crowd of 4 within 220; melee heroes (Stonehorn, Redcleaver) never back off and take half (`damageTaken` 0.5);
    Serpent Shaman shoots (`attack: { kind: ranged, range: 1200 }` in heroes.yaml, data-build override);
  - balance knob `power` per hero (heroes.yaml, multiplies the base attack and spell power);
  - task 7, balance: line spells and cones aim themselves at the thickest crowd (Petr), Falling Stars is an area at the
    crowd, Rocket Fan a self-aimed cone, per-hero `power`; autopilot with no gear, seeds 1-20: 2-4 wins of 20 for
    every hero (23 of 160); table in DECISIONS;
  - Digest now `fa569e92`.
- **Checks:** `npm run check` (1408 tests), e2e `webgl2-fallback` (52; the orb test now picks level-up cards while
  it waits for the berserk buff), `npm run shots` (the `fight` shot at 15 s: an idle Stonehorn with no gear falls at
  about 23 s).
- **Open question for Petr:** with no gear most autopilot losses come in the first 4 minutes, and an idle hero falls
  in under half a minute; a run that survives phase 4 usually wins. If a fresh player should last longer, the
  next knob is the early phases (spawn rate or enemy hp in phases 1-4), not hero power.
- **What Petr checks** (after the merge, https://wizzik.github.io/defense-webgame/):
  - **spells aim themselves**: Tidecaller's wave and Stonehorn's rupture go into the thickest pack, also while you
    run away (https://wizzik.github.io/defense-webgame/?debug=1&hero=tidecaller&lang=cs and
    https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn&lang=cs);
  - **Falling Stars** (Nightglaive) fall on the crowd within 800, not around you
    (https://wizzik.github.io/defense-webgame/?debug=1&hero=nightglaive&lang=cs); **Rocket Fan** (Sparkshot) is a fan
    that aims itself at the crowd (https://wizzik.github.io/defense-webgame/?debug=1&hero=sparkshot&lang=cs);
  - **balance with no gear** (a fresh browser or `debug=1`): each hero should be hard, the autopilot wins about one
    run in seven; does it feel too hard in the first minutes;
  - spell circles half as big (https://wizzik.github.io/defense-webgame/?debug=1&phase=10&lang=cs), the shaman's
    totem tooltip shows 100 at level 1 and the shaman shoots;
  - F teleports to the mouse from level 40 (https://wizzik.github.io/defense-webgame/?debug=1&phase=20&lang=cs, aim
    far and press F);
  - bosses: much tougher (https://wizzik.github.io/defense-webgame/?debug=1&phase=6&lang=cs); world 2 has its own
    boss "Dunový pustošitel" (https://wizzik.github.io/defense-webgame/?debug=1&world=2&phase=6&lang=cs), worlds 3-5
    too (`world=3`, `4`, `5`);
  - chest cards for a worn slot are only Level cards or higher rarities (`__game.debug.grantGold(5000)`);
  - casters from phase 3 (https://wizzik.github.io/defense-webgame/?debug=1&phase=3&lang=cs, blue bolts with a
    flash; `__game.debug.spawnEach()` shows all seven human types).

## CI in parallel jobs (branch `claude/ci-parallel`, 2026-11-28)

- Petr: "can the CI checks be faster?". One serial job took 32 min (e2e 28.5). Now `unit` (typecheck, vitest,
  python) and seven e2e jobs run side by side: webgl2-fallback and webgpu-swiftshader in three shards each,
  sim-chromium, sim-firefox, sim-webkit; each installs only its browser. `playwright.config.ts` `fullyParallel: true`
  so a shard splits by test (workers stay 1, tests still run one at a time). Local `npm run e2e` is unchanged.
- Two shards: 12 min; three shards: 11.3 min (the first webgl2 third holds the heaviest tests). Merged as PR #50.

## Older entries

Finished work before 2026-11-26 (and the random items stages 1-4 and 6, the damage meter, the solo playtest batch): `docs/archive/status-2026-11-04-to-27.md`.
Read it only when a task needs the history of a feature; `docs/DECISIONS.md` holds the rules that still apply.

## Open questions for Petr

- Branch previews (Cloudflare Pages, spec §4) need his Cloudflare account. Until then the game is played from `main` after a merge.
- Branch protection for `main` is a GitHub setting he controls.
- The WebGPU e2e project runs only in CI (it fails in the cloud container for an environmental reason); the local gate is `--project=webgl2-fallback`.

## Environment notes (cloud container)

- `gh` GraphQL does not work here; use the REST API (`gh api`), for example `gh api -X POST repos/Wizzik/defense-webgame/pulls ...`. A draft PR cannot be marked ready without GraphQL, so open PRs as ready or close and reopen them.
- Commits must use the identity `Claude <noreply@anthropic.com>` (set in the repo's git config), or GitHub shows them as Unverified. Add the session's co-author trailers.
- Push access: `add_repo` with `access: push` is sometimes refused by the auto-mode classifier (it worked in the 2b-1 planning chat and was refused in both 2b-2 execution sessions). Without it nothing can be pushed; tell Petr.
- The shell cannot reach github.io or Actions artifact storage. Check the live site with WebFetch, or measure it on Petr's computer through the desktop app's built-in browser (`javascript_exec` can read `window.__game` and time frames).
- The map (v20.83) is in the private repository `Wizzik/wizziks-assets` (`maps/X_Hero_Siege_F-Day_v20.83_AI.w3x`): `add_repo` it (read), clone it to `/home/user/wizziks-assets`, run `npm run map:extract -- /home/user/wizziks-assets/maps/X_Hero_Siege_F-Day_v20.83_AI.w3x v20.83` (output `data-source/v20.83/out/`, untracked). Then **`npm run data:build -- --source data-source/v20.83/out --out data/generated` works in the cloud** (checked 2026-11-28: the same data as the repo but `constants.json` `mapVersion`). Never commit the map or the export. `.claude/settings.json` denies reading `data-source/` with the file tools; query it with `python3 -I -c` / `node -e` (AGENTS.md).
- Playwright uses the pre-installed Chromium (`/opt/pw-browsers/chromium-1243`), so `@playwright/test` stays at 1.63.0.

## Resume after a break

Read this file, then the task you are on in the current plan, then `git log --oneline -15`. During execution the SDD ledger at `.superpowers/sdd/<plan>/progress.md` lists the finished tasks; trust it and git over memory.
