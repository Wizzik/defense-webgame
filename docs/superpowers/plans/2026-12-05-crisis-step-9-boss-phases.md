# Crisis step 9 (roadmap row 6): two-phase boss, cause of death, elite health bars

Roadmap `2026-12-03-crisis-rebuild-roadmap.md` row 6; spec section 5 row 6 ("boss mění chování při 50 % HP, po prohře
vidíš příčinu"). The spec wins over batch 4 stage 11 (66 % and 33 %, per-boss data, Hell's third phase): one phase
change at 50 %, the same rule for every boss. From batch 4 stage 5 only the elite bars (bosses keep the boss bar).
Branch `claude/crisis-step-9-boss`. Done when: a boss changes at 50 % and the end screen names what killed the hero
or broke the castle.

## Rules (new numbers go to `rules.bossPhase` in `design/rules.yaml` and `docs/DECISIONS.md`)
1. **Phase 2 at 50 % hp.** The first step a boss (minibosses and the final boss) stands at or under
   `bossPhase.hpShare` **0.5** of its max hp, it enters phase 2 once: `BossPhase` event (slot, type, x, y), its spell
   timer is set to 0 and its next spell is the new **Ring**, then it casts the four spells in turn (Rain, Line, Nova,
   Ring) every `everySeconds` x `bossPhase.spellEvery` **0.75** (2 s -> 1.5 s), and walks x `bossPhase.speed` **1.15**.
   A modifier (enraged, shielded, summoner) and the final enrage stay as they are and stack.
2. **Ring:** `bossPhase.ring` **10** circles of radius **140** on a ring of radius **380** around the boss, warning
   **1.3 s**: standing at mid range is the danger, step in to the boss or out. Damage like the other spells.
   No rng (fixed angles from a table, no trig).
3. **Cause of death.** Every hit on a hero remembers the enemy type (-1 none) and the way (attack, slam, strike,
   charge, spell circle, cloud, storm, fire). When a hero's hp goes from above 0 to 0 or less, the player keeps
   `deathType`, `deathWay` (and the tick). The castle keeps the type and way of the last hit too (`castle.lastHitType`,
   `lastHitWay`: attack, slam, strike, saboteur blast). Not part of `stateHash` (derived, no rule reads it); the
   `HeroHit` event keeps its `u` field as today.
4. **End screen:** under the title one line: "Slain by Iron Marshal (boss): ring of fire" / "Slain by an elite: Orc
   Captain's charge" / "Slain by a Ghoul" / "Slain by the storm"; a castle loss: "Last blow: Orc Captain (elite) at
   the castle". Co-op: the viewer's own hero. English only (Czech key repeats English, per the standing rule).
5. **Boss phase in the client:** news line "{boss} is furious!" (`Announcer`), a camera shake, the boss bar shows a
   mark at 50 % and turns to the enrage tint in phase 2; the enrage sound.
6. **Elite health bars** (batch 4 stage 5, elites only): every living elite (`run.isElite`, so rush elites, crisis
   keepers, rams, brood mothers) gets a 70 x 7 bar with a gold edge above it, always shown; common enemies none,
   bosses none (the boss bar). One `InstancedMesh`, camera-facing quads, no allocation per frame;
   `window.__game.render.healthBars` = bars drawn.

## Tasks (small commits)
1. `sim`: `rules.bossPhase` (yaml + `data/generated/rules.json` by the same rule, schema), `EnemyStore.bossPhase`
   (Uint8Array), the phase check in `updateBossSpells`, the Ring spell, the walking scale (`sim/enemy-ai.ts` speed),
   `EventKind.BossPhase`. Tests `sim/boss-phase.test.ts`: enters once at 50 %, Ring lays 10 circles at 380, cadence
   1.5 s, speed. Digest updated.
2. `sim`: death cause (`sim/death-cause.ts`: `HitWay`, record in `damageHero` and `damageCastle` through an optional
   `way` argument; callers pass theirs). Tests: a slam kills -> boss type + slam; a cloud kills -> cloud; castle.
3. `client`: end screen line (`client/ui/death-cause-lines.ts` pure + test), boss phase news, shake, sound, boss bar mark.
4. `client`: elite health bars (`client/render/health-bars.ts` + test which enemies get one), e2e check.
5. `npm run check`, `sim:digest`, e2e (`webgl2-fallback`), a short `balance-check` (autopilot seeds 1-5, before / after:
   final boss fight length, losses), docs, `project-update`.

## What Petr checks
- `?debug=1&phase=7` (first miniboss): at half hp the news, the faster casts, the ring of circles around the boss.
- Die on purpose to a boss and to common enemies: the end screen names the killer and the way.
- Elites carry gold-edged bars; common enemies none.
