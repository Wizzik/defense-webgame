# Next

Updated: 2026-12-05 (castles of worlds 2-5; before: balance, attack speed cap, gear screen). Crisis rebuild (spec
`docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`): steps 1-6 and the director are in `main`.
Merged at Petr's word on 2026-12-05: **PR #77** (fire and knight crises, upgrades to 15), **#79** (hero balance with
the companion, companion share per hero), **#80** (melee damage cut 0.7, Spirit Ward and Steel Cyclone x0.7, Ironroar
0.24), **#81** (attack speed cap 1.5/s with the same DPS, co-op drops per player, gear screen tabs, bigger pictures
and stat icons, the stat sheet in groups, unequip buttons). Details: DECISIONS, newest sections.

## Current step
**Castles of worlds 2-5** (branch `claude/determined-dijkstra-f09g1z`, draft PR; plan
`docs/superpowers/plans/2026-12-05-castles-worlds-2-5.md` with a picture): Red Waste a long hall (2 gates, 4 towers),
Shadewood a star of trees (5 gates, 5 towers), Frostreach a triangle (3 gates by the castle, 3 towers), Blightscar a
hexagon (4 breaches, 6 towers). Worlds 2-5 are open with crises. Waits for Petr's play and his word on world 5: the
autopilot loses 4 of 4 there (world 1's ring in world 5: 2 of 4); proposal: world 5 strength 1.1 -> 1.0.

Crises from the ideas file `docs/superpowers/specs/2026-12-03-crisis-ideas-events.md` and balance. Standing rules: no
loss at 50 inside for now, the castle keeps 10 000 hp; do not push the tag `classic-2026-11-30`; talk to Petr in
Czech; a plan first for each rule change; merge to `main` only at his word.

## Waiting on Petr (nothing below blocks the next actions)
- Play what PRs #79-#81 brought (STATUS, newest sections: links and what to check).
- A local `data:build` rerun: `data/generated/rules.json`, `heroes.json` and `abilities.json` were written in the
  cloud by the data-build rules; it should change nothing.

## Next actions
1. Fix what Petr reports from playing (the castles PR first: its branch; else a new branch from `main`).
2. Balance left (`--gear mid --seeds 1-10`, always with the companion; ten seeds swing by 2-3 wins): Mirrorblade and
   Serpent Shaman win 10 of 10 (Mirrorblade's Shuriken Lane and Twin Shades, the shaman's Forked Bolt; Petr: leave
   the other melee heroes for now); ranged heroes 3-7 (Stormseer, Lightbinder 3). Propose numbers to Petr first
   (`npm run sim:run -- --hero <id> --seeds 1-10 --gear mid --quiet`, 4 heroes in parallel, about 15 min a hero).
3. The attack speed cap makes per-hit effects (procs, flat on-hit bonuses) fire less often on the 17 slowed heroes:
   check the meter of on-hit kits (Razorwind, Redcleaver) if Petr finds them weaker.
4. Early losses at 4-8 min (no tower, a gate broken, the hero unhurt; ranged heroes): see why the autopilot builds no
   tower (`sim/bot.ts` `buildSite`) before the gate falls.
5. ARCHITECTURE.md: describe barricade levels, the golem, the fire, the knight, the autopilot's crisis part
   (`sim/bot-crises.ts`), the menu's showcase, `baseAttack.hitScale`, `playerDropSeed` and the gear screen tabs.
6. Next crisis ideas when Petr asks (ideas file items 11, 26, 27).

## Read only these
- `sim/bot.ts` (`buildSite`, `botUpgrade`), `sim/bot-crises.ts`, `tools/sim-run/run.ts` (`playBot`).
- Search, do not read: `docs/DECISIONS.md` (newest first), `docs/STATUS.md`, `ARCHITECTURE.md`.

## Known problems
- Determinism digest `0f0c442e` (castles of worlds 2-5; world 1 plays the same, its fences only turned).
- `npx tsc -p .` does not check `client/`: use `npm run typecheck`.
- A bare "Knight" is a map name (repo guard): the knight's kind is `CrisisKind.Captive`; never write "Knight" alone in
  `client/`, `sim/`, `meta/` (KnightState and lowercase are fine).
- Slow tests: `npm test` about 6 min; `sim/bot.test.ts` alone about 2-3 min.
- A castle is `castleWall.radius` (world 1) or `.outline` (worlds 2-5, a polygon; `sim/walls.ts` `isInside`, `wallReach`).
  Its segments in `feature.segments` were made by a scratch script: change outline, gates and segments together.
- `docs/STATUS.md` is long (~900 lines); Petr has a local change that shortens it: do not shorten it, ask him.
- This cloud session reached its lineage limit: it cannot start new sessions or set reminders; a new session must be
  started by Petr ("Read `docs/NEXT.md` and do its next actions").
