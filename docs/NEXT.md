# Next

Updated: 2026-12-04. The crisis rebuild (spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`): step 1 merged (PR #65); step 2 reduced, PR #66 (not
merged); step 3 (walls) done on `claude/crisis-step-3-walls`, draft PR #67 based on #66 (not merged; merge only at
Petr's word; rebase onto `main` once #66 merges). Next: step 4.

## Petr's order (2026-12-04)
Walls (step 3, done), then building and towers (step 4), crisis events (step 5, all of them in time), the event
director (batch 4 stage 6); each its own plan, branch and draft PR. No hero core mechanics for now.
Mid-step 3: "Ta prohra při 50 - to nedělej zatím, nech tam hrad s 10 000 hp": the castle keeps 10 000 hp and the
inside count is only shown (DECISIONS, Crisis step 3). Do not build the loss at 50 until he says so.

## Current step: 4, Building and pings
Roadmap row 4: three tower spots, repairs; done when it works in co-op with no double gold charge. No plan yet.
Branch: `claude/crisis-step-4-building` from `claude/crisis-step-3-walls`.

## Waiting on Petr (nothing below blocks step 4)
- Playtest of steps 1-3 (STATUS, sections Crisis step 1, 2, 3, with links); step 3 asks whether 20 000 per barricade
  and 10 000 for the castle feel right until repair comes.
- The tag `classic-2026-11-30`: not pushed, needs his explicit word.

## Next actions
1. Write `docs/superpowers/plans/2026-12-04-crisis-step-4-building.md` from the spec's section "Barikády a věže":
   repair of a broken (or damaged) barricade for gold while a hero stands by it, cheaper than new; one tower spot by
   each gate (Frost / Lightning / Ballista, chosen once a run); build 5-7 s only while a living hero stands there,
   team speed 1 / 1.6 / 2 / 2.3, stops when he leaves and decays slowly after 10 s; no selling; the starter pays.
   It must be an input (`sim/input.ts`) so co-op stays in lockstep. Tell Petr in Czech what the plan does.
2. Build it: sim first (`sim/walls.ts` holds the barricades; towers in a new `sim/towers.ts`), digest, then the
   client (a ring and a progress bar at a spot, a key to build / repair), the autopilot repairs and builds
   (`sim/bot.ts`), `sim:run --gear mid` before / after (step 3 numbers in STATUS), e2e.
3. Then step 5 (spec "Krize" + `docs/superpowers/specs/2026-12-03-crisis-ideas-events.md`: ram and caravan first),
   then the director (batch 4 plan, "Stage 6: Intensity director", line ~350).

## Read only these
- Spec sections 3 "Barikády a věže" and 7; roadmap (short); plan `2026-12-04-crisis-step-3-walls.md` (short).
- `sim/walls.ts`, the barricade part of `sim/enemy-ai.ts` (search `barricade`), `sim/input.ts`, `sim/revive.ts`
  (a "stand by it for N s" timer that works in co-op).
- Search, do not read: batch 4 plan "Build mode and controls" and "Towers" (lines ~509-560), the framework spec
  `docs/superpowers/specs/2026-12-01-batch-4-framework.md` sections 4-5, `ARCHITECTURE.md`, `docs/DECISIONS.md`.

## Known problems
- Balance since step 3: with `--gear mid` Serpent Shaman wins 1 of 3, Mistwarden 0 of 3 (were 3 and 3): every gate
  falls by minutes 8-13 and the castle then falls fast. Repair (step 4) should answer it; the barricade hp
  (`rules.walls.barricade.hp`) is the knob meanwhile.
- Worlds 2-5 have no ring wall: closed in the world screen; there enemies walk straight at the castle (debug only).
- Generated json written in the cloud (step 3: `rules.json`, `worlds.json`; older: pace row, Wisp Ward, Stonehorn,
  Shuriken Lane, Mirrorblade, Stonehorn and Gravecaller powers, `audio.json`): Petr reruns `data:build` and
  `audio:build` locally to confirm.
- `docs/STATUS.md` is ~540 lines; Petr has a local change that shortens it: do not shorten it, ask him to push it.
- `sim:run --hero all --gear mid` takes over 30 min: run heroes in parallel (4 cores).
