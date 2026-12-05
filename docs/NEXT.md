# Next

Updated: 2026-12-05. Crisis rebuild (spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`): steps 1-6 and the director are in `main` (PR #74
merged at Petr's word: two-phase bosses, cause of death, tower keys 1/2/3, barricade upgrades, in-run menu, passives
to L9). Branch `claude/crisis-golem`, draft PR #75 (not merged): the golem crisis, a bigger revive circle, the hero
and his gear in the menu.

## Current step: more crises (Petr, 2026-12-05: "pokračuj na vývoji dalších eventů")
Plan of the golem `docs/superpowers/plans/2026-12-05-crisis-golem.md` (done). Standing rules: no loss at 50 inside for
now, the castle keeps 10 000 hp; do not push the tag `classic-2026-11-30`; talk to Petr in Czech; a plan first for each
rule change, tell Petr briefly; merge to `main` only at his word.

## Waiting on Petr (nothing below blocks the next actions)
- Play PR #75 (STATUS sections "Revive circle, the menu's hero and gear" and "The golem"), then his word to merge.
- A local `data:build` rerun: `data/generated/rules.json`, `abilities.json` and `worlds.json` were written in the cloud.
- Change hero on the co-op end screen (PR #74) was never tried with two real windows.

## Next actions
1. Watch PR #75's CI (`gh api repos/wizzik/defense-webgame/commits/claude/crisis-golem/check-runs`); fix a failure.
2. Next crisis from the ideas file `docs/superpowers/specs/2026-12-03-crisis-ideas-events.md`: the forest fire (item 10)
   or the lost knight (item 25). A short plan in `docs/superpowers/plans/`, then build it like the golem
   (`sim/crisis-golem.ts`: `CrisisKind` in `sim/crisis-common.ts`, `CrisisState` fields and `startCrisis` /
   `followCrises` / `crisisBusy` in `sim/crises.ts`, `rules.crises.<kind>` in `design/rules.yaml` + schema
   `data/schema/rules.ts` + `data/generated/rules.json`, texts in `client/ui/crisis-hud.ts` and
   `client/ui/messages-en.ts`, `debug.crisis` in `client/game/debug.ts`, an e2e like the golem's in `e2e/game.spec.ts`).
3. Open from step 6: elite health bars (`client/render/health-bars.ts`, batch 4 plan "Stage 5", line ~334).
4. Balance: `npm run sim:run -- --hero all --seeds 1-5` (skill `balance-check`); the autopilot neither fortifies
   barricades (`fortifyPrice` in `sim/build.ts`) nor lights the golem's runes (`sim/bot.ts`).

## Read only these
- `sim/crisis-golem.ts` (the newest crisis, a template), `sim/crises.ts` (search `golem`), the ideas file's item.
- Search, do not read: `docs/DECISIONS.md` (newest first), `docs/STATUS.md`, `ARCHITECTURE.md`.

## Known problems
- Determinism digest `798f47b0`.
- Autopilot `--gear mid` not measured since the weaker enemies, build times, companion, boss phase or tower changes.
- Slow tests: `npm test` about 6 min; the immortal late-phase run test about 50 s locally, 85-99 s on CI (limit 130 s).
- Worlds 2-5 have no ring wall, tower spots or crises (closed in the world screen, debug only).
- `docs/STATUS.md` is long (~860 lines); Petr has a local change that shortens it: do not shorten it, ask him.
- `ARCHITECTURE.md` does not describe barricade levels, the golem or the menu's showcase yet.
