# Decisions

Decisions that still apply. Check here before you change a rule. Newest first in each section.

**Archive:** the decisions of 2026-11-11 to 2026-11-24 (co-op for 3-4 players and older: multiplayer migration,
difficulties and worlds, factions, sustain, spell scaling, shared spells, audio, chest loot and magic find, gear,
drops and chests, elite and boss threat, phase 2b-3, visual pass A) are in `docs/archive/decisions-2026-11-11-to-24.md`.
They **still apply** unless a section here overrides them. A section that code or yaml names and that is not in this
file is there; search it (`grep -n`) before you change a rule of those areas, do not read it whole.

## End screen: loot as icons, the run's damage meter (2026-12-06; Petr: "seznam získaných itemů na konci hry bych rád zobrazil ikonkama, ne textem ... přístupný damage meter, abychom mohli projít")
- The end screen shows the run's numbers as one row of chips, the loot as icon tiles in their rarity's frame (the
  level in the corner, ▲ for a level gained; the item's tooltip on hover or focus) and the run's damage meter with its
  tabs (Party, Kills, Compare, a player's breakdown) in the panel; the in-run meter hides while it shows.

## Co-op build times, crisis circles, crises through the bosses (2026-12-06; Petr: "snížit v coopu repair a upgrade time o 33% a stavění věží a upgrade dát instant"; "při konání eventu v kruhu nebo bránění zajistit, aby tam bylo spawnování enemy"; "chci aby eventy chodily i při last bossovi a i ostatních")
- **Co-op jobs a third shorter:** with two or more humans every timed job (repair, barricade upgrade) takes
  `build.coopScale` 0.67 x its time on top of `playerScale` (2 players: 5 s x 2 x 0.67 = 6.7 s).
- **Towers and tower upgrades at once** (`towers.*.seconds` and `upgrades.seconds` 0), solo and co-op alike: a job of
  0 s ends in the step it starts. Read as applying everywhere; a solo time back is one number per tower.
- **Enemies at crisis circles** (`crises.channel` { everySeconds 4, size 3, distance 500 }, [tune]): while a living
  hero holds an obelisk stone or the fire's well, 3 of the phase's heavies come at him every 4 s (the first at once)
  from 500 beyond the spot, away from the castle. Not at the golem's runes (Petr: the golem is strong enough). The
  escort crises (caravan, refugees, knight) already have their raiders, pursuers and captors.
- **Crises through the bosses:** `crises.lastSeconds` 880 -> 100000 (no end). In the finale the director stays in
  build, so crises come `overdueSeconds` (30 s) after the last start, up to `maxActive` 2 at once.
- Fixes: the gate bars hide rows of a world with more gates; a shadow copy takes its owner's model in co-op and with
  the companion (`AllyView.setModels`).
- **A shielded boss's shield only on a kill** (Petr: "bossům last hrozně dlouho dáváme dmg za 1. To by měl získat jen v
  moment, kdy zabije někoho z nás"): the Shielded boss modifier starts without a shield and gains 15 % of its max hp
  as a shield when it kills a hero; a broken shield no longer regrows (`shield.regrowSeconds` is gone). The "1"s were
  hits fully absorbed by the shield (the damage numbers show at least 1).

## Fewer good drops, harder crises, the knight as a companion (2026-12-06; Petr: "padalo hrozně moc itemů a padly mi třeba 2x mythic z jednoho runu prvního levelu"; "mythic tak 0,2 %, legendary tak 1 %, epic tak 5 % (asi)"; "eventy tak o 50 % složitější, keeper a jeho spawnování je mega pomalé, kromě golema"; "knight když ho zachráníme nehraje jako companion, měl by")
- **Drops:** every boss's table is now common 63.8, rare 30, epic 5, legendary 1, mythic 0.2 (was 60/40 common/rare
  rising to 50/40/10 epic/legendary/mythic at the last boss); magic find still raises the higher ones; item power still
  grows with the boss's order. The cause of the flood: every completed crisis gave an item and the 4th on drew from
  the last boss's table (10 % mythic), and twice the crises made ~9 such draws a run.
- **Crisis drops:** only every 2nd completed crisis gives an item (`rules.crisisDrops.every: 2`); a won run's own drop
  stays. The others announce nothing.
- In-run chest cards (`chests.rarityWeights`) are not changed.
- **Crises x1.5 harder, the golem not:** ram hp 6 -> 9, escorts 4 -> 6; caravan raiders 2 x 5 -> 3 x 8; saboteurs
  3 -> 5 a gate, hp 1.5 -> 2.25; portal keeper hp 5 -> 7.5, guards 3 -> 5, a pack every 12 -> 6 s, packs 3 + 1 -> 5 + 2
  a wave; ritual hp 4 -> 6, guards 4 -> 6, 45 -> 30 s, risen 10 -> 15; refugees' pursuers 2 x 3 -> 3 x 5; nest hp
  4 -> 6, guards 3 -> 5, brood 3 -> 5; fire 5 -> 8 patches, speed 22 -> 33, pack 6 -> 9; knight captors 6 -> 9, 90 ->
  60 s; thieves 4 -> 6, hp 3 -> 4.5; obelisk 75 -> 50 s, guards 4 -> 6.
- **The saved knight plays like the companion** (`knight.guard.speed/follow/fightRadius` 320 / 200 / 550): he walks
  with the nearest hero, fights the enemies within 550 of him (the same strike: 10 % of max hp every 1.5 s, 1 % of a
  boss's) and obeys the humans' pings (Defend, Assist, On my way, Repair: that point; Retreat: the castle); he cannot
  be hurt. He used to stand at his gate.

## Companion counts, boss attacks, elite spells, Searing Rounds (2026-12-06; Petr: "pokud se nepočítá companion do obtížnosti, tak je to špatně"; "útoky bossů jsou slabé ... zvyš alespoň o 100 %"; "každým rozdílným elitám přidej jeden ze signature spellů bosse"; "searing arrow scaling prvních levelů o 50 %, final level stejný")
- **The companion counts as a player** for the difficulty (enemy hp, damage, packs, elite hp, XP share), the castle and
  barricade hp, the chests and the co-op pincer: solo with a companion plays as two players (`run.difficultyPlayers`).
  Build times still count humans only (`run.humans`): a companion builds only on a Repair order, so a solo job stays 5 s.
  It deals **full damage** (Petr: "Companion pokud ho budeme počítat jako 2 hráče tak musí dávat 100% poškození"):
  `rules.companion.damage` 0.6 -> 1, the Serpent Shaman's `damageOf` 0.45 is gone.
- **Boss base attacks x2** (`design/scaling.yaml` `enemies.bossAttack: 2`, on top of `bossDamage`): Iron Marshal
  168-200, Pale Abbot 56, Gunmaster 64-76, Dread Regent 252-300; the charge hits with it (attack x 1.5). Slam, strike
  and the boss spells stay (Petr: "Spelly byly dost silné").
- **Elite spells** (`rules.bossSpells.elites`, [tune]): each faction elite casts one boss spell every 6 s (first 3 s
  after it is seen) while a hero is within castRange: Captain line, Warlord nova, Bone Tyrant rain, Grove Warden the
  ring around itself. A circle deals 2.5 x its attack's top damage x its damage scale, through armor. Rams and the
  golem are elites and cast too.
- **Searing Rounds** (Sparkshot) bonus damage 300, 399, 482, 552, 614, 671 -> **150, 254, 358, 463, 567, 671**
  (design row in place of the map's DataA; level 1 -50 %, a straight line to the same top; Petr: "Já chtěl ale
  snížit").
- **Boss spells never hurt the castle** (Petr: "Spelly bossů by neměly ubližovat hradu, protože se to nedá snadno
  ovlivnit, jen auto attacky"): slam and strike hit heroes only; a slam starts only for a hero near (not for the
  castle). Boss and elite spell circles already hit heroes only. Auto attacks still hit the castle and gates.
- **Twice the events** (Petr: "v mapách tak 2x víc eventů než je nyní"): `crises.gapSeconds` 100 -> 30,
  `overdueSeconds` 200 -> 30, `director.crisisMaxWaitSeconds` 60 -> 15, and up to `crises.maxActive` **2** crises of
  different kinds on the field at once. The director's hold (a relax, stress over 0.6) set the pace: the gaps alone
  (50 / 100) moved the autopilot's ~6 crises a run only to ~6.4; with the hold at 15 s a full run brings 11-13
  (Sparkshot, gear mid, seeds 1-3, the crisis warnings counted from 240 to 880 s).
- Tower upgrades unchanged (Petr withdrew the -33 %).
- Autopilot, all of the above together (companion, gear mid, seeds 1-10): Sparkshot wins 8 -> 2 (hero falls 6, castle
  2), Redcleaver 5 -> 4; crises in runs of 15 min and more 6.2 -> 12.9 and 5.7 -> 12.2; the companion's share of the
  damage 27 -> 34 % (Stonehorn) and 37 -> 46 % (Serpent Shaman). Waits for Petr's play before any tuning.

## Castles of worlds 2-5 (2026-12-05; Petr: "produce next maps according to what we learnt at our first ... I dont want to have every other the same size of castle. Buď inovativní ... víc bran, méně bran, víc věží, méně věží, hranatý tvar"; shapes and numbers Claude's [tune])
- Plan `docs/superpowers/plans/2026-12-05-castles-worlds-2-5.md` (its table and the rules every castle keeps).
- **Red Waste, Clan Longhall:** a rectangle 3000 x 1400 of red stone (thickness 90), **2** gates 900 wide at the short
  ends (east, west), **4** tower spots (+-950, +-420).
- **Shadewood, Thorn Crown:** a five-pointed star of ancient trees (110), tips 1800, recesses 1150 out, **5** gates 500
  wide in the recesses, **5** tower spots in the points (1380 out); thornbrake: five zones r 260 at 2150 outside the
  points.
- **Frostreach, Frost Spike:** a triangle of ice (150) pointing north, corners 1750, sides 875 out, **3** gates 600 wide
  in the sides' middles (south, north-east, north-west), **3** tower spots in the corners (1250 out).
- **Blightscar, Shattered Citadel:** a broken hexagon (110), corners 1650, **4** breaches 500 wide in the middles of
  its slanted sides (north and south whole), **6** tower spots, one in every corner (1330 out). Six breaches lost the
  autopilot (Stonehorn, gear mid, 4 seeds) 4 of 4 with 3 towers and with 6; four breaches still lose 4 of 4 (later), world 1's
  ring in world 5 wins 2 of 4: the strength of world 5 (1.1) waits for Petr's word.
- The old features of worlds 2-5 (river, tree ring, ice horseshoe, octagon) are gone; the castle's wall is drawn in the
  world's style (Red Waste now "wall" in its red stone).
- **Code:** `castleWall` has `radius` (world 1) or `outline` (a counter-clockwise polygon of the wall's axis); a gate
  on an outline's edge has its palisade along that edge; inside = in the polygon and half the thickness off every edge;
  the fire reaches the wall at `wallReach` (the outline's distance along its way) + 60. Gates 1 and 2 are the choice's
  pair (two gates: 0 and 1). Gate names come from the gate's direction (8 compass names). World 1 is unchanged (digest
  stays). Worlds 2-5 open in the world screen with crises, towers and repairs.

## Attack speed cap, co-op drops per player, gear screen (2026-12-05; Petr: "chtěl bych abychom bez itemů měli attackspeed třeba max 1.5 attacks/s ale dle toho musíme navýšit basic attack damage! aby vycházelo stejné dps", "je možné, aby každý hero po runu získával jiné itemy v coopu? ... nebudeme tu mít trading", tabs "jak v project diablo 2", pictures and stat icons "o 50% větší", "unequip all")
- **Attack speed cap:** `design/scaling.yaml` `heroes.maxAttacksPerSecond` **1.5**: data-build slows a faster base attack to **0.67 s** and writes `baseAttack.hitScale` = new / old cooldown (Redcleaver 1.97, Razorwind 1.76, Dawnhammer 2.23, Frostweaver 1.76, Deadeye 1.76, Ashsinger 2.58, Thunderhoof 3.05, Stormseer 3.19, Mirrorblade 2.58, Lightbinder 2.58, Skyweaver 2.23, Ironroar 2.58, Stonebeard 1.76, Rimebreaker 1.76, Arcfang 2.23, Emberclaw 1.49, Galestrider 2.23; the rest keep 0.75 s). `heroStats` multiplies every hit (with the attribute bonus) by it, so the attack's DPS stays; Agility, gear and passives still speed it up. Per-hit effects (procs, flat on-hit bonuses) fire less often.
- Wins of 10 before -> after (`--gear mid`): Razorwind 8 -> 8, Mirrorblade 10 -> 10, Stormseer 4 -> 3, Thunderhoof 7 -> 7, Ashsinger 3 -> 5, Redcleaver 9 -> 5, Lightbinder 4 -> 3, Ironroar 8 -> 9 (53 -> 50 of 80, inside the noise). Digest `64892ced`.
- **Co-op drops per player:** `playerDropSeed(seed, player)` (meta/drop.ts): player 0 and a solo run keep the run's seed, every other player rolls from a seed of his own, so no two players get the same drop; the smart loot now reads the local player's hero (it read player 0's). The role share of rolled items stays `rules.loot.smartShare` 0.6.
- **Gear screen:** tabs **All / Items / Legendary / Mythic** (Items: the random items; Legendary and Mythic: the named items of that rarity with their names); item pictures **+50 %** (doll 52 -> 78 px, collection 44 -> 66 px, 8 columns), stat icons **+50 %** (16 -> 24 px) and an icon on every line of the stat sheet; under the doll **✕ Unequip all** (this hero) and **✕ Every hero**; in the menu the hero's gear panel has a **✕** that takes off his gear. The items stay in the collection.
- **Stat sheet groups** (Petr: "Ty staty je potřeba setřídit, dle attack, defense, stats, others nebo nějaké další kategorie navrhni"): **Attributes** (Str, Agi, Int, main), **Defense** (max HP, regen, armor, damage taken, dodge, thorns), **Attack** (damage, attacks / s, crit chance and damage, lifesteal), **Spells** (spell power, cooldown, ultimate, area), **Utility** (move speed, magic and gold find, pickup range), each under a small heading.

## Melee damage cut 30 %, Spirit Ward and Steel Cyclone shorter (2026-12-05; Petr: "Tak v tom případě máme nastavený moc velký damage reduction pro melee ... Make it 30% pouze jako Diablo 3", then "Necháme to na 0.7 jak určuješ, serpent šamanovi musíme snížit délku trvání ulti o 30% a mirrorbladovi snížit dmg ulti o 30%")
- Every melee hero's `damageTaken` 0.5 -> **0.7** (a 30 % cut, as in Diablo 3). With `rules.threat.heroDamageTaken` 2 a melee hero takes x1.4 of an enemy hit, a ranged one x2.
- Serpent Shaman's Spirit Ward lasts **7 / 10.5 / 14 s** (the map's 10 / 15 / 20 x0.7). Mirrorblade's Steel Cyclone x0.7 again (design **2940, 14700, 41160**; game 882, 1972, 3300 a tick).
- Tried and dropped unmeasured: melee splash radius x0.75 (Petr: "cleave asi nepomůže") and `damageTaken` 0.55.
- **Wins of 10** (`--gear mid`, with the companion; before -> damageTaken 0.7 alone -> all three): Mirrorblade 10 -> 10 -> 10, Serpent Shaman 10 -> - -> 10, Redcleaver 9 -> 5 -> 9, Stonehorn 9 -> 9 -> 7, Rimebreaker 9 -> 9 -> 8, Dawnhammer 9 -> 8 -> 8, Thunderhoof 9 -> 7 -> 7, Galestrider 8 -> 8 -> 7, Stonebeard 8 -> 8 -> 8, Razorwind 8 -> 5 -> 8, Ironroar 4 -> 3 -> 4; melee average **8.3 -> 7.2 -> 7.6** (ten seeds swing by 2-3). Losses: 17 castle, 7 both heroes down.
- **Ironroar** `power` 0.16 -> **0.24** (Petr: "Ironroara dej na 0.24, ostatní melee zatím nech tak. Všechno mergni"): wins of 10 **4 -> 8**.
- Open: Mirrorblade still 10 of 10 (Steel Cyclone 32 % of his damage, Shuriken Lane 27 %, Twin Shades 17 %); Serpent Shaman 10 of 10 (Forked Bolt 40 %); the other melee heroes stay as they are for now. Digest `556df9b2`.

## Hero balance with the companion (2026-12-05, PR #79; Petr: "Pokračuj k ladění nejslabších hrdinů", "Ano", then "Tak ty silné taky checkni a možná nerfni" and "Souhlasím, mirrorblade má silnou jen ulti, tomu změn tu ulti na menší dmg"; numbers Claude's [tune], approved by Petr)
- Measured with `sim:run --gear mid --seeds 1-10`, always with the companion. The companion is not too strong (`rules.companion.damage` 0.6 stays), but its pick is uneven: a melee hero gets **Serpent Shaman**, who dealt **42-53 %** of the party's damage; a ranged hero gets **Stonehorn**, **16-29 %**. So every melee hero won 7-10 of 10 and the ranged ones 1-6. `sim:run` prints the shares (`party:` line).
- **Weak heroes, `power` up:** Gravecaller 0.36 -> **0.47**, Lightbinder 0.3 -> **0.39**, Ashsinger 0.26 -> **0.33**, Stormseer 0.3 -> **0.38**, Frostweaver 0.32 -> **0.38**, Skyweaver 0.3 -> **0.35**.
- **Then:** Ashsinger `damageTaken` **0.75** (Petr approved "hp 600 -> 800"; her hp comes from the map, so the hit multiplier holds out the same); Lightbinder's Radiant Pulse **x2** (design 150 ... 1800, game 45 ... 156).
- **Strong heroes down:** Serpent Shaman `power` 0.4 -> **0.32** (also the melee heroes' companion); the ten-of-ten heroes -10 %: Ironroar **0.16**, Galestrider **0.23**, Redcleaver **0.41**, Stonebeard **0.46**, Rimebreaker **0.35**, Mistwarden **1.08**; Mirrorblade keeps its power, Steel Cyclone deals **x0.7** (design 4200, 21000, 58800). Wisp Ward `power` 0.333 -> **0.296** so it still bites like Serpent Totem (0.296 x 1.08 = 0.32). Stonehorn unchanged (the ranged heroes' companion).
- **Wins of 10** (before -> after): Gravecaller 1 -> 5, Skyweaver 4 -> 7, Stormseer 2 -> 4, Frostweaver 3 -> 3, Lightbinder 2 -> 2 -> 4, Ashsinger 2 -> 1 -> 3; Serpent Shaman 10 -> 10, Mirrorblade 10 -> 10, Redcleaver 10 -> 10, Stonebeard 10 -> 10, Galestrider 10 -> 9, Mistwarden 10 -> 9 (before Wisp Ward's cut), Ironroar 10 -> 8, Rimebreaker 10 -> 8; side effect of the weaker companion: Stonehorn 9 -> 10, Razorwind 9 -> 9, Dawnhammer 7 -> 9, Thunderhoof 8 -> 7. Unchanged and not re-measured: Nightglaive 6, Arcfang 5, Emberclaw 5, Tidecaller 4, Sparkshot 8, Deadeye 7. Ten seeds swing about +-1.5 wins.
- **Companion share per hero** (Petr: "Udělej dle doporučení a mergni"): `rules.companion.damageOf` (by hero id, else `damage`): Serpent Shaman **0.45**, Stonehorn keeps 0.6. Melee heroes, wins of 10 before -> after: Mirrorblade 10 -> 10, Redcleaver 10 -> 9, Stonebeard 10 -> 8, Stonehorn 10 -> 9, Dawnhammer 9 -> 9, Galestrider 9 -> 8, Razorwind 9 -> 8, Rimebreaker 8 -> 9, Thunderhoof 7 -> 9, Ironroar 8 -> 4 (average 9.0 -> 8.3); the companion's share 37-46 % -> 25-43 %.
- Open: melee heroes still win about 8 of 10 against 3-7 for the ranged ones. Some losses at 4-8 min come with no tower and a broken gate while the hero is unhurt (ranged heroes).
- Digest `e4f3269c`.

## Party damage meter, kills per player (2026-12-05; Petr: "chci aby dps meter měl menu na zobrazení informací kdo z party dal čím kolik dmg a porovnání mezi sebou, nastuduj si details z world of warcraft a udělej to podle toho. Pak taky počet killů co máme, tak aby měl každý svůj počet"; plan `docs/superpowers/plans/2026-12-05-party-meter.md`)
- The meter (N) has tabs after Details!: **Party** (a bar per player in his hero's colour: damage, share, DPS; a click opens his breakdown by source, a back row returns), **Kills** (per player, plus the kills of nobody's hits: towers, the knight, storms, fire) and **Compare** (a column per player: damage, DPS, share, kills, hits, biggest hit, best source; the best value gold). A solo run without a companion shows the breakdown only. Tab remembered in the browser.
- A player's kills are the blows of his sources that felled an enemy (the meter's count). The HUD shows "Kills: {mine} · team {all}"; the end screen keeps the team's.
- A readout only: nothing in the game reads it; digest unchanged.

## Tower and barricade upgrades to level 15 (2026-12-05; Petr: "Taky nám zbývá dost zlata, nemůžeme udělat prostě víc levelu věží? Klidně až do lvlu 10 nebo 15, to samé hradby"; plan `docs/superpowers/plans/2026-12-05-upgrades-to-15.md`; prices Claude's [tune])
- Towers: **15** upgrades in all (was 5), each level as before; prices 250, 350, 500, 700, 950, 1250, 1600, 2000, 2500, 3000, 3600, 4300, 5100, 6000, 7000.
- Barricades: **15** levels of +25 % base hp (was 5; level 15 x4.75); prices 300, 400, 550, 750, 1000, 1300, 1700, 2200, 2800, 3500, 4300, 5200, 6200, 7300, 8500.
- The autopilot spreads a tower's upgrades evenly (lowest level first: special, power, speed).
- **Balance check** (`--gear mid`, seeds 1-5, 23 heroes, 115 runs, always with the companion): crises (fires / knights / golems) 2/28, 2/16, 22/23 -> **26/26, 18/20, 19/19** once the companion goes before building; wins 73 (upgrades to 5) -> **78** (to 15); losses 42 -> 37 (castle 36 -> 33). Gold earned in a run about 42 600, left at the end about **4 400** (both players). Weakest: Gravecaller and Lightbinder 0 of 5, Ashsinger, Stormseer, Skyweaver 1, Nightglaive, Frostweaver, Arcfang 2.
- `sim:run` always brings the solo companion (Petr: "I tester bude mít vždy pomocníka jako singleplayer takže runy bez jsou zbytečně"); the companion goes for the fire's well, the knight and the golem's runes before it builds.

## Forest fire, lost knight, elite health bars, autopilot builds (2026-12-05; Petr: "Pokračuj se vším najednou v dalším tasku", then "golemovi udělej nový visual, rytíři taky ... ohně dát k lesům víc dozadu nebo klidně mimo směr bran ... náhodně klidně v úhlopříčkách" and "ty ohně nedělat jako kruh, ale trochu random tvar"; plans `docs/superpowers/plans/2026-12-05-crisis-fire.md`, `-knight.md`; numbers Claude's [tune])
- **Forest fire** (pool weight 1 from **360 s**): **5** patches (radius **110**, **180** apart) on a random trees island **2300-2900** out whose direction keeps off every gate's axis (dot < **0.9**; else a random direction off the gates at 2600), creeping to the ring wall (radius + **60**) at **22**/s with **6** heavies. A hero inside burns **4 %** max hp/s and beats a patch out in **2 s**; the well **2100** out on the fire's way, **450** to a random side, filled in **8 s** within **120**, puts out all. A patch at the wall: **20 %** of the nearest barricade's max hp and **40** gold of every player. None reached: **120** gold + the crisis item. Drawn as ragged flame clusters.
- **Lost knight** (pool weight 1 from **420 s**; code name `CrisisKind.Captive`, as a bare "Knight" is a map name): in chains **2500** out on a gate's axis among **6** captors (heavies that stand while he is chained); a hero within **200** frees him, else he dies after **90 s**. Free, he walks at **70** while a hero is within **400**, has **3000** x the enemies' damage scale hp, the captors hunt him, and every **1.2 s** the nearest enemy within **180** loses **12 %** max hp (boss **1 %**). At his gate (**200**): **120** gold + the item, and he guards it for the rest of the run (every **1.5 s**, range **280**, **10 %**, boss 1 %; unhurt); his kills pay as any kill. No second knight once one guards.
- **Looks:** the golem is a walking pile of the kit's rocks (eyes and rune core orange, cyan while cracked), the knight the kit's knight model gilded, size 95, with a banner.
- **Elite health bars:** every living elite (`run.isElite`), not bosses, a bar with a gold edge, always; common enemies none.
- **Autopilot build order** (not a game rule): running job, a broken barricade, a free tower spot with **150** gold to spare, repairs below half, a tower, a tower upgrade and a barricade upgrade (hp above 80 %) with the next chest's price to spare. Digest `4ae0d17f`.
- **Balance check** (`--gear mid`, seeds 1-5, 23 heroes, 115 runs; before -> after the build order): wins **2 -> 8** (Mistwarden 1 -> 3, Mirrorblade 1 -> 1, Stonehorn, Frostweaver, Deadeye, Skyweaver 0 -> 1, the rest 0); towers a run 1.2 -> 1.7; losses 113 -> 108, the castle falls in 99 of them, at 8:28 on average. Barricades fall in 30-60 s from phase 4. (Correction: the `gold` of `sim:run` was the gold earned in a run, not gold left unspent; it now prints both.) Petr chose a better autopilot, with the companion always.

## Stat sheet; the menu's hero from the front (2026-12-05; Petr: "Může toho hrdinů ukazovat zepředu a ne zezadu? A nechceme tam vidět i ty další ... pořád nevidíme v gearu ani ve hře v C keybindu seznam všech parametrů z itemu atd a při najetí na ně vysvětlení co znamenají ... Klidně to může být sloupec vedle overview hrdiny s itemy nalevo")
- The menu's showcase looks from the north (the hero's face); the other heroes (the companion) are hidden there.
- **Stat sheet** (`client/ui/stat-sheet.ts`, lines in `stat-sheet-lines.ts`): a column beside the doll in the gear screen and the run's C panel with every parameter (attributes, main attribute, hp, regen, armor with its damage reduction, damage taken, dodge, thorns, lifesteal, attack damage, attacks per second, crit chance and damage, spell power, cooldown, ultimate and area bonuses, move speed, magic find, gold find, pickup range); the help of a line shows on hover (title) and under the sheet.
- The doll has no totals row any more (the sheet has them all), and its middle shows the hero's own model, facing the viewer, in his colour (`client/render/hero-portrait.ts`: a small WebGL2 renderer of its own, one still frame per hero; the plain figure stays if it fails). Petr: "oddělej ty informace pod zobrazení hrdiny", "místo takové nijaké postavičky uprostřed gearu může být naše postavička".

## Revive circle, the menu's hero and gear (2026-12-05; Petr: "při výběru hrdiny ukázat vedle hned gear jaký má hrdina + vzhled postavičky ... Kruh pro vzkříšení udělat větší, aby tam mohli stát třeba 2 hrdinové a ressnout rychleji + npc asistent mělo problém tam vydržet když byl pod útokem s tudíž neressnul")
- **Revive** (`rules.coop.revive`): radius 120 -> **220**, drawn as a green ring round a fallen hero; teammates in it speed it **1 / 1.6 / 2** (`teamSpeed`, like a build); a break of **2 s** (`graceSeconds`) keeps the progress. The autopilot and the companion stand by a fallen teammate before they dodge a charge (only warning circles move them).
- **Menu:** the chosen hero's 16 slots (icons in rarity colour, the name on hover) and hp, armor and attributes with the gear on (`client/ui/menu-gear.ts`); from a window **1100** px wide the panel stands left and the camera shows the hero up close on the right (`FollowCamera.setShowcase`: distance x0.5, view shifted 0.27 of the width).

## The golem (2026-12-05; Petr: "Mergni a pokračuj na vývoji dalších eventů"; plan `docs/superpowers/plans/2026-12-05-crisis-golem.md`; numbers Claude's [tune])
- A pool crisis (weight 1, from **420 s**): the phase's elite, hp x**10**, walking x**0.45**, from the spawn ring on a gate's axis to that gate's barricade (hits x**4**), then the castle; heroes do not pull it; no knockback; drawn x2.2.
- Stone skin x**0.2** damage; two runes **1300** out, **600** to either side of the axis, **3 s** for a hero within **150**; both lit: cracked **12 s**, x**1.5** damage, then the runes go dark again.
- Killed: **250** gold to every player and the crisis item; it never leaves.

## In-run menu, co-op hero change, passives to level 9 (2026-12-05; Petr: "po porážce si nemůžeme měnit hrdiny a musíme restartovat hosting, dej tam komplet volby jako při zakládání. Plus teda nemáme ve hře menu kde bychom dali třeba exit game nebo leave, plus ty skilly co získáváme jako boční staty cooldown, haste, runwalk, navyš jim možnost až na lvl 9 a navyš k tomu adekvátně staty")
- **Co-op end screen:** besides Again, world and difficulty (host) and gear, every player has **Change hero**: the hero picker of the menu; a guest sends it to the host with his gear (`gear` message, optional `hero`; protocol version unchanged), the host's restart uses the new heroes. No restart of hosting.
- **In-run menu (Esc):** Resume, Settings, Leave the run (co-op: Leave the group; a solo run starts behind the main menu, which closes the co-op links). A solo run waits while it is open, a co-op run goes on. A browser game has no "exit": Leave returns to the main menu.
- **Passives to level 9** (`design/scaling.yaml` `abilities.passiveLevels` 5 -> **9**): their rows run on linearly: Might and Arcane Focus +8 % a level (L9 +72 %), Haste +5 % cooldown speed (L9 +45 %, as `1 / (1 + bonus)`), Vigor +8 % hp and +1 regen (L9 +72 %, 9), Fleet Foot +4 % move and +6 % attack speed (L9 +36 %, +54 %), Fortune +8 % gold and +40 magnet (L9 +72 %, 360). [tune]

## Two-phase bosses, cause of death, tower keys 1/2/3, barricade upgrades (2026-12-05; crisis roadmap step 6, plan `docs/superpowers/plans/2026-12-05-crisis-step-9-boss-phases.md`; Petr: "pojďme na další část plánu", then "věže se upgradovaly pouze 1/2 času stavby a nebylo to pomocí xyv ale 1 2 3, hlavně ty upgrady musí být signifikantní ... + možnost upgrade barikád ... 25% hp up a možnost 5x ... Oddělej visuál range věžek, mate to, potom zvětši upozornění na eventy!"; numbers Claude's [tune] where Petr gave none)
- **Boss phase 2** (spec: one change at 50 %, it wins over batch 4's 66 / 33 % and per-boss data): at `rules.bossSpells.phase2.hpShare` **0.5** every boss (minibosses and final) casts the **Ring** at once (**12** circles of radius **120** on a ring of **380** around itself, warning **1.3 s**), then rain, line, nova and ring in turn every `everySeconds` x **0.75**, and walks x **1.15**. Once per boss; modifiers and the final enrage stack. `EnemyStore.bossPhase`, `EventKind.BossPhase`.
- **Cause of death** (`sim/death-cause.ts`): the enemy type and `HitWay` of every hit on a hero and on the castle; what struck a hero when his hp reached 0. A boss circle keeps its caster's type. Not in `stateHash`. End screen: "Slain by X (boss/elite): way" or "Last blow to the castle: X"; co-op shows the viewer's hero.
- **Tower keys 1 / 2 / 3** (were Z / X / V) build Frost / Lightning / Ballista and pick Power / Speed / Special; a co-op player in his choice time does not build with them.
- **Tower upgrades**: **2.5 s** (half a tower's 5 s); power **+100 %** damage a level (was 40), speed **+60 %** shots (was 30), Frost **+2** projectiles (was 1), Lightning **+3** jumps (was 2), Ballista splash **220 / 75 %**, **+60 / +10 %** a further level. Prices and the 5 levels stay.
- **Barricade upgrade** (`rules.build.barricadeUpgrades`): key **1** at a standing barricade, **5 s** (a full build job, x players in co-op), **+25 %** of the base max hp a level (gained at once), **5** levels, **300 / 400 / 550 / 750 / 1000** gold. `barricadeMaxHp(run, g)`; a repair fills to it; regen to it; a saboteur's blast reads the base.
- No tower range rings; a crisis's news is a big banner (26 px, gold edge).

## The ping wheel (2026-12-05; Petr: "pingy při držení G vytvořili nabídku (kolečko s možnostmi) a já jen přejel myší které chci pingnout, žádné g+1 atd")
- Hold **G**: a wheel of the six pings opens at the pointer (Danger at the top, then clockwise Defend, Assist, On my
  way, Retreat, Repair); the pointer's direction from the centre picks one (60-degree sectors, nothing within
  **28 px**); releasing G sends it at the place the pointer was when G went down. No G + digit any more. With a solo
  companion each item says what it orders it. Client only (`client/game/keyboard.ts`, `client/ui/ping-wheel.ts`).

## Solo companion; the gates' hp on the left (2026-12-05; Petr: "potřebujeme toho pomocníka do single playeru, a ukazatel hp of gates někde vlevo, podobně jako je hp bosse, ale friendly"; asked: a permanent AI companion steered by pings, of the complementary role; numbers Claude's [tune])
- Plan `docs/superpowers/plans/2026-12-05-solo-companion.md`; `rules.companion`, `sim/companion.ts`.
- **Companion:** in a solo run a second hero plays the whole run on the autopilot: **serpent-shaman** with a melee
  hero, **stonehorn** with a ranged one (never the player's own). It is no player for the difficulty (`Run.humans`:
  enemies, castle, gates, chests, build times, the pincer count humans only) and deals **60 %** of its damage. It
  revives the player and the player it; the run is lost when both are down.
- **Orders = the human's pings** (a newer one replaces the older): Defend holds the point **45 s** (walks there,
  fights within **500** of it, stands within **250**), Assist / On my way **30 s**, Retreat to the castle **15 s**,
  Repair the gate nearest the point (at most **30 s**, done when it misses nothing); Danger is no order. Without an
  order it plays the normal autopilot (it is the "last player": it makes the sorties to keepers, thieves...).
- **Menu:** the world screen's "Companion: on / off" (on by default, kept in the browser); `?companion=0|1`; a
  `debug=1` run has none unless `companion=1`. The ping list (G held) says what each ping orders.
- **Gates' hp:** the left column under the gold shows a green bar per gate (amber below 40 %, "broken, repair it
  (E)" when open, the frame flashing while it is hit); the teammates' panel moved below it.

## Ranged enemies shoot through the gates (2026-12-05; Petr: "Ranged enemy můžou střílet skrz bránu na hrdiny")
- A ranged enemy outside the wall that would break a barricade (within its aggro range 300) shoots instead a hero
  inside who is within its reach (collisions + attack range) when no wall segment stands between them: over the
  palisade, through the gate. A strike that leaps never jumps in. Melee enemies still break the palisade.

## Build times: 5 s, x the players (2026-12-05; Petr: "stavění brán/oprava/stavění věží, aby trvalo třeba 5s pro singlaplayer a násobilo se pro coop dle počtu hráčů, nyní je to moc rychlé")
- Every job takes **5 s** for one hero: a repair (its full time whatever it misses; was 4 s x the missing share, at
  least 1 s), each tower (were 6 / 6 / 7 s), each upgrade (5 s as before).
- In co-op every job's time x the players in the run (`rules.build.playerScale` **1**: 2 players 10 s, 3 players 15 s,
  4 players 20 s); more heroes at the same site still build faster (team speed 1 / 1.6 / 2 / 2.3), workers from
  refugees still halve a repair.

## Weaker enemies, weaker gates (2026-12-05; Petr: "sniž enemy základní hp a dmg ještě o 15% a hp bran sniž na 15000, pak mergni")
- **Enemies:** every enemy's hp and damage x**0.85** on every difficulty, bosses and crisis units included
  (`rules.enemies.base { hp, damage }`, applied in `sim/difficulty.ts` `enemyHp` / `enemyDamageScale`; the
  difficulty table and `data/generated/enemies.json` stay as they were, so `data:build` needs no map change).
- **Gates:** a palisade has **15 000** hp (was 20 000), x the co-op rule as before.

## Crisis step 8c: four tower spots on the diagonals (2026-12-04; Petr: "Nemůžeš věžky dát do úhlopříčky mezi dvě brány, aby pak jejich range byl dostatečný při 3/4 věžích na 360°, nevím kolik máme bran"; numbers Claude's [tune])
- World 1 has **3 gates** (N, E, W). Three spots on the diagonals would leave a 135-degree gap in the south, so
  **four** spots on the diagonals NE, NW, SW, SE at radius **1190**: (841, 841), (-841, 841), (-841, -841),
  (841, -841). Tower spots are no longer one per gate (`BuildState.spots`; sites = gates + spots; the schema's
  "one per gate" rule is gone).
- **Ranges** Frost and Lightning **1300**, Ballista **1450**: the four towers reach every point 250 outside the wall
  all round (`sim/build.test.ts` walks the circle a degree at a time); each covers its two neighbouring gates.
- Replaces the step 8 / 8b spots beside each gate and their ranges (850-1200).

## Crisis step 8b: gates 3x wider with a palisade; towers up to 5 upgrades (2026-12-04; Petr: "Udělej ty brány 3x širší", "Věže by měli mít až 5 vylepšení"; numbers Claude's [tune])
- **Gates 900 wide** (were 300): world 1's ring has 27 segments (arcs of about 9 degrees between the gates' ends at
  17.5 degrees off each axis).
- **The barricade is a palisade** across the whole gate: a capsule along the gate's chord (from wall end to wall end,
  centre the chord's middle, 1431 from the castle) of half-thickness **60** (`rules.walls.barricade.radius`, was a
  circle of 180). Enemies push against it, attack its nearest point, aggro within 300 of it; a hero repairs it within
  **120** of it anywhere along its length (`sim/walls.ts` `barricadeDistance`).
- **Tower spots** (681, 1048), (1048, -681), (-1048, -681): radius 1250, **33 degrees** off the gate's axis, 447 from
  the palisade's end (the two rings need 360). **Ranges** Frost and Lightning **1000**, Ballista **1200**: 250 beyond the
  gate's middle.
- **Upgrades are levels** (replaces "each option once, at most 2"): Z **Power** +**40 %** damage a level; X **Speed**
  +**30 %** shots a level (time between shots / (1 + 0.3 x level)); V **Special** a level: Frost **+1 projectile**,
  Lightning **+2 chain jumps**, Ballista **splash** 160 / 50 % at level 1, **+40 / +10 %** a further level. Any mix, up
  to **5** levels a tower in all; **250 / 350 / 500 / 700 / 950** gold; 5 s jobs as before. Autopilot: special,
  power, special, power, speed.

## Crisis step 8: tower spots apart from the gates, tower upgrades (2026-12-04; Petr: "Kruhy na stavění tower se nesmí spojovat s repair kruhem ... ověř, že range bude dostatečný, klidně ho zvyš. Můžeme věže vylepšovat? Nějak custom, třeba +1 projektil, chain útok, zvýšení dmg, plošný dmg ... za goldy?"; numbers Claude's [tune])
- Plan `docs/superpowers/plans/2026-12-04-crisis-step-8-tower-upgrades.md`.
- **Spots:** world 1 `towerSpots` (468, 1159), (1159, -468), (-1159, -468): radius 1250, **22 degrees** off each gate's
  axis, **579** from the barricade (its ring 300 + the spot's 180 = 480 must not touch). **Ranges:** Frost and
  Lightning **850** (were 700), Ballista **1050** (900): each reaches 250 beyond its gate. `sim/build.test.ts` checks
  both on every spot.
- **Upgrades:** at a built tower the tower keys buy one: **Z Power** damage x**1.6**; **X Speed** shots x**0.65** apart;
  **V Special**: Frost **+1 projectile** (the 2 nearest), Lightning **+3 chain jumps**, Ballista **splash** (**50 %** of
  the hit to every other enemy within **160** of its target, no armor). At most **2** a tower, each option once;
  **300** gold for the first, **450** for the second; a **5 s** job like building (the starter pays once, team speed,
  decay). No protocol change (the tower bits mean the option at a built tower). `rules.build.upgrades`.
- **Autopilot:** upgrades with gold for the upgrade and the next chest: special first, then power.

## Crisis step 7c: refugees, nest, thieves; no relax merchant (2026-12-04; Petr: "Obchodníka nedělej, pokračuj s vývojem dalších krizí"; numbers Claude's [tune])
- **No relax merchant** (Petr): the batch 4 plan's merchant in the director's relax is dropped.
- **Refugees** (backlog 14; pool from **300 s**): **5** villagers of **200** hp walk by themselves from **2600** on a
  gate's axis to the gate at **70**/s, safe within **200** of it; **2** packs of **3** heavies **400** farther out go
  for the nearest walking one (a hero pulls them as usual). When none walks: **40 gold** per saved one to every player;
  **3+** saved is done: an item and **workers**: repairs cost x**0.5** and take x**0.5** for the rest of the run.
- **Nest** (backlog 24; pool from **540 s**): a brood mother (the phase's elite, hp x**4**, stands still) at **2000**
  with **3** heavies hatches **3** of the phase's foot as hunters after **14 s**, each brood **1 s** sooner, down to
  **6 s**. No time limit; killed: **150 gold** and an item. It holds other crises back only its first **60 s**; never
  two nests at once.
- **Thieves** (backlog 18; pool from **360 s**): every player loses **25 %** of his gold (at most **250**); **4**
  carriers (the phase's foot, hp x**3**, walking x**0.35**, ignore heroes) run from **1700** outside a gate to
  **2900** and vanish there with their part. Each caught gives every player his part back x**1.2**; all caught: done
  (an item).
- **Autopilot:** sorties on the same terms as for the keeper (co-op the last player; solo nothing inside and at least
  half hp) to the ritualist, then the nearest thief, the pursuer nearest a walking refugee, the keeper, the mother.

## Crisis step 7b: the obelisk; saboteurs in co-op (2026-12-04; Petr: "Pokračuj"; numbers Claude's [tune])
- **Obelisk** (backlog 19, a chance, not a threat; in the director's pool from **360 s**, weight 1): three rune
  stones outside, one on each gate's axis at **1900**. A living hero within **120** of a stone fills it in **5 s**
  (more heroes do not speed it; the fill stays when he leaves); a lit stone calls **4** of the phase's heavies
  (hunters) beside it. All three within **75 s**: **100 gold** to every player, an item, and a **blessing** for
  **90 s**: the heroes' hits x**1.25**, damage to barricades x**0.5**. Not in time: the stones go dark, no penalty.
- **Autopilot:** walks to the nearest unlit stone on the sortie's terms (co-op the last player; solo nothing inside
  and at least half hp). Saboteurs in co-op: an even player takes the first group's gate, an odd one the second's
  (the other once his own is clear).

## Crisis step 7: more crises, the director picks them, the rest of the director (2026-12-04; Petr: "hlavně další eventy a dodělat directora"; numbers Claude's [tune])
- Plan `docs/superpowers/plans/2026-12-04-crisis-step-7-events-director.md`.
- **The director picks the crises** (replaces the step 5 schedule 300 / 440 / 640 s): with nothing warned or on the
  field, from **240 s** to **880 s** and at least **100 s** after the last start, a crisis comes in a peak or **200 s**
  after the last start (held at most 60 s by a relax or stress over 0.6, as in step 6). Kind by weight (all **1**)
  among those whose time came (caravan and ram 240 s, saboteurs 300 s, portal 420 s, ritual 480 s), never the same
  twice in a row; the first pick after **560 s** is the choice (ram + caravan, east / west), once a run. A late start
  (`?phase=`) counts from its start. `rules.crises.schedule` stays for tests and debug.
- **Saboteurs:** two groups of **3** of the phase's common foot at two different gates (spawn radius), hp and walking
  x**1.5**; they ignore heroes and go for their gate's barricade (the castle once it is broken); one that reaches it
  blows up: **40 %** of the barricade's max hp (or **300** to the castle) and is gone without a kill. All gone and none
  blew up: **120 gold** to every player and an item.
- **Portal:** a keeper (the phase's elite, hp x**5**, stands still) at **2000** on a gate's axis with **3** heavies;
  every **12 s** a pack of **3 + the packs before** of the phase's common foot. Keeper killed: **200 gold** and an item;
  not killed in **120 s**: the portal closes, no reward.
- **Ritual:** a ritualist (the phase's elite, hp x**4**, stands still) at **1900** with **4** heavies for **45 s**.
  Killed in time: **150 gold** and an item; else it leaves and **10** risen (the phase's common foot) rise inside the
  wall, **600** from the castle (8 directions, 120 farther per ring).
- **Elite affixes:** an elite spawned in a peak with dominance over **0.8** (always on Insane and Hell) gets one:
  swift (walking x**1.35**), armored (damage taken x**0.6**), vampiric (heals **50 %** of its damage to a hero),
  explosive (at death a danger circle of **180** lands after **1.2 s** for **3x** its attack damage, through armor).
- **Boss modifiers:** when the team's gear score (worn share x permanent level / 5, averaged over the players; read at
  the first step) is over **0.6** (always on Hell), every boss gets one: enraged (damage x**1.2**, walking x**1.15**),
  shielded (a shield of **15 %** of its hp taken first, regrown **20 s** after it broke), summoner (**4** of the
  phase's foot beside it every **15 s**).
- **Pincer:** with **2+** players a peak's packs come from two opposite sides (one pack is split in two halves).
- **Difficulty:** Insane and Hell peaks last x**1.25**; Insane and Hell affixes always; Hell boss modifiers always.
- **Autopilot:** a saboteur within 900 of its gate is a target like the ram; it goes out to a keeper or a ritualist
  (co-op: the last player; solo: nothing inside and at least **50 %** hp).
- **Not built:** the relax merchant (needs a shop screen; its own plan if Petr wants it).

## Crisis step 6: the intensity director, core (2026-12-04; batch 4 plan stage 6; Petr: "Pokračuj s vývojem")
- Plan `docs/superpowers/plans/2026-12-04-crisis-step-6-director.md`; `rules.director`, `sim/director.ts`. Once a
  second: **stress** = max(1 - the lowest living hero's hp share, (1 - castle share) x 1.5, alive / maxAlive, enemies
  inside / **50**) + 0.2 for 3 s after a hero falls, smoothed x 0.2; **dominance** = kills / spawns of the last 20 s
  x (1 - stress).
- **Build -> peak** after 15 s of dominance over 0.7, or 120 s after the last peak; a peak lasts 20-35 s, then a
  **relax** of 15-25 s; a relax at once when stress passes 0.75. Not in the Lab; the finale stays in build.
- **Peak:** packs x **1.3**, each pack but the first one more elite with **15 %**. **Relax:** pack interval x **1.8**,
  a due rush waits. A crisis is warned only out of a relax and with stress up to **0.6**, waiting at most **60 s**
  (insideFull 50 and the 60 s are Claude's [tune]; the rest from the batch 4 plan).
- Not yet: elite affixes, boss modifiers, combined co-op attacks, the relax merchant, difficulty rules of the director.

## Chests: only rings, trinkets and the neck; no spell chests (2026-12-04; Petr: "Spelly z truhel nebudeme dělat, ale omezíme truhly na získávání a vylepšování pouze rings, trinkets, neck")
- Replaces the spec's spell chests (step 5b is dropped). A chest still costs gold and offers `slotsPerOffer` (3) cards
  by the old rules (rarity, New / Choice / Level, named or rolled), but only for the slots of `rules.chests.slotTypes`:
  **neck, ring, trinket** (5 slots: neck, ring1, ring2, trinket1, trinket2). The other 11 slots get items only from
  bosses, crises, a won run and the permanent loadout.

## Crisis step 5: crises, rewards and pings (2026-12-04; spec "Krize", "Truhly a itemy"; Petr: "pokračuj krizemi"; numbers Claude's [tune])
- **Schedule (`rules.crises`, world 1 only, not in the Lab):** caravan at **300 s**, ram at **440 s**, the choice at
  **640 s**; each warned **15 s** ahead with its gate (news line, a pulsing ring at the gate). At most one ram and one
  caravan at a time.
- **Ram:** the phase faction's elite, hp **x6**, speed **x0.6**, with **4** heavies; it goes only for its gate's
  barricade (**1500** a hit every **2.5 s**; a full gate breaks in about 33 s), then the castle; it ignores heroes.
  Killed: **150 gold** to every player and an item.
- **Caravan:** a cart of **4000 hp** at **2600** from the castle on its gate's axis; it rolls to the gate at **40**/s
  only while a living hero is within **300**; within **250** of the gate it is saved: **300 gold** to every player and
  an item. Raiders: **2** packs of **5** heavies, 20 s apart, 25 degrees to either side; a hero within the sieger aggro
  range pulls them. Lost at 0 hp or after **120 s**; its raiders then become common siegers.
- **Choice:** the ram and the caravan at the same tick, at the east and west gates (drawn which is which).
- **Items:** one per completed crisis (the n-th like the n-th boss's drop: its table and power, its own rng) and one
  per won run (like the last boss); kept at once like a boss drop.
- **Pings:** Danger, Defend, Assist, On my way, Retreat, Repair: hold **G** and press **1-6** (G alone: Danger), at
  the mouse; every window shows a coloured marker for 4 s and a news line "Player n: ...". Net protocol **10**.
- **Autopilot:** goes for a ram within 900 of its gate; escorts a caravan above 30 % hp while nothing is inside and
  its hero has 40 % hp; in a choice the first player keeps the ram, the others take the caravan.

## A big castle ring in place of the old wall (2026-12-04; Petr: "hradby udělej šiřší, nahraď ty původní...až tolik chceme mít uvnitř místa, celé by to mělo být spíše o tom, že uvnitř hradu se chceme pohybovat a ven chodit pro ty eventy pouze. Ty nahoře jsem myslel, že předěláme jako na ty hradby")
- The castle's ring wall becomes much wider and **replaces the old wall** of world 1 (the straight wall at y = 1500
  with its two gates and slanted ends): one ring, no second wall. The heroes live and fight inside it; they go out
  only for events (crises, step 5).
- The radius is Claude's to propose (about **1500**, the old wall's line; the spawn ring stays 2200-2600); gates N / E
  / W with their barricades and tower spots move with it; paths, `clear.castle`, the inside radius and the autopilot's
  `DEFEND_RANGE` follow. Built as task 0 of crisis step 5, numbers in its plan.
- **Built (task 0):** radius **1500**, thickness 90, gates 300 wide at (0, 1500), (1500, 0), (-1500, 0), 33 segments
  of about 10 degrees; tower spots (220, 1350), (1350, -220), (-1350, -220); the north path runs (0, 200) -> (0, 1800)
  and forks to (-1100, 2800) and (1100, 2800); `clear.castle` 1500 (no islands inside); autopilot `DEFEND_RANGE`
  1800, `DEFEND_RADIUS` 1900.
- **Tower reach (Petr 2026-12-04: "towers sice postavíme ale na nic neútočí"):** the towers did shoot, but from beside
  the gate a range of 450 barely reached the enemies at the barricade and the shot, a thin flash at chest height, hid
  behind the wall. Ranges now Frost and Lightning **700**, Ballista **900** [tune]; the shot is drawn from the tower's
  top, wider and for 0.3 s, with a burst at the target; a built tower shows a faint ring at its range.
- **Tower look (Petr 2026-12-04: "sehnat nějaké vizualy věžek ... vyšší než hradba, ale zároveň nepřekáželo ve
  výhledu"):** the kit's towers from the pinned CC0 KayKit Medieval Hexagon pack: Frost `tower` (tower A) with an
  ice crystal on top, Lightning `tower-b` (tower B) with a glowing orb, Ballista `tower-catapult`; 300 units high
  (the wall 120, gate posts 175); a tower fades to 30 % while the local hero is within 420 of it.

## Crisis step 4: building at the gates, repairs and towers (2026-12-04; spec "Barikády a věže"; Petr: "Pokračuj krokem 4, stavění a věže"; the numbers are Claude's [tune])
- **Sites (sim/build.ts, `rules.build`):** per gate its barricade and one tower spot inside the wall beside it
  (`map.castleWall.towerSpots`, world 1: (220, 520), (520, -220), (-520, -220)). A hero is at a site within the site's
  radius + **120** (barricade 180, spot 60).
- **Inputs:** `InputAction.Repair` (32, key **E**) and a tower kind in bits 64-128 (keys **Z** Frost, **X** Lightning,
  **V** Ballista). Net protocol **9** (actions 0-255).
- **Paying:** the starter pays the whole price at once from his own gold; one job per site, so a second press (or a
  second player in the same step, taken in player order) never pays again. No refund, no selling.
- **Progress:** only while a living hero stands at the site (a fallen one does not count), team speed **1 / 1.6 / 2 /
  2.3**; with nobody there it stops, after **10 s** it decays **5 %** of the job a second down to 0, and the job stays
  paid (whoever comes back resumes it).
- **Repair:** a barricade missing at least **10 %** of its hp; price ceil(**250** x missing share), time max(1, **4 s** x
  missing share); done = full hp (a broken one stays open until then).
- **Towers** (one per spot, its kind for the run; cannot be hurt yet): Frost **400** g / 6 s: every 1 s the nearest
  enemy within 450, 30 damage and a 40 % slow for 2 s within 160 of it. Lightning **500** g / 6 s: every 1.2 s the
  nearest within 450 for 60, then 3 jumps within 220, x0.8 each. Ballista **500** g / 7 s: every 2 s the enemy with
  the most hp within 600 for 350, no armor. Frost and Lightning are reduced by armor. Damage x (1 + 0.035 x (hero
  level - 1)), the scale of a new enemy's hp. Source 2 (no knockback, no lifesteal), on nobody's damage meter.
- **Autopilot:** helps a running job first, else repairs a barricade below 50 % it can pay, else builds a free spot's
  tower it can pay (N Lightning, E Frost, W Ballista); chests come after.
- **Pings** (roadmap row 4 "Building and pings") moved to step 5: they point at crises, which come there.

## Crisis step 3: the castle's ring wall and its barricades (2026-12-04; spec "Hrad a hradby", "Nepřátelé"; Petr: "Ta prohra při 50 - to nedělej zatím, nech tam hrad s 10 000 hp"; the numbers are Claude's)
- **Castle:** keeps its hp, 58 000 -> **10 000** (Petr), regen 1 %/min, co-op +25 % per extra player as before. The
  run is lost when it falls, as before. The spec's loss at 50 inside, its 5 s countdown and the warnings at 25/40
  wait for Petr's word; the castle's item effects (castle_ward, gold_heals_castle, shield) stay on the castle.
- **Ring wall (world 1, `map.castleWall` in design/worlds.yaml):** radius 700 (axis), thickness 90, 21 segments
  (arcs of 13-14°), gates N (0, 700), E (700, 0), W (-700, 0), each **300** wide (so the 100-unit flow grid keeps a
  free cell in the gap). The old wall at y = 1500 stays. Paths lead to the three gates (the south path is gone).
  Islands keep 1000 from the castle (`clear.castle`).
- **Barricades (`rules.walls.barricade`, sim/walls.ts):** a circle of radius 180 in each gate, hp **20 000** each
  (6 000 broke in about a minute), x (1 + `coop.perPlayer.barricadeHp` 0.25 x extra players), regen 1 %/min while
  it stands, no damage while a shield runs. A broken one stays open (repair is step 4). Heroes walk through
  barricades; enemies never pass a standing one (a charge or a leap neither).
- **Enemies:** `enemies.heroDefendRange` is gone (a hero near the castle no longer draws every enemy). Outside, an
  enemy whose target is inside the wall (the castle, or its hero standing inside) attacks the live barricade nearest
  to it within **300** of its edge (`aggroRange`), melee and ranged alike. Inside, an enemy goes for its hero only
  when he stands inside too, else for the castle. Hunters (`hunterShare`) and aggro stay as before.
- **Inside count:** enemies whose centre is within 700 - 45 of the castle, common 1, faction elite 3, boss 10;
  shown in the HUD ("Inside the walls: N", amber from 25, red from 40) with the gates' hp; no rule reads it yet.
- **Autopilot:** a bot-only defence circle `DEFEND_RANGE` 1000 replaces heroDefendRange; the threat score is the
  distance to the castle + 0.5 x the distance to the hero (no running between two gates); an enemy beyond the wall
  is not "near" (no kiting from it).
- **Worlds 2-5:** closed in the world screen while they have no ring wall ("Closed while its castle walls are
  built."); saved progress stays; `?world=2` with debug still starts them (no barricades there).
- Net protocol 8.

## Crisis step 2 reduced; walls, building, towers, crises and the director next (Petr, 2026-12-04)

- Petr: "Hrdiny zatím moc nepředělávej, jen jim vybalancuj spelly s attackem tak jako máme u ostatních hrdinů. Pojďme
  pracovat na dalších věcech, které potřebujeme pro to abychom zjistili, jestli hra bude po celou dobu zábavná, takže
  crisis events - nejlépe všechny, directora eventů a dále." and "Dále taky ty barikády okolo hradu, jejich stavění a
  věže".
- So step 2 is only Task A plus a meter balance of the four pilot heroes (spells against the attack, the band of the
  other heroes); the core mechanics and builds (plan sections 1, 3, 4) are postponed, not dropped.
- Next: roadmap steps 3 (walls, three gates, barricades, 50 inside), 4 (building, tower spots, repairs), 5 (crises:
  all of them, from the ideas backlog too) and the event director (batch 4 stage 6, roadmap step 7), each its own plan.

## Crisis step 2: the four pilot heroes by the damage meter (2026-12-04; Petr: "jen jim vybalancuj spelly s attackem"; the numbers are Claude's)

- Measured with `--gear mid` (20 seeds, world 1 normal): with no gear the autopilot falls at minutes 2-4 since the
  crisis pace, before the ultimate, so its meter says little. Band of the other heroes there: top spell 20-35 %,
  ultimate 10-20 %, attack 3-16 % (Sparkshot, Deadeye, Razorwind ride on the attack).
- Frostweaver (4 wins; Ice Fall 17 %, Frost Slice 14 %, Frost Slap 9 %, attack 7 %) and Arcfang (5 wins; Storm Canopy
  27 %, Forking Arc 24 %, attack 16 %; Storm Giant is a form) are in the band: unchanged.
- Stonehorn: Groundbreaker `power` 3 -> 4.5, Seismic Echo 2 -> 3. Wins 5 -> 2 (one 20-seed run swings by 4);
  Rock Rupture 36 -> 38 %, Groundbreaker 11 -> 13 %, Seismic Echo 5 -> 7 %, attack 12 -> 13 %.
- Gravecaller: Soul Bolt 2 -> 4, Skull Ring 1 -> 1.5, Bone Stampede 2 -> 3. Wins 5 -> 8; Grave Grasp 33 -> 32 %, Bone
  Stampede 10 -> 14 %, Soul Bolt 4 -> 7 %, Skull Ring 5 -> 6 %, attack 4 %.
- Seen on the way, not changed: with `--gear mid` Serpent Shaman and Mistwarden (Wisp Ward = Serpent Totem since Task A)
  win 20 of 20, Deadeye 15, Mirrorblade 13; with no gear most heroes win 0-2 since the pace. A balance pass of all
  heroes waits for Petr's playtest of the pace.
- Determinism digest `2b51f2b4` -> `dbaf1713`.

## Crisis step 2, Task A: quick fixes (2026-12-04; batch 4 stage 1, approved by Petr 2026-11-30, the numbers are Claude's)

- **Wisp Ward = Serpent Totem:** every row (cooldown, count, duration 7.5 s, bite, reach, interval, cap) is Serpent
  Totem's; `power: 0.333` x Mistwarden's 1.2 = 0.4, the shaman's power, so a wisp bites like a totem. Autopilot
  Mistwarden, no gear, 20 seeds: 0 -> 2 wins, the wisps' share 16 % -> 33 %.
- **Summon target priority:** `priorityEnemy` (`sim/abilities/targeting.ts`) on `Run.targetPriority` per enemy type:
  boss 3 > ranged (behavior `skirmish` or `caster`) 2 > faction elite 1 > other 0, then the nearest. Wards shoot it
  within their reach; copies and pets run at it (within 650 of the hero) and strike it once in reach, else the
  nearest enemy in reach.
- **Shuriken Lane replaces Mirror Dance** (Mirrorblade slot 2; own design, no map source): a `line` with
  `blades: 3` and `spreadSin: 0.2079` (12 degrees; sim/ has no trigonometry, half a spread comes from the half-angle
  formulas). Each blade pierces and hits an enemy once (one bit per blade in `slot.hit`), so near the hero an enemy is
  hit two or three times. Game rows: damage 61-300 (Cleaver Toss's design rows), length 1200, width 120, wave 1600,
  cooldown 5.94. One cooldown and one `startCast`; one Cast event per blade (the look draws three lanes).
  Mirrorblade power 0.8 -> 0.6: no gear 1 -> 2 wins (0.8 gave 4), `--gear mid` 6 -> 13; Shuriken Lane carries
  17-21 % of his damage (the plan aimed at 25-40 %; a stronger lane made him win more, so the lower power wins).
- **Stonehorn cleaves:** `attack.splash { radius: 225, share: 0.4 }`. No gear 0 -> 0 wins, `--gear mid` 4 -> 5, his
  attack's share 4 % -> 12-18 %; power stays 0.38 (the plan's "about 2 of 20" was the old baseline; it did not rise).
- Determinism digest `f7650ec7` -> `2b51f2b4` (four steps, one per fix).

## Session start and handoff through docs/NEXT.md (2026-12-04; Petr: "AI nemusí znát 100 000 tokenů starých diskuzí. Potřebuje znát aktuální stav projektu a případně si dohledat konkrétní mechaniku")

- A new session reads `docs/NEXT.md` (at most about 60 lines: current step, branch, PR, what waits on Petr, next
  actions, the few files to read) and only the files it names; STATUS, DECISIONS and ARCHITECTURE are searched.
- `AGENTS.md` keeps the rules only (about 6 kB); command flags, URL parameters, `window.__game` and the asset pipeline
  moved word for word to `docs/TOOLS.md`.
- Skill `project-update` (`/project-update`) ends a block of work: decisions into DECISIONS, outcome into STATUS,
  checks the names it writes against the code, rewrites `docs/NEXT.md`. A handoff prompt is "read docs/NEXT.md".

## Crisis Lab (2026-12-03, crisis rebuild step 1; spec section Lab, the details are Claude's)

- `measureLab` (`sim/lab/measure.ts`) drives normal runs with `RunOptions.lab`: no packs, bosses, faction changes,
  orbs, pickups (so the hero keeps his level and is not healed by hearts), hazards, chests or card offers, no islands;
  every enemy goes for a hero. The hero stands at (0, -1800) of world 1 (south of the castle, clear of the wall) with
  no input; the enemies stand in a square grid 100 apart, its centre 300 north of him.
- Three runs: DPS over 30 s (enemy hp 1e9, damage 0, the hero healed every step), kill times up to 60 s (real hp at
  the phase's time scale and the hero's level, damage 0), hero death up to 60 s (hp 1e9, real damage). A time not
  reached is `null`, shown "> 60 s". Casts = the steps in which a slot's cooldown rose; hits per cast = hits / casts, so a ticking area or a
  wave that hits the same enemy again counts each tick (the column says so), not distinct enemies.
  Enemy DPS = the hero's net hp lost per step / time.
- The setup's spells: the hero's own three and ultimate exactly as listed (missing = level 0), shared spells and
  passives into their free slots. Count clamps to 1-100, level to 1-70, phase to the run's phases. Seed 1.
- The screen's trial factors (0.1-10) change a copy of the data: spell damage rows, spell cooldowns, the heroes' hp and
  hp per Str, enemy hp, enemy attack / slam / strike damage. The Lab uses this window's data, so a debug `?pace=`
  shows in its numbers too. New texts are English only (no `messages-cs.ts` rows: the English shows).

## Crisis pace (2026-12-03, crisis rebuild step 1; Petr: "o 25 %": move x0.75, spell cooldowns x1.25, enemy attack pauses x1.25)

- `rules.pace: { move: 0.75, spellCooldown: 1.25, enemyAttack: 1.25 }`. `data/pace.ts` `applyPace` applies it when the
  game loads its data (`client/game/data.ts`, `sim/testing/game-data.ts`, `e2e/determinism.spec.ts`) and drops it, so
  a second call changes nothing; `data:build` and the generated rows keep the unpaced numbers. No rounding.
- move: hero, enemy and pet (`params.moveSpeed` of a summon) walking speed; images walk with the hero's speed.
  spellCooldown: every `abilities[].cooldown` row. enemyAttack: `attack.cooldown`, `heal.cooldown`,
  `charge.cooldownSeconds`, both ends of `slam.cooldownSeconds`, `strike`, `raise`, `bloodlust` and
  `rules.bossSpells.everySeconds`. Unchanged: hero base attack, dash, blink, every warning circle and windup, the boss
  spells' first delay, pack timing and size (enemy count), the run length (final boss at 16:40).
- `?debug=1&pace=0.85|0.75|0.65` (`paceOf`: move x f, both cooldowns x 2 - f) for solo runs; co-op always plays at
  `rules.pace`, so two windows cannot differ. `PROTOCOL_VERSION` 7: old and new clients do not join.
- Digest `0289a3b0` -> `f7650ec7`. Eight unit tests pinned enemy cooldowns in ticks (slam, strike, roots, raise,
  bloodlust); they now read them x1.25, and the slam-scale test allows a tick of rounding.
- Autopilot, `npm run sim:run -- --hero all --seeds 1-20` (24 heroes x 20 seeds, world 1 normal, no gear), before
  (`f48f15c`) -> after: won 3 -> 0 of 480; losses hero 453 -> 464, castle 24 -> 16; median loss 2:08 -> 2:07; average
  level 13.3 -> 11.7; kills 1324 -> 951. Losses by phase (50 s each), before: 1: 92, 2: 39, 3: 180, 4: 67, 5: 37,
  6: 32, 7: 8, 8-17: 20, finale 5; after: 1: 83, 2: 66, 3: 175, 4: 88, 5: 21, 6: 28, 7: 5, 8-16: 13, finale 1.
  The bot dies about as early (it does not dodge); fewer kills and levels come from the slower hero and cooldowns.
  Enemy count is not retuned here (spec: after Petr's first playtest).

## Co-op 25 % easier, enemy level scaling 3.5 % (2026-11-30; Petr: "snížení obtížnosti v multiplayeru o 25%, ale navýšení scalingu enemy z 2% na 3,5%")

- `rules.coop.perPlayer`: the steps that make co-op harder x 0.75: hp 0.5 -> 0.375, damage 0.22 -> 0.165, pack size
  0.3 -> 0.225, elite hp 0.25 -> 0.1875. Castle hp (0.25) and chests (1) help the group and stay. A smaller pack-size
  step also raises a kill's XP in co-op (x 1 / (1 + packSize x (n - 1))). Two players: enemy hp x1.375 (was x1.5).
- `rules.enemies.levelScaling` hp and damage 0.02 -> 0.035 a hero level (solo and co-op): at level 30 enemies have
  x2.05 hp and damage (was x1.6), at level 60 x3.1 (was x2.2).
- Pushed to `main` at Petr's word, without an autopilot balance pass; digest -> `0289a3b0`. Generated json edited by
  the data-build rule (plain values): rerun `data:build` locally to confirm. The matrix loot case now opens 5 chests
  (was 6+: the bot reaches fewer under the harder enemies); its check is "at least 5", the T3 rows still checked.

## Co-op join: STUN / TURN servers and a time limit (2026-11-30; Petr: "pořád se čeká joining the room")

- A guest waited for the WebRTC data channel with no time limit, so a link that never opened (strict NAT, a TURN
  relay down) left the lobby at "Joining room" for ever. `joinRoom` (client/net/peer-link.ts) now gives up after
  `JOIN_TIMEOUT_MS` (20 s), and at once when the ICE state turns `failed` or the connection reports an error, with a
  line that says what to try (another network, a new room); a signalling server that never answers says so.
- Both host and guest use `ICE_SERVERS`: STUN of Google and Cloudflare, PeerJS's own TURN, and the Open Relay TURN
  (public test credentials, not a secret). Checked with a local PeerServer (`?signal=127.0.0.1:9000`, two pages):
  the guest joins and both rosters show both heroes; an unknown code ends with "No room with this code".
- The PeerJS cloud cannot be reached from the cloud container, so the real cause on Petr's network was not seen.
- Petr's work network still failed with the new message while his phone joined: a company firewall that lets only
  HTTPS-like traffic out. Added `turns:openrelay.metered.ca:443?transport=tcp` (TURN over TLS on 443). If that still
  fails, the fix is a TURN account of our own (e.g. Metered or Cloudflare) that Petr decides on.

## The final boss: hp -25 % (2026-11-29; Petr: "snížit hp last bossovi v mapách o 25%, fightil jsem to 6 minut, target je tak 2-3min")

- Dread Regent (the final boss of every world; its name and look per world come from `design/worlds.yaml`) hp
  multiplier 400 -> 300: 770700 -> 578025 hp (map 1835 x 300 x `enemies.hp` 0.35, then `bossHp` x3).
- A 6-minute fight at -25 % hp is about 4.5 minutes by damage alone; the 2-3 minute target may need about -50 % (Petr
  decides after he plays it).

## The first eight heroes by the damage meter (2026-11-29; Petr: "zkontrolovat aoe damage prvních 8 hrdinů, jestli mají balance attacku a spellů podobně nastavený jako ostatní hrdinové tvoření později"; the numbers are Claude's)

- **Finding** (`sim:run --seeds 1-20`, no gear, world 1 normal, all 24 heroes): one cast of the strongest spell at
  phase 5 is in the same band for the first eight (98-335 damage) as for the later sixteen (25-460): their AoE is not
  stronger. What differs is the spread: the later heroes were tuned by the meter (top spell 20-35 %, ultimate 15-30 %),
  the first eight never were: Grave Grasp 59 %, Falling Stars 63 % (ultimate 7 %), Soul Burst 49 %, Forked Bolt 48 %,
  Crushing Wave 42 % (ultimate 5 %), Groundbreaker 5 %, Beam Swarm 3 %.
- **New field** `power` on an ability (design/abilities.yaml, copied as it is into data/generated): a multiplier on its
  damage and heals on top of the hero's spell power (sim/abilities/slot-power.ts). It is exact without the map export,
  where a map row (`DataA`) cannot be rescaled in a cloud session.
- **Kept multipliers:** Grave Grasp 0.6, Soul Bolt 2, Bone Stampede 2; Forked Bolt 0.75; Mist Surge 2.5, Wailing Wave
  2.5; Beam Swarm 3; Crushing Wave 0.6, Riptide 3, Drowned Lake 3; Groundbreaker 3, Seismic Echo 2; Rot Field 2.
  Soul Burst 0.55 and Falling Stars 0.5 were tried and dropped: an area spell overkills the crowd, so its share hardly
  moved (49 -> 48 %, 63 -> 58 %) while the hero only got weaker; Falling Stars stays the heart of Nightglaive's kit,
  as the attack is Sparkshot's and Deadeye's.
- **Hero power:** Gravecaller 0.26 -> 0.3, Nightglaive 0.48 -> 0.55, Mistwarden 1 -> 1.2.
- **After** (wins of 20; meter): Stonehorn 2 (Rock Rupture 39 %, Groundbreaker 9 %), Gravecaller 0 (Grave Grasp 54 %,
  Skull Ring 15 %, Bone Stampede 9 %), Serpent Shaman 3 (was 5; Forked Bolt 44 %, Serpent Totem 36 %), Sparkshot 1
  (was 0), Redcleaver 1 (Rot Field 15 %), Tidecaller 2 (was 1; Crushing Wave 28 %), Mistwarden 0, Nightglaive 0.
- **Measured as Petr plays** (Harder enemies: the player is about 25 % stronger than the autopilot): every hero's
  `power` x1.25, the same 20 seeds. Wins of 20, autopilot -> x1.25: in the band 1-4: Arcfang 1, Ashsinger 1, Dawnhammer 2,
  Deadeye 2, Emberclaw 2, Frostweaver 1, Lightbinder 4, Mirrorblade 3, Nightglaive 1, Skyweaver 2, Stonehorn 2,
  Thunderhoof 1, Tidecaller 2; above it: Serpent Shaman 12, Stormseer 8, Sparkshot 5; at 0: Galestrider, Gravecaller,
  Ironroar, Mistwarden, Razorwind, Redcleaver, Rimebreaker, Stonebeard (most fall at minutes 2-4). Not tuned here:
  x1.25 on damage is only a stand-in for a player who dodges; one 20-seed run swings by 4-8 wins.
- **The eight lifted** (Petr, 2026-11-29: "Má těchto 8 bounce nebo splash attack? ... pokud nemají doplň a změř, pokud
  mají, zvyš jim trochu sílu, aby byli alespoň 1-4 / 20"): Mistwarden, Razorwind and Rimebreaker had neither, now
  splash: Mistwarden 150 / 50 % (Lightbinder's), Razorwind and Rimebreaker 225 / 40 % (the melee cleave); their power
  stays. The five with a bounce or a splash got power: Gravecaller 0.3 -> 0.36, Redcleaver 0.38 -> 0.46, Ironroar
  0.15 -> 0.18, Galestrider 0.22 -> 0.26 (x1.2), Stonebeard 0.3 -> 0.51 (x1.7; x1.2 and x1.4 won 0). Wins of 20 at
  x1.25: Mistwarden 1, Razorwind 4, Rimebreaker 2, Gravecaller 2, Redcleaver 2, Ironroar 1, Galestrider 2, Stonebeard 3.
  Serpent Shaman (12), Stormseer (8) and Sparkshot (5) above the band are not trimmed (Petr asked for the floor).
  Still without a bounce or a splash: Stonehorn, Serpent Shaman, Dawnhammer, Deadeye, Stormseer (all at 1 or more).
  Digest -> `e4952910`.
- **Steel Cyclone** (Mirrorblade's ultimate, radius 50, bursts of 300) now starts when an enemy is within its bursts'
  reach: with the copies running at the crowd no enemy touched the hero any more and it never cast. Every other
  ticking area has a radius above its burst radius and is unchanged.
- Digest `314a00ef` -> `65c96ee2` (with the stun immunity and the pets).

## Bosses: stun immunity, summons that walk, co-op course on the end screen (2026-11-29; Petr: "když moc často útočíme na bosse, jakoby freeznou a nic nedělají"; "když mají někteří hrdinové summon, tak aby chodil s hrdinou, případně běhal a útočil na enemy. Kromě ward"; "při again obrazovce šlo vybrat co dál chceme hrát na jakou obtížnost"; the numbers and looks are Claude's)

- **The freeze was a chain of stuns.** Every stun cancels a boss's slam and charge and skips its spells; with stun
  heroes the autopilot kept the first boss stunned 33-37 % of the time (Stonehorn, Thunderhoof, Ironroar), a group
  far more. Now a stun that lands on a boss makes it ignore new stuns until `rules.enemies.bossStunImmuneSeconds`
  (**3 s**) after that stun ends (`EnemyStore.stunImmuneTicks`, sim/combat.ts `stunEnemy`); `bossStunScale` 0.25 stays.
  Stunned share after: 6-15 %. Common enemies and elites are unchanged.
- **Pets:** a ward summon with `moveSpeed` (only Spirit Pack, 480) is a pet (`AllyKind.Pet`): it comes out beside the
  hero (`PET_OFFSETS`), runs at the enemy nearest the hero within `SUMMON_CHASE_RANGE` (650) and bites within
  `PET_BITE_REACH` (40) past the edges, every `attackInterval`, for `damage` x spell power; with nobody near, or
  farther than `PET_LEASH` (900) from the hero, it comes back to its place. Pets pass through walls like the copies.
- **Copies** (Shadow Sisters, Doubles, Twin Shades, Mirror Dance) run at the enemy nearest the hero within 650 until
  it is in their attack reach, else they keep the formation: a melee hero's copies hit something now.
- **Wards stay where they are raised** (Serpent Totem, Sentry Ward, Wisp Ward).
- **Looks** (`client/render/summon-looks.ts`, our own low-poly shapes): Serpent Totem the teal totem, Sentry Ward a
  post with a glowing blue eye, Wisp Ward a floating lilac light over a crystal, Spirit Pack translucent blue wolves
  that bob as they run; a ring in the owner's colour under every ward and pet, and a copy takes its owner's colour
  (co-op: whose summon it is). Pets draw no bolt when they bite.
- **Co-op end screen:** the host gets `#end-course` ("Choose world and difficulty"): it opens the world choice, and
  its Start starts the group's next run on that course over the same links (`CoopSetup.restart(world, difficulty)`);
  Back returns to the end screen. `#again` still replays the same course.
- Balance (Spirit Pack): Stormseer 2 -> 3 wins of 20 with no gear, Spirit Pack's meter share 12 -> 7 %; Mirrorblade's
  copies 12 + 6 -> 18 + 18 %.

## Boss spells hit for about 30 % of the hero's hp (2026-11-29; Petr: "zvednout dmg spellu bossů na 2x? Člověka co hraje skoro netrefí nikdy a když už trefí mělo by to bolet, třeba u 30% hp", then the ~30 % option)

- `rules.bossSpells.damageShare` 0.4 -> **1.5** (x3.75; x2 would have made 12-18 %). One landing circle of rain, line or
  nova took a median 6-9 % of the hero's max hp, now 22 % (first boss) to 33 % (autopilot, `--gear mid`, 6 heroes x 3
  seeds, `damageShare` x slam x damage scale x armor x threat over max hp).
- Balance check (autopilot, `--gear mid`, seeds 1-10, all heroes): wins 117 -> 108 of 240; the autopilot steps in
  circles more than a player. Lower: Frostweaver 9 -> 5, Skyweaver 10 -> 7, Mistwarden 2 -> 0. The others kept their
  wins; "hero below 50 %" rose for the casters (Stormseer 0 -> 7 of 10, Ashsinger 3 -> 10, Tidecaller 1 -> 6) and
  more losses came by the hero's death than by the castle (Mistwarden 1 -> 6, Ashsinger 0 -> 4).
- Digest `21f8ed2c` -> `314a00ef`.

## Shared spells scale with a common power (2026-11-29; Petr: "serpent ward dává mnohem vyšší dmg než serpent totem", then yes to 0.4)

- A spell bites `value x spellPower`; `spellPower` held the hero's `power` (0.15 ... 1.25, the balance factor of the
  hero's whole kit), so a shared spell with Serpent Totem's exact row (Sentry Ward) bit 4.7x harder for Deadeye than
  the totem of Serpent Shaman (power 0.24). Now a shared spell (slots 4-5) scales with `rules.hero.sharedSpellPower`
  **0.4** in place of the hero's power; Int, gear and passives still count (`HeroStats.sharedSpellPower`,
  `slotSpellPower` in `sim/abilities/slot-power.ts`). The hero's own spells, the ultimate, item effects and the blink
  keep the hero's power. Plan `docs/superpowers/plans/2026-11-29-shared-spell-power.md`.
- Mistwarden has no `power` in `heroes.yaml` (1.0), so its shared spells lost the most.
- Balance check (autopilot, `--gear mid`, seeds 1-20; wins of 20 move by +-2 on noise alone): all 234 -> 232 of 480.
  Lower: Mistwarden 15 -> 7, Mirrorblade 10 -> 5, Gravecaller 11 -> 8, Galestrider 8 -> 5. Higher: Lightbinder
  5 -> 11, Frostweaver 12 -> 17, Stonebeard 3 -> 6. Unchanged (20 of 20): Serpent Shaman, Deadeye, Stormseer, Arcfang.
  The shared spells' share of the damage went up for low-power heroes (Emberclaw 10 -> 23 %, Ironroar 15 -> 32 %,
  Thunderhoof 16 -> 29 %) and down for high-power ones (Deadeye 22 -> 12 %, Mirrorblade 49 -> 37 %).
- Petr then: Serpent Shaman's `power` 0.24 -> **0.4**, so Serpent Totem bites as hard as Sentry Ward; Mistwarden's
  `power` written out as **1** (the default it had, 7 of 20 with `--gear mid`). Serpent Shaman: `--gear mid` 20 -> 20,
  `--gear none` 2 -> 15 of 20 (the batch 3 target was about 10 % with no gear).
- Petr then: Serpent Totem lives **7.5 s** (half of 15). Serpent Shaman, autopilot, seeds 1-20: `--gear none` 15 -> 5
  of 20, `--gear mid` 20 -> 20. At 3 s (Petr's lower bound) he lost all 20 with no gear before 0:51.
- Digest `cad1a23e` -> `20b6fc5f` (shared power) -> `62f271d3` (Serpent Shaman's power) -> `21f8ed2c` (totem 7.5 s).

## Item pictures: own colour, rarity on the frame, the slot always readable (2026-11-28; Petr: "only the frame by rarity, the rest of the icon specific to the item; waist must be a waist, boots boots, ring a ring; trinket anything, neck anything that hangs on something"; the picks and colours are Claude's)

- An item's picture is filled with the item's own colour (`client/ui/item-tints.ts`: by material, iron and plate
  steel-grey, leather brown, silk lilac, silver, gold, jade, moonstone, oak, sea, storm, night ...; a random item
  takes its base's), lit from the top left; the rarity is only the frame: the doll and collection slot border, and a
  new rarity frame around the picture on chest cards and in the compare. An item not owned yet in the collection
  stays a grey silhouette.
- Every picture shows its slot: 19 named items changed pictures that did not (a falling star, mountains, daggers,
  brass knuckles, a crystal eye, a raven ...) for a picture of that slot from game-icons.net (same pinned commit):
  cloak-of-falling-stars vampire-cape, banner-cloak-of-the-keep cape-armor, weavers-gloves winter-gloves,
  hood-of-the-night-watch warlock-hood, staff-of-the-low-tide winged-scepter, falcon-charm feather-necklace, jade-ring
  globe-ring, band-of-resolve skull-ring, moonlit-signet frozen-ring, ring-of-the-keen-eye big-diamond-ring,
  seal-of-the-archivist diamond-ring, starwoven-mantle shoulder-scales, raven-feather-spaulders shoulder-armor,
  girdle-of-the-mountain black-belt, belt-of-many-knives belt-armor, silver-bangle and siegebreaker-vambraces bracer,
  bindings-of-the-high-tide bracers, swiftstep-boots fur-boot. Items of one slot may share a picture; their colours
  tell them apart. Trinkets keep any picture.
## Harder enemies, shorter reach, weaker speed orb, boss spells (2026-11-28; Petr: "po 5 min, kdy už má člověk lvl 6 na spellech, je to dost snadné i bez itemů")

- **Enemies grow faster with the hero:** `rules.enemies.levelScaling` hp and damage 0.009 -> 0.02 a hero level (Petr:
  "stížit o 25 % (hp, damage)"; then "když posílí hráč, posílí i enemy"). Against before about +7 % at level 10
  (minute 2), +22 % at level 25 (minute 5, spells at level 6), +32 % at level 40. Tried first: a flat x1.25 from the
  start (the autopilot fell in phase 1: Petr says only the first two minutes were hard) and a ramp by time (Petr
  preferred growth with the hero).
- **The autopilot is not the player:** Petr plays about 25 % stronger than the autopilot, so autopilot wins may fall
  under the old target (about 10 % with no gear); balance is judged with that in mind.
- **Reach capped at 600** (Petr: "snížit attack range hrdinů a spellů na úroveň enemy ranged, cca 600"; ranged enemies
  reach 400-700, most 600): `design/scaling.yaml` `heroes.maxAttackRange` and `abilities.maxReach` cap every hero's
  base attack range and every ability's `range` (cast range, also summons and heals), applied last in
  `tools/data-build/scaling.ts`. The `length` of lines and cones stays: capped as well, the melee heroes lost their
  stun line (Stonehorn's Rock Rupture 1500 -> 600) and the autopilot fell in phase 1.
- **Speed orb +20 %:** `rules.sustain.boots.moveSpeed` 2 -> 1.2.
- **Boss spells** (Petr: "vymysli jim více spellů, kterým se musíme vyhýbat, třeba 3 spelly, každé 2 s";
  `rules.bossSpells`, `sim/boss-spells.ts`): every boss casts in turn, one every 2 s (the first 3 s after it comes),
  while a hero is within 1600: **Rain** 6 circles (radius 150) within 450 of the hero, 1.2 s warning; **Line** 7
  circles (radius 130, 200 apart) from the boss towards the hero, 1 s warning, each landing 0.1 s after the one
  before; **Nova** one circle (radius 280) where the hero stands, 1.1 s warning. A circle deals 0.4 x the boss's slam
  damage x its damage scale, through armor, at most once per cast and hero; it does not hit the castle. Orange circles
  (slams stay red); one warning and one landing sound per step. The autopilot leaves a circle like a slam. They come
  on top of the slam and the strike from afar.
- **Autopilot** (`sim:run --hero all --seeds 1-10`, no gear, world 1 normal), before -> after: wins 30 -> 8 of 240,
  average level 23.7 -> 16.3, losses at 0-2 min 31 -> 47, 2-4 min 33 -> 37, 4-6 min 1 -> 14. Per hero (wins of 10):
  ashsinger 2 -> 1, galestrider 3 -> 0, tidecaller 3 -> 0, rimebreaker, skyweaver, stormseer 2 -> 0, lightbinder and
  serpent-shaman 2 -> 2, dawnhammer, mirrorblade, razorwind 1 -> 1, the other 1 -> 0 or 0 -> 0. More early losses come
  mostly from the shorter reach (ranged heroes no longer clear from afar). To be judged by Petr's playtest.

## New heroes, batch 4 (2026-11-28; Petr: "pak pokračuj se zbylými hrdiny", the picks and numbers are Claude's)

- Batch 4 of `docs/superpowers/plans/2026-11-28-new-heroes.md` (section Batch 4): **Rimebreaker** (O00E, STR melee:
  Rime Wave, Frost Stomp, Glacial Cleave; ultimate Frost Colossus), **Arcfang** (O00Y, INT ranged, bouncing shots:
  Forking Arc, Storm Canopy, Jolt Strike; ultimate Storm Giant), **Emberclaw** (O00W, AGI ranged, bouncing shots: Lava
  Rush, Magma Breath, Molten Growth; ultimate Molten Shell), **Galestrider** (O00L, STR melee, cleave: Haymaker, Quake
  Steps, Tireless Stride; ultimate Twister Rampage). Names and texts are ours.
- **No new mechanics:** the two Avatars are `transform` with Titan Form's numbers; the shared map abilities (A01G,
  A069, A00Q, A00R, A0AD, A007) get ids of their own.
- **Map ultimates kept:** Magma's ultimate is the map's 2-level Fire Shield (A0AE, Permanent Immolation -> Molten
  Shell, a `ticking_area` around the hero 6 s every 6 s), not Grow Up as the plan's table had: Grow Up (A05Y, 5
  levels, Endurance + Agility on learning) is a spell, a permanent aura of move and attack speed (the Agility and the
  growth are left out). Walker's Tornado (A092 Stampede) is a `ticking_area` at the crowd (bursts for 10 s), not a
  `line`; Lightning Rain (A067 -> A068 Monsoon) a `ticking_area` around the hero like Squall, not a `nova`.
- **Left out of the scripts:** Ice Stomp's ice wall (Confine), Fire Slice's dash and fires, Knock Out's stun,
  knock-back and splash, Foot Clap's walking through units, Breath of Fire's burn.
- **Attacks:** Rimebreaker has no A1C0 in the map (his cleave is the spell Glacial Cleave, as Razorwind's), two blows
  at x0.5; Galestrider cleaves (A1C0), two blows at x0.4; Arcfang bounces at x0.4, Emberclaw at x0.6.
- **Digest** `7b1568d5` -> `114a42ed`: the 32 older cases are identical, four `h-<id>` cases added.
- **Balance** (`sim:run --seeds 1-20 --gear none`, world 1 normal; meter first, then power):

  | hero | power | wins | ultimate | spells | attack |
  |---|---|---|---|---|---|
  | Rimebreaker | **0.39** | 4 (0.45: 11, 0.35: 2) | Frost Colossus (in the attack) | Rime Wave 22 %, Frost Stomp 17 % | 26 % (with Glacial Cleave) |
  | Arcfang | **0.25** | 4 | Storm Giant (in the attack) | Storm Canopy 23 %, Forking Arc 23 % | 27 % (with Jolt Strike) |
  | Emberclaw | **0.16** | 3 (0.17: 5, 0.2: 9) | Molten Shell 31 % | Lava Rush 25 %, Magma Breath 17 % | 12 % |
  | Galestrider | **0.22** | 3 (0.25: 9) | Twister Rampage 19 % | Quake Steps 22 %, Haymaker 7 % | 15 % |

  At power 1 and the map's numbers they won 18-20 of 20; Frost Stomp, Magma Breath and Molten Shell dealt 3-4 %
  (x2.4, x4, x4), Lava Rush x1.3, Forking Arc x2, Quake Steps x2.5, Twister Rampage x0.75, Rime Wave x0.6.

## Stat icons and tier squares (2026-11-28; Petr: "why are the T1 to T4 tags so big? a small square next to the description is enough ... it would need icons for the different stats"; the glyphs and colours are Claude's)

- A rolled affix row's tier is a small square (8 px) in the tier colour after the row text (T1 grey, T2 green, T3
  blue, T4 gold), its title and aria-label "Tier N of 4"; no "T3" text. The old tag stretched to a full row on the
  chest cards (`.card-line` is a flex column), so every affix took two rows.
- Every stat row (tooltip, chest cards, keep / take compare, the gear doll's tooltip) starts with the stat's icon:
  a 16 px dark tile with our own line glyph in the stat's colour (`client/ui/stat-icons.ts`, drawn by us like
  `ability-icons.ts`, so no license row). Effect, temp-level and empty compare rows get none; an unknown stat a
  diamond. `client/ui/stat-icons.test.ts` checks that every stat id has a glyph and a colour of its own.
- The glyphs: str dumbbell, agi feather, int book, hp heart, armor shield, regen heart with plus, dodge figure with
  motion lines, damageTaken arrow down onto ground, thorns bramble, lifesteal drop with fangs, damage sword,
  attackSpeed two arrows, critChance crosshair, critDamage burst, spellPower flame, cooldownSpeed hourglass,
  ultimateCooldown stopwatch, areaSize expanding corners, moveSpeed boot, magnet horseshoe magnet, goldFind coin
  stack, magicFind gem.

## New heroes, batch 3 (2026-11-28; Petr: "pak pokračuj se zbylými hrdiny", the picks and numbers are Claude's)

- Batch 3 of `docs/superpowers/plans/2026-11-28-new-heroes.md` (section Batch 3): **Lightbinder** (O007, INT ranged,
  splashing shots: Radiant Pulse, Mending Wave, Inner Flame; ultimate Heaven's Rain), **Skyweaver** (O00O, INT ranged,
  bouncing shots: Tempest Bolt, Seraph Hymn, Soothing Aura; ultimate Phoenix Flock), **Ironroar** (O00D, STR melee,
  cleave: Thunder Spikes, Earthhurl, Iron Ward; ultimate Roaring Axe), **Stonebeard** (O00A, STR melee, cleave: Hammer
  Wave, Rolling Thunder, Skull Crack; ultimate Titan Form). Names and texts are ours.
- **New mechanics:** `aura.armorBonus` (flat armor; Inner Flame, Iron Ward: the map's 10-80 armor x 0.2) and the kind
  `transform` (a timed self buff: `duration`, `hpBonus` share of max hp, `armorBonus`, `damageBonus` share of attack
  damage; the stats refresh when it starts and ends, hp stays capped at the new max; its cooldown starts when it ends;
  auto when novaMinEnemies enemies are within 400). Titan Form (the map's Avatar: +100/400 armor, +10000/20000 hp,
  +3000/10000 damage for 60 s every 150/120 s) is +50/100 % hp, +10/20 armor, +100/200 % attack damage for 30 s.
- **Attacks as in the map:** Lightbinder's `msplash` missile splashes 50 % within 150 (design numbers), Skyweaver's
  `mbounce` bounces like the others; Ironroar and Stonebeard have the map's Cleave (A1C0). Faster attacks
  (`cooldownScale` 0.35-0.5, melee two blows) lift the attack share.
- **Map ultimates kept:** Skyweaver's ultimate is the map's Phoenix (A03X, level 10), not Angel Cry as the plan's
  table had (Angel Cry is Seraph Hymn, a spell).
- **Left out of the scripts:** the heal of allies by Fider Light, the throw of War Stomp (StormLand), the leap of
  Battle Roar Axe, the cleave of Avatar (A04Y).
- **Digest** `41172dce` -> `7b1568d5`: the 28 older cases are identical, four `h-<id>` cases added.
- **Balance** (`sim:run --seeds 1-20 --gear none`, world 1 normal; meter first, then power):

  | hero | power | wins | ultimate | spells | attack |
  |---|---|---|---|---|---|
  | Lightbinder | **0.3** | 4 | Heaven's Rain 30 % | Radiant Pulse 22 % (the heals and Inner Flame deal none) | 13 % |
  | Skyweaver | **0.3** | 3 | Phoenix Flock 23 % | Seraph Hymn 16 %, Tempest Bolt 14 % | 11 % |
  | Ironroar | **0.15** | 1 | Roaring Axe 24 % | Earthhurl 24 %, Thunder Spikes 22 % | 11 % |
  | Stonebeard | **0.3** | 1 | Titan Form (in the attack) | Rolling Thunder 20 %, Hammer Wave 15 % | 23 % (with Skull Crack) |

  At power 1 and the map's numbers they won 16-20 of 20, with one spell at 52-62 % (Radiant Pulse, Tempest Bolt,
  Roaring Axe).

## Bouncing shots for the older ranged heroes and batch 1 by the damage meter (Petr, 2026-11-28: "1. Ano. 2. Ano")

- **Bounce on:** the older heroes whose map weapon is `mbounce` (Nightglaive, Gravecaller, Sparkshot, Tidecaller) and
  Frostweaver get `attack.bounce` with Ashsinger's numbers (4 leaps within 400, -25 % a leap). Their spells stay;
  only `power` moves to keep 1-4 wins of 20. Their meter is not retuned (Petr asked for the bounce, not a new kit):
  Gravecaller's Grave Grasp stays at about 46 %, Tidecaller's Crushing Wave 49 %, Nightglaive's Falling Stars
  41-45 %, Sparkshot's attack 70-78 % (his kit rides on it).
- **Batch 1 by the meter rule** (New heroes, batch 2): Crossing Strike x0.25 of the map (45 % -> 31 %), Holy Burst x0.7
  (DataA as design rows), Judgement x3.75, Dominion x2, Dawnhammer's attack x0.4 interval with two blows (2 % -> 6-7 %;
  the map has no cleave for him), Frost Slice x0.65, Frost Slap x1.6, Ice Fall x4.7 (8 % -> 14-23 %), Frostweaver's
  attack x0.5 interval with the bounce. Deadeye already fitted (ultimate 26 %, a kit that rides on the attack, 2 of
  20) and stays.
- **Balance** (`sim:run --seeds 1-20 --gear none`, world 1 normal), wins of 20:

  | hero | power before | wins after the bounce at that power | kept power | wins |
  |---|---|---|---|---|
  | Nightglaive | 0.62 | 11 | **0.48** | 1 (0.49: 5, 0.47: 1) |
  | Gravecaller | 0.29 | 6 | **0.26** | 2 |
  | Sparkshot | 0.74 | 12 | **0.4** | 2 (0.5: 8) |
  | Tidecaller | 0.51 | 6 | **0.46** | 4 |
  | Frostweaver | 0.44 | 3 (7 with the faster attack) | **0.32** | 1 (0.38: 9) |
  | Razorwind | 0.36 | 4 | **0.45** | 4 (Crossing Strike 31 %, attack 20 %) |
  | Dawnhammer | 0.35 | 4 | **0.3** | 3 (Dominion 17 %, Holy Burst 17 %, Judgement 9 %, Fan of Light 8 %, attack 6 %) |

  The autopilot's wins swing by 4-8 of 20 between close powers (Frostweaver won 9 at 0.38 and 7 at 0.44), so each
  kept power was measured once at 20 seeds.
- **Digest** `b04f8455` -> `41172dce`: the cases of the seven heroes and the cases that play them change (p6-p21,
  w1-storm, w2-sand, w4-blizzard, w5-meteors, loot-t3); the other heroes' cases stay identical.

## New heroes, batch 2 (2026-11-28; Petr: "the remaining heroes of the map", the picks and numbers are Claude's)

- Batch 2 of the plan `docs/superpowers/plans/2026-11-28-new-heroes.md` (section Batch 2): **Ashsinger** (O004, INT
  ranged: Cinder Wave, Pyre Mantle, Ember Comet; ultimate Phoenix Wrath), **Thunderhoof** (O003, STR melee: Ground
  Surge, Hoofstomp, Long March; ultimate Aftershock), **Stormseer** (O01A, INT ranged: Spirit Pack, Squall, Dread
  Call; ultimate Last Rites), **Mirrorblade** (O001, AGI melee: Twin Shades, Flash Cut, Mirror Dance; ultimate Steel
  Cyclone). Names and texts are ours; the map's numbers and script lines are in the review notes.
- **Balance by the damage meter (Petr, 2026-11-28):** "spells must be balanced by how they come out": each normal
  spell about **10-20 %** of the hero's damage, the **ultimate about 25 %**, the **base attack a little more**, and the
  **wins** stay the target (1-4 of 20). The ranged attack **bounces as in the map** (the map's `mbounce` weapon), the
  melee attack **splashes as in the map** (the map's Cleave A1C0: 40 % within 450). The damage rows of the batch are
  design values from that pass (the map's numbers in the comments); auras and the crit have no row of their own.
  This holds for every later batch.
- **New mechanics:** `baseAttack.bounce` (`{ count, range, falloff }`, opt-in in `heroes.yaml`: the shot leaps to the
  nearest unstruck enemy within `range`, each leap losing `falloff`; a base attack hit on the meter). The `bounce`
  kind of the older heroes still does not leap (their behaviour stays; Petr decides whether they get it). And
  `nova.stunSeconds` (optional): Hoofstomp, Dread Call; the map's stuns (War Stomp 3-5 s every 6.5 s, All Stop 5-25 s
  on the whole map) would hold the crowd for good, so the stuns are 1-2 s and 1.5-3.5 s.
- **Attacks:** Ashsinger bounces 4 times within 400, -25 % a leap (count, range and falloff are design values: the
  export has no bounce fields), attack interval x0.35; Thunderhoof and Mirrorblade cleave 40 % within 225 (the map's
  450 x the AoE scale), two blows at x0.3 / x0.35 of the map's interval; Stormseer (a plain `missile` in the map)
  shoots at x0.28. Without the faster attack it stayed at 3-9 % of the damage.
- **Ranged heroes' spells around themselves reach past 450** (the autopilot keeps the nearest enemy that far): Pyre
  Mantle 600, Squall 700, Dread Call 700, Phoenix Wrath 800 (the script's radius) after the AoE scale. At the map's
  175-300 they dealt 1-3 %.
- **Left out of the map's scripts:** the execute of Life's Ended, the final slam of Bladestorm, the pull of Kamezoko,
  the evasion and bonus damage of Imager's Critical Strike. Imager's map ultimate is Critical Strike (A006); the game
  makes Bladestorm (A003, 5 map levels, so no `source`) the ultimate and Critical Strike a spell.
- **Slot 0:** Stormseer opens with Spirit Pack and Mirrorblade with Twin Shades (the first spell must deal damage).
- **Ability order and digest:** the blocks come last in `design/abilities.yaml`; the 24 older matrix cases are
  identical, the matrix gains four `h-<id>` cases. Digest `fa5a1ee3` -> `b04f8455`.
- **Balance** (`sim:run --seeds 1-20 --gear none`, world 1 normal), wins of 20 and the meter of the kept numbers
  (the hero's own sources; the shared spells and items take the rest):

  | hero | power | wins | ultimate | spells | attack |
  |---|---|---|---|---|---|
  | Ashsinger | **0.26** | 3 | Phoenix Wrath 25 % | Cinder Wave 13 %, Pyre Mantle 12 %, Ember Comet 10 % | 11 % |
  | Thunderhoof | **0.18** | 1 (0.19: 5) | Aftershock 20 % | Ground Surge 14 %, Hoofstomp 10 % | 15 % |
  | Stormseer | **0.3** | 4 | Last Rites 17 % | Squall 17 %, Dread Call 10 %, Spirit Pack 10 % | 7 % |
  | Mirrorblade | **0.8** | 4 | Steel Cyclone 15 % | Twin Shades 8 %, Mirror Dance 8 % (Flash Cut is in the attack) | 13 % |

  The first pass (map numbers, power only) gave Stormseer's Last Rites 69 %, Ashsinger's Ember Comet and Cinder Wave
  together 53 %, Thunderhoof's Aftershock 39 %, and 1-4 % to the base attacks and the spells around a ranged hero.
  The base attack stays at 7-15 %, a little under Petr's wish: a survivors crowd gives the spells' areas dozens of
  targets; more attack would need still faster attacks or weaker spells and a higher power (which also lifts the
  shared spells). The autopilot wins swing by 4-6 of 20 between close powers, so each kept power was measured once.

## New heroes, batch 1 (2026-11-28; Petr: "the remaining heroes of the map", the picks and numbers are Claude's)

- Plan: `docs/superpowers/plans/2026-11-28-new-heroes.md` (all 36 remaining map heroes in 9 batches of 4, first the
  ones whose spells fit our kinds). Batch 1: **Razorwind** (O00M, AGI melee), **Dawnhammer** (O00Z, STR melee),
  **Frostweaver** (O00T, INT ranged), **Deadeye** (O00J, AGI ranged). Names, roles and texts are ours; the map's
  numbers and script lines are in the review notes of `design/abilities.yaml`.
- **New spell mechanics:** `on_hit.multiplier` (with `chance`: a critical strike that multiplies the base attack;
  the highest of the procs counts, on top of the gear's crit), `on_hit.splashRadius` / `splashPercent` now work (a
  cleave around the target, added to a hero's own `baseAttack.splash`; the AoE scale halves `splashRadius` too),
  `aura.slow` + `aura.radius` (every 10 steps the enemies within the radius walk `slow` slower, like the gear's slow
  aura; the larger slow wins).
- **Timed self buffs of the map become permanent auras with smaller numbers** (Berserk, Bloodlust: about 40 % of
  the map's attack speed), as Swift Pace and Hunter's Focus before.
- **Kits that ride on the base attack** (Razorwind, Deadeye: three passives and an ultimate) start with their damage
  passive in slot 0 (the cleave, the spread shots), and their attack is faster: Razorwind `cooldownScale` 0.5 with 2
  strikes, Deadeye `cooldownScale` 0.5 (reach x2 as every ranged hero). Without that they fell in 30 s at level 1.
- **Ultimates and spells with more map levels than ours** (A004 Mirror Image 5 levels, A039 Multishot 10) have no
  `source` and design rows (Doubles: the map's levels 1, 3, 5; Fan Fire: the first five), so an ultimate keeps 3
  levels and a spell 6.
- **Ability order:** the new heroes' abilities come after the shared spells and passives in `design/abilities.yaml`,
  so the indices of the older ones stay (the state hash mixes them); the 20 older matrix cases are unchanged
  checkpoint by checkpoint, the matrix gains the four `h-<id>` cases. Digest `82150491` -> `fa5a1ee3`.
- **Model budget:** a run loads only its heroes, so the 11 MB budget counts the enemy models, the common env models,
  the four heaviest hero models and the heaviest world (it counted every hero; 44 heroes at about 330 kB would not
  fit).
- **Balance** (`sim:run --seeds 1-20 --gear none`, world 1 normal), wins of 20 by `power`:

  | hero | power 1 | tries | kept |
  |---|---|---|---|
  | Razorwind | 0 (12 with the faster attack) | 0.75: 11, 0.5: 5, 0.42: 5 | **0.36: 4** |
  | Dawnhammer | 20 | | **0.35: 4** |
  | Frostweaver | 19 | 0.55: 6, 0.48: 5, 0.42: 1 | **0.44: 2** |
  | Deadeye | 0 (1 with the faster attack) | 1.4: 8, 1.3: 6, 1.2: 2 | **1.25: 2** |

  The damage meter of the kept numbers: Razorwind Crossing Strike 45 %, attack 17 %; Dawnhammer Holy Burst 25 %,
  Fan of Light 14 %, Dominion 12 %; Frostweaver Frost Slice 22 %, Frost Slap 9 %, Ice Fall 8 %; Deadeye attack 63 %,
  Doubles 26 %. Most losses come in the first 4 minutes, as with the older heroes.

## Named items only legendary / mythic, salvage for named items (2026-11-28; Petr's words, Claude's rulings and numbers)

Plan `docs/superpowers/plans/2026-11-28-named-items-legendary.md`. Petr: "the 70 items with their own names and
great icons should be legendary / mythic only"; "part legendary, part mythic"; "Salvage for every item".

- **Rarities:** every common and rare named item is legendary; every epic is mythic, but the five epics of trinket,
  mainHand and offHand (the slot types that had a mythic) are legendary. 48 legendary, 22 mythic; every slot type has
  both. Ids, names and icons stay; owned items keep id and level and get stronger.
- **Stats:** legendary 4 rows / 30 points, mythic 5 rows / 42 (the items.yaml budgets). The old rows stay first;
  every row gets the same share in whole points (30 = 8+8+7+7, 42 = 9+9+8+8+8), rows of the item's theme are added
  (its attribute, the slot's usual stats; a scratchpad script, not by eye). The old 5 legendaries and 3 mythics are
  unchanged.
- **Effects:** every named item has one; 11 kinds, the items of one slot type differ in kind (but the two old pairs
  Skysplitter / Glaive of the Last Storm and Last Rampart / Oathkeeper's Wall). Effects of one kind still do not
  stack. Legendary / mythic version of each kind (one version per rarity everywhere):

  | kind | legendary | mythic |
  |---|---|---|
  | chain_on_attack | every 4th attack, 90 x SP, 3 jumps, 350 | every 3rd, 160, 5 jumps, 400 |
  | splash_on_attack | 30 %, 220, 60 % | 40 %, 250, 80 % |
  | low_hp_shield | under 30 %, 3 s, cooldown 45 s | under 40 %, 4 s, cooldown 30 s |
  | haste_on_elite_kill | +50 % for 8 s | +60 % for 10 s |
  | slow_aura | 25 % in 350 | 35 % in 400 |
  | gold_heals_castle | 1.25 hp per gold | 2 hp per gold |
  | heal_on_kill (new) | every 10th kill heals 40 hp | every 10th kill heals 60 hp |
  | nova_when_hit (new) | 150 x SP in 250, once in 4 s | 200 x SP in 300, once in 3 s |
  | elite_slayer (new) | +20 % damage to elites and bosses | +30 % |
  | death_burst (new) | 20 % of kills burst, 60 x SP in 180 | 25 %, 70 x SP in 200 |
  | castle_ward (new) | the castle takes 20 % less | 30 % less |

  A nova fires in the step after the hit and a burst in the step after the kill (`updateGearEffects`), so no enemy
  dies inside the enemies' own loop; at most 16 bursts wait at once, the kills of a burst do not burst. elite_slayer
  counts for the hero's hits and his allies', not for the world's hazards; castle_ward: the strongest of all
  players counts. Random mythics roll the mythic versions of the five new kinds too (`rules.loot.mythicEffects`,
  11 entries).
- **Saves:** a named record takes its rarity from the catalogue (already so since stage 3), so old saves and
  imports show and price the new rarity.
- **Salvage:** any record no doll wears, named ones too; gold `rules.loot.salvageGold[rarity] x level` (a random
  item's record level the same way); the bank limit 500 stays. A salvaged named item can drop again (new, level 1).
- **Drops and chests:** `namedShare` stays (legendary 0.25, mythic 0.4); common to epic cards and drops are always
  random items.
- **Balance check** (autopilot wins before -> after, world 1 normal unless said; `none` seeds 1-20, the gear presets
  1-10, `mid` was rare named items before and is legendary now):

  | hero | none | mid | full | rolled-full | full, world 3 hell | rolled-full, world 3 hell (after) |
  |---|---|---|---|---|---|---|
  | stonehorn | 4 -> 3 | 7 -> 10 | 10 -> 10 | 10 -> 10 | 0 -> 6 | 3 |
  | nightglaive | 4 -> 5 | 6 -> 10 | 10 -> 10 | 10 -> 10 | 0 -> 7 | 1 |
  | gravecaller | 3 -> 3 | 2 -> 10 | 10 -> 10 | 10 -> 10 | 1 -> 3 | 0 |
  | serpent-shaman | 3 -> 2 | 9 -> 10 | 10 -> 10 | 10 -> 10 | 5 -> 8 | 9 |
  | mistwarden | 4 -> 2 | 7 -> 10 | 10 -> 10 | 9 -> 10 | 0 -> 1 | 8 |
  | sparkshot | 3 -> 4 | 7 -> 10 | 10 -> 10 | 9 -> 10 | 2 -> 5 | 1 |
  | redcleaver | 5 -> 5 | 5 -> 10 | 8 -> 10 | 7 -> 10 | 0 -> 1 | 0 |
  | tidecaller | 6 -> 3 | 1 -> 9 | 10 -> 10 | 10 -> 10 | 0 -> 2 | 1 |
  | all | 32 -> 27 of 160 | 44 -> 79 of 80 | 78 -> 80 | 75 -> 80 | 8 -> 33 of 80 | 23 of 80 |

  Without gear the runs stay near the 10-20 % target (the chests' named legendary / mythic cards are a little
  rarer per card now that their share is the same but the item stronger; the change is within the seeds' noise).
  `sim:chests -- --seeds 1-200` (level 25, 15 chests, no permanent gear): mean x1.25 -> x1.26. **The named full set
  is now clearly stronger than the random mythic set** (world 3 hell: 33 vs 23 wins of 80; it was about equal before
  with the old epics): named mythics keep 42 points and an effect in every slot, a random mythic has 34. **Petr
  (2026-11-28): the named items stay the top; the random mythic's budget stays 34.**
- **sim:run presets:** `mid` is a legendary named item of level 1 per slot (was rare); `full` the best named item per
  slot at level 5 (mythic everywhere but the second trinket). The determinism matrix case `loot-t3` wears
  `rolled-mid` (under `full` a chest offers only Level cards).

## Balance target (Petr, 2026-11-27)

- The autopilot without gear (`npm run sim:run -- --hero all --seeds 1-20 --gear none`, world 1 normal from
  phase 1) wins about 10 % of the runs, for every hero (1-4 of 20 per hero). Every balance change keeps to it;
  the plan of the changes that get there: `docs/superpowers/plans/2026-11-27-petr-batch-2.md`.

## English only (Petr, 2026-11-27)

- "Let's not deal with Czech, keep it all in English for now; it saves work." New player-facing texts are English
  only. The existing Czech stays in the game: `?lang=cs` or a stored choice still shows it, a message key missing from
  `client/ui/messages-cs.ts` falls back to English, and a Czech browser no longer picks Czech by itself (`pickLang`).
  Where a data schema still requires `cs` (`{ en, cs }`, the gendered rare names), new rows repeat the English text.
- Petr, 2026-11-28 (again): "Forget Czech. English is enough, write it down." **Never write new Czech** anywhere in
  the game (messages, `design/*.yaml` rows, names of heroes, spells, items): `cs` repeats `en`. Talking to Petr in
  chat stays Czech.

## Random items, stage 6: icons (2026-11-27; the picks are Claude's)

- Pictures from game-icons.net (CC BY 3.0) at the pinned commit `82d9488` of `game-icons/icons`: one per base and
  named item, chosen by Claude (`client/ui/item-icon-names.ts`); several items may share one. Files are named
  `<author>-<icon>.svg` (two authors have a `trousers`). Built by `npm run assets:icons` (`tools/assets-build/icons.ts`):
  only `<path>` elements with plain path data are accepted, the black background square is dropped and all paths
  become one, filled with `currentColor`. Budget: all icons under 600 kB (`tests/assets.test.ts`), now 180 kB.
- Drawn as a CSS mask (`--icon: url(...)`, `background-color: currentColor`), so the text colour (the rarity's)
  fills it and the files load on demand (not bundled into the script). A random item shows its base's picture; an
  item without one, empty slots and the slot filters show our slot glyph.
- Attribution: a row per file in `assets/LICENSES.md` (author, CC BY 3.0, link to the icon's page) and a Credits
  line in the menu naming the authors.

## Random items, stage 5: balance (2026-11-27)

- `sim:run --gear rolled-mid` (a rare rolled at power 2, level 1, in every slot) and `rolled-full` (a mythic rolled
  at power 12, level 5, tier 4), rolled for the hero's primary attribute from a seed fixed per hero and slot
  (`tools/sim-run/gear-presets.ts`). Targets of the plan: rolled-mid about the named `mid`, rolled-full within the
  named `full` + 10 %.
- Stats at level 30 (average of 10 roll seeds, rolled / named): rolled-mid hp 0.86-1.02, attack 0.90-1.19, spell
  0.96-1.04. Rolled-full first: the main attribute +30 % (spell x1.3 for Int heroes, hp x1.7 for Str heroes) and the
  attack of Agi heroes x5: crit damage stacked over 16 slots (+3.6).
- **`rules.loot.caps.critDamage` 1.5**: gear adds at most +150 % crit damage (a crit is then at most x2.0 at the
  60 % crit chance cap). **A random mythic's budget 42 -> 34**; named mythics keep 42 (`design/items.yaml`).
- Autopilot wins: world 1 normal, seeds 1-10, of 80: `mid` 46, `rolled-mid` 39. World 3 hell, seeds 1-10, of 80:
  `full` 13, `rolled-full` 21 (budget 42) -> 13 (budget 34). Agi heroes still show a higher attack (crit) and a lower
  spell power (0.62) with rolled-full; in wins they do not stand out.
- Digest `4facf838` -> `62622e34`.

## Sentry Ward, Serpent Totem, dash and blink (Petr, 2026-11-27, after batch 3)

- "uprav hodnoty sentry wards na stejné hodnoty jako serpent totem, mělo by to mít ve výsledku podobné dps": Sentry
  Ward takes Serpent Totem's cooldown, count, range, bite and cap. "jejich duration má být 10s pouze": a sentry ward
  lives 10 s; "pro serpent totem platí 15s" (was 60). Both scale with the hero's `power`, so the same ward deals
  more for a hero of a higher power.
- Plan task 7 (Petr): 3 dash charges from level 10 (was 20), the blink (F) from level 20 (was 40).
- Hero power after these: Gravecaller 0.29, Sparkshot 0.74, Redcleaver 0.38, Tidecaller 0.51 (others as in batch 3).
  Wins of 20, gear none: Stonehorn 4, Nightglaive 4, Gravecaller 4, Serpent Shaman 3, Mistwarden 4, Sparkshot 2,
  Redcleaver 4, Tidecaller 5 (30 of 160). Sentry Ward deals 9-26 % of the damage of the heroes who take it. Win counts
  jump by 3-6 for a power step of 0.02-0.04 (a cliff), so read them as +-2.
- Digest `4d1136d4` -> `4a120fc3` (wards) -> `4facf838` (dash, power, crit cap).

## Co-op gear between runs and group strength by size (2026-11-28; Petr's words, Claude's numbers)

- **Gear before Again** (Petr: "we must be able to wear the gear we looted"): the end screen of a co-op run has a
  **Gear for the next run** button (`#end-gear`) for the host and the guests. It opens the gear screen of the hero
  this window plays; Back returns to the end screen. A guest whose gear changed sends `{ t: "gear", g }` to the host
  (protocol version **6**), who keeps it as that guest's row for the group's next `start`; the host reads his own
  gear again when he presses Again. A start that comes while the screen is open closes it and the run comes up (a
  change made then counts for the run after). The hero stays the same (to change it, leave and join a new room).
  Tested by hand: two windows over a local PeerServer, lost -> guest wears an item -> Again -> the guest's new run
  wears it, hashes matched, no desync.
- **Group strength** (Petr: "3 and 4 players need easier enemies, the sequence of the numbers is wrong"): hp, damage
  and pack size are each x (1 + perPlayer x (n - 1)) and they multiply, so the threat grew faster than the group.
  New `rules.coop.extraPlayers` = **[1, 1.7, 2.4]**: the count of extra players that the enemy multipliers, the
  castle hp and the XP share use for 2, 3 and 4 players (was 1, 2, 3); `perPlayer` and the chests (n - 1) stay.
  Autopilot, gear none, world 1 normal, 80 runs per cell (8 groups x 10 seeds); solo 25 % (seeds 1-10):

  | extraPlayers for 3 / 4 | 3 players | 4 players |
  |---|---|---|
  | 2 / 3 (before) | 9 % | 1 % |
  | 1.3 / 1.5 | 68 % | 90 % |
  | 1.5 / 1.8 | 48 % | 76 % |
  | 1.8 / 2.5 | 8 % | 14 % |
  | 1.7 / 2.3 | 24 % | 29 % |
  | **1.7 / 2.4** | 25 % (seeds 11-20) | 16 % (1-10), 25 % (11-20) |

  2 players (unchanged, 1): 20 % (seeds 1-10), 21 % (11-20). Every group size now wins about as often as one hero.
  The digest does not change (the matrix has no co-op case).

## Petr's batch 3 (2026-11-27; plan `docs/superpowers/plans/2026-11-27-petr-batch-3.md`, Petr's words, Claude's numbers)

- **No white hit flash** (task 2): enemies no longer flash white after a hit; the type-colour glow and the red of
  bloodlust stay (`client/render/enemy-crowd.ts`; `anim.w` is unused, 0).
- **Co-op restart** (task 1): a co-op run that ended (lost or won) shows the host **Again (same group)**: he sends a
  new `start` (new seed, same course) over the links he already has; a guest who left is not in it and the rest are
  numbered again (`client/game/coop-restart.ts`). A guest's end screen says "Waiting for the host to start again..."
  and its button is **Leave** (back to the menu, which closes his link). The old net loop is detached (links stay
  open), the guest detaches his at once when the new `start` comes, so nothing of the old run is in flight. Only an
  ended run can restart. Guests keep the gear of the last start (the host's is read again); since 2026-11-28 they can
  change it on the end screen (section Co-op gear between runs). Protocol version stays 5 (`start` may now come again). Tested: unit test of the
  new group, e2e local co-op (`?debug=1&mate=`), and by hand two windows over a local PeerServer (lost -> Again ->
  a new run, hashes matched, no desync).
- **Spell levels** (task 4, Petr confirmed: "the same strength, fewer steps"): signature and shared spells 6 levels
  (was 10), ultimates 3 (was 2; the middle is halfway), passives 5 (was 10). Level 1 and the top keep today's values;
  data-build spreads each kind over its own count (`design/scaling.yaml` `levels 6`, `ultimateLevels 3`,
  `passiveLevels 5`; an ultimate is the hero's `ultimate` in `heroes.yaml`). Serpent Totem's bite: 100, 145, 190,
  235, 280, 325. When nothing is left to learn or raise, an offer holds only STR, AGI, INT; attribute cards always come
  last and in that order. The kit is 3 x 6 + 3 + 2 x 6 + 4 x 5 = 53 picks.
- **Wards x5** (task 6): `serpent-totem` maxAlive 20 ... 30 and the shared `sentry-ward` 5 ... 15 over the 6 levels
  (the design rows x5, spread); the count per cast stays. `ALLY_CAPACITY` 32 -> 256 (4 players x 45 wards and images).
- **Hero levels** (task 5): XP to leave level L is `xpFirst + xpStep (L - 1) + xpQuad (L - 1)^2`, rounded:
  10, 9, **0.3** (`rules.progression.xpQuad`, new and optional). The first levels come as fast as before; a won run
  ends at level 65-69 (was about 102). A plain xpStep 22 also slowed the first minute and the autopilot fell in it.
  **Co-op** (Petr: one curve for both): every kill's XP is x `1 / (1 + coop.perPlayer.packSize x (n - 1))`
  (`DifficultyMods.xp`), so the bigger packs of a group do not level it faster; a won 3-player run ends near level
  66. Debug grants and `?phase=` XP are not scaled. `rules.debug.phaseXp` from `sim:run --phase-xp`.
- **Balance pass** (task 7, target of batch 2: 1-4 autopilot wins of 20 per hero, gear none, world 1 normal): only
  `power` moved. Wins of 20 after tasks 4-6 -> after the pass: Stonehorn 6 -> 3 (power 0.42 -> 0.38), Nightglaive
  6 -> 4 (0.7 -> 0.62), Gravecaller 2 -> 2 (0.33), Serpent Shaman 18 -> 4 (0.38 -> 0.24; the wards x5), Mistwarden
  3 -> 3 (1), Sparkshot 5 -> 3 (0.85 -> 0.82), Redcleaver 0 -> 3 (0.39 -> 0.43), Tidecaller 1 -> 4 (0.6 -> 0.64);
  in sum 41 -> 26 of 160 (16 %). Most losses still come in minutes 0-4.
- **Co-op strength** (task 3, done after the balance pass so the group is measured against the tuned heroes):
  `rules.coop.perPlayer` hp 0.9 -> **0.5**, damage 0.45 -> **0.22** (packSize, eliteHp, castleHp, chests stay).
  Autopilot, gear none, seeds 1-10, wins of 80 per group size:

  | perPlayer (hp, damage) | 2 players | 3 players | 4 players |
  |---|---|---|---|
  | 0.9, 0.45 (before, old power) | - | 0 of 16 (seeds 1-2) | - |
  | 0.5, 0.25 | 20 | 7 | 5 |
  | 0.45, 0.2 | 29 | 21 | 12 |
  | **0.5, 0.22** | 28 | 14 | 6 |

  3 players win about as often as one hero (18 % against 16 %); 2 players are easier and 4 a little harder (a linear
  rule per player cannot hold all three). Full gear: 3 and 4 players win 40 of 40.
- Digest `f0490b01` -> `f874baf3` (spell levels) -> `207b558f` (wards) -> `8820dd81` (XP curve) -> `4d1136d4` (power);
  the co-op numbers and the restart leave it.

## Petr's batch 2 (2026-11-27; plan `docs/superpowers/plans/2026-11-27-petr-batch-2.md`, Petr's words, Claude's numbers)

- **Balance target** (Petr): about 10 % autopilot wins with no gear, every hero
  (`npm run sim:run -- --hero all --seeds 1-20 --gear none`); the table of every balance step is below.
- **AoE -50 %** (task 1): `design/scaling.yaml` `abilities.areaScale: 0.5` multiplies `radius`, `hitRadius`, `width`
  and `endWidth` of every ability (heroes, shared spells, passives, ultimates), applied last on the spread rows and
  rounded; reach (`range`, `length`, `attackRange`, `bounceRange`) stays. Radius x 0.5 as said (a quarter of the
  area); gear's `areaSize` multiplies on top. The cone's start half width (60) stays, so cones grow less now.
  Tests that sit enemies at fixed distances moved them in; the world tests of `sim-run` and the matrix cases
  `w4-blizzard` (gear full) and `loot-t3` (seed 27) keep their heroes alive long enough; the 4-player lockstep test
  softens hits to 0.25. Digest `36fd80a2` -> `22ae189d`.
- Autopilot, world 1 normal, gear none, seeds 1-10 (wins of 10), before -> after AoE -50 %: Stonehorn 10 -> 0,
  Nightglaive 8 -> 1, Gravecaller 10 -> 10, Serpent Shaman 2 -> 2, Mistwarden 3 -> 1, Sparkshot 8 -> 0, Redcleaver
  10 -> 9, Tidecaller 10 -> 0; in sum 61 -> 23 of 80. Gravecaller (summons) and Redcleaver (melee) barely feel it;
  the tuning toward 10 % each comes after the bosses and casters (task 7 of the plan).
- **Serpent Totem** (task 3, Petr): a bite of 100 at level 1 and +25 % of that a level, linear: 100, 125 ... 325 at
  level 10 (times spell power). Written as design values (333, 810, 1510, 2410, 3520) that give this row after
  `abilities.damage`, `levelGrowthExponent` and the spread to 10 levels; `data/generated.test.ts` pins the row.
  Serpent Shaman, gear none, seeds 1-10: 2 -> 10 wins. Digest `22ae189d` -> `e81a39b0`.
- **Blink** (task 4, Petr): F puts the hero at the mouse point in the same step at any distance, only kept in the
  arena and off the obstacles; `rules.hero.blink.maxDistance` became `aheadDistance` (900), the jump straight ahead
  when there is no mouse point. The burst, the stun and the 10 s cooldown stay. The look: a flash where the hero
  left and the burst where he landed, no streak between them. The autopilot does not blink, so the digest stays.
- **Boss strength** (task 5, first half, Petr): `design/scaling.yaml` `enemies.bossHp: 3` and `bossDamage: 2`; data-build
  multiplies a boss's rounded hp, its attack, slam and strike damage (the charge multiplies the attack). Boss hp
  targets 36 000, 60 000, 90 000 and 771 000 (`data/generated.test.ts`). Digest `e81a39b0` -> `1000e1ab`.
- **Bosses per world** (task 5, second half; the plan's reading, "level" = world): every world has its own four
  bosses; world 1 keeps today's. A boss stays the same sim type in every world (the slot: iron-marshal, pale-abbot,
  gunmaster, dread-regent), so its mechanics, hp, xp, gold, sounds and `rules.drops` (keyed by that type = by slot)
  do not change; `design/worlds.yaml` `bosses` gives it a name (EN, CS), a model borrowed from a common type, a body
  tint, a drawn size (x1-1.25, the collision stays) and the colour of a new ring under every boss (the final boss's
  ring is its aura's reach). Red Waste: Dune Reaver, Ash Oracle, Red Slinger, Sand Warlord; Shadewood: Thorn
  Stalker, Hollow Druid, Bark Archer, Grove Colossus; Frostreach: Rime Charger, Frost Seer, Ice Marksman, Frost
  Giant; Blightscar: Blight Rider, Plague Abbess, Cinder Spitter, Blight Lord. The crowd draws them as extra meshes
  (`client/render/boss-looks.ts`), so the digest stays. The item tooltip still names the world 1 bosses as sources.
- **Chest cards as upgrades** (task 6, Petr): a card never offers an item at or below the rarity its slot wears. The
  rarity and the slot are drawn as before; when the slot wears that rarity or a higher one, the card is a Level card
  of the worn item with `rules.loot.upgradeShare` 0.5, else it moves to another slot of the offer's free ones that is
  empty or wears a lower rarity (New or Choice there); with no such slot it is a Level card too, so a mythic slot only
  ever gets Level cards. A Level card of a worn random item carries a copy of it (`rolled`) for the UI. The bot's
  order (upgrades first) is unchanged. Digest `1000e1ab` -> `4316afa9` (with the fix below).
- **Big enemies and island gaps** (fix found with task 6): islands keep gaps of 120 and the flow field routes for a
  radius of `PASS_MARGIN` (36), but an enemy was pushed out of the islands with its whole collision, so the final boss
  (96) stuck in a gap for good (Gravecaller, seed 2: no end of the run). The push-out radius is now at most
  `PASS_MARGIN`; a big enemy overlaps an island a little where it squeezes through. Charges and leaps as before.
- **Casters** (task 2, Petr: "at least 25 % casters"): each faction gets a new caster type at the end of
  `design/enemies.yaml` (the type index order stays): Battle Mage / Bitevní mág (human), Fire Caller / Vyvolavač ohně
  (orc), Bone Acolyte / Kostěný akolyta (undead), Moon Priestess / Měsíční kněžka (elf). `behavior: skirmish` and the
  new flag `caster: true` (schema, data-build). Numbers: the source and multipliers of the faction's support caster
  (Priest x0.65, Shaman x0.6, Necromancer x0.65; the elf one the Priest), so each hits like the chaplain, bloodcaller
  or gravebinder (13-14 every 1.5-2.1 s from 600) without the support spell; the json rows were written in the cloud
  by that rule (no map export there): `data:build` must give the same files. From phase 3 the caster is at least a
  quarter of `rules.phases[].mix` (25-28 %), its weight mostly taken from the foot types (shieldbearer, scout, brute,
  ghoul, huntress), the other roles keep theirs; phases 1-2 have none (`data/generated.test.ts`). The look: a
  thicker beam (0.14) that lives 0.22 s in the faction's colour (arcane blue, fire orange, grave green, moon violet)
  and a flash where it lands (`client/render/enemy-fx.ts`); the sound: the enemy's `attack` cue in
  `design/audio.yaml` (`enemy-bolt-arcane`, `-fire`, `-bone`, `-moon` on files already encoded, -16 dB, two voices,
  priority 0) when the bolt hits the hero or the castle. The hit stays instant like every enemy shot.
- **Caster models and the model budget:** each caster has its own KayKit model (`tools/assets-build/manifest.ts`: a
  mage with a wand, a barbarian with a staff, a skeleton rogue with a staff, a caped rogue with a staff), about
  250-300 kB each. The common models plus the heaviest world grew to 10.9 MB, so the budget went 10 -> 11 MB
  (`tests/assets.test.ts`, AGENTS.md). Quantizing the meshes (gltf-transform `quantize`) was measured first: it
  saves only about 20 % and dropped the skin, so it was not taken; borrowing a model would break the rule that every
  common type has its own. Digest `4316afa9` -> `2b384fc3`.
- **The autopilot kites** (Petr, 2026-11-27: "it must move like a player and run from the enemies; the melee ones with
  axes do not run, they fight and take less damage"): balance is measured with a bot that moves. A ranged hero keeps
  the nearest enemy at 60 % of its attack range (at most 450; +150 below 30 % hp), walks away from every enemy within
  1000 weighted by 1/d^2 and sideways towards the castle (it circles), loses the outward part near the edge of the
  castle's defence circle and dashes out of 4 enemies within 220. Melee heroes (Stonehorn, Redcleaver) never back off
  and take half (`damageTaken` 0.75 -> 0.5). The late-phase speed test may take 15 s (more enemies alive).
- **Serpent Shaman shoots** (Petr): `attack: { kind: ranged, range: 1200 }` in heroes.yaml replaces the map's melee
  125 (data-build: `attack.kind`, `attack.range`); its `damageTaken` 0.75 went.
- **Hero power** (balance knob): `power` in heroes.yaml multiplies the base attack and the spell power (damage and
  heals of every ability and summon); `damageTaken` may go up to 2. Four rounds against the old standing bot were
  thrown away when the bot changed.
- **Spells aim themselves at the thickest crowd** (Petr, 2026-11-27: "line spells must target the biggest nearest
  pack: five enemies side by side beat one alone"; "never at the enemies in front of you, that does not work while we
  run, it must aim itself"): a line spell (`sim/abilities/line.ts`) and a cone (`cone.ts`) no longer fly where the hero
  walks or at the nearest enemy; they aim at the enemy whose direction puts the most enemies inside the line of the
  spell's length and half width (`densestLine`, `sim/abilities/targeting.ts`; a cone counts with its mean half width;
  ties: the nearer, then the lower slot). The autopilot no longer stops to aim a line.
- **Novas around the hero become aimed spells** (task 7, Petr: "maybe the type of the heroes' spells must change"): a
  ranged hero keeps its distance, so a nova around it never had an enemy inside. Falling Stars (Nightglaive) is an
  `area` at the thickest crowd within 800 that slows (area takes `slow`, `slowSeconds`); Rocket Fan (Sparkshot) is a
  cone of length 900, end width 300 (600 before areaScale) and 16 targets that aims itself. Forked Bolt and Blade Fan
  (cones) aim at the crowd too; their texts and the three `targeting` fields read `densest_cluster`.
- **Hero power** (task 7): Stonehorn 0.42, Nightglaive 0.7, Gravecaller 0.33, Serpent Shaman 0.38, Mistwarden 1,
  Sparkshot 0.85, Redcleaver 0.39, Tidecaller 0.6. The Int card shows the spell power without the hero's power (the
  player's bonus, `client/ui/card-lines.ts`); spell values in the tooltips include it (what the spell really deals).
- Autopilot, world 1 normal, gear none, seeds 1-20 (wins of 20): kiting bot -> aimed lines and cones, Falling Stars
  and Rocket Fan, no power -> with power. Stonehorn 0 -> 18 -> 2; Nightglaive 0 -> 18 -> 4; Gravecaller 20 -> 20 -> 4;
  Serpent Shaman 20 -> 19 -> 2; Mistwarden 1 -> 3 -> 3; Sparkshot 1 -> 7 -> 2; Redcleaver 9 -> 19 -> 2; Tidecaller
  1 -> 18 -> 4. In sum 23 of 160 (14 %). Most losses come in the first 4 minutes (the run is won or lost in phases
  1-4); a win is a cliff in power: a step of 0.05 moves a hero by 3-6 wins, so 20 seeds give about +-2.
- Autopilot, gear none, seeds 1-20, with casters, before -> after the kiting bot (no power): Stonehorn 0 -> 0,
  Nightglaive 0 -> 0, Gravecaller 18 -> 20, Serpent Shaman 20 -> 20, Mistwarden 1 -> 1, Sparkshot 0 -> 1,
  Redcleaver 9 -> 9, Tidecaller 1 -> 1. The ranged heroes die in 0-2 min: their early damage is too low (task 7).
- Autopilot, gear none, seeds 1-10, after tasks 1, 3, 4 and boss strength: Stonehorn 0, Nightglaive 0, Gravecaller
  10, Serpent Shaman 10, Mistwarden 1, Sparkshot 1, Redcleaver 7, Tidecaller 0 (29 of 80). Far from 10 % each:
  the summoners (Gravecaller, Serpent Shaman) and Redcleaver are too strong, the rest die early (Stonehorn and
  Tidecaller before 3 min). Tuning per hero is task 7, after the casters (task 2) and the chest rule (task 6).

## Co-op lobby: gear and settings (Petr, 2026-11-27: "in multiplayer you cannot choose gear, import, or open the settings")
- The co-op lobby has Gear and Settings buttons. Gear opens the menu's gear screen for the chosen hero (doll,
  collection, filters, salvage, import and export) and Back returns to the lobby; a guest who changed his gear sends
  it to the host again (`join`), the host's own is read at Start. When the host starts while a guest looks at his
  gear, the screen closes and the run comes up. Settings opens the same panel as the menu's. In a co-op run C (gear)
  and O (settings) open as in a solo run, without pausing it.
- Fix: a worn random item did not travel in co-op (the wire carried only slot, id and level, so the teammates'
  windows skipped it). Protocol version 5: a random item's entry carries its roll (`NetRolled`: base, rarity,
  effect, name, stats, values, tiers; `client/net/net-gear.ts`); every window checks it against its game data and
  leaves out the same entries, so the run stays in lockstep. A window of version 4 and one of 5 refuse each other.

## Damage meter (Petr, 2026-11-27: "we need a damage meter to know which spell deals the most", after the WoW addon Details; the design is Claude's)
- The sim counts, per player, the damage that landed (no overkill), hits, the top hit and kills of each source
  (`sim/damage-meter.ts`): the ten ability slots (a summon's hits count for the slot that summoned it), the basic
  attack (with multishot and the hero's splash), item effects (the chain and splash of gear) and thorns. World
  damage (storm, meteors, fire pools) counts for nobody. It is a readout: no system reads it and the state hash
  leaves it out, so it never changes a run (digest unchanged).
- In the run a panel on the right lists the bars, the biggest first, with damage and share, total and damage per
  second in its head; a hover gives hits, average, top hit and kills. N shows or hides it (remembered in the
  browser); it steps aside while a level-up or chest offer is open. The end screen lists the five biggest sources.
  `window.__game.meter` and the `meter` line of `sim:run` give the same numbers for tests and balance.

## Random items, stage 4: client (2026-11-27; the plan's tasks 15-17, English only, the details are Claude's)
- **Tooltips, chest cards, compare:** a random item says "<Rarity> random item"; each affix row carries a tier mark
  T1-T4 (grey, green, blue, gold), the base's own row none; the effect line as before; the source line reads "From
  chests and bosses" (the boss list is for named items).
- **Gear screen:** filters by slot, role and rarity; the role of a random item is its base's flavour (heavy str,
  light agi, cloth int, neutral any), of a named item the first primary attribute among its rows, else any. Sort by
  rarity (as before) or by power: the item's rows in budget points (value / the affix unit of its stat) at its
  level, owned before not owned. The grid draws at most `rules.loot.collectionLimit` (200) entries and says
  "showing N of M" beyond that; the count turns red at 200.
- **Salvage** (Petr's answer 9.2): the Salvage button switches the grid into salvage mode, where a click on a random
  item that no hero's doll wears removes it and puts `rules.loot.salvageGold` of its rarity (10 / 25 / 50 / 90 /
  150) into the bank; named items (owned once, they level up) and worn items cannot be salvaged. The bank holds at
  most `rules.loot.bankLimit` 500 (about the first four chests); the next solo run takes the whole bank as starting
  gold (`RunOptions.gold`, `PlayerOptions.gold` in the sim) and empties it. Co-op runs leave the bank alone (every
  peer would have to know it). Deviation from the plan: the bank lives in the gear save (`SaveData.bankGold`), not in
  `progress`, so a salvage removes the item and adds its gold in one write.
- **Debug:** `debug.grantRolled(slot, rarity, power)`; `window.__game.gear[]` has `rows` for random items.
- **Determinism:** the matrix case `loot-t3` starts with 300 gold; digest `fa569e92` -> `f0490b01`.
- The gear screen's grid is 268 px high (it scrolls), so the doll, the filters and the buttons still fit.

## Random items, stage 3: meta and saves (2026-11-27; the plan's tasks 11-15, the details are Claude's)

- **Item records** (`meta/item-record.ts`): one record per item of the collection, `uid` + rarity + permanent level,
  and either `named` (a catalogue id) or a rolled item stored by value (`base`, rows `[stat, value at level 1,
  tier]`, `effect`, two-word `name`), so a later change of the affix numbers never changes an owned item. A named
  item is owned once and gains levels; every rolled item is its own record and keeps the level it dropped with.
- **Save version 2** (`meta/save.ts`): `items: ItemRecord[]`, `nextUid`, loadouts by uid. Version 1 (item id to
  level, loadouts by id) migrates on read: every item becomes a named record in key order, the dolls keep what they
  wore. The reader keeps at most 2 x `rules.loot.collectionLimit` (200) records; salvaging a full collection is
  stage 4. A rolled record whose base, rarity or rows the game does not know is left out and counted in `dropped`;
  an unknown effect or name is dropped and the item kept. Import takes version 1 or 2 and refuses a file with no
  item this game knows.
- **Boss drops** (`meta/drop.ts`): the rarity is drawn as before (table + magic find); with the rarity's
  `namedShare` the drop is a named item (new, or one more level of an owned one), else (and when every named item of
  that rarity is at the top) a random item for a random slot, rolled for the local hero's primary attribute with the
  boss's item power (`bossPower`: order, world, difficulty) at `levelAtPower` of that power. A boss therefore never
  drops nothing any more. Common and rare drops are always random (named share 0). Same seed, order, course and
  collection give the same drop.
- **Loadouts** (`meta/equip.ts`, `sim/gear.ts`): `toLoadout` gives rolled entries (`item: rolled-<base>`, `rolled`);
  `loadGear` wears them at their record's level; `rolledFits` refuses one in a slot of another type.
- **Client:** the gear screen lists the named items as before, then the rolled records of the filter (highest
  rarity first, then in the order they came); a click equips by uid. The count reads "records of 200". The end
  screen and the news line read a rolled drop as new. `window.__game.collection` stays named id to level
  (`namedLevels`); `collectionSize` counts every record.
- **Determinism:** unchanged (`36fd80a2`); the matrix wears named loadouts only.

## Spell graphics, stages 1 and 2 (Petr, 2026-11-29; the shapes, colours and sizes are Claude's)

- Every spell is drawn by its own **look** (`client/render/spell-looks.ts`): its element and a recipe per moment (cast,
  impact, tick of a running area, step along a line, travel, sustain). Bespoke looks for the pilot heroes Stonehorn,
  Gravecaller, Ashsinger and Frostweaver; every other ability falls back to a look by its kind, in its icon's element.
- **Elements** (`client/render/elements.ts`) are shared by the ability icons and the effects, so an icon and its spell
  have the same colour. A hero's attacks (melee swing, ranged / bounce zap) take the element of his first spell.
- **Effects** are ports of the Binbun3D Free VFX shaders (Explosion, Electric, Dark Magic, Battle; CC0) to three TSL
  (`client/render/vfx/`), driven by our own seeded tileable noise. The Spell & Steel sounds of the same asset repository
  are out (their licence forbids redistributing the files in a public repository); Petr decides separately.
- **Settings: Spell effects Full / Reduced.** Reduced: half the motes; the local player's effects at 80 % brightness,
  the other players' at 60 %. Full: everything at 100 %.
- Render only: `sim/` is untouched, the determinism digest stays `cad1a23e`.
- Rollout: the pilot first; Petr plays it and approves the style, then the other heroes in batches of 4.
- The VFX layers draw only their live instances (packed each frame). On SwiftShader (CPU) the phase 15 co-op scene
  costs about 7-14 % more per frame than before; on a GPU the difference is a few ms at most.
- Known, not ours: on the `webgpu-swiftshader` e2e project a Gravecaller run with every spell at its top level loses
  the WebGPU device within seconds on `main` too; `e2e/spell-fx.spec.ts` skips that one case.

## Random items, stage 2: sim (2026-11-27; the plan's tasks 6-10, the numbers and details are Claude's)

- **New stats** (STAT_IDS, `GearBonus`, `HeroStats`; prices in `design/affixes.yaml`): crit chance and crit damage
  (a crit multiplies one basic attack and its extra blows by 1 + `rules.loot.critDamage` 0.5 + gear crit damage),
  dodge (an enemy's hit, not a cloud, a storm or fire; event `HeroDodge`), damage taken (a share off
  `heroDamageScale`, so the hazards that divide by it stay exact shares of max hp), thorns (a share of the damage
  a melee hit dealt, paid back by `applyThorns` right after `updateEnemies` as damage of source 2: no lifesteal, no
  knockback; the enemy is never killed inside its own update), cooldown speed (joins the INT and passive cooldown
  sum), ultimate cooldown (only the ultimate, on top) and area size (radius of nova, area, ticking area with its
  bursts, and on-cast spells). Caps of the gear sum: crit chance 60 %, dodge 40 %, damage taken 50 %
  (`rules.loot.caps`). Crit and dodge draw from the run's generator only for a hero who has them.
- **Rolled items in the run:** `GearState.item` is ROLLED_ITEM (-2) for a rolled item, whose base, rarity, effect,
  rare name and up to five rows (implicit + four affixes) sit in fixed typed arrays; `recomputeGear` sums the rows
  like named stats, at the same item levels. The state hash mixes the rolled fields (named slots hash as before).
- **Chests:** a card draws its rarity as before, then a free slot (no longer only slots with a named item of that
  rarity), then a named item with `namedShare` (when one of that rarity fits), else a random item rolled for the
  hero's primary attribute with the chest's item power (`chestPower`: phase, world, difficulty). A rolled card is New
  or Choice, never Level (no two rolled items are the same). Common and rare cards are always rolled now, since
  their named share is 0.
- **Mythic rolls** draw one of `rules.loot.mythicEffects`; it works like the named item's effect (one per kind,
  the later slot counts).
- **Determinism:** the matrix gets `loot-t3` (gravecaller, world 3 insane from phase 11: 20 chests, T3 rows);
  `w4-blizzard` moved to seed 16 (with seed 15 the tidecaller fell before the blizzard ended). Digest `ff675613` ->
  `36fd80a2`.
- **UI until stage 4:** a rolled item is shown as an `Item` with its own name (`client/ui/rolled-item.ts`): the
  two-word name, or prefix + base + suffix; tooltips, chest cards, the compare and the gear panel read it like a
  named item. The labels of the new stats exist in EN and CS.

## Random items, stage 1: data (2026-11-27; Petr approved the spec, the numbers and the words are Claude's)

Spec `docs/superpowers/specs/2026-11-26-random-items-design.md` (Petr's answers in section 9), plan
`docs/superpowers/plans/2026-11-27-random-items.md`, tasks 1-5. The sim does not read the new data yet (stage 2).

- **Files:** `design/item-bases.yaml` (46 bases), `design/affixes.yaml` (22 affixes, one per stat),
  `design/item-names.yaml` (rare names), `rules.loot` in `design/rules.yaml`. data-build copies the three lists into
  `data/generated/loot.json` (`GameData.loot`: `bases`, `affixes`, `names`); no map record behind them, so the cloud
  writes the file with `mapLoot` of `tools/data-build/build.ts`, the same code `data:build` runs.
- **Bases:** every slot type has a heavy (str), a light (agi) and a cloth (int) base; neck, ring, trinket and main hand
  also a neutral one (`any`). The implicit row is worth 2 points (`rules.loot.implicitPoints`) and uses only stats the
  sim reads today.
- **Tiers split the budget, they never add points** (spec 4: "the rows of an item share its budget"): affix row i gets
  (budget - 2) x weight_i / sum of the weights x a roll in [0.92, 1.08]. Weights T1-T4 1 / 1.35 / 1.7 / 2 (T4 = 2 x
  T1), minPower 0 / 3 / 6 / 9. So every roll is within 8 % of the rarity budget (the test checks every tier combination
  and both ends of every roll), a strong source gives a lopsided item (one big row of the stat you want), and an item
  grows stronger only by its level. Deviation from the plan: the tier weights and minPower are one table in
  `rules.loot.tiers`, not per stat; an affix only caps its tier (`maxTier`: lifesteal, move speed, dodge and damage
  taken stop at T3). A one-row (common) item's tier changes nothing.
- **Prices of the new stats** (1 point at item level 1, in `affixes.yaml`, `unit`): crit chance 1 % (a crit deals
  +50 % at first), crit damage 5 %, dodge 0.5 %, damage taken 0.5 % less, thorns 5 % of a melee hit, cooldown speed
  0.5 %, ultimate cooldown 1 %, area size 0.5 %. Stage 2 may retune them with the sim. The old stats keep the prices
  of the `design/items.yaml` header (the test compares them).
- **Roles:** str pool str, hp, armor, regen, damage taken, thorns, lifesteal; agi pool agi, attack speed, damage, move
  speed, crit chance, crit damage, dodge, lifesteal; int pool int, spell power, cooldown speed, ultimate cooldown,
  area size, lifesteal; any: magnet, gold find, magic find. Every role pool alone fills a mythic (4 affixes).
- **Item power:** boss drops 2 / 4 / 6 / 8 by order, chests 1 + 0.3 x phase, + 0.5 per world above 1, + 1 Insane,
  + 2 Hell. World 1 Normal: the first boss only T1, the final boss up to T3, chests up to T3 (phase 20: 7); T4 needs
  power 9 (e.g. the final boss of world 3 or Insane); world 5 Hell's final boss is 12. A dropped item's level:
  power 0 / 3 / 6 / 9 / 12 for level 1-5 (`levelAtPower`).
- **Other numbers:** smart share 0.6, collection 200, named share epic 10 %, legendary 25 %, mythic 40 % (Petr),
  salvage gold 10 / 25 / 50 / 90 / 150 by rarity (chest base price 100).
- **Mythic effects:** the six existing kinds with fixed numbers between the named legendary and mythic items
  (`rules.loot.mythicEffects`); new role effects later.
- **Czech names:** a base carries the gender of its noun, `m`, `f`, `n` or `p`: a fourth form for plural nouns (boty,
  rukavice, nárameníky), one plural form for inanimate masculine and feminine nouns. Every prefix and first word of a
  rare name has the four forms; the test checks hard adjectives (-ý, -á, -é, -é) and soft ones (-í in all). The base's
  CS name starts with a capital and is lowercased behind a prefix: "Mocná železná přilba medvěda". "Ghost" was a map
  unit name (the clean-room test caught it): the rare name word is "Pale" / "Bledý".

## Petr's solo playtest batch (2026-11-26; Petr's wishes, the numbers are Claude's unless Petr is named)

Petr could not win alone: enemies from the far side walked to the castle while he fought on the other. Spec of the
random items that come next: `docs/superpowers/specs/2026-11-26-random-items-design.md` (approved 2026-11-27).

- **Defence circle** (Petr: 1000). `rules.enemies.heroDefendRange` 1000: while the target hero stands within it of
  the castle, every enemy goes for him (`sim/enemy-ai.ts`); beyond it the siegers turn to the castle again. The
  autopilot keeps 150 inside the circle when it walks to a target beyond it (`sim/bot.ts`, `DEFEND_EDGE_MARGIN`).
- **Enemy strength follows the hero's level.** It grew with time before (x1 to x1.83 at the final boss) and with the
  phases' types. Now `rules.enemies.levelScaling` hp and damage +0.9 % a hero level (player 0's level; XP is
  shared), and `run.timeScaling.cap` is 1. A hero ends a run near level 95 since the packs were doubled twice, so the
  end is about x1.85 as before; a hero who levels faster meets stronger enemies. A first try at +1.5 % hp and +1 %
  damage on top of the time scaling made the end x4.4 hp: Gravecaller won 1 of 6 instead of 8 of 8.
- **Ranged reach x2** (Petr). `design/heroes.yaml` `attack.rangeScale: 2` on the five ranged heroes: Nightglaive 700,
  Gravecaller and Mistwarden 1200, Tidecaller 1300, Sparkshot 1400. 1200-1400 reaches about the top and bottom edge
  of the screen; Petr checks whether it shoots at enemies he cannot see.
- **Redcleaver** (Petr: two axes, much faster, splash). `attack: { cooldownScale: 0.45, strikes: 2, splash:
  { radius: 160, share: 0.5 } }`: an attack every 0.34 s, two blows each rolling its damage, every blow hits the
  enemies within 160 of the target for half (`sim/hero-splash.ts`).
- **Ultimates burst like Bone Stampede** (Petr). Beam Swarm, Rot Field and Drowned Lake: 10 / 11 bursts a second of
  30 / 67 (x spell power) within 275 / 350, as the Gravecaller's. Rot Field lasts 10 / 12 s (was 10 / 20).
- **Serpent wards** (Petr: x1.5 a level, with spell power). Damage 20, 30, 45, 68, 101 (design values 67, 150, 337,
  770, 1700 before the scaling), then spread over 10 levels: 20 ... 101, x spell power as before.
- **10 spell levels** (Petr: level 1 as now, the top as level 5 now). `design/scaling.yaml` `abilities.levels: 10`:
  data-build spreads every ability with more than 2 levels last (`tools/data-build/spread-levels.ts`, linear between
  the old levels; whole rows stay whole, shares keep 4 decimals, cooldowns 2). Ultimates keep 2 levels. With heroes at
  level ~95 there are enough cards for the longer climb.
- **Dash charges** (Petr). From level 20 the dash holds 3 charges; a spent one comes back after the 4 s cooldown, one
  at a time (`rules.hero.dash.charges`, `maxDashCharges`).
- **Blink, key F** (Petr: level 40, 10 s, a teleport to the mouse with area damage, not too strong).
  `rules.hero.blink`: at most 900 to the pointer, then 300 x spell power within 300 and a 0.5 s stun; it ends a dash
  and breaks roots. The aim travels in `TickInput.aimX/aimY` (whole world units from the hero), net protocol 4.
- **Tooltip** (Petr). The pointer on a cell of the ability bar or the passive row shows the spell's level, its text
  and its values against the next level (`client/ui/ability-tooltip.ts`).
- **Serpent Shaman** (Claude, after the autopilot lost 7 of 8 before level 5 once every enemy came for him): 2
  totems from level 1 (count 2, 2, 2, 3, 3 before the spread, cap 4, 4, 4, 6, 6) and `damageTaken` 0.75 like the
  other melee heroes (his reach is 125).
- **Balance** (autopilot, world 1 normal, mid gear, seeds 1-8): wins 20 -> 62 of 64 (table in `docs/STATUS.md`).
  The determinism case `w2-sand` plays the Gravecaller now (the Mistwarden of seed 11 fell before the storm).
  Digest `ff675613`.
- **Weather on the map** (Petr). Snow, embers, dust and fireflies stay on the ground when the hero walks: positions are
  world points wrapped into the box around the hero (`client/render/particles.ts`).

## Product (Petr)

- 2026-11-12 (Petr, after the first playtest of visual pass A): Serpent Totem and Wisp Ward share one shape. Both raise 1, 2, 2, 3, 3 wards a cast and keep at most 2, 4, 4, 6, 6 alive; a cast over the cap replaces the oldest ward, so the group moves to the fight. Reasons: the map's Wisp Ward count is 1, 2, 1, 2, 2 (level 3 raised fewer wards than level 2), and wards that stand still cannot be steered, so a large standing group (the totem's cap was 3 to 15) made little sense. The Serpent Totem cast is slower: 4.95 s on every level (design 15; the map has 5 to 15, in the game 1.65 to 4.95 s), the same as Wisp Ward. `design/abilities.yaml` got an optional top-level `cooldown: { design: [...] }` for this.
  - Serpent Totem damage 50 -> 60 (in the game 15 -> 18 a hit; Claude's tuning, Petr may change it): with the small cap, 50 won 1 of 5 test seeds and 75 won 15 of 15 on seeds 1-15. At 60 the Serpent Shaman wins 4 of 5 (9 of 15 on seeds 1-15), drops below 50 % HP in 4 of 5, castle of the won runs 26 %, level 17.6. Its `GAPS` entry in `sim/bot.test.ts` is gone: it meets the common bands. Open gap 1 is now only the Gravecaller.
  - Mistwarden: 3 of 5 wins (was 2), below 50 % HP in 5 of 5, castle of the won runs 66 %, above the common 60 % band; `GAPS` allows 70 % for it. Wisp Ward damage stays 93 (80 and 85 gave 3 and 0 wins of 5: the runs are chaotic, see open gap 2).
  - The other six heroes are unchanged.
- 2026-11-11 evening (Petr, after the result of phase 2b-2): Serpent Totem damage is halved (design 101 -> 50, in the game 30 -> 15 a hit) and Grave Grasp heals 75 % less (`healPerHit` 2.5, 5, 7.5, 10, 15; the map has 50 to 300). Measured on seeds 1-5: both heroes still win 5 of 5 and never drop below 50 % HP. Serpent Shaman: castle of the won runs 61 % (was 83 %), level 19.0, an idle run loses by 2:01. Gravecaller: castle 93 %, level 16.0, an idle run now loses by 2:38 (was 4:20; seed 1 at 2:08). The other six heroes are unchanged. Open gap 1 below stays open: the two need more than these cuts.
- 2026-11-11 (phase 2b-2, ring arena, enemy AI, four heroes; Petr chose the first four points after his playtest of 2b-1, the rest is the plan's choice):
  - why (Petr): 2b-1 was too easy, enemies mostly never reached him, and four heroes were too few. He chose +4 heroes (8 in all), the castle in the middle with packs from every side and the difficulty "hard"; the enemy AI was ours to design. Visual pass A moved behind this phase;
  - arena: 6000 × 6000, castle at (0, 0), the hero starts at (0, 500). Gates and lanes are gone; `arena.spawn` is the ring (`radius` 2400, `spread` 150). This replaces the spec's "castle in the south, gates in the north" (spec 3.2 is updated);
  - packs: every interval draws one random direction without trigonometry; a phase sends `packs` (1 to 3) at once, spread evenly around the ring (2 opposite, 3 at 120°). Each pack rolls its own size and role. The elites of a phase come with the first pack of its first interval;
  - behaviours: Shieldbearer and Captain `siege`, Scout `flank` (comes at 45° until 300 from the hero and always hunts the hero), Musketeer `skirmish` (backs off from the hero while it reloads when the hero is nearer than 0.6 of its reach; never from the castle), Chaplain `support` (follows its nearest ally of another behaviour within 600, holds at 250, flees a hero within 350; without an ally it walks on like `siege`), Lancer `charge`;
  - charge: aimed at a hero 300–700 away; 0.5 s windup (a red line warns), then a straight run in the locked direction at speed × 2.5 for at most 900; a touch deals the attack × the charge multiplier and ends it; cooldown 6 s; a stun cancels it; a hero who steps out of the line is missed;
  - Captain's aura: enemies within 400 of a living Captain (other Captains excepted) walk and hit × 1.25; auras do not stack;
  - arrows: a new pack shows an arrow on the edge of the screen for 4 s, red `0xd94a4a` for siegers and violet `0xb84ad8` for hunters;
  - new heroes (map sources only in `design/`): Mistwarden, Sparkshot, Redcleaver, Tidecaller, built only from spell kinds the simulation already had. `on_hit` gained a plain bonus (damage, chance, stun) next to `empower` for Searing Rounds and Stunning Tide. Script-backed values are in the `review` notes of `design/abilities.yaml`;
  - Gravecaller: `grave-grasp.healPerHit` is 10, 20, 30, 40, 60 (was 50 to 300).
- 2026-11-11 (phase 2b-2, tuning result of task 6, not Petr's choice):
  - targets per hero over seeds 1–5: the autopilot wins 2–4, an idle run loses within 2:30, the hero drops below 50 % HP in at least 4 runs, the castle of the won runs ends below 60 % on average, the average level is 10–18 and 700–1200 enemies come;
  - what the measurements showed first: Musketeers dealt most of the damage to the hero and the castle (they stand off and fire all the time), and the autopilot lost half of its runs around 2:30 for two reasons of its own: it took a random card at a level-up (often an attribute instead of a spell) and it retreated as far as the spawn ring;
  - autopilot (`sim/bot.ts`): it defends the castle (the enemy nearest to the castle within 1400, else the enemy nearest to the hero within 400, else its post 400 from the castle); **it takes the first spell card of an offer before an attribute**; it never goes farther than 2150 from its post; below 30 % HP it keeps 350 from every enemy; it sidesteps a charge that winds up within 700 and dashes when it can;
  - enemy numbers: damage multipliers Shieldbearer 0.5, Scout 0.3, Musketeer 0.32, Chaplain 0.65, Lancer 0.5, Captain 0.75 (of the map's damage); charge multiplier 1.5 (plan: 2); `scaling.yaml` enemy HP 0.35 (was 0.3) and speed 1.32 (was 1.22);
  - rules: castle 14000 HP (was 12000) with 1 % regeneration a minute (was 2); `xpFirst` 10 and `xpStep` 8 (was 7 and 4.5); packs 6–10, 8–11, 8–12 × 2, 10–14 × 2, 9–13 × 2 and 11–15 × 3; `hunterShare` as in the plan;
  - new heroes' spells against the first numbers of task 5: Wisp Ward 93 damage, Wailing Wave 933 / 4660, Mist Surge ticks × 0.6, Rocket Fan and Beam Swarm × 0.48, Cleaver Toss and Rot Field × 0.41, Riptide and Drowned Lake × 0.6, Crushing Wave level 1 400 (map 500);
  - result on seeds 1–5 (autopilot wins, runs with the hero below 50 %, castle of the won runs, average level, enemies | longest idle run): Stonehorn 2, 5, 17 %, 15.0, 759 | 2:29. Nightglaive 3, 5, 39 %, 17.6, 884 | 1:55. Mistwarden 2, 5, 56 %, 14.8, 780 | 1:54. Sparkshot 3, 5, 32 %, 17.4, 907 | 2:16. Redcleaver 3, 5, 53 %, 15.6, 804 | 2:39. Tidecaller 2, 5, 19 %, 17.6, 901 | 2:32. These six meet every target (the idle test plays seed 1; on other seeds the Redcleaver and the Tidecaller last up to 9 s longer than 2:30);
  - **open gap 1, two heroes are too strong:** Gravecaller 5 wins, never below 50 %, castle 93 %, level 16.0, idle up to 4:20. Serpent Shaman 5 wins, never below 50 % (Mending Tide heals at 60 %), castle 83 %, level 18.4. Nothing the plan let us tune reaches them (enemy HP × 1.45 with packs × 0.7 to 0.8 was tried: both still won every run). First trials of their own spells did not bring them into the band either (Gravecaller: all spell damage × 0.5, or Grave Grasp cooldown × 2.5 with Skull Ring cooldown × 2 and no heal; Serpent Shaman: Serpent Totem damage × 0.5 with Mending Tide × 0.5; each still won 5 of 5). They need a redesign, which is Petr's decision. The tests keep the level that is met (`GAPS` in `sim/bot.test.ts`);
  - **open gap 2, the targets are noisy:** a run is chaotic, so 5 seeds measure little. The numbers above were fitted to seeds 1–5. On seeds 6–15 the same build gives the autopilot (of 10): Stonehorn 1, Nightglaive 7, Mistwarden 7, Sparkshot 5, Redcleaver 9, Tidecaller 3. Read the balance as "about half of the autopilot runs are lost, mostly after 2:30", not as exact win rates. A steadier measure (more seeds, wider bands) belongs to the next balance pass;
  - not tried: `run.timeScaling`, `autocast` and hero stats, which the plan did not open.
- 2026-11-11 (phase 2b-1, swarms and enemy types; Petr approved the four marked points on 2026-11-10, the rest is the plan's choice):
  - types (Petr): the map's four humans with their numbers plus a runner and an elite as variants. Shieldbearer (Footman), Scout (runner, Footman), Musketeer (Rifleman), Chaplain (Priest), Lancer (Knight), Captain (elite, Knight). The elite is only bigger and has its own colour for now;
  - ranged attack (Petr): an instant hit like a hero's; the shot is only an effect. The only way to dodge is to leave the range;
  - length (Petr): 5 minutes, 6 phases of 50 s;
  - chaplain (Petr): heals wounded enemies in range, itself too: 8 HP × the time scaling, every 1 s, range 450, the most wounded target first. The map uses the default WC3 Heal (25 HP for mana); 8 ≈ 25 × 0.3, the factor of enemy HP;
  - variants: Scout HP ×0.5, speed ×1.5, size ×0.8, damage ×0.6. Captain HP ×3, damage ×1.5, size ×1.5, speed ×0.8. They multiply the map's numbers, then `scaling.yaml` applies. The Lancer keeps the map's speed (faster than the Shieldbearer); it is a tank by HP;
  - packs: one pack is one gate (gates alternate) and one role (hunters with the chance `hunterShare`). All appear at once in a square around the gate with the half side `gateRadius × max(1, √(size/8))`. The first pack comes at 2 s;
  - cap 150: a pack fills only the free slots, the rest is dropped and nothing is banked;
  - elites: the phase's Captains come with its first pack, ahead of the others. Elite rushes at 3:00, 6:00 … come with the rest of 2b;
  - XP: Shieldbearer 1, Scout 1, Musketeer 2, Chaplain 2, Lancer 4, Captain 12;
  - colours: Shieldbearer red `0xc23b3b`, Scout yellow `0xd8c84a`, Musketeer blue `0x3b7bd9`, Chaplain white `0xe6e6f2`, Lancer steel `0x7a8296`, Captain violet `0xb84ad8`. No orange;
  - performance: effect meshes are not uploaded to the GPU while they show nothing, the `?fps=1` overlay names the GPU, and the menu warns on software rendering (SwiftShader, llvmpipe, Microsoft Basic Render Driver or a fallback adapter).
- 2026-11-11 (phase 2b-1, tuning result, not Petr's choice):
  - targets per hero over seeds 1–5: the autopilot wins 3–5, an idle run loses, the hero drops below 70 % HP in at least 3 runs, the average level is 10–18 with the lowest hero at 70 % of the median or more, and 600–1000 enemies arrive;
  - changes against the plan's first numbers: `xpFirst` 7 and `xpStep` 4.5 (was 5 and 3), `hunterShare` ×0.8 in every phase (0.24 / 0.28 / 0.28 / 0.32 / 0.32 / 0.36), and the Chaplain's damage ×0.5 (its 600-range attack outranged every hero but one);
  - the autopilot changed too: a ranged hero now steps up to an enemy nearer than 800 that its base attack does not reach. Before, it stood on its post while shooters hit it, so the Nightglaive bot lost every run whatever the numbers were;
  - result (autopilot | idle): Stonehorn 4 of 5 won, level 17.0, in danger 5 of 5 | idle loses 5 of 5. Nightglaive 3 won, level 20.0, in danger 5 | idle loses 5. Gravecaller 5 won, level 16.0, in danger 0 | idle wins 5. Serpent Shaman 5 won, level 15.6, in danger 5 | idle loses 5. About 670–770 enemies a run;
  - **open gap:** Gravecaller never drops below 70 % HP and wins even an idle run, because Grave Grasp heals 50 HP per enemy hit from range 800. Phase numbers that would threaten it kill the other three heroes, and this phase was not allowed to change one hero's spell. The tests keep the level that is met (`sim/bot.test.ts`). The Nightglaive's average level (20.0) is above the 10–18 target. Both wait for Petr's decision (lower `healPerHit`, or leave it until the rest of 2b);
  - the run of 2a was 3 minutes with one type, about 360 enemies and level about 11; this entry replaces that pace.
- 2026-11-10 (phase 2a, heroes and abilities; Petr approved the plan):
  - scope: only heroes and their spells; the run stays 3 minutes with one enemy type, shop and more enemies come in 2b and 2c;
  - start and cards: the hero starts with the 1st signature spell; cards offer a new spell, a spell level, the ultimate and attributes. The ultimate can be learned from hero level 6 and its 2nd level from 12 (map: 10). Card rerolls come in 2d;
  - Nightglaive spell order: Falling Stars, Hunter's Focus, Swift Pace (an aura first would do nothing at the start);
  - ultimate: R casts it, T switches automatic casting (on at the start). A manual cast does not wait for the targeting condition;
  - dash: Space, 350 units in 0.15 s in the move direction (standing: the facing direction), cooldown 4 s, no invulnerability;
  - spell power: spell, totem and heal damage is multiplied by spell power (INT). Spells ignore armor; totem and copy attacks do not;
  - summons: enemies do not attack or block them and they vanish when they expire. Serpent totems: at most 3/6/9/12/15 by spell level, the oldest vanishes. New Shadow Sisters replace the old;
  - empowered totem: every 2.3 s the next basic attack is stronger, x (1 + 3) to x (1 + 10) (map: +300 to +1000 %);
  - Seismic Echo: every cast of another hero spell (also the empowered hit) causes a quake, 45-225 damage (the map's 150-750 x 0.3), stun 1-3 s, radius 350;
  - Soul Bolt: half the map number (500-10000, shipped 150-3000 after the 0.3 damage scaling), because the original deals half to enemies; homing, retargets in flight;
  - Grave Grasp: aims at the biggest cluster within 800 and heals the hero 50-300 per hit (from the map trigger);
  - Mending Tide: heals only the hero, below 60 % HP; it does not heal the castle (castle repair belongs to 2c);
  - Spirit Ward: hero and castle are invulnerable 10/20 s; cast automatically when the hero or an attacked castle drops below 35 % HP; it cannot be cast (also not with R) while a shield runs, and its cooldown starts when the shield ends;
  - Groundbreaker, Bone Stampede: around the hero; Groundbreaker once, Stampede for 10 s sends 20-30 bursts a second to random places within 1000-1500;
  - targeting: nova needs at least 1 enemy in radius; area and totems pick the densest cluster in range; bolt the nearest enemy; the cone aims at the nearest enemy per the spell data (not the move direction as in spec 3.3), width grows from 120 units to 300 (map);
  - ranged attack: the hit is instant like melee, the bolt is only an effect; bounce comes later;
  - looks: every hero is the robot in the hero's colour, no new models; real models come in a separate art plan;
  - ability kinds: 12 implemented of 14, including the new `on_cast`; `instant` and `chain` wait for a spell that needs them (2d).
- 2026-11-10 (phase 2a tuning, Task 8): `abilities.damage` = 0.3 in `design/scaling.yaml` (the map's ratios between spells stay). At tuning time the autopilot won 5/5 with every hero, 318-339 kills, average levels 11.2/10.0/7.2/9.6 (stonehorn, nightglaive, gravecaller, serpent-shaman). After the Spirit Ward rule from the final review the serpent-shaman wins 4/5.
- 2026-11-10: the autopilot holds the castle post within a leash and ranged heroes do not chase; chasing to one gate made it lose with Nightglaive and Gravecaller, so the bot was the wrong measuring stick, not the numbers. Balance is judged by at least 3 of 5 bot wins per hero.
- 2026-11-10: an ability kind without an updater fails at the first step of a learned slot (`sim: ability kind <kind> is not implemented`) and the cards skip such kinds. `createRun` itself never throws for it.
- 2026-11-10: hero colours (body colour, emissive tint): Stonehorn gold `0xd9a441` (`0x553300`), Nightglaive violet `0x9a5cff` (`0x3a1f66`), Gravecaller green `0x7fdc3a` (`0x1f4d2a`), Serpent Shaman teal `0x22c4e0` (`0x0f4a4a`). The tint alone left all heroes orange, so the model is recoloured.
- 2026-11-10: known gaps accepted for 2a: an idle run (no input) wins with Nightglaive, Gravecaller and Serpent Shaman, and Gravecaller's average level is 7.2. Both are left for phase 2b, which replaces the run, enemies and phases.
- 2026-11-10 (final review): Spirit Ward cannot be cast while a shield runs (auto or R), and on cast its cooldown is the shield duration plus the scaled cooldown, so the shield cannot be kept up without gaps (before, a forced cast at 70 INT made hero and castle immune for good).
- 2026-11-10 (final review): the Stonehorn ultimate is renamed from the map's ability name to `groundbreaker` (EN Groundbreaker, CS Zemělam) for the clean room; the map name stays only as `mapName` in `design/abilities.yaml`.
- 2026-11-10: on_hit abilities are armed one step after they become ready (hero combat runs before abilities), so the very first attack of a run is not empowered.
- 2026-11-06: Petr approved the phase 1 plan and gave blanket permission ("vše povoluji"). Work inside an approved plan, including the merge after a clean final review and green CI, goes ahead without asking.
- 2026-11-06 (tempo pass, after Petr's playtest "slow, few enemies, long cooldowns, boring"):
  - the pace comes from uniform multipliers in `design/scaling.yaml`, which data-build applies to every hero, ability and enemy: hero speed ×1.4, attack cooldown ×0.5, ability cooldowns ×0.33, enemy HP ×0.3, enemy speed ×1.22;
  - the autopilot tuning in `design/rules.yaml`: castle 12000 HP, spawn rate 1.2/1.8/2.4/3.0 per second, `hunterShare` 0.2 in every phase, `xpFirst` 5, `xpStep` 3. That gives about 360 enemies a run, level about 11, and 4 of 5 autopilot wins;
  - the freeze on hero and progression values is lifted: tests set or derive those values themselves;
  - the run also gained knockback, damage numbers, a death pop, camera shake and synthesized sounds.
  This replaces the entry below.
- 2026-11-06 (phase 1, Task 8, superseded): the first balance is a tuning result, not Petr's choice. To make the autopilot win most seeds and an idle run lose, castle HP went from 3000 to 10000 and the spawn rate to 0.18/0.22/0.26/0.30 per second (×0.4). Only `castle` and `phases` may be tuned without touching tests; the `hero`, `progression`, `run` and `arena` values are quoted by tests.

- 2026-11-04: Two Stonehorn abilities were renamed: `cleaving-blows` → `enhanced-totem` and `concussion` → `seismic-echo`. Only the names changed. Their real map mechanics wait for phase 2: an empowered next attack every 7 s, and the hero's spells stunning and dealing bonus damage.
- 2026-11-04: Phase 0 was accepted on fps measured on Petr's laptop (see `docs/STATUS.md`).
- 2026-11-04: The repository is public. Map identifiers and names appear only in `tools/`, `design/` and `docs/`, never in anything shipped to players.
- 2026-11-04: Enemies arrive in a continuous flow, with no waiting between waves. The game pauses only for a level-up choice and in menus.
- 2026-11-04 (design approval):
  - free public game, a clean remake without Blizzard assets, names or texts;
  - hybrid of castle defense and survivors;
  - runs of 15–20 minutes;
  - RPG progress: items and recipes inside a run, plus persistent unlocks (heroes, talents, account perks);
  - solo with an AI ally first, co-op later (that is why the simulation is deterministic);
  - low-poly 3D with a top-down camera, desktop browser with WASD and mouse;
  - TypeScript, Three.js and Vite.
- Workflow: spec → one plan per phase → subagent-driven execution task by task. Petr approves each plan and each merge to `main`.
- Skills: the map-data skill (`xhero-map-data`) is saved; the project development-rules skill follows the approved phase 1 plan.

## Engineering

- Blender hero build (2026-11-29, stage 1 of the Blender heroes plan, Claude's choices): Blender imports the KayKit
  character, keeps parts and clips and exports a GLB with all actions (`export_animation_mode` ACTIONS, no Draco);
  the trimming stays in TypeScript (`tools/assets-build/glb-passes.ts`, shared with the KayKit cut: helper and
  static tracks dropped, resample, simplify to the 5000 triangle budget), so both paths give the same kind of file.
  The check recipe `knight` gives 4993 triangles and 362 kB against 371 kB of the KayKit cut, the same 41 joints and
  4 clips, and plays in the game. Scripts never call `read_homefile` (it breaks the context of a live Blender);
  `lib/scene.clear_scene` empties the file through `bpy.data`.
- Blender hero bodies (2026-11-29, stage 2, Claude's choices): every part is a low-poly shape on one bone with weight 1
  (no automatic weights: hard plate must not bend), joints hidden by overlapping parts (pauldrons, elbow and knee
  cops); all parts and the weapon (on `handslot.r`, placed like the KayKit two-handed sword) are one skinned mesh with
  one material, a 32 x 32 palette of 8 px cells (up to 16 colours, `Closest`), metallic 0 and roughness 0.5 like
  KayKit. The mesh is rebuilt in a fixed order before export (`Builder.canonical`): bmesh bevel orders new elements by
  memory address, so the GLB bytes changed from one build to the next. Stonehorn: 1946 triangles, 225 kB.
- Blender heroes in the game (2026-11-29, stage 3, Claude's choices): a hero model has exactly one source, the KayKit
  manifest or `tools/blender-build/models.ts` (the asset test enforces it). `npm run blender:build -- <id>` of a
  listed model writes `assets/models/<out>` and its license row (author "Defense Webgame", license "own work; rig and
  clips CC0 1.0", source URL the KayKit rig file); a row with the same sha256 stays with its date. `assets:build`
  keeps the rows of the Blender models.
- Blender heroes, all of them (2026-12-04, stages 5-6, Petr: "all heroes, roughly"; the looks are Claude's): every
  hero is a Blender model of our own on the KayKit Knight rig and clips; looks follow the spells (bull-headed
  Thunderhoof, lion Ironroar, fox Arcfang, lizard Emberclaw, dwarf Stonebeard, ice brute Rimebreaker, ...). Shared
  parts live in `tools/blender-build/lib/kit.py`; a palette has `black` and `white` plus at most 14 colours of the
  hero. Weapons are built in the hand slot's item frame (+Z along the weapon, +Y up; the same for both hands);
  shields face forward (item +Z). Galestrider fights with fists: Punch is `Unarmed_Melee_Attack_Punch_A`.
- Hero weapons (2026-12-04, Petr: "more striking and showy rather than bigger, at most 20 % bigger"): weapons live
  in `tools/blender-build/lib/weapons.py`, scaled 1.2 around the grip; blades are flat outlines with a bright `edge`
  colour (a third base palette colour) around a darker core, plus glowing rune lines, gems, studded rims, wrapped
  grips, ribbons on hammers, axes and staffs, and a ring of floating sparks around orb, crystal, sun, antler and
  skull staff tops.
- Emberclaw (Petr, 2026-12-04): ember hands instead of a crossbow: two molten fists (magma bands, glowing claws, a
  ball of flames all round so they burn in any pose); Punch is `Spellcast_Shoot` (he throws fire from his hands).
- WebGPU on SwiftShader (2026-11-29, Claude's investigation): the project `webgpu-swiftshader` picks ANGLE's backend by
  host in `playwright.config.ts`: `--use-angle=swiftshader` (GL) by default and on the GitHub runner,
  `--use-angle=vulkan` in the Claude Code cloud container (`CLAUDE_CODE_REMOTE` is set); `PW_ANGLE` overrides it.
  Each host drops the WebGPU device at the run's second frame with the other backend, reason "destroyed" (in the
  container the GPU process cannot create the canvas swap-chain image, `SharedImageBackingFactory ...
  WebgpuSwapChainTexture`; even a page that only clears a WebGPU canvas loses it). Installing Mesa's Vulkan drivers
  in the container changes nothing, so the cause lies in the host, not in a driver package. three.js ignores that
  reason, the game kept counting frames with nothing drawn, and only the first new mesh after the loss threw
  (`createBuffer ... mappedAtCreation`, "Instance dropped in popErrorScope"): it looked like Gravecaller's spells or a
  phase 10 crowd, but any hero crashed at the first enemies. Not our resources: buffer, texture and pipeline counts
  stay flat during a run. `reportDeviceLoss` (`client/render/gpu.ts`) logs every device loss as a console error, so
  an e2e test fails at once with the real cause.
- Co-op loop (Petr's net test, 2026-11-21): the co-op client steps the sim on a timer that browsers do not throttle (a Web Worker), not on `requestAnimationFrame`, and catches up to the wall-clock step target as far as inputs are ready; drawing stays on `requestAnimationFrame`.
- Multiplayer spike (2026-11-20, Claude's choices): the determinism matrix (`client/determinism/matrix.ts`, digest `73372c52` at `3d48341`) is the regression test of the multi-hero refactor: a step that must not change the one-player game keeps the digest, and the hash must mix the same values in the same order for one player. `stateHash` covers every field that can change a later step; `prevX/prevY`, constructor tables, the event buffer and the spatial grid stay out.
- Co-op networking (spike): deterministic lockstep, `INPUT_DELAY = 3` steps (100 ms), a hash exchange every 30 steps, a ring of 256 steps per player; `peerjs` 1.5.5 (MIT, exact) with the PeerJS cloud signalling for now; network code only in `client/net/` and `client/net-spike/`, importing the sim only through `sim/index.ts`.
- The spec outranks a plan. The fps gate is "roughly 60 fps with 150 enemies" (spec), not "≥ 60" (phase 0 plan).
- Push the feature branch after every reviewed task, because the container can restart; merging to `main` waits for Petr.
- `mapName` stays in `design/*.yaml` for looking objects up and never reaches `data/generated`.
- The `data/generated` guard lives in `data/generated.test.ts`.
- To find values held in GUI triggers, read the whole trigger, not just the functions it names.
- data-build validates everything before it writes; a failed build writes nothing.
- Abilities whose map mechanic has no matching param get zero design params until they are ported.
- E2E render check: the overlay is hidden and the luminance stddev must exceed 2.5 (an empty scene gives 0.39). At n=600 the test compares frame counts over 10 s.
- Final whole-branch reviews run on the most capable model available. Fable needs usage credits, so they ran on Opus.
- Phase 1 plan: the revised version (2026-11-06) replaced the first draft in commit f193a3f.
- Simulation determinism: no transcendental `Math` functions or `**` in `sim/`, because their results may differ between JS engines and co-op needs identical runs. The repo guard enforces it.
- Simulation tests set every rule value they assert on, so balance tuning cannot break them.
- Event fields are fixed by the table in the phase 1 plan (Task 3). The client depends on them.
- Commits use `Claude <noreply@anthropic.com>`, because the environment's signing check requires it (2026-11-06).
- Enemy models may have up to 3000 triangles instead of 2000 (2026-11-11, visual pass A Task 2). The KayKit skeleton characters use a palette texture, so nearly every edge is a UV seam and meshopt stops at about 1800 triangles for the body alone (error 0.16, repeated passes); with weapons the shieldbearer stays at 2451. Heroes meet 5000 easily. All six enemies build at 2982-2997 triangles; check skinning on the screenshots of Tasks 3 and 4.
- Blob shadows: centre opacity 0.6 and diameter 1.6 x collision (the plan said 0.35 and 1.1; changed 2026-11-11, visual pass A Task 6, because the dusk ground and the taller figures hid them). The ward circle grew by the same ratio.
