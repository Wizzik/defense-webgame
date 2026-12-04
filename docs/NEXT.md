# Next

Updated: 2026-12-04. The crisis rebuild (spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`): steps 1-4 are merged to `main` (PRs #65, #66 heroes,
#67 walls, #68 building and towers; #66-#68 merged at Petr's word "sluč to", 2026-12-04) and live on GitHub Pages.

## Petr's order (2026-12-04)
Walls (step 3, done), building and towers (step 4, done), crisis events (step 5, all of them in time), the event
director (batch 4 stage 6); each its own plan, branch and draft PR. No hero core mechanics for now.
Standing rule: no loss at 50 inside yet; the castle keeps 10 000 hp (DECISIONS, Crisis step 3).

## Current step: 5, Crises and rewards (no plan yet)
Roadmap row 5: ram, caravan, the choice between them; spell chests; items from events and wins; done when a run has
one real choice. Also the pings (Danger, Defend, Assist, On my way, Retreat, Repair), moved here from step 4.
Branch: `claude/crisis-step-5-crises` from `main` (holds only this docs update so far); its draft PR goes to `main`.

## Waiting on Petr (nothing below blocks step 5)
- Playtest of steps 1-4 (STATUS, sections Crisis step 1-4; now also on `https://wizzik.github.io/defense-webgame/`); step 4 asks whether repair 250 and towers
  400-500 gold feel right and whether one tower kind is clearly best.
- The tag `classic-2026-11-30`: not pushed, needs his explicit word.

## Next actions
0. **First (Petr, 2026-12-04, DECISIONS "A big castle ring"):** widen the ring wall of world 1 to about radius 1500
   and remove the old wall (`design/worlds.yaml` world 1 `map.feature.segments` and `map.castleWall`, the matching
   rows of `data/generated/worlds.json` by the data-build rule, `paths`, `clear.castle`, `towerSpots`; the bot's
   `DEFEND_RANGE` in `sim/bot.ts`; tests that place things by the old numbers: `sim/walls.test.ts`,
   `sim/build.test.ts`, e2e `game.spec.ts`). Task 0 of the step 5 plan; digest; `sim:run --gear mid` before / after.
1. Write `docs/superpowers/plans/2026-12-04-crisis-step-5-crises.md` from spec section 3 "Krize" and "Truhly a
   itemy" (lines ~57-77) and the ideas backlog `docs/superpowers/specs/2026-12-03-crisis-ideas-events.md` (item 13,
   the caravan): the ram goes for one gate and breaks its barricade if ignored; the caravan stands outside under
   attack, escorting it gives gold and one permanent item; once a run both come at the same moment on opposite
   sides (the choice). Pings as inputs (`sim/input.ts`: the action byte is full, so a new field or a protocol
   change). Tell Petr in Czech what the plan does, then build: sim first (events in a new `sim/crises.ts`, called
   from `Run.step` in `sim/run.ts`), digest, client, autopilot (`sim/bot.ts`), `sim:run --gear mid` before / after
   (step 4 numbers in STATUS), e2e.
2. Spell chests ("Truhly a itemy": a chest offers 3 spell cards like a level, no items) may be its own task in the
   same plan or step 5b; ask Petr only if the order matters to him.
3. Then the director (batch 4 plan `docs/superpowers/plans/2026-11-30-petr-batch-4.md`, "Stage 6: Intensity
   director", line ~350).

## Read only these
- Spec sections 3 "Krize", "Truhly a itemy" and 7; roadmap (short); plan `2026-12-04-crisis-step-4-building.md`.
- `sim/build.ts` (a site timer that works in co-op and pays once), `sim/walls.ts` (`damageBarricade`),
  `sim/input.ts`, `sim/timeline.ts` (timed events), `sim/run.ts` `step` order.
- Search, do not read: `ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/STATUS.md`, the framework spec
  `docs/superpowers/specs/2026-12-01-batch-4-framework.md` section 14 (crisis cards, siege engine).

## Known problems
- `TickInput.actions` is a full byte since step 4 (Repair 32, tower 64-128; protocol 9): new inputs need a field.
- Balance with `--gear mid` (step 4): Serpent Shaman 3/3, Mistwarden 2/3 won; Stonehorn and Frostweaver lose
  (castle at 10-21 min and about 4:30). The autopilot spends most gold on repairs (44 in the immortal speed run).
- Slow tests: the digest test takes about 60 s (timeout 180 s), the immortal speed run about 36 s (limit 50 s);
  `npm run check` about 5 min, the e2e suite about 15 min.
- Worlds 2-5 have no ring wall or tower spots: closed in the world screen (debug only).
- Generated json written in the cloud (steps 3-4: `rules.json`, `worlds.json`; older ones in STATUS): Petr reruns
  `data:build` and `audio:build` locally to confirm.
- `docs/STATUS.md` is ~565 lines; Petr has a local change that shortens it: do not shorten it, ask him to push it.
- `sim:run --hero all --gear mid` takes over 30 min: run heroes in parallel (4 cores).
