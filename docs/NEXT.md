# Next

Updated: 2026-12-04 (later). Crisis rebuild (spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`): steps 1-4 merged to `main`; steps 5 and 6 (core) are built and pushed, waiting on Petr's playtest.

## Current step: 6, the director: its next parts
Built on branch `claude/crisis-step-5-crises`, draft PR #69 to `main` (not merged; merge only at Petr's word "sluč
to"): the big ring, towers (reach, models), crises (caravan, ram, choice), rewards, pings, chests only for rings,
trinkets and neck (Petr: no spell chests), the director's core (plan
`docs/superpowers/plans/2026-12-04-crisis-step-6-director.md`). Standing rules: no loss at 50 inside for now, the
castle keeps 10 000 hp; do not push the tag `classic-2026-11-30`; talk to Petr in Czech.

## Waiting on Petr (nothing below blocks the next actions)
- Playtest of step 5 and 6 (STATUS, the three newest sections): is the choice real, are the rewards worth it, does
  the director's peak / relax feel right. Then merge of PR #69.
- Which visuals bore him most (asked 2026-12-04): a visual step of its own, unless he asks for it first.

## Next actions
0. Check PR #69 CI on the head (`gh api repos/wizzik/defense-webgame/commits/<sha>/check-runs`); fix a red job first.
1. Autopilot: it saves no caravan (`sim/bot.ts`, the escort needs nobody inside the wall). Tried 2026-12-04:
   escorting while fewer than 10 are inside saved 1 of 18 caravans and cost Mistwarden a win (the inside count is
   rarely that low): reverted. A better rule needs thought (e.g. escort only right after a peak's relax starts).
2. The director's next parts from the batch 4 plan `docs/superpowers/plans/2026-11-30-petr-batch-4.md`, "Stage 6",
   each its own short plan and commit: elite affixes (`sim/elite-affixes.ts`: swift, armored, vampiric, explosive in a
   dominant peak), boss modifiers (`sim/boss-modifiers.ts`), the relax merchant. Ask Petr which first only if unsure.
3. Balance after Petr's play: strong heroes lose more often with the director (Mistwarden 1/3), weak ones last much
   longer.

## Read only these
- `sim/director.ts`, `sim/crises.ts`, `sim/bot.ts` (the crisis block, search `crisis step 5`), `sim/spawner.ts`.
- Search, do not read: `docs/DECISIONS.md` ("Crisis step 6", "Crisis step 5", "Chests"), `docs/STATUS.md`,
  `ARCHITECTURE.md`; the batch 4 plan's Stage 6 (line ~350).

## Known problems
- Autopilot with the director (`--gear mid`, seeds 1-3): Mistwarden 1/3, Serpent Shaman 1/3, Frostweaver 1/3,
  Stonehorn 0/3 (loses at 11-19 min); no caravan saved; not tuned, Petr plays first.
- Slow tests: `npm run check` about 5 min; the digest test about 60 s; `sim/bot.test.ts` alone takes minutes (do not
  wrap it in a 2-minute timeout). Never run `git stash` around a background command.
- `npm run assets:build` rewrites the date of every row of `assets/LICENSES.md`: keep only the new rows.
- Generated json written in the cloud (`worlds.json`, `rules.json` in steps 5-6): Petr reruns `data:build` locally.
- Worlds 2-5 have no ring wall, tower spots or crises (the director runs there too) (closed in the world screen, debug only).
- `docs/STATUS.md` is long (~610 lines); Petr has a local change that shortens it: do not shorten it, ask him to push it.
