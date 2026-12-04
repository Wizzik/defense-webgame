# Next

Updated: 2026-12-04. The crisis rebuild (spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`) is at step 2. Step 1 (pace and Lab) is merged (PR #65);
step 2's Task A (quick fixes) is built and the four hero designs wait for Petr.

## Current step: 2, Heroes
Plan `docs/superpowers/plans/2026-12-04-crisis-step-2-heroes.md`. Branch `claude/crisis-step-2-heroes`, draft PR #66
(not merged; merge only at Petr's word). Task A done (Wisp Ward = Serpent Totem, summon target priority, Shuriken
Lane for Mirrorblade, Stonehorn cleave; digest `2b51f2b4`). Tasks B (Stonehorn) and C (Frostweaver, Arcfang,
Gravecaller) not started.

## Waiting on Petr
- **His approval of the four hero designs** (plan section 1, Czech). No hero-mechanic code before it. If he changes a
  design, rewrite that section first.
- His playtest of step 1 (pace, Lab; `docs/STATUS.md`, Crisis step 1) and of Task A (STATUS, Crisis step 2, checks 1-4).
  A pace or enemy-count change he asks for comes before step 2's balance.
- The tag `classic-2026-11-30` is not pushed: it needs his explicit word.

## Next actions
1. When Petr approves: Task B, Stonehorn's "Otřes" (plan section 3): new `sim/status.ts` (per enemy slot
   `Uint16Array` ticks of shaken, no allocation), set by his stuns (`sim/abilities/line.ts`, `sim/abilities/echo.ts`
   via `stunEnemy` in `sim/combat.ts`), +50 % from his attack and Seismic Echo on shaken, Groundbreaker
   (`sim/abilities/nova.ts`) +100 % per shaken in its radius; data in `design/abilities.yaml` + generated json
   (skill `data-change`). TDD; Lab before / after (both builds); `npm run sim:run -- --hero stonehorn --seeds 1-20`
   with and without `--gear mid`; digest; DECISIONS; STATUS links.
2. Petr plays Stonehorn; then Task C one hero per commit (Frostweaver chill stacks / freeze, Arcfang mark,
   Gravecaller souls and skeletons as a new ally kind in `sim/allies.ts`).
3. After the four: tell Petr, ask for a merge of PR #66.

## Read only these
- The plan `docs/superpowers/plans/2026-12-04-crisis-step-2-heroes.md` (short).
- `sim/abilities/line.ts`, `sim/abilities/echo.ts`, `sim/abilities/nova.ts`, `sim/combat.ts` (`stunEnemy`,
  `damageEnemy`), `sim/hero-splash.ts`; the rows of `rock-rupture`, `enhanced-totem`, `seismic-echo`, `groundbreaker`.
- Lab from a script: `measureLab` in `sim/lab/measure.ts` with `gameData()` of `sim/testing/game-data.ts`; run it with
  `npx tsx` from a file inside the repo (scratchpad files cannot resolve `node_modules`), then delete the file.

## Known problems
- Generated json rows written in the cloud (pace row of `rules.json`, Wisp Ward, Stonehorn splash, Shuriken Lane,
  Mirrorblade power, `audio.json` rename): Petr reruns `data:build` and `audio:build` locally to confirm.
- Shuriken Lane carries 17-21 % of Mirrorblade's damage, below the plan's 25-40 %: a stronger lane made him win too
  often; Petr may want it retuned after playing.
- Tests that use Stonehorn as a plain melee hero delete his splash (`sim/hero-combat.test.ts`, `sim/hero-bounce.test.ts`,
  `sim/gear-effects.test.ts`, `sim/abilities/on-hit.test.ts`).
- Lab minors left open (DECISIONS, Crisis Lab).
- `docs/STATUS.md` is ~515 lines; Petr has a local change that shortens it, not on GitHub: do not shorten it again,
  ask him to push it.
