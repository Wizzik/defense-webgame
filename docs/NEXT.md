# Next

Updated: 2026-12-04. The crisis rebuild (spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, roadmap
`docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`) is at step 2. Step 1 (pace 0.75 and the Lab) is
merged to `main` (PR #65, at Petr's word 2026-12-04); Petr still plays it (checks in `docs/STATUS.md`, section
Crisis step 1).

## Current step: 2, Heroes
Roadmap row 2: "one feels good, then four (Stonehorn, Frostweaver, Arcfang, Gravecaller), two builds each"; done when
Petr names what each hero does differently. Spec section 3, Hrdinové: each hero gets his own core mechanic and two
builds; **Petr gets each hero's design before any code**; the other 20 heroes stay playable. It takes in batch 4's
stage 1 (quick fixes), stage 10 (hero identity) and the pilot parts of 6b (statuses, hero tags) and 6c (build control).
No plan file yet; branch: create `claude/crisis-step-2-heroes` from `main`.

## Waiting on Petr
- His playtest of step 1 (pace 0.85 / 0.75 / 0.65, the Lab, dodging boss circles). If he asks for another pace or
  more or fewer enemies, that comes before step 2's balance.
- His approval of the hero designs (action 2). No hero mechanic code before it.

## Next actions
1. Write the plan `docs/superpowers/plans/2026-12-04-crisis-step-2-heroes.md` (writing-plans skill):
   Task A = batch 4 stage 1 quick fixes (Wisp Ward = Serpent Totem rows, summon target priority, Mirrorblade's
   Shuriken Lane, Stonehorn cleave), already approved by Petr on 2026-11-30, so they may be built at once;
   Task B = one hero first (Stonehorn) with his core mechanic and two builds; Task C = Frostweaver, Arcfang,
   Gravecaller the same way; each task measured in the Lab (`sim/lab/measure.ts`) and with `npm run sim:run`.
2. Write the four hero designs for Petr (Czech, short: core mechanic, the four spells' roles, the two builds,
   strength and weakness, Lab numbers to aim for) into the plan's first section and ask him to approve them.
3. Build Task A (TDD, `npm run check`, digest, DECISIONS, STATUS checks), push, draft PR.
4. After Petr's approval: Task B, then Task C.

## Read only these
- `docs/superpowers/plans/2026-11-30-petr-batch-4.md`: sections "Stage 1: Quick fixes" (line ~167), "Stage 6b",
  "Stage 6c", "Research results" and "Stage 10" (line ~710-745). Not the rest.
- `docs/superpowers/specs/2026-12-01-batch-4-framework.md`: only if a hero rule there is unclear (search it).
- `design/heroes.yaml` and `design/abilities.yaml` rows of the four heroes (search by id); `sim/abilities/` for the
  kinds they use; `docs/TOOLS.md` for command flags.

## Known problems
- `data/generated/rules.json`'s `pace` row was written by hand in a cloud session: Petr reruns `data:build` locally.
- Lab minors left open (DECISIONS, Crisis Lab; PR #65 summary): Keep as A keeps a stale result, "-" when one side is
  "> 60 s", item-effect cooldowns and projectile speeds are not paced (not listed as such).
- `docs/STATUS.md` is ~500 lines; Petr has a local change that shortens it, not on GitHub: do not shorten it again,
  ask him to push it.
