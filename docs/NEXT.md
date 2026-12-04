# Next

Updated: 2026-12-04 (later). Crisis rebuild (spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`): steps 1-4 merged to `main`; steps 5 and 6 (core) are built and pushed (CI green), waiting on Petr's playtest; next: more crises and the rest of the director.

## Current step: 7, more crises and the rest of the director (Petr, 2026-12-04)
Petr: "Chtěl bych pokračovat ve vývoji, hlavně další eventy a dodělat directora". Work on branch
`claude/crisis-step-5-crises` (draft PR #69 to `main`, CI green at 34ae2de, not merged; merge only at Petr's word
"sluč to"; it holds steps 5-6: the big ring, towers, caravan / ram / choice, rewards, pings, chests only rings /
trinkets / neck, the director's core). Standing rules: no loss at 50 inside for now, the castle keeps 10 000 hp; do
not push the tag `classic-2026-11-30`; talk to Petr in Czech; a plan first for each rule change, tell Petr briefly.

## Waiting on Petr (nothing below blocks the next actions)
- Playtest of steps 5-6 (STATUS, the newest sections). Which visuals bore him most (asked 2026-12-04).

## Next actions
0. Check PR #69 CI on the head (`gh api repos/wizzik/defense-webgame/commits/<sha>/check-runs`); fix a red job first.
1. Plan `docs/superpowers/plans/<date>-crisis-step-7-events-director.md`, tell Petr in Czech what it does, then build
   in small commits (each: tests, `npm run sim:digest` -> `client/determinism/digest.test.ts`, `npm run check`):
   a. **More crises** from the ideas backlog `docs/superpowers/specs/2026-12-03-crisis-ideas-events.md` (read only
      the items you pick): recommend 2-3 that fit the existing pieces, e.g. 2 "Nekromantický rituál" (a circle
      outside to break in time, else raised dead), 5 "Sabotéři" (sneakers going for a tower or a gate inside),
      6 "Nepřátelský portál" (a portal outside spawning until destroyed), 14 "Uprchlíci" (escort, like the caravan).
      Each a crisis card (spec section 14: warning, decision, split pressure, failure, recovery) in
      `rules.crises` + `sim/crises.ts` (split into a file per crisis when it grows), HUD lines in
      `client/ui/crisis-hud.ts`, visuals in `client/render/crisis-view.ts`, autopilot in `sim/bot.ts`.
   b. **Let the director pick the crises** (batch 4 plan `docs/superpowers/plans/2026-11-30-petr-batch-4.md`,
      "Stage 6", line ~350: "peak may start one map event"): replace the fixed `rules.crises.schedule` by the
      director starting a crisis in a peak (never in relax or stress > 0.6), with a minimum gap and one choice a run.
   c. **The rest of the director** (same Stage 6): elite affixes in a dominant peak (`sim/elite-affixes.ts`: swift,
      armored, vampiric, explosive), boss modifiers when gear is high (`sim/boss-modifiers.ts`: enraged, shielded,
      summoner), co-op combined attacks (pincer packs), the relax merchant (buy / sell / reroll at the castle),
      difficulty rules (`rules.difficulty.levels.<id>.director`).
   d. The autopilot saves no caravan (`sim/bot.ts`); a rule that works (tried "fewer than 10 inside": 1 of 18).
2. `sim:run --gear mid` (4 heroes in parallel, about 30 min) before / after each balance-moving commit; STATUS
   sections with Petr's checks and ready links; DECISIONS for every number.

## Read only these
- `sim/director.ts`, `sim/crises.ts`, `sim/run.ts` `step`, `sim/spawner.ts`, `sim/bot.ts` (search `crisis step`).
- Search, do not read: `docs/DECISIONS.md` ("Crisis step 6", "Crisis step 5", "Chests"), `docs/STATUS.md`,
  `ARCHITECTURE.md`, the batch 4 plan's Stage 6 (line ~350), the framework spec
  `docs/superpowers/specs/2026-12-01-batch-4-framework.md` section 14.

## Known problems
- Autopilot with the director (`--gear mid`, seeds 1-3): Mistwarden 1/3, Serpent Shaman 1/3, Frostweaver 1/3,
  Stonehorn 0/3 (loses at 11-19 min); no caravan saved; not tuned, Petr plays first.
- Slow tests: `npm run check` about 5 min; the digest test about 60 s; `sim/bot.test.ts` alone takes minutes (do not
  wrap it in a 2-minute timeout). Never run `git stash` around a background command.
- `npm run assets:build` rewrites the date of every row of `assets/LICENSES.md`: keep only the new rows.
- Generated json written in the cloud (`worlds.json`, `rules.json` in steps 5-6): Petr reruns `data:build` locally.
- Worlds 2-5 have no ring wall, tower spots or crises (the director runs there too) (closed in the world screen, debug only).
- `docs/STATUS.md` is long (~610 lines); Petr has a local change that shortens it: do not shorten it, ask him to push it.
