# Next

Updated: 2026-12-05. Crisis rebuild (spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`): steps 1-6 and the director are in `main` (PR #74, #75).
This block (branch `claude/crisis-next-events`, **draft PR #77**, not merged): the forest fire and the lost knight
crises, own looks for the golem / knight / fire, elite health bars, an autopilot that builds and fortifies.

## Current step
Crises from the ideas file `docs/superpowers/specs/2026-12-03-crisis-ideas-events.md` (plans
`docs/superpowers/plans/2026-12-05-crisis-fire.md`, `-knight.md`, `-golem.md`) and balance. Standing rules: no loss at
50 inside for now, the castle keeps 10 000 hp; do not push the tag `classic-2026-11-30`; talk to Petr in Czech; a plan
first for each rule change; merge to `main` only at his word.

## Waiting on Petr (nothing below blocks the next actions)
- Play PR #77 (STATUS, newest section: links and what to check); merge at his word.
- Balance: the autopilot loses almost every run to the castle falling (DECISIONS, section "Forest fire, lost knight":
  the table). Ask whether enemies / barricades should get easier, or the autopilot better first.
- A local `data:build` rerun: `data/generated/rules.json` was written in the cloud.

## Next actions
1. Autopilot crisis play (`sim/bot.ts`, tests in `sim/bot.test.ts`): beat out fire patches or fill the well
   (`sim/crisis-fire.ts`: `fireX/fireY/fireOn`, `stoneX[0]`), free and escort the knight (`sim/crisis-knight.ts`:
   `knightState`, `knightX/Y`), light the golem's runes (`sim/crisis-golem.ts`). The companion uses the same bot.
2. Balance from the measurement: barricades fall in 30-60 s from phase 4 and the castle dies (`sim:run` lines
   "walls", `--gear mid`). Propose numbers to Petr (`design/rules.yaml` `walls.barricade`, `build`), measure with the
   skill `balance-check` (`npm run sim:run -- --hero all --seeds 1-5 --gear mid --quiet`, about 25 min).
3. The autopilot ends runs with ~10 000 unspent gold: let it spend on tower upgrades without the chest reserve late.
4. Next crisis ideas when Petr asks (ideas file items 11, 26, 27).

## Read only these
- `sim/bot.ts` (`buildSite`, the crisis branches near "caravan worth saving"), `sim/crisis-fire.ts`, `sim/crisis-knight.ts`.
- Search, do not read: `docs/DECISIONS.md` (newest first), `docs/STATUS.md`, `ARCHITECTURE.md`.

## Known problems
- Determinism digest `4ae0d17f`.
- `npx tsc -p .` does not check `client/`: use `npm run typecheck`.
- A bare "Knight" is a map name (repo guard): the knight's kind is `CrisisKind.Captive`; never write "Knight" alone in
  `client/`, `sim/`, `meta/` (KnightState and lowercase are fine).
- Slow tests: `npm test` about 6 min; `sim/bot.test.ts` alone about 2-3 min.
- Worlds 2-5 have no ring wall, tower spots or crises (closed in the world screen, debug only).
- `docs/STATUS.md` is long (~880 lines); Petr has a local change that shortens it: do not shorten it, ask him.
- `ARCHITECTURE.md` does not describe barricade levels, the golem, the fire, the knight or the menu's showcase yet.
