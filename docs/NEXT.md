# Next

Updated: 2026-12-05 (PR #69 merged). Crisis rebuild (spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`): steps 1-8c merged to `main` (PR #69 merged at Petr's word "mergni", 2026-12-05); enemies -15 % and gates
15 000 hp after it (DECISIONS "Weaker enemies, weaker gates").

## Current step: 7 (7b, 7c) and 8 (8b, 8c) done (9 kinds of crisis; wide gates with palisades; 4 diagonal towers, 5 upgrades)
Plan `docs/superpowers/plans/2026-12-04-crisis-step-7-events-director.md`, tasks 1-7 and step 7b (obelisk, co-op
saboteur split) and step 7c (refugees, nest, thieves) done, task 8 (autopilot caravan) tried and reverted. Petr: no
relax merchant (DECISIONS "Crisis step 7c"). Step 8 (plan `docs/superpowers/plans/2026-12-04-crisis-step-8-tower-upgrades.md`):
tower spots apart from the gates, longer ranges, tower upgrades; step 8b: gates 900 wide with a palisade across,
upgrades as levels (Z Power, X Speed, V Special), up to 5 a tower; step 8c: four tower spots on the diagonals
between the gates (3 gates: N, E, W), ranges 1300 / 1300 / 1450. PR #69 (branch `claude/crisis-step-5-crises`) is merged to `main`; new work goes on a new branch from `main`. Standing rules: no loss at 50 inside for now, the castle keeps 10 000 hp;
do not push the tag `classic-2026-11-30`; talk to Petr in Czech; a plan first for each rule change.

## Waiting on Petr (nothing below blocks the next actions)
- Blender models of all 24 heroes (branch `claude/festive-rubin-hxymc7`, STATUS "Blender heroes, stages 5-6"):
  which look does not fit its hero; a fix is a few lines in `tools/blender-build/heroes/<id>.py`.
- Playtest of steps 5-8c (STATUS, sections "Crisis step 8c", "8b", "8", "7c", "7b", "7", "6", "5"; check links there);
  ask whether the upgrade prices (250-950) feel right and how the -15 % enemies and 15 000 hp gates play.
  Questions to him: crises too often / too rare? the ritual's 10 risen inside too hard?

## Next actions
0. Start a new branch from `main` for the next block; check `main`'s CI (`gh api repos/wizzik/defense-webgame/commits/main/check-runs`).
1. Apply Petr's playtest answers (numbers in `design/rules.yaml` `crises` / `director` + `data/generated/rules.json`
   by the data-build rule, `docs/DECISIONS.md` "Crisis step 7"); digest after each change.
2. Without answers yet, pick from the plan's open ends (ask Petr which first only if he is around):
   a. Saboteurs are never stopped by a solo autopilot (0 of 9; co-op now splits per gate): measure co-op with
      `npm run sim:run -- --hero all --players 2 --gear mid` before tuning.
   b. More crises from the backlog `docs/superpowers/specs/2026-12-03-crisis-ideas-events.md` (built: 2, 3, 5, 6,
      13, 14, 18, 19, 24; candidates: 25 lost knight (escort, then he helps), 12 golem, 7 meteors): a new `sim/crisis-<name>.ts`, a pool row, HUD line in `client/ui/crisis-hud.ts`, a mark in
      `client/render/crisis-view.ts`, tests like `sim/crisis-step7.test.ts`.
3. `sim:run --gear mid` (4 heroes in parallel, about 30 min) before / after each balance-moving commit.

## Read only these
- `sim/crises.ts` (pick, warning, dispatch), `sim/crisis-common.ts`, one `sim/crisis-*.ts` as a pattern (`crisis-nest.ts`),
  `sim/director.ts`, `sim/elite-affixes.ts`, `sim/boss-modifiers.ts`, `sim/bot.ts` (search `crisis step 7`).
- Search, do not read: `docs/DECISIONS.md` ("Crisis step 7"), `docs/STATUS.md`, `ARCHITECTURE.md`.

## Known problems
- Autopilot `--gear mid`, seeds 1-3 (step 8c): Mistwarden 1/3, Serpent Shaman 2/3, Frostweaver 0/3 (9-11 min),
  Stonehorn 0/3 (5-9 min); caravans and saboteurs almost never saved, thieves 0 of 2; not tuned, Petr plays first.
- The digest matrix ends before the step 7 crises come: their determinism is covered by `sim/crisis-step7.test.ts`.
- Slow tests: `npm test` about 6 min; `sim/bot.test.ts` alone takes minutes. Never `git stash` around a background run.
- Generated json written in the cloud (`rules.json` in steps 5-7, `worlds.json` in step 5): Petr reruns `data:build`.
- Worlds 2-5 have no ring wall, tower spots or crises (closed in the world screen, debug only).
- `docs/STATUS.md` is long (~675 lines); Petr has a local change that shortens it: do not shorten it, ask him to push it.
