# Crisis step 8: tower spots apart from the gates, tower upgrades (2026-12-04)

> Petr, 2026-12-04: "Kruhy na stavění tower se nesmí spojovat s repair kruhem, tudíž posuň ty towers jinam lehce a
> ověř, že range bude dostatečný, klidně ho zvyš. Můžeme věže vylepšovat? Nějak custom, třeba +1 projektil, chain
> útok, zvýšení dmg, plošný dmg nebo něco takového za goldy?" Branch `claude/crisis-step-5-crises` (PR #69 grows).
> Numbers are Claude's [tune].

## Tower spots
- A barricade's site reaches **300** (its radius 180 + 120), a spot's **180** (60 + 120): the centres must be at least
  480 apart. New spots at radius **1250**, **22 degrees** off each gate's axis on the old sides: N (468, 1159),
  E (1159, -468), W (-1159, -468); **579** from their gate's barricade, 99 to spare, and inside the wall (1430 < 1455).
- Ranges: Frost and Lightning **850** (were 700), Ballista **1050** (was 900): from the new spot each reaches 250 beyond
  its gate (the enemies hitting the barricade stand there). A test checks both rules on every spot.

## Upgrades
- At a **built** tower the tower keys pick an upgrade: **Z Power** (damage x**1.6**), **X Speed** (shots x**0.65** apart),
  **V Special** by kind: Frost **+1 projectile** (hits the 2 nearest), Lightning **+3 chain jumps**, Ballista
  **splash** (each hit also deals **50 %** to enemies within **160** of its target).
- At most **2** upgrades per tower, each option once (a real choice of 2 of 3). Price **300** for the first, **450**
  for the second; a job of **5 s** like building (paid once by the starter, team speed, decay).
- `rules.build.upgrades { max, cost[], seconds, power, speed, frostTargets, lightningJumps, splash { radius, share } }`;
  `BuildState.towerUps` (a bit per option); a job id 10 + option. Input unchanged (the tower bits mean the option at a
  built tower), so no protocol change.
- Autopilot: with spare gold (an upgrade and the next chest) it upgrades its towers, Special first, then Power.
- Client: the spot's ring stays while an upgrade is possible; the HUD prompt lists the options and prices (or the
  ones taken); `__game.build.upgrades`. (No pips on the model for now.)

## Tasks
1. Spots and ranges (yaml + json, tests). 2. Upgrades in the sim (tests, digest). 3. Autopilot. 4. Client. 5. Docs.

## Step 8b (Petr, 2026-12-04: "Udělej ty brány 3x širší", "Věže by měli mít až 5 vylepšení")
- Gates 900 wide; the barricade becomes a palisade (a capsule along the gate's chord, half-thickness 60); repair
  along its length; the client draws a stadium ring and a progress bar along it.
- Tower spots 33 degrees off the gates; ranges 1000 / 1000 / 1200 (the old test checks rings and reach).
- Upgrades become levels (any mix, up to 5 a tower; 250 / 350 / 500 / 700 / 950): power +40 %, speed +30 %, special
  (Frost +1 projectile, Lightning +2 jumps, Ballista splash growing) a level.

## Step 8c (Petr, 2026-12-04: towers on the diagonals between the gates, 3-4 towers covering 360 degrees)
- 3 gates; four spots on the diagonals at radius 1190; ranges 1300 / 1300 / 1450 cover 250 outside the wall all
  round. Spots decoupled from gates (`BuildState.spots`).
