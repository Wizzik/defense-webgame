# Crisis step 1: Pace and Lab Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Slow the game by about 25 % and give Petr a Lab screen that measures heroes and enemies in the real simulation.

**Architecture:** `applyPace` is a pure change of validated game data, run by both data loaders, so `data:build` and the generated numbers stay untouched. The Lab drives a normal `Run` with `lab: true` (no spawns or world events) in pure `sim/lab/` code; the client screen only shows the result.

**Tech Stack:** TypeScript, Zod, Vitest, Vite, DOM UI.

**Spec:** `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md` (sections Tempo, Lab, step 1)

## Global Constraints

- Movement x0.75; spell cooldowns x1.25; pauses between enemy attacks x1.25. Hero base attack, dash, blink, warning circles and enemy count do not change.
- Run length stays: final boss at 16:40 (`durationSeconds: 1000`).
- `sim/` stays deterministic: no `Math.random`, dates, or trig. New texts English only (`cs` repeats `en`).
- The Lab never writes to saves or `design/*.yaml`.
- `npm run check` before every commit; where `python3` is missing (Petr's Windows) run `npm run typecheck` and `npm test`, name the known `tests/assets.test.ts` failures, let CI run the rest.

## Review Focus

- A hero that never kills the enemy in 60 s: shows "> 60 s", not 0 or a blank (Task 2, Task 3).
- A summon or aura hero: its damage counts for its slot (Task 2).
- Count 0, negative, or over 100: clamped to 1-100 (Task 2).
- Pace applied twice: the second call must not slow the game again (Task 1).
- Changing the Lab while the result is old: the old numbers are marked stale (Task 3).

---

### Task 1: Pace

**Files:** Create `data/pace.ts`, `data/pace.test.ts`. Modify `data/schema/rules.ts`, `design/rules.yaml`, `data/generated/rules.json`, `client/game/data.ts`, `sim/testing/game-data.ts`, `client/game/params.ts`, `client/game/params.test.ts`, `client/main.ts`, `client/net/protocol.ts`, `client/determinism/digest.test.ts`.

**Interfaces:**
- `rules.pace?: { move: number; spellCooldown: number; enemyAttack: number }` (all positive; missing = all 1).
- `applyPace(data: GameData, pace?: Pace): GameData`: returns a new object, input untouched, `rules.pace` removed from the result (so a second call changes nothing); `pace` argument wins over `rules.pace`.
- `paceOf(factor: number): Pace` = `{ move: factor, spellCooldown: 2 - factor, enemyAttack: 2 - factor }` (0.75 gives 1.25).
- `loadGameData(paceFactor?: number): GameData`; `gameData()` returns paced data. `GameParams.pace?: 0.85 | 0.75 | 0.65`, only with `debug=1`.

Fields: move = `heroes[].moveSpeed`, `enemies[].moveSpeed`, `abilities[].params.moveSpeed` rows (pets). spellCooldown = `abilities[].cooldown` rows. enemyAttack = `enemies[].attack.cooldown`, `heal.cooldown`, `charge.cooldownSeconds`, both ends of `slam.cooldownSeconds`, `strike.cooldownSeconds`, `raise.cooldownSeconds`, `bloodlust.cooldownSeconds`, `rules.bossSpells.everySeconds`. No rounding.

- [ ] **Step 1: Write the failing test** `data/pace.test.ts` (raw data through `validateGameData`)

```ts
const slow = applyPace(raw, { move: 0.75, spellCooldown: 1.25, enemyAttack: 1.25 });
expect(slow.heroes[0]!.moveSpeed).toBeCloseTo(raw.heroes[0]!.moveSpeed * 0.75);
expect(slow.heroes[0]!.baseAttack).toEqual(raw.heroes[0]!.baseAttack);
expect(slow.enemies[0]!.attack.cooldown).toBeCloseTo(raw.enemies[0]!.attack.cooldown * 1.25);
expect(slow.rules.bossSpells.everySeconds).toBeCloseTo(raw.rules.bossSpells.everySeconds * 1.25);
expect(slow.rules.run).toEqual(raw.rules.run);
expect(slow.rules.hero).toEqual(raw.rules.hero);
for (const [i, a] of raw.abilities.entries()) a.cooldown.forEach((c, k) => expect(slow.abilities[i]!.cooldown[k]).toBeCloseTo(c * 1.25));
const withSlam = raw.enemies.findIndex((e) => e.slam);
expect(slow.enemies[withSlam]!.slam!.windupSeconds).toBe(raw.enemies[withSlam]!.slam!.windupSeconds);
expect(applyPace(slow)).toEqual(slow);
expect(paceOf(0.65)).toEqual({ move: 0.65, spellCooldown: 1.35, enemyAttack: 1.35 });
```

- [ ] **Step 2:** Run `npx vitest run data/pace.test.ts`. Expected: FAIL, cannot find `./pace`.
- [ ] **Step 3:** Implement the interfaces above. Put `pace: { move: 0.75, spellCooldown: 1.25, enemyAttack: 1.25 }` into `design/rules.yaml` and the same value into `data/generated/rules.json`.
- [ ] **Step 4:** Add params tests: `?debug=1&pace=0.65` gives 0.65; without debug, and for `pace=2`, it is `undefined`. `main.ts` reads params before `loadGameData(params.pace)`. Co-op ignores the override (its data always uses `rules.pace`), so clients cannot differ.
- [ ] **Step 5:** Set `PROTOCOL_VERSION` to 7. Run `npm run sim:digest`; put the value into `digest.test.ts`.
- [ ] **Step 6:** Run `npm run check`. A test that pins an old speed, cooldown or balance count: update it only when the pace explains the change, and list it in the commit body. Any other failure is a bug.
- [ ] **Step 7:** Run `npm run sim:run -- --hero all --seeds 1-20` at `f48f15c` and on the branch; write wins and deaths by phase into `docs/DECISIONS.md`, section Crisis pace. Do not retune enemy count here.
- [ ] **Step 8:** Commit `feat(sim): slower pace (move x0.75, cooldowns and enemy attacks x1.25)`.

### Task 2: Lab measurements

**Files:** Create `sim/lab/measure.ts`, `sim/lab/measure.test.ts`. Modify `sim/run.ts` (`RunOptions.lab`), `sim/index.ts`.

**Interfaces:**
- `RunOptions.lab?: boolean`: the step skips `updateFaction`, `updateTimeline`, `spawnEnemies`, `updateOrbs`, `updateHazard`, `updateChests`, `openOffer`; enemies never target the castle; islands are not built. Missing = today's behaviour, same digest.
- `interface LabSetup { hero: string; level: number; abilities: readonly { id: string; level: number }[]; loadout: readonly LoadoutEntry[]; enemy: string; count: number; phase: number; difficulty: DifficultyId; seed: number }`
- `interface LabSource { name: string; dps: number; share: number; hits: number; averageHit: number; casts: number; hitsPerCast: number | null }`
- `interface LabAbility { id: string; level: number; cooldown: number; range: number | null; area: number | null }`
- `interface LabResult { dps: number; sources: LabSource[]; abilities: LabAbility[]; firstKill: number | null; allKilled: number | null; heroDeath: number | null; enemyHp: number; enemyDps: number }`
- `measureLab(data: GameData, setup: LabSetup): LabResult`; `LAB_SECONDS = { dps: 30, limit: 60 }`.

Three separate runs, hero standing (`NO_INPUT`, abilities auto-cast), enemies in a square grid 100 apart, centre 300 north of the hero:
1. DPS, 30 s: enemy hp 1e9, damage scale 0.
2. Kill times, up to 60 s: real hp, damage scale 0. `null` when not reached.
3. Hero death, up to 60 s: enemy hp 1e9, real damage. `null` when he lives. `enemyDps` = damage taken / time.

Level: set with `debugGrantXp`, then clear pending level-ups. Abilities: signature and ultimate by id into their slot (level 0 = not learned), shared and passives by `learnAbility`. Phase uses `timeScale` at the phase start; hp and damage come from `enemyHp` and `enemyDamageScale`. Casts = the times a slot's cooldown rises between steps; `hitsPerCast` is null with no casts. `LabAbility.cooldown` is in seconds from `abilityCooldownTicks`; `area` is the first of radius, hitRadius, width at the level, x hero area scale. `name` is the ability id, `attack`, `item` or `thorns`.

- [ ] **Step 1: Write the failing tests** `sim/lab/measure.test.ts`, setup helper `lab(over)` = stonehorn, level 1, his first signature at 1, no loadout, 5 shieldbearers, phase 1, normal, seed 1

```ts
expect(measureLab(data, lab({}))).toEqual(measureLab(data, lab({})));           // deterministic
const r = measureLab(data, lab({}));
expect(r.dps).toBeGreaterThan(0);
expect(r.sources.reduce((s, x) => s + x.dps, 0)).toBeCloseTo(r.dps);
expect(r.firstKill!).toBeLessThanOrEqual(r.allKilled!);
expect(measureLab(data, lab({ level: 20 })).dps).toBeGreaterThan(r.dps);
expect(measureLab(data, lab({ enemy: "dread-regent" })).allKilled).toBeNull();
const summon = measureLab(data, lab({ hero: "serpent-shaman", abilities: [{ id: "serpent-totem", level: 1 }] }));
expect(summon.sources.find((s) => s.name === "serpent-totem")!.dps).toBeGreaterThan(0);
expect(measureLab(data, lab({ count: 0 }))).toEqual(measureLab(data, lab({ count: 1 })));
expect(measureLab(data, lab({ count: 999 }))).toEqual(measureLab(data, lab({ count: 100 })));
expect(() => measureLab(data, lab({ hero: "nobody" }))).toThrow("unknown hero");
expect(() => measureLab(data, lab({ enemy: "nobody" }))).toThrow("unknown enemy");
```

- [ ] **Step 2:** Run `npx vitest run sim/lab/measure.test.ts`. Expected: FAIL, cannot find `./measure`.
- [ ] **Step 3:** Implement the interfaces; export from `sim/index.ts`.
- [ ] **Step 4:** Run the test and `npm run sim:digest`. Expected: PASS, digest equal to Task 1's.
- [ ] **Step 5:** `npm run check`, then commit `feat(sim): Lab measurements on the real simulation`.

### Task 3: Lab screen

**Files:** Create `client/ui/lab-screen.ts`, `client/ui/lab-lines.ts`, `client/ui/lab-lines.test.ts`, `e2e/lab.spec.ts`. Modify `client/ui/menu.ts` (button `#lab`, handler `onLab`), `client/main.ts` (also its `target?.closest("#menu, ...")` list: add `#lab-screen`), `client/ui/messages-en.ts`, `client/ui/messages-cs.ts`, `client/ui/style.css`.

**Interfaces:**
- Consumes: `measureLab`, `LabSetup`, `LabResult` (Task 2), `Session.loadoutFor`.
- `labTime(seconds: number | null): string`; `labRows(result: LabResult, name: (source: string) => string): string[][]`.
- `class LabScreen { constructor(parent, deps: { data; loadoutFor(hero: string): readonly LoadoutEntry[]; onClose(): void }); open(heroId: string, lang: Lang): void }`, root id `lab-screen`, pattern of `GearScreen`.

Controls: hero; level 1-70; each of the hero's abilities (0 to its top level); two shared spells and four passives (or none); "Use my gear"; enemy (bosses too); count 1-100; phase 1-20; difficulty; buttons Measure, Keep as A, Back. Output: total DPS; per source DPS, share, average hit, hits per cast; per spell cooldown, range, area; first kill, all killed, hero death, enemy hp, enemy DPS; with a kept A, the difference in percent. Changing any control adds class `stale` and the text "Settings changed. Measure again." "Trial change" inputs: spell damage x, spell cooldown x, hero hp x, enemy hp x, enemy damage x (0.1-10, default 1), applied to a `structuredClone` of the data.

- [ ] **Step 1: Write the failing test** `client/ui/lab-lines.test.ts`

```ts
expect(labTime(null)).toBe("> 60 s");
expect(labTime(3.14)).toBe("3.1 s");
expect(labRows(sample, (s) => s)[0]).toEqual(["attack", "120", "60 %", "40", "-"]); // hitsPerCast null
```
`sample` has one source: attack, dps 120, share 0.6, hits 90, averageHit 40, casts 0, hitsPerCast null.

- [ ] **Step 2:** Run it. Expected: FAIL, cannot find `./lab-lines`.
- [ ] **Step 3:** Implement the interfaces. Measure runs after one `requestAnimationFrame` with "Measuring..." shown; an error's text is shown in the panel.
- [ ] **Step 4:** e2e: open `#lab`, press Measure, the total DPS is above 0; change the count, `#lab-screen` result has class `stale`; Back shows `#menu`.
- [ ] **Step 5:** `npm run check`, `npm run build`, `npx playwright test e2e/lab.spec.ts --project=webgl2-fallback --trace off`.
- [ ] **Step 6:** Commit `feat(client): Lab screen`. Write into STATUS what Petr checks: Lab from the menu; `?debug=1&pace=0.85`, `0.75`, `0.65`; whether dodging boss circles still works. These links work on a local build until the merge.
