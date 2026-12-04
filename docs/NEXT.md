# Next

Updated: 2026-12-04. Crisis rebuild (spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`): steps 1-4 merged to `main`; step 5 (the big ring,
tower reach and models, crises, rewards, pings) is built and pushed, waiting on Petr's playtest.

## Current step: 5b, spell chests (then the director)
Plan of step 5: `docs/superpowers/plans/2026-12-04-crisis-step-5-crises.md` (all built; "As built" lists what
differs from the plan). Branch `claude/crisis-step-5-crises`, draft PR #69 to `main` (not merged; merge only at
Petr's word "sluč to"). Standing rules: no loss at 50 inside for now, the castle keeps 10 000 hp; do not push the tag
`classic-2026-11-30`; talk to Petr in Czech.

## Waiting on Petr (nothing below blocks 5b)
- Playtest of step 5 (STATUS, "Crisis step 5: crises" and "Crisis step 5, task 0"): is the choice real, are 300 / 150
  gold and an item worth it, do the towers read well. Then merge of PR #69.
- Which visuals bore him most (asked 2026-12-04: "vizuální stránka i základní je extrém nuda"): a visual step of its
  own after 5b, unless he asks for it first.

## Next actions
0. Check PR #69 CI on the head (`gh api repos/wizzik/defense-webgame/commits/<sha>/check-runs`); fix a red job first.
1. Step 5b, spell chests (spec "Truhly a itemy": a chest costs gold and offers 3 spell cards like a level; with
   nothing left to raise, an attribute; no items from chests). Short plan
   `docs/superpowers/plans/<date>-crisis-step-5b-chests.md`, then build: today's chests in `sim/chests.ts`
   (item offers, `rules.chests` in `design/rules.yaml`), the level offer `openOffer` in `sim/cards.ts`,
   the client chest UI `client/ui/chest-compare.ts`; tests; digest; e2e; STATUS checks.
2. Then the director: batch 4 plan `docs/superpowers/plans/2026-11-30-petr-batch-4.md`, "Stage 6: Intensity
   director" (it would replace the fixed `rules.crises.schedule`).
3. Sounds of the crises (warning, ram hits, caravan saved): `client/audio/event-cues.ts` has them as "skip".

## Read only these
- Spec section 3 "Truhly a itemy"; `sim/chests.ts`, `sim/cards.ts` (`openOffer`), `sim/run.ts` `step`.
- Search, do not read: `ARCHITECTURE.md`, `docs/DECISIONS.md` ("Crisis step 5", "Gear, drops and chests" in the
  archive), `docs/STATUS.md`.

## Known problems
- Autopilot with crises (`--gear mid`, seeds 1-3): Mistwarden 2/3, Serpent Shaman 1/3, Stonehorn and Frostweaver lose
  at 4-10 min and save no crisis; not tuned, Petr plays first.
- Slow tests: `npm run check` about 5 min; the digest test about 60 s; `sim/bot.test.ts` alone takes minutes (do not
  wrap it in a 2-minute timeout). Never run `git stash` around a background command.
- `npm run assets:build` rewrites the date of every row of `assets/LICENSES.md`: keep only the new rows.
- Generated json written in the cloud (`worlds.json`, `rules.json` in step 5): Petr reruns `data:build` locally.
- Worlds 2-5 have no ring wall, tower spots or crises (closed in the world screen, debug only).
- `docs/STATUS.md` is long (~610 lines); Petr has a local change that shortens it: do not shorten it, ask him to push it.
