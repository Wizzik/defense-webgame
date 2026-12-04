# AGENTS.md - rules for AI agents

Defense Webgame is a browser game (TypeScript + Three.js + Vite, deterministic `sim/`, co-op over PeerJS), first a
clean-room remake of a Warcraft III map, now being rebuilt into a crisis-management survival co-op for 1-4 players
(defend the walls, build, choose between crises; spec `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`).

Approved rules and numbers (`docs/DECISIONS.md`, the spec, an approved plan) are binding: do not change a mechanic
on your own. Propose the change, Petr decides.

## Start here
- `docs/NEXT.md`: the current step, its branch and PR, the files it needs and the next actions. Read it first and
  only it; then open just the files it names. It is kept under about 60 lines (Petr, 2026-12-04: a new session must
  not spend 100k tokens reading history).
- `docs/STATUS.md`: the log of finished and waiting work and what Petr checks. Search it; read a section only when the
  task touches it.
- `ARCHITECTURE.md`: map of the code and the data flow (search it).
- `docs/DECISIONS.md`: decisions already made. Check it before you change a rule; decisions of 2026-11-24 and older
  are in `docs/archive/decisions-2026-11-11-to-24.md` and still apply (search it, do not read it whole).
- The spec and plans are long and in Czech: read only the section your task needs.
- Do not read `data/generated/*.json` or map exports whole; query them (`node -e`, `python3 -I -c`).
- When a block of work ends, run the skill `project-update`: it rewrites `docs/NEXT.md`, logs the outcome in
  `docs/STATUS.md` and the rules in `docs/DECISIONS.md`. Update `docs/STATUS.md` when a task or phase finishes. Keep it short (about 300 lines): when it grows past that, move
  the oldest finished sections (merged and played by Petr) to `docs/archive/` and leave a pointer (Petr, 2026-11-28).
  The same for `docs/DECISIONS.md`: its oldest sections move to `docs/archive/` and still apply there.

## Clean room
The repository is public (decided 2026-11-04): never commit anything that must not be published.
- Never commit `data-source/`, `xhero/`, `*.w3x` or extracted map files (`war3map.*`).
- Never copy tooltips, texts or other content from the map into the game. Write original content.
- Map identifiers and names (rawcodes, hero, ability and trigger names) are allowed only in `tools/`, `design/` and `docs/`, for traceability. They never appear in anything shipped to players: `client/`, `sim/`, UI texts, or data the client bundles.
- `data/generated/*.json` carries no map codes: `source` and `review` live only in `design/*.yaml`.
- `tests/repo-guard.test.ts` and `data/generated.test.ts` enforce the file and data rules.

## Data pipeline
- `data/generated/*.json` is generated - never edit it by hand.
- `design/scaling.yaml` holds the uniform multipliers and `abilities.levelGrowthExponent`, which flattens every damage and heal row from level 1 (`value[L] = value[1] x (value[L] / value[1]) ^ e`, level 1 stays); `rules.hero.spellPowerPerInt` is the spell power per Int point.
- To change game data, edit `design/*.yaml`, then run `npm run map:extract -- <map.w3x> <label>` (local, output untracked) and `npm run data:build -- --source data-source/<label>/out --out data/generated`, and commit the regenerated files.
- `data:build` cannot run in CI (no map data there).
- Worlds live in `design/worlds.yaml` (order = world number; names, blurbs, card colour, `ready`, the map skeleton `map`: paths, the wall segments, island rules, kept-clear zones, the natural event `hazard`, and `bosses`: each boss's name and look in that world), the difficulty table in `rules.difficulty` of `design/rules.yaml`.
- Items live in `design/items.yaml` (budgets and units in its header and in `docs/DECISIONS.md`, section Gear, drops and chests); random items (from 2026-11-27) in `design/item-bases.yaml`, `design/affixes.yaml` and `design/item-names.yaml` (copied into `data/generated/loot.json`) with their numbers in `rules.loot`; gold per enemy type in `design/enemies.yaml`; chest prices, gear levels and drop tables in `design/rules.yaml`.

## Commands
Everyday commands; every flag, URL parameter, `window.__game` field and the asset pipeline are in `docs/TOOLS.md`
(search it, do not read it whole).
- `npm run check` - typecheck + tests (must pass before every commit)
- `npm run build` - production build into `dist/`
- `npx playwright test --project=webgl2-fallback --trace off` - the game's e2e tests in this container
- `npm run sim:digest` - the determinism digest (`client/determinism/digest.test.ts` pins it; a game change on purpose updates it)
- `npm run sim:run -- --hero all --seeds 1-20` - autopilot balance runs
- Game page debug: `?debug=1` (plus `seed`, `hero`, `phase`, `world`, `difficulty`, `pace`, `mate`, `lang`); `window.__game` holds the state

## Assets
- Models, icons and audio come from pinned CC0 / CC BY sources through `tools/assets-build/` and `tools/audio-build/`;
  every asset is listed in `assets/LICENSES.md`; budgets are guarded by `tests/assets.test.ts` (details: `docs/TOOLS.md`).

## Code rules
- `meta/` (collection, dolls, drops, reading saved data) is pure like `sim/`: no DOM and no storage; the client stores the data.
- `sim/` is pure: no `three`, no imports from `client/`, no DOM globals (`window`, `document`, `navigator`, `globalThis`).
- `sim/` is deterministic: same seed and same inputs give the same state in any browser. Fixed step of 30 ticks per second, time counted in ticks. Randomness only from the seeded `Rng`. No `Math.random`, `Date`, `performance`, `setTimeout`, `setInterval` or `requestAnimationFrame`. No `Math.sin|cos|tan|asin|acos|atan|atan2|sinh|cosh|tanh|asinh|acosh|atanh|exp|expm1|log|log1p|log2|log10|pow|cbrt|hypot` and no `**` (engines may differ); compute directions with vectors and `Math.sqrt`.
- `Run.step()` does not allocate in a normal step: entities live in typed arrays of fixed capacity. Only a rare event (the card offer) may allocate.
- Systems run in the fixed order of `Run.step` in `sim/run.ts`.
- Code, identifiers and comments are in English. Player-facing texts: **English only, never write new Czech**
  (Petr, 2026-11-27 and 2026-11-28). The existing Czech stays, and a message key missing from
  `client/ui/messages-cs.ts` shows the English text. Data texts (`{ en, cs }` in `design/*.yaml`) keep their schema:
  a new row's `cs` repeats the English text.
- Every asset must be listed in `assets/LICENSES.md`.
- Keep files small, one role per file.
- Use Conventional Commits; commit only after `npm run check` passes.
- Dependency versions are exact and locked in `package-lock.json`.
