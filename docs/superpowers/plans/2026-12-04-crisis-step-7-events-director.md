# Crisis step 7: more crises, the director picks them, the rest of the director (2026-12-04)

> Petr, 2026-12-04: "Chtěl bych pokračovat ve vývoji, hlavně další eventy a dodělat directora". Sources: the ideas
> backlog `docs/superpowers/specs/2026-12-03-crisis-ideas-events.md` (items 2, 5, 6), spec section 3 "Krize" (at most
> one main crisis, each with a warning, a decision, a failure and a recovery), batch 4 plan "Stage 6" (elite affixes,
> boss modifiers, combined attacks, difficulty rules). Branch `claude/crisis-step-5-crises` (PR #69 grows).
> Standing rules: no loss at 50 inside, the castle keeps 10 000 hp. Numbers are Claude's [tune] unless noted.

**Goal:** a run meets five kinds of crisis instead of a fixed three, the director decides when the next one comes
(in a peak, never when the team is in trouble), and a dominant team meets tougher elites and bosses.

## Rules

### The director picks the crises (replaces `rules.crises.schedule`)

| rule | value |
|---|---|
| pool | caravan, ram, saboteurs, portal, ritual; each with a weight and `fromSeconds` (caravan 240, ram 240, saboteurs 300, portal 420, ritual 480) |
| when | a pick happens when the director enters a peak, or when `overdueSeconds` **200** passed since the last crisis started (or `firstSeconds` **240** since the run began); never while a crisis runs or is warned, never in a relax or over stress 0.6 (as today, at most 60 s held), never later than `lastSeconds` **880** (the finale is at 1000) |
| gap | at least `gapSeconds` **100** between two starts |
| kind | weighted from the run rng among the kinds whose `fromSeconds` passed; never the same kind twice in a row |
| the choice | once a run: the first pick after `choiceSeconds` **560** is the ram and the caravan at once (east / west), as today |
| warning | 15 s, as today |

### Saboteurs (backlog 5)
- **Warning:** "Saboteurs are coming for the N and E gates". Two groups of **3** at two different gates (drawn), at
  the spawn radius on the gate's axis.
- **Units:** the phase's common foot (its spawn table), hp x**1.5**, walking x**1.5**; they ignore heroes and go for
  their gate's barricade (the castle once it is broken).
- **Failure:** a saboteur that reaches its target blows up: **40 %** of the barricade's max hp (three break a full
  gate), or **300** to the castle; it dies without a kill.
- **Done:** when all six are gone; success when none blew up: **120 gold** to every player and an item.

### Portal (backlog 6)
- **Warning:** "A portal opens beyond the N gate". A portal keeper (the phase's elite, hp x**5**, stands still) at
  **2000** on a gate's axis, with **3** heavies.
- **Pressure:** every **12 s** the portal sends a pack of the phase's common foot toward the walls: **3** + the packs
  sent before (it grows while ignored).
- **Done:** keeper killed: **200 gold** to every player and an item. Not killed in **120 s**: the portal closes by
  itself, no reward (the failure was the packs).

### Ritual (backlog 2)
- **Warning:** "A necromancer begins a ritual beyond the W gate". A necromancer (the phase's elite, hp x**4**, stands
  still) at **1900** on a gate's axis, with **4** heavies; the ritual takes **45 s** (shown in the HUD).
- **Failure:** at the end the necromancer leaves (gone, no kill) and **10** risen dead (the phase's common foot) rise
  inside the wall on a circle of **600** round the castle: the walls do not stop them.
- **Done:** necromancer killed in time: **150 gold** to every player and an item.

### The rest of the director
- **Elite affixes** (`sim/elite-affixes.ts`): an elite spawned in a peak while dominance > **0.8** gets one affix
  (run rng): **swift** walking x1.35; **armored** takes x0.6 damage; **vampiric** heals 50 % of the damage it deals;
  **explosive** on death a warning circle of **180** for **1.2 s**, then **20 %** of a hero's max hp to each hero
  inside it. The HUD's enemy bar and a coloured ring show the affix.
- **Boss modifiers** (`sim/boss-modifiers.ts`): when the team's gear is high (the average power of the worn items
  over **0.6** of the top, read once at the start) every boss gets one (run rng): **enraged** damage x1.2, walking
  x1.15; **shielded** a shield of **15 %** of its hp taken first, regrown **20 s** after it broke; **summoner** calls
  **4** of the faction's foot beside it every **15 s**.
- **Pincer (co-op, 2+ players):** in a peak the packs of an interval come from two opposite sides (a single pack is
  split in two halves).
- **Difficulty** (`rules.difficulty.levels.<id>.director`): Insane: affixes on every elite from phase 1 (no dominance
  needed), peaks last x1.25; Hell: also boss modifiers always.
- **Not in this step:** the relax merchant (needs a shop screen: its own plan, Petr decides whether he wants it).

### Autopilot
- Goes for a saboteur within 900 of its target gate (like the ram). The keeper and the necromancer: in co-op the
  last player goes out; solo when nothing is inside and the hero has over 50 % hp.
- Caravan: a new rule tried with `sim:run` (escort while the director's stress is under 0.4); kept only if it saves
  caravans without losing more runs.

## Code
- `design/rules.yaml` `crises { warnSeconds, firstSeconds, gapSeconds, overdueSeconds, lastSeconds, choiceSeconds,
  pool[], ram, caravan, saboteurs, portal, ritual }`, `director { affixes, bossModifiers, pincer }`,
  `difficulty.levels.*.director`; schema, test data, `data/generated/rules.json` (1:1 copies).
- `sim/crises.ts` keeps the director's pick, the warning and the dispatch; `sim/crisis-saboteurs.ts`,
  `sim/crisis-portal.ts`, `sim/crisis-ritual.ts` one per crisis; `CrisisRole` gains Saboteur, Keeper, Ritualist (no map names in the code).
  A standing crisis unit does not move (enemy-ai). Events `CrisisWarning / Start / Done` carry the new kinds.
- Client: `client/ui/crisis-hud.ts` (news and status lines, English), `client/render/crisis-view.ts` (a portal ring,
  a ritual circle with its timer, saboteur marks), `window.__game.crises`.
- Tests per crisis (start, pressure, failure, success paid once, nothing after the end), the director's pick (never in
  relax, gap, never twice in a row, choice once), affixes, modifiers, pincer. Digest after each sim commit.

## Tasks (one commit each, `npm run check` before each push)
1. The director picks the crises (pool, gap, choice once); digest.
2. Saboteurs (sim, autopilot, client); digest.
3. Portal (sim, autopilot, client); digest.
4. Ritual (sim, autopilot, client); digest.
5. Elite affixes; digest. 6. Boss modifiers and difficulty rules; digest. 7. Pincer; digest.
8. Autopilot caravan attempt; `sim:run --gear mid` before / after; DECISIONS, STATUS (Petr's checks), NEXT.

## Step 7b: the obelisk (backlog 19) and the co-op saboteur split (Petr, 2026-12-04: "Pokračuj")

### Obelisk (a chance, not a threat)
- **Warning:** "An old obelisk wakes: light its three rune stones for a blessing". Three rune stones outside, one on
  each gate's axis at **1900** from the castle.
- **Activation:** a living hero within **120** of a stone fills it in **5 s** (more heroes do not speed it up); with
  nobody there the fill stays. Each stone, once lit, calls a pack of **4** of the phase's heavies beside it.
- **Done:** all three lit within **75 s**: **100 gold** to every player and an item, and the blessing for **90 s**:
  the heroes deal **x1.25** damage and the barricades take **x0.5** damage. Not in time: the stones go dark, nothing
  else (no penalty).
- **Autopilot:** like the sortie (co-op the last player, solo nothing inside and over half hp): walks to the nearest
  unlit stone and stands there.
- Code: `sim/crisis-obelisk.ts`, a pool row (`fromSeconds` 360), `rules.crises.obelisk`, HUD lines, three rings with a
  fill arc in `client/render/crisis-view.ts`.

### Saboteurs in co-op
- The autopilot splits: an even player takes the first group's gate, an odd one the second's (the other when his own
  is clear).

## Step 7c: refugees, nest, thieves (Petr, 2026-12-04: "Obchodníka nedělej, pokračuj s vývojem dalších krizí")

No relax merchant (Petr). Three more crises from the backlog, each unlike the others:
- **Refugees (14):** 5 villagers (200 hp) walk by themselves from 2600 to a gate at 70/s; 2 x 3 heavies 400 farther
  out go for the nearest walking one. 40 gold per saved one to every player; 3+ saved: an item and workers (repairs
  x0.5 price and time for the rest of the run). Unguarded about 1 of 5 arrives.
- **Nest (24):** a standing brood mother (elite x4) at 2000 with 3 heavies hatches 3 hunters (they go for the heroes)
  after 14 s, each brood 1 s sooner, down to 6 s. No time limit: it stays until killed (150 gold, an item); after
  60 s it no longer holds other crises back; never two nests at once.
- **Thieves (18):** at the start every player loses 25 % of his gold (at most 250); 4 carriers (common foot, hp x3,
  walking x0.35) run from 1700 outside a gate to 2900 and vanish; each caught gives every player his part back x1.2.
  All caught: done (an item).
- Pool rows: refugees from 300 s, thieves 360 s, nest 540 s (weight 1). Autopilot: sorties (the same terms) to a
  thief, to the pursuer nearest a walking refugee, and to the nest's mother.
