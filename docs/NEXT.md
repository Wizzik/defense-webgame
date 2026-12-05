# Next

Updated: 2026-12-05. Crisis rebuild (spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`): steps 1-6 and the director are in `main` (PR #74, #75).
**PR #77 merged at Petr's word (2026-12-05)**: the forest fire and the lost knight
crises, own looks for the golem / knight / fire, elite health bars, an autopilot that builds, fortifies and plays the
crises (the companion goes), tower and barricade upgrades to level 15.

## Current step
Crises from the ideas file `docs/superpowers/specs/2026-12-03-crisis-ideas-events.md` (plans
`docs/superpowers/plans/2026-12-05-crisis-fire.md`, `-knight.md`, `-golem.md`) and balance. Standing rules: no loss at
50 inside for now, the castle keeps 10 000 hp; do not push the tag `classic-2026-11-30`; talk to Petr in Czech; a plan
first for each rule change; merge to `main` only at his word.

## Waiting on Petr (nothing below blocks the next actions)
- Play what PR #77 brought (STATUS, newest sections: links and what to check).
- A local `data:build` rerun: `data/generated/rules.json` was written in the cloud.

## Next actions
1. Petr plays what PR #77 brought; fix what he reports on a new branch from `main`. `sim:run` now always brings the companion (no switch) and prints
   `gold earned` and `left` (unspent gold at the end).
2. Balance with the companion (`npm run sim:run -- --hero all --seeds 1-5 --gear mid --quiet`, about 15 min, skill
   `balance-check`): heroes at 0-2 of 5 wins (Gravecaller, Lightbinder, Ashsinger, Stormseer, Skyweaver, Nightglaive,
   Frostweaver, Arcfang: DECISIONS "Tower and barricade upgrades to level 15") are the next tuning targets; propose
   numbers to Petr first.
3. ARCHITECTURE.md: describe barricade levels, the golem, the fire, the knight, the autopilot's crisis part
   (`sim/bot-crises.ts`) and the menu's showcase.
4. Next crisis ideas when Petr asks (ideas file items 11, 26, 27).

## Read only these
- `sim/bot.ts` (`buildSite`, `botUpgrade`), `sim/bot-crises.ts`, `tools/sim-run/run.ts` (`playBot`).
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
