# Next

Updated: 2026-12-05 (hero balance). Crisis rebuild (spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`): steps 1-6 and the director are in `main` (PR #74, #75).
**PR #77 merged at Petr's word (2026-12-05)**: the forest fire and the lost knight
crises, own looks for the golem / knight / fire, elite health bars, an autopilot that builds, fortifies and plays the
crises (the companion goes), tower and barricade upgrades to level 15.

**PR #79 merged at Petr's word (2026-12-05)**: hero balance with the companion: weak heroes up, strong ones down,
Mirrorblade's ultimate x0.7, Serpent Shaman as companion deals 0.45 (DECISIONS "Hero balance with the companion").

**PR #80 merged at Petr's word (2026-12-05)**: melee heroes take 0.7, Spirit Ward and Steel Cyclone x0.7
(DECISIONS "Melee damage cut 30 %"); Ironroar power 0.24.

**Branch `claude/gear-ui-and-attack-speed`** (draft PR, not merged): attack speed cap 1.5/s with the same DPS, co-op
drops per player, gear screen tabs, bigger pictures and stat icons, unequip buttons (DECISIONS "Attack speed cap").

## Current step
Crises from the ideas file `docs/superpowers/specs/2026-12-03-crisis-ideas-events.md` (plans
`docs/superpowers/plans/2026-12-05-crisis-fire.md`, `-knight.md`, `-golem.md`) and balance. Standing rules: no loss at
50 inside for now, the castle keeps 10 000 hp; do not push the tag `classic-2026-11-30`; talk to Petr in Czech; a plan
first for each rule change; merge to `main` only at his word.

## Waiting on Petr (nothing below blocks the next actions)
- Play what PR #77 brought (STATUS, newest sections: links and what to check).
- A local `data:build` rerun: `data/generated/rules.json`, `heroes.json` and `abilities.json` were written in the cloud.

## Next actions
1. Petr plays what PR #79 brought (STATUS "Hero balance with the companion": links); fix what he reports on a new
   branch from `main`.
2. Balance left (`--gear mid --seeds 1-10`): Mirrorblade and Serpent Shaman win 10 of 10 (Mirrorblade's Shuriken
   Lane and Twin Shades, the shaman's Forked Bolt; Petr: leave the other melee heroes for now); Ironroar at power
   0.24 won 8 of 10 (was 4); ranged heroes 3-7. Propose numbers to
   Petr first (`npm run sim:run -- --hero <id> --seeds 1-10 --gear mid --quiet`, 4 in parallel).
3. Early losses at 4-8 min (no tower, a gate broken, the hero unhurt; ranged heroes): see why the autopilot builds no
   tower (`sim/bot.ts` `buildSite`) before the gate falls.
4. ARCHITECTURE.md: describe barricade levels, the golem, the fire, the knight, the autopilot's crisis part
   (`sim/bot-crises.ts`) and the menu's showcase.
5. Next crisis ideas when Petr asks (ideas file items 11, 26, 27).

## Read only these
- `sim/bot.ts` (`buildSite`, `botUpgrade`), `sim/bot-crises.ts`, `tools/sim-run/run.ts` (`playBot`).
- Search, do not read: `docs/DECISIONS.md` (newest first), `docs/STATUS.md`, `ARCHITECTURE.md`.

## Known problems
- Determinism digest `64892ced`.
- `npx tsc -p .` does not check `client/`: use `npm run typecheck`.
- A bare "Knight" is a map name (repo guard): the knight's kind is `CrisisKind.Captive`; never write "Knight" alone in
  `client/`, `sim/`, `meta/` (KnightState and lowercase are fine).
- Slow tests: `npm test` about 6 min; `sim/bot.test.ts` alone about 2-3 min.
- Worlds 2-5 have no ring wall, tower spots or crises (closed in the world screen, debug only).
- `docs/STATUS.md` is long (~880 lines); Petr has a local change that shortens it: do not shorten it, ask him.
- `ARCHITECTURE.md` does not describe barricade levels, the golem, the fire, the knight or the menu's showcase yet.
