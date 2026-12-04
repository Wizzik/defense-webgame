# Next

Updated: 2026-12-05. Crisis rebuild (spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`): roadmap steps 1-5 and the director (step 7's core)
are in `main`, with 9 kinds of crisis, wide gates with palisades, 4 diagonal towers with 5 upgrades, the solo AI
companion steered by the ping wheel, gate hp bars (PR #73, merged at Petr's word "mergni jak budeš hotov").

## Current step: roadmap step 6, two-phase boss and cause of death (no plan yet)
Petr, 2026-12-05: "pojďme na další část plánu v novém chatu". Roadmap row 6: a two-phase boss (batch 4 plan stage 11,
boss phases only) and the cause of death (batch 4 stage 5, elites and bosses only); done when the end screen names
the cause. Start a new branch from `main` (the harness may name one; else `claude/crisis-step-9-boss`).
Standing rules: no loss at 50 inside for now, the castle keeps 10 000 hp; do not push the tag `classic-2026-11-30`;
talk to Petr in Czech; a plan first for each rule change, tell Petr briefly; merge to `main` only at his word.

## Waiting on Petr (nothing below blocks the next actions)
- Playtest of everything since step 5 (STATUS, newest sections first: "Solo companion", "Ranged enemies shoot through
  the gates", "Build times", "Weaker enemies", "Crisis step 8c" ... "Crisis step 5").
- Rerun `data:build` locally: `data/generated/rules.json` and `worlds.json` were written in the cloud (steps 5-8c,
  enemies' base, build times, companion).
- The leftover branch `claude/solo-companion` on GitHub was pushed by mistake (its work is in `main`); deleting it
  needs Petr (the session was not allowed to).

## Next actions
0. New branch from `main`; check `main`'s CI (`gh api repos/wizzik/defense-webgame/commits/main/check-runs`).
1. Plan `docs/superpowers/plans/<date>-crisis-step-9-boss-phases.md` from the roadmap row 6, the batch 4 plan
   `docs/superpowers/plans/2026-11-30-petr-batch-4.md` ("Stage 11", line ~746, boss phases only; "Stage 5", line ~334)
   and spec section 3 if it has a boss part (search "boss" in the spec). Tell Petr in Czech what it does, then build:
   sim (`sim/timeline.ts` `spawnBoss`, `sim/boss-spells.ts`, `sim/boss-modifiers.ts`), the cause of death (what hit
   the hero last: `sim/combat.ts` `damageHero`, the run result), the end screen (search `client/ui` for the end
   screen), tests, digest, e2e.
2. Open ends from earlier (pick only if Petr asks): `sim:run` has no `--companion` flag yet (measure the companion);
   saboteurs are never stopped by a solo autopilot; more crises from the backlog (forest fire, golem, lost knight).

## Read only these
- The roadmap (short), batch 4 plan "Stage 11" and "Stage 5", `sim/timeline.ts` `spawnBoss`, `sim/boss-spells.ts`.
- Search, do not read: `docs/DECISIONS.md` (newest sections first), `docs/STATUS.md`, `ARCHITECTURE.md`.

## Known problems
- Autopilot `--gear mid`, seeds 1-3 (step 8c, before the -15 % enemies): Mistwarden 1/3, Serpent Shaman 2/3,
  Frostweaver 0/3, Stonehorn 0/3; not measured since the weaker enemies, the build times or the companion.
- Slow tests: `npm test` about 6 min; the immortal late-phase run test about 50 s locally, 85-99 s on CI (limit 130 s).
- Worlds 2-5 have no ring wall, tower spots or crises (closed in the world screen, debug only).
- `docs/STATUS.md` is long (~750 lines); Petr has a local change that shortens it: do not shorten it, ask him.
