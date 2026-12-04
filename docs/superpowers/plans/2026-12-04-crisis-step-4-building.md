# Crisis step 4: building and towers (2026-12-04)

> Spec: `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, section 3 "Barikády a věže" and 7; roadmap
> row 4 of `2026-12-03-crisis-rebuild-roadmap.md` (done when it works in co-op with no double gold charge). Branch
> `claude/crisis-step-4-building` from `claude/crisis-step-3-walls` (PR #67, not merged); draft PR based on it.
> Petr's standing rule: no loss at 50 inside for now, the castle keeps 10 000 hp.

**Goal:** heroes repair the barricades for gold and build one tower beside each gate (Frost, Lightning or Ballista,
chosen once per spot for the run). Building takes time and a living hero standing at the spot; more heroes build
faster. Everything is an input of the sim, so co-op stays in lockstep and a job is paid once.

## Rules (from the spec; numbers marked [tune] are mine and change after Petr plays)

| rule | value |
|---|---|
| sites | per gate: its barricade (step 3) and one tower spot beside it, inside the wall (`map.castleWall.towerSpots`, world 1: (220, 520), (520, -220), (-520, -220)) [tune] |
| at a site | a living hero within `reach` of the site's edge (barricade: its radius + 120; tower spot: 60 + 120) [tune] |
| start a job | the input's Repair bit (key E) at a barricade, or a tower bit (Z Frost, X Lightning, V Ballista) at an empty tower spot; the starter pays the whole price at once from his own gold; without the gold nothing happens |
| one job per site | while a job runs at a site, further presses there do nothing: two players pressing in one step are taken in player order, so only the first pays (the "no double charge" rule) |
| progress | every step: `speed / (seconds x 30)`, speed by the count of living heroes at the site: 1 / 1.6 / 2 / 2.3 (a fallen hero does not count; a hero in his co-op choice time counts, as in revive) |
| nobody there | the progress stops; after 10 s alone it decays by 5 % of the job a second [tune] down to 0; the job stays paid and resumes when somebody comes back (no refund, no loss of the payment) |
| repair | possible when the barricade misses at least 10 % of its max hp (broken or damaged); price `ceil(250 x missing share)` [tune], time `max(1, 4 x missing share)` s [tune] (both from the moment it starts); done = full hp; a broken barricade stays open until the repair is done, then enemies in its circle are pushed out as by a standing one; enemies may keep hitting a damaged one meanwhile |
| towers | Frost 400 gold / 6 s, Lightning 500 / 6 s, Ballista 500 / 7 s [tune]; once built a spot keeps its kind for the run; no selling, no levels, towers cannot be hurt (later steps) |
| Frost | every 1 s: the enemy nearest to the tower within 450; 30 damage, and every enemy within 160 of it is slowed 40 % for 2 s [tune] |
| Lightning | every 1.2 s: the nearest enemy within 450 for 60, then jumps to 3 more (each the nearest not yet hit within 220 of the last), x0.8 a jump [tune] |
| Ballista | every 2 s: the enemy with the most hp within 600 for 350, ignores armor [tune] |
| armor | Frost and Lightning are reduced by the target's armor like an ally's hit; Ballista is not |
| tower damage | x (1 + enemies.levelScaling.hp x (hero level - 1)), the same scale as a new enemy's hp, so a tower keeps pace (framework: towers scale with the run, not with gear) |
| damage source | source 2 (no knockback, no lifesteal), credited to nobody's damage meter |

## Code

- `design/rules.yaml` new `build { reachMargin, teamSpeed, decayAfterSeconds, decayPerSecond, repair { cost,
  seconds, minMissing }, towers { frost, lightning, ballista } }`; `design/worlds.yaml` world 1
  `map.castleWall.towerSpots`. Schemas, test data, generated json by the data-build rule (1:1 copies).
- `sim/input.ts`: `InputAction.Repair = 32`; the tower kind in bits 64-128 (`towerBits(kind)`, `inputTower(actions)`:
  0 none, 1 Frost, 2 Lightning, 3 Ballista). The net ring stores actions as `Uint8Array`; the protocol accepts 0-255
  and its version goes 8 -> 9.
- `sim/build.ts`: `BuildState` (typed, one job per site: kind, progress, payer, idle ticks; sites 0..n-1 barricades,
  n..2n-1 tower spots), `applyBuild(run, p, input)` after applyActions, `updateBuild(run)` after updateRevive; events
  `BuildStart`, `BuildDone`. The hash mixes the jobs' progress and the towers.
- `sim/towers.ts`: the built towers shoot (`updateTowers`, after updateAllies); events `TowerShot` (kind, from, to).
- `sim/bot.ts`: with nothing urgent (after the revive walk), the autopilot walks to a site that needs work and presses:
  a barricade below 50 % first, then a tower spot (kind by gate: N Lightning, E Frost, W Ballista); it keeps a chest
  in mind (builds only with gold for both, or when a barricade is broken).
- Client: a ring at each site (grey idle, green while building, its progress as an arc), a tower model per kind (built
  from simple shapes), shot lines; the HUD prompt near a site ("E: repair 120 g", "Z Frost 400 · X Lightning 500 ·
  V Ballista 500"); keys E, Z, X, V; `window.__game.build` (jobs, towers).

## Tasks (TDD, one commit each, `npm run check` before each)

1. Data: rules `build`, world 1 tower spots, schema, test data, generated json.
2. Sim: input bits, `sim/build.ts` (start, pay once, team speed, decay, repair), tests incl. two players in one step.
3. Sim: `sim/towers.ts` (three kinds), tests; digest.
4. Autopilot; `sim:run --gear mid` before / after (seeds 1-3, the four step-3 heroes).
5. Client: keys, protocol 9, rings, towers, shots, HUD prompt, `window.__game.build`; e2e.
6. DECISIONS, STATUS (what Petr checks), NEXT.

## Not in this step
Pings (Danger, Defend, Assist, On my way, Retreat, Repair: moved to step 5, where the crises give them a target),
tower levels and upgrades, towers that can be hurt, the hold-to-confirm ping of the framework (the price shows in the
prompt instead), traps, selling; crises (step 5).
