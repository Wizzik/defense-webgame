# Next

Updated: 2026-12-04. The crisis rebuild (spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`): step 1 merged (PR #65); step 2 done in a reduced form
on branch `claude/crisis-step-2-heroes`, draft PR #66 (not merged; merge only at Petr's word). Next: step 3.

## Petr's order (2026-12-04, DECISIONS "Crisis step 2 reduced; walls, building, towers, crises and the director next")
"Hrdiny zatím moc nepředělávej ... Pojďme pracovat na dalších věcech, které potřebujeme pro to abychom zjistili,
jestli hra bude po celou dobu zábavná, takže crisis events - nejlépe všechny, directora eventů a dále." + "Dále taky
ty barikády okolo hradu, jejich stavění a věže". So: step 3 (walls), step 4 (building, towers), step 5 (crises, all
of them in time), the event director (batch 4 stage 6), each its own plan, branch and draft PR.

## Current step: 3, Walls
Roadmap row 3: three gates, barricades, 50 inside, castle hp removed, worlds 2-5 locked; done when a run is lost by 50
points inside and the autopilot defends. No plan yet. Branch: `claude/crisis-step-3-walls` from
`claude/crisis-step-2-heroes` (so the digest follows; rebase onto `main` once PR #66 merges).

## Waiting on Petr (nothing below blocks step 3)
- Playtest of step 1 (pace, Lab) and step 2 (STATUS, sections Crisis step 1 and Crisis step 2, with links).
- The tag `classic-2026-11-30`: not pushed, needs his explicit word.
- The hero core-mechanic designs (plan `2026-12-04-crisis-step-2-heroes.md` section 1) are postponed, not approved.

## Next actions
1. Write `docs/superpowers/plans/2026-12-04-crisis-step-3-walls.md` (TDD tasks, small commits) from the spec's
   sections "Hrad a hradby" and "Nepřátelé" (walls as a ring of radius ~700 with gates N, E, W; one barricade per
   gate that enemies break; "inside" counter 1 / 3 / 10, lose at 50 after a 5 s countdown, warnings at 25 and 40;
   castle hp removed; `heroDefendRange` rule dropped; enemies go to the nearest gate, a `hunterShare` part to heroes;
   worlds 2-5 locked). Reuse the existing wall segments in `design/worlds.yaml` (`map`) and `sim/world-map/`.
   Rules are approved; numbers marked [Já] in the spec may be tuned. Tell Petr in Czech, briefly, what the plan does.
2. Build it: sim first (`sim/` deterministic, digest), then HUD counter and barricade look, autopilot defends
   (`sim/bot.ts`), `npm run sim:run`, e2e `npx playwright test --project=webgl2-fallback --trace off`.
3. Then step 4 (spec "Barikády a věže": repair for gold, three tower spots Frost / Lightning / Ballista, team build
   speed 1 / 1.6 / 2 / 2.3), step 5 (spec "Krize" + `docs/superpowers/specs/2026-12-03-crisis-ideas-events.md`, 30
   ideas: ram and caravan first, then the backlog order of the roadmap), the director (batch 4 plan, Stage 6).

## Read only these
- Spec `2026-12-03-crisis-rebuild-design.md` sections 3 (Hrad a hradby, Nepřátelé, Barikády a věže, Krize) and 7.
- Roadmap (short). Batch 4 plan `docs/superpowers/plans/2026-11-30-petr-batch-4.md`: "Enemy pathing with barricades"
  (line ~492), "Barricades" (~580), "Stage 6: Intensity director" (~350), "Stage 8: Map events" (~626), as reference.
- Search, do not read: `docs/superpowers/specs/2026-12-01-batch-4-framework.md` (sections 4-5: building spots,
  co-op construction), `ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/TOOLS.md`.

## Known problems
- Generated json rows written in the cloud (pace row of `rules.json`, Wisp Ward, Stonehorn splash, Shuriken Lane,
  Mirrorblade power, ability powers of Stonehorn and Gravecaller, `audio.json` rename): Petr reruns `data:build` and
  `audio:build` locally to confirm.
- Balance since the pace: with no gear most heroes win 0-2 of 20; with `--gear mid` Serpent Shaman and Mistwarden win
  20, Deadeye 15, Mirrorblade 13. A full pass waits for Petr's pace playtest. `sim:run --hero all --gear mid` takes
  over 30 min: run heroes in parallel (4 cores), never one long background job.
- Lab from a script: a `.ts` file inside the repo run with `npx tsx` (scratchpad files cannot resolve
  `node_modules`); delete it after.
- `docs/STATUS.md` is ~520 lines; Petr has a local change that shortens it, not on GitHub: do not shorten it again,
  ask him to push it.
