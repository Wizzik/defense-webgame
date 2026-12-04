# Next

Updated: 2026-12-05. Crisis rebuild (spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`): steps 1-5 and the director are in `main`; roadmap
step 6 (two-phase boss, cause of death) is built on `claude/crisis-step-9-boss`, draft PR #74 (not merged), with
Petr's 2026-12-05 requests: tower keys 1/2/3, faster and stronger tower upgrades, barricade upgrades, no range rings,
big crisis banners; then an in-run menu (Esc), Change hero on the co-op end screen and passives to level 9.

## Current step: roadmap step 6 done, waiting on Petr's play; then more crises
Plan `docs/superpowers/plans/2026-12-05-crisis-step-9-boss-phases.md` (rules 1-10). Branch `claude/crisis-step-9-boss`,
PR #74 (draft). Petr, 2026-12-05 (going to sleep): "potom pokračuj ve vývoji eventů"; he limited this session's work;
the rest waits for the next days of joint work.
Standing rules: no loss at 50 inside for now, the castle keeps 10 000 hp; do not push the tag `classic-2026-11-30`;
talk to Petr in Czech; a plan first for each rule change, tell Petr briefly; merge to `main` only at his word.

## Waiting on Petr (nothing below blocks the next actions)
- Play PR #74 (STATUS, sections "In-run menu ..." and "Two-phase bosses ..."), then his word to merge.
- Playtest of everything since step 5 (STATUS, older sections) and a local `data:build` rerun:
  `data/generated/rules.json` and `worlds.json` were written in the cloud (steps 5-9).
- The leftover branch `claude/solo-companion` on GitHub (deleting it needs Petr).

## Next actions
1. Check PR #74's CI (`gh api repos/wizzik/defense-webgame/commits/claude/crisis-step-9-boss/check-runs`); fix a failure.
2. Plan rule 6, not built yet: elite health bars (`client/render/health-bars.ts`, one `InstancedMesh`; elites are
   `run.isElite`; `window.__game.render.healthBars`; batch 4 plan "Stage 5", line ~334). Same branch.
3. Balance of the stronger towers: `npm run sim:run -- --hero all --seeds 1-5` before (on `main`) and after (skill
   `balance-check`); the autopilot (`sim/bot.ts`, the build rank near `BUILD_REPAIR_BELOW`) could also fortify a
   barricade with spare gold (`fortifyPrice` in `sim/build.ts`).
4. More crises (Petr: "pokračuj ve vývoji eventů"): next from the backlog the golem (ideas file
   `docs/superpowers/specs/2026-12-03-crisis-ideas-events.md` item 12), forest fire (item 10), lost knight (item 25).
   Own plan in `docs/superpowers/plans/`, own branch from `main` (or on top of #74 if it is not merged yet), built like
   the existing ones (`sim/crisis-*.ts`, `CrisisKind` in `sim/crises.ts`, `rules.crises` in `design/rules.yaml`,
   texts in `client/ui/crisis-hud.ts` and `client/ui/messages-en.ts`).

## Read only these
- The plan of step 9 (short), `sim/build.ts`, `sim/walls.ts` `barricadeMaxHp`, `sim/boss-spells.ts`,
  `sim/death-cause.ts`; for a new crisis one existing crisis file, e.g. `sim/crisis-ritual.ts`.
- Search, do not read: `docs/DECISIONS.md` (newest first), `docs/STATUS.md`, `ARCHITECTURE.md`.

## Known problems
- Determinism digest now `798f47b0` (boss phase, upgrade numbers, passives to level 9).
- Change hero on the co-op end screen is not tested with two real windows (no two-peer e2e); Petr should try it.
- Autopilot `--gear mid` not measured since the weaker enemies, build times, companion, boss phase or tower changes.
- Slow tests: `npm test` about 6 min; the immortal late-phase run test about 50 s locally, 85-99 s on CI (limit 130 s).
- Worlds 2-5 have no ring wall, tower spots or crises (closed in the world screen, debug only).
- `docs/STATUS.md` is long (~830 lines); Petr has a local change that shortens it: do not shorten it, ask him.
- `ARCHITECTURE.md` does not yet describe barricade levels (`WallState.level`, `BuildJob.Fortify`).
