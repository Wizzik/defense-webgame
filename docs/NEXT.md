# Next

Updated: 2026-12-04. Crisis rebuild (spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`): steps 1-4 merged to `main`; step 5 task 0 (the big
castle ring, tower reach and tower models) is built and pushed; the crises themselves are not started.

## Current step: 5, Crises and rewards
Plan `docs/superpowers/plans/2026-12-04-crisis-step-5-crises.md` (task 0 done; commits 2-7 of its "Order of
commits" open). Branch `claude/crisis-step-5-crises`, draft PR #69 to `main` (not merged; merge only at Petr's word).
Standing rules: no loss at 50 inside for now, the castle keeps 10 000 hp; do not push the tag `classic-2026-11-30`;
talk to Petr in Czech.

## Waiting on Petr (nothing below blocks the crises)
- Playtest of the ring and the towers (STATUS, "Crisis step 5, task 0"); of steps 1-4 (STATUS, steps 1-4).
- The plan's crisis numbers (caravan 300 s, ram 440 s, the choice 640 s, rewards 300 / 150 gold + an item) are [tune]
  proposals told to him on 2026-12-04; build them unless he answers otherwise.
- Which visuals bore him most (asked 2026-12-04: "vizuální stránka i základní je extrém nuda"): a visual step of its
  own after the crises, unless he asks for it first.

## Next actions
0. Check PR #69 CI on the head (`gh api repos/wizzik/defense-webgame/commits/<sha>/check-runs`); fix a red job first.
1. Commit 2 of the plan: data. `design/rules.yaml` + `data/generated/rules.json` new `crises` block (plan "Rules"),
   schema in `data/schema/rules.ts`, test data `sim/testing/game-data.ts`; a new enemy row `ram` in
   `design/enemies.yaml` + `data/generated/enemies.json` (cloud: by the data-build rule, skill `data-change`).
2. Commit 3: `sim/crises.ts` (schedule, 15 s warning, the ram's gate target in `sim/enemy-ai.ts` beside the
   barricade target), called from `Run.step` in `sim/run.ts` after `updateTimeline`; tests `sim/crises.test.ts`.
3. Commit 4: the caravan (state, escort, raiders, saved / lost), the choice; tests; `npm run sim:digest` -> pin in
   `client/determinism/digest.test.ts`.
4. Commits 5-7: pings (`sim/input.ts` new field, net protocol 10 in `client/net`), client HUD / models / rewards
   (`meta/drop.ts`), autopilot (`sim/bot.ts`), `sim:run --gear mid` (4 heroes in parallel), e2e, STATUS checks.
5. Then step 5b (spell chests), then the director (batch 4 plan
   `docs/superpowers/plans/2026-11-30-petr-batch-4.md`, "Stage 6: Intensity director").

## Read only these
- The step 5 plan (whole, short); spec section 3 "Krize", "Truhly a itemy".
- `sim/walls.ts`, `sim/build.ts`, `sim/timeline.ts` (`spawnBoss`, `spawnRush`), `sim/enemy-ai.ts` lines ~85-185
  (targets: hero, barricade, castle), `sim/input.ts`, `sim/run.ts` `step`.
- Search, do not read: `ARCHITECTURE.md`, `docs/DECISIONS.md` ("A big castle ring", "Crisis step 4"), `docs/STATUS.md`.

## Known problems
- Autopilot after the ring (`--gear mid`, seeds 1-3): Mistwarden 3/3, Serpent Shaman 1/3, Stonehorn and Frostweaver
  lose at 4-9 min (gates about 2100 apart); not tuned, wait for the crises and Petr's play.
- `TickInput.actions` is a full byte (Repair 32, towers 64-128): pings need a new input field.
- Slow tests: `npm run check` about 5 min; the digest test about 60 s; `sim/bot.test.ts` alone is slow (minutes):
  do not wrap it in a 2-minute timeout. Never run `git stash` around a background command.
- Generated json written in the cloud (`worlds.json`, `rules.json` this step): Petr reruns `data:build` locally.
- Worlds 2-5 have no ring wall or tower spots (closed in the world screen, debug only).
- `docs/STATUS.md` is long (~590 lines); Petr has a local change that shortens it: do not shorten it, ask him to push it.
