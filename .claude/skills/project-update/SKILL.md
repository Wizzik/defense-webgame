---
name: project-update
description: Use at the end of a block of work on Defense Webgame, before a handoff to a fresh session, or when Petr types /project-update - moves what the session learned out of the conversation into docs/NEXT.md, docs/STATUS.md and docs/DECISIONS.md.
---

# Project update

The conversation is lost when the session ends; the repository is not. A new session reads only `docs/NEXT.md` and
the files it names (Petr, 2026-12-04), so everything it needs must be written there. Run every step.

1. **What was done.** From `git log --oneline <start>..HEAD` and the session, list the finished work in a few lines.
2. **Decisions.** Every new rule, number or ruling (yours or Petr's, with his words in Czech when he gave them) goes
   into `docs/DECISIONS.md`, in the section of the feature, newest first. Nothing that only lives in the chat.
3. **Status.** In `docs/STATUS.md`: the outcome, what Petr checks (ready links) and what is open. When it is longer
   than about 300 lines, move the oldest finished sections (merged and played by Petr) to `docs/archive/` with a pointer.
4. **Unfinished work.** Anything half done: the files, the failing tests, the branch it is pushed to.
5. **Docs against the code.** For every file, command, flag or id you name in `NEXT.md` and in this session's STATUS
   and DECISIONS lines, check that it exists (`ls`, `grep -n`). Fix a stale line; never leave a name you did not check.
6. **Rewrite `docs/NEXT.md`** (replace it; at most about 60 lines; English):
   - `Updated:` date and one line on where the project is.
   - `Current step:` the step of `docs/superpowers/plans/2026-12-03-crisis-rebuild-roadmap.md`, its plan file and the
     task inside it, the branch and the PR (with merge state).
   - `Waiting on Petr:` what he must play or decide, if anything (and that nothing proceeds past it).
   - `Next actions:` numbered, concrete, each with the files it touches. The first one must be doable without asking.
   - `Read only these:` the few files (and sections) the next actions need.
   - `Known problems:` failing tests, risks, open questions.
   Do not copy history into it: it points to STATUS and DECISIONS for that.
7. **Commit** `docs: project update (<topic>)` with the session's trailers, push to the working branch.
8. Tell Petr in Czech in two or three lines what NEXT.md now says comes next.
