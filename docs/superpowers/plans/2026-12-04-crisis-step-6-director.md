# Crisis step 6: the intensity director, core (2026-12-04)

> Source: batch 4 plan `2026-11-30-petr-batch-4.md`, "Stage 6: Intensity director" (approved there), fitted to the
> crisis rebuild: crises (step 5) take the place of that plan's "map events". Branch `claude/crisis-step-5-crises`
> (PR #69 grows; Petr merges when he likes). Standing rules: no loss at 50 inside, the castle keeps 10 000 hp.

**Goal:** the run breathes: build-up, peak, relax. The director reads how the team is doing once a second and makes
packs bigger in a peak, sparser in a relax, and holds back rushes and crises while the team is in trouble.

**Not in this step** (later, each its own task): elite affixes, boss modifiers, combined co-op attacks, the merchant
of the relax, difficulty-specific director rules.

## Rules (`rules.director`; numbers from the batch 4 plan, [tune] where mine)

| rule | value |
|---|---|
| when | once a second; not in the Lab, not in the finale (the director stays `build` there) |
| stress 0..1 | max of: 1 - the lowest living hero's hp share; (1 - castle hp share) x 1.5; enemies alive / maxAlive; enemies inside the wall (weighted, `walls.inside`) / **50** [mine: the old loss line]; +0.2 for 3 s after a hero falls; smoothed `stress += (target - stress) x 0.2` |
| dominance 0..1 | kills of the last 20 s / enemies spawned in them (clamped 0..1) x (1 - stress) |
| states | `build` -> `peak` when dominance > 0.7 for 15 s, or 120 s after the last peak at the latest; `peak` lasts 20-35 s (run rng), then `relax` 15-25 s, then `build`; `relax` at once when stress > 0.75 |
| peak | pack size x **1.3**; each pack but the first gets one more elite with chance **15 %** |
| relax | pack interval x **1.8**; a due rush waits until the relax ends |
| crises | a scheduled crisis is warned only while the state is not `relax` and stress <= **0.6**; it waits at most **60 s** [mine] |

## Code

- `design/rules.yaml` + `data/generated/rules.json` + `data/schema/rules.ts`: optional `director` block (missing: no
  director, everything as before).
- `sim/director.ts`: `DirectorState` (typed: state, stress, dominance, until, dominant seconds, last peak, kills and
  spawns per second for 20 s in ring buffers, hero-down timer), `updateDirector(run)` after `updateWalls` in `Run.step`;
  `directorPackScale`, `directorIntervalScale`, `directorEliteChance`, `directorHolds(run)` (rush, crisis).
- `sim/spawner.ts` (pack size, interval, extra elite), `sim/timeline.ts` (a rush waits in relax), `sim/crises.ts`
  (the warning waits).
- Client: `window.__game.director = { state, stress, dominance }`; `tools/sim-run` prints the share of time in each
  state.
- Tests `sim/director.test.ts`: a hero at 20 % hp -> relax within 2 s; an idle immortal hero who kills nothing reaches
  peak by the 120 s rule; a relax lasts 15-25 s; a peak scales packs; same seed, same state timeline; a crisis waits in
  relax. Digest. `sim:run --gear mid` before / after, time share per state (target build 55-65 %, peak 20-30 %,
  relax 15-20 %).
