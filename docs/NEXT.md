# Next

Updated: 2026-12-06 (PR #85: drops, crises x1.5, knight companion, co-op build times, crisis circles; before: companion as a player, elite spells, twice the crises; before: castles of worlds 2-5, before: balance, attack speed cap, gear screen). Crisis rebuild (spec
`docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`): steps 1-6 and the director are in `main`.
Merged at Petr's word on 2026-12-05: **PR #77** (fire and knight crises, upgrades to 15), **#79** (hero balance with
the companion, companion share per hero), **#80** (melee damage cut 0.7, Spirit Ward and Steel Cyclone x0.7, Ironroar
0.24), **#81** (attack speed cap 1.5/s with the same DPS, co-op drops per player, gear screen tabs, bigger pictures
and stat icons, the stat sheet in groups, unequip buttons). Details: DECISIONS, newest sections.

## Current step
**PR #85** (branch `claude/drops-crises-knight-179655790130894`, draft, waits for Petr's "mergni"): fewer good drops
(0.2 / 1 / 5 % mythic / legendary / epic, an item from every 2nd crisis), crises x1.5 but the golem, the saved knight
as a companion; then co-op jobs x0.67, towers and upgrades at once, heavies at held crisis circles (obelisk, well),
crises through every boss and the finale, gate bars of a previous world hidden, co-op shadow copies with their
owner's model, a shielded boss's shield only when it kills a hero, the end screen's loot as icons with the run's damage meter. DECISIONS two newest sections, STATUS links. No autopilot run of this batch yet.

Before it (merged):
**Companion as a player, boss attacks x2, elite spells, twice the crises, Searing Rounds** (branch
`claude/bold-planck-1kgpmt`, PR #84 merged at Petr's word on 2026-12-06; DECISIONS newest section, STATUS links). The solo companion counts as a second
player and deals full damage; boss auto attacks x2 (spells not); each faction elite casts one boss spell; boss slam
and strike no longer hurt the castle; crises ~6 -> ~12-13 a run (`maxActive` 2). Autopilot: Sparkshot 8 -> 2 wins of
10, Redcleaver 5 -> 4 (Searing Rounds then +50 % early; merged as -50 % early: 150 -> 671). Waits for Petr's play.
Before that (in `main`): castles of worlds 2-5 (PR #82); the HUD fix of the companion list under the gate bars.

## Waiting on Petr (nothing below blocks the next actions)
- Play what PRs #79-#81 brought (STATUS, newest sections: links and what to check).
- A local `data:build` rerun: `data/generated/rules.json`, `heroes.json` and `abilities.json` were written in the
  cloud by the data-build rules; it should change nothing.

## Next actions
1. Fix what Petr reports from playing; if the runs are too hard with the companion counted, propose numbers (the
   autopilot lost most Sparkshot runs to the hero falling): elite spell damageShare 2.5, crisis pace, companion count.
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
- Determinism digest `3a644f1a` (PR #85: drops, crises x1.5, knight companion, build times, crisis circles, crises through the bosses).
- `npx tsc -p .` does not check `client/`: use `npm run typecheck`.
- A bare "Knight" is a map name (repo guard): the knight's kind is `CrisisKind.Captive`; never write "Knight" alone in
  `client/`, `sim/`, `meta/` (KnightState and lowercase are fine).
- Slow tests: `npm test` about 6 min; `sim/bot.test.ts` alone about 2-3 min.
- A castle is `castleWall.radius` (world 1) or `.outline` (worlds 2-5, a polygon; `sim/walls.ts` `isInside`, `wallReach`).
  Its segments in `feature.segments` were made by a scratch script: change outline, gates and segments together.
- `docs/STATUS.md` is long (~900 lines); Petr has a local change that shortens it: do not shorten it, ask him.
- This cloud session reached its lineage limit: it cannot start new sessions or set reminders; a new session must be
  started by Petr ("Read `docs/NEXT.md` and do its next actions").
