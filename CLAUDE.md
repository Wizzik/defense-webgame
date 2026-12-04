@AGENTS.md

# Claude Code notes

The rules above (AGENTS.md) are shared with every AI tool and win over this section. These notes only add what is specific to Claude Code.

## Working with Petr
- Talk to Petr in Czech; code, identifiers, comments, commits and docs stay in English (AGENTS.md).
- Game texts are English only: never write new Czech in the game or its data; a required `cs` repeats `en` (Petr, 2026-11-28).
- Petr plays and tests the game himself: after each block of work, list in `docs/STATUS.md` exactly what he should check in the browser, with ready links (`https://wizzik.github.io/defense-webgame/?debug=1&...`).
- Give a recommendation, not a menu. Ask only when the answer changes what gets built (a number, a rule, a trade-off he must own).

## Workflow
1. Read `docs/NEXT.md` and do what it says; open only the files it names, and search (not read) `ARCHITECTURE.md`,
   `docs/DECISIONS.md` and `docs/STATUS.md` for the parts the task touches.
2. A feature that changes rules: a short plan in `docs/superpowers/plans/` (date-prefixed), then implement in small commits.
3. Before every commit: `npm run check` (skill `finish-task` has the full list).
4. A change of game behaviour on purpose changes the determinism digest: run `npm run sim:digest`, put the new value in `client/determinism/digest.test.ts`, say so in the commit and the PR.
5. Record every new rule or number in `docs/DECISIONS.md` and the outcome in `docs/STATUS.md`.
6. At the end of a block of work (and before a handoff): skill `project-update` (`/project-update`) rewrites
   `docs/NEXT.md` so the next session can start from it alone.

## Game data without the map (cloud sessions)
- A cloud container has no `data-source/` (the map is never committed), so `npm run data:build` cannot run there.
- Then change `design/*.yaml` **and** the matching rows of `data/generated/*.json` together, by the same rule `tools/data-build` applies (scaling, `levelGrowthExponent`, rounding), with a small script in the scratchpad rather than by eye. Mention it in the commit, so Petr can rerun `data:build` locally and confirm the files do not change.
- Skill `data-change` has the steps.

## Long sessions: when to hand off to a fresh one (Petr, 2026-11-27, revised 2026-11-28 and 2026-12-04)
- A fresh session is not free: its fixed start (instructions, tools, these files) costs tens of thousands of tokens,
  and reading history on top made it about 150k. So a new session reads `docs/NEXT.md` and the files it names, not the
  history (Petr, 2026-12-04). A long one is not free either: every step reprocesses the whole context.
- Stay in one session while the work stays on one topic, even when it is long. Do not hand off early or by a token
  count; do not hand off in the middle of a half-done change.
- Hand off at a natural boundary: a feature done and pushed, a PR merged, or the start of a large new topic (a new
  plan). Also when the context has grown so long that earlier details are being lost.
- Before the handoff: push every change (a branch of its own if it does not pass `npm run check` yet, and say so in
  the commit), then run `project-update`: `docs/NEXT.md` holds what is done, what is half done (files, failing
  tests) and the next actions in order.
- The new session (`create_session` on this repository and that branch) gets a short prompt: "Read `docs/NEXT.md`
  and do its next actions", plus anything Petr just decided. Tell Petr in Czech that the work moved and where.

## Project skills (`.claude/skills/`)
- `finish-task`: checks, docs, commit, push, draft PR.
- `data-change`: change game data (yaml + generated json) safely.
- `balance-check`: autopilot runs before and after a balance change, with a short table.
- `project-update`: moves what a session learned into the project: `docs/NEXT.md`, `STATUS.md`, `DECISIONS.md`.

## Local notes
- `CLAUDE.local.md` (gitignored) is for personal notes that must not reach the public repository.
