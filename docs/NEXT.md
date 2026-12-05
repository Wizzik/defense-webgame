# Next

Updated: 2026-12-05 (hero balance). Crisis rebuild (spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`): steps 1-6 and the director are in `main` (PR #74, #75).
**PR #77 merged at Petr's word (2026-12-05)**: the forest fire and the lost knight
crises, own looks for the golem / knight / fire, elite health bars, an autopilot that builds, fortifies and plays the
crises (the companion goes), tower and barricade upgrades to level 15.

**Hero balance** (branch `claude/balance-weak-heroes`, draft PR, not merged): weak heroes up, strong ones and Serpent
Shaman down, Mirrorblade's ultimate x0.7 (DECISIONS "Hero balance with the companion").

## Current step
Crises from the ideas file `docs/superpowers/specs/2026-12-03-crisis-ideas-events.md` (plans
`docs/superpowers/plans/2026-12-05-crisis-fire.md`, `-knight.md`, `-golem.md`) and balance. Standing rules: no loss at
50 inside for now, the castle keeps 10 000 hp; do not push the tag `classic-2026-11-30`; talk to Petr in Czech; a plan
first for each rule change; merge to `main` only at his word.

## Waiting on Petr (nothing below blocks the next actions)
- Play what PR #77 brought (STATUS, newest sections: links and what to check).
- A local `data:build` rerun: `data/generated/rules.json`, `heroes.json` and `abilities.json` were written in the cloud.

## Next actions
1. Petr plays the balance branch (STATUS "Hero balance with the companion": links) and says merge or not.
2. Melee heroes still win 8-10 of 10 because their companion (Serpent Shaman) deals 40-50 % of the party's damage,
   Stonehorn for ranged heroes 16-29 %. Propose to Petr one of: a companion share per companion
   (`rules.companion.damage` per hero id, `sim/companion.ts` `companionDamage`), or a second power cut of the melee
   heroes. Measure with `npm run sim:run -- --hero <id> --seeds 1-10 --gear mid --quiet` (4 heroes in parallel).
3. Early losses at 4-8 min (no tower, a gate broken, the hero unhurt; ranged heroes): see why the autopilot builds no
   tower (`sim/bot.ts` `buildSite`) before the gate falls.
4. ARCHITECTURE.md: describe barricade levels, the golem, the fire, the knight, the autopilot's crisis part
   (`sim/bot-crises.ts`) and the menu's showcase.
5. Next crisis ideas when Petr asks (ideas file items 11, 26, 27).

## Read only these
- `sim/bot.ts` (`buildSite`, `botUpgrade`), `sim/bot-crises.ts`, `tools/sim-run/run.ts` (`playBot`).
- Search, do not read: `docs/DECISIONS.md` (newest first), `docs/STATUS.md`, `ARCHITECTURE.md`.

## Known problems
- Determinism digest `e4f3269c` (on the balance branch; `main` has `4ae0d17f`).
- `npx tsc -p .` does not check `client/`: use `npm run typecheck`.
- A bare "Knight" is a map name (repo guard): the knight's kind is `CrisisKind.Captive`; never write "Knight" alone in
  `client/`, `sim/`, `meta/` (KnightState and lowercase are fine).
- Slow tests: `npm test` about 6 min; `sim/bot.test.ts` alone about 2-3 min.
- Worlds 2-5 have no ring wall, tower spots or crises (closed in the world screen, debug only).
- `docs/STATUS.md` is long (~880 lines); Petr has a local change that shortens it: do not shorten it, ask him.
- `ARCHITECTURE.md` does not describe barricade levels, the golem, the fire, the knight or the menu's showcase yet.
