# Next

Updated: 2026-12-04 (late evening). Crisis rebuild (spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`): steps 1-4 merged to `main`; steps 5, 6, 7 and 7b are built
and pushed on one branch, waiting on Petr's playtest.

## Current step: 7 and 7b done (more crises, the director picks them, the rest of the director, the obelisk)
Plan `docs/superpowers/plans/2026-12-04-crisis-step-7-events-director.md`, tasks 1-7 and step 7b (obelisk, co-op
saboteur split) done, task 8 (autopilot caravan) tried and reverted. Branch `claude/crisis-step-5-crises`, draft PR #69 to `main` (title "crisis steps 5-7"; not
merged; merge only at Petr's word "sluč to"). Standing rules: no loss at 50 inside for now, the castle keeps 10 000 hp;
do not push the tag `classic-2026-11-30`; talk to Petr in Czech; a plan first for each rule change.

## Waiting on Petr (nothing below blocks the next actions)
- Playtest of steps 5-7b (STATUS, sections "Crisis step 7b", "Crisis step 7", "6", "5"; check links there).
  Questions to him: crises too often / too rare? the ritual's 10 risen inside too hard?
- Whether he wants the relax merchant (a shop at the castle in the director's relax; batch 4 plan line ~144): its own
  plan and screen.

## Next actions
0. Check PR #69 CI on the head (`gh api repos/wizzik/defense-webgame/commits/<sha>/check-runs`); fix a red job first.
1. Apply Petr's playtest answers (numbers in `design/rules.yaml` `crises` / `director` + `data/generated/rules.json`
   by the data-build rule, `docs/DECISIONS.md` "Crisis step 7"); digest after each change.
2. Without answers yet, pick from the plan's open ends (ask Petr which first only if he is around):
   a. Saboteurs are never stopped by a solo autopilot (0 of 9; co-op now splits per gate): measure co-op with
      `npm run sim:run -- --hero all --players 2 --gear mid` before tuning.
   b. More crises from the backlog `docs/superpowers/specs/2026-12-03-crisis-ideas-events.md` (e.g. 14 refugees,
      24 nest; 19 obelisk is built as `sim/crisis-obelisk.ts`): a new `sim/crisis-<name>.ts`, a pool row, HUD line in `client/ui/crisis-hud.ts`, a mark in
      `client/render/crisis-view.ts`, tests like `sim/crisis-step7.test.ts`.
   c. The relax merchant only after Petr says yes.
3. `sim:run --gear mid` (4 heroes in parallel, about 30 min) before / after each balance-moving commit.

## Read only these
- `sim/crises.ts` (pick, warning, dispatch), `sim/crisis-common.ts`, one `sim/crisis-*.ts` as a pattern,
  `sim/director.ts`, `sim/elite-affixes.ts`, `sim/boss-modifiers.ts`, `sim/bot.ts` (search `crisis step 7`).
- Search, do not read: `docs/DECISIONS.md` ("Crisis step 7"), `docs/STATUS.md`, `ARCHITECTURE.md`.

## Known problems
- Autopilot `--gear mid`, seeds 1-3: Mistwarden 1/3, Serpent Shaman 2/3, Frostweaver 1/3, Stonehorn 0/3 (loses at
  5-11 min); caravans 2 of 15 saved, saboteurs 0 of 7; not tuned, Petr plays first.
- The digest matrix ends before the step 7 crises come: their determinism is covered by `sim/crisis-step7.test.ts`.
- Slow tests: `npm test` about 6 min; `sim/bot.test.ts` alone takes minutes. Never `git stash` around a background run.
- Generated json written in the cloud (`rules.json` in steps 5-7, `worlds.json` in step 5): Petr reruns `data:build`.
- Worlds 2-5 have no ring wall, tower spots or crises (closed in the world screen, debug only).
- `docs/STATUS.md` is long (~675 lines); Petr has a local change that shortens it: do not shorten it, ask him to push it.
