import { describe, expect, it } from "vitest";
import { BossZoneEvent, bossZoneCount, updateBossSpells } from "./boss-spells";
import { Role } from "./enemies";
import { EventKind } from "./events";
import { spawnBoss } from "./timeline";
import { enemyRun, eventsOf, type EnemyRun, typeOf } from "./testing/enemy-run";

/** An Iron Marshal 300 east of the hero, its spell ready, standing still and never attacking. */
function boss(run: EnemyRun): number {
  const slot = spawnBoss(run, typeOf(run, "iron-marshal"), Role.Hunter);
  const e = run.enemies;
  e.x[slot] = run.hero.x + 300;
  e.y[slot] = run.hero.y;
  e.spellTicks[slot] = 0;
  return slot;
}

function warnings(run: EnemyRun): number[] {
  return eventsOf(run, EventKind.BossZone).filter((k) => run.events.value[k] === BossZoneEvent.Warning);
}

describe("boss spells", () => {
  it("casts rain, line and nova in turn, one every everySeconds", () => {
    const run = enemyRun();
    const slot = boss(run);
    const rules = run.data.rules.bossSpells;
    run.events.clear();
    updateBossSpells(run);
    expect(warnings(run)).toHaveLength(rules.rain.count);
    expect(run.enemies.spellNext[slot]).toBe(1);
    expect(run.enemies.spellTicks[slot]).toBe(rules.everySeconds * 30);
    // nothing until the timer runs out
    for (let i = 0; i < rules.everySeconds * 30; i++) {
      run.events.clear();
      updateBossSpells(run);
      expect(warnings(run)).toHaveLength(0);
    }
    run.events.clear();
    updateBossSpells(run);
    expect(warnings(run)).toHaveLength(rules.line.count);
    run.enemies.spellTicks[slot] = 0;
    run.events.clear();
    updateBossSpells(run);
    const nova = warnings(run);
    expect(nova).toHaveLength(1);
    expect(run.events.x[nova[0]!]).toBe(run.hero.x);
    expect(run.events.u[nova[0]!]).toBe(rules.nova.radius);
    expect(run.enemies.spellNext[slot]).toBe(0);
  });

  it("a hero inside a cast's circles is hit once, a hero who left is not", () => {
    const run = enemyRun();
    const slot = boss(run);
    run.enemies.spellNext[slot] = 2; // nova on the hero
    updateBossSpells(run);
    run.enemies.spellTicks[slot] = 1_000_000;
    const before = run.hero.hp;
    const windup = Math.round(run.data.rules.bossSpells.nova.windupSeconds * 30);
    for (let i = 0; i < windup; i++) updateBossSpells(run);
    expect(run.hero.hp).toBeLessThan(before);
    expect(bossZoneCount(run)).toBe(0);

    run.enemies.spellTicks[slot] = 0;
    updateBossSpells(run); // rain around the hero
    run.enemies.spellTicks[slot] = 1_000_000;
    run.hero.x += 5000;
    const after = run.hero.hp;
    for (let i = 0; i < 60; i++) updateBossSpells(run);
    expect(run.hero.hp).toBe(after);
  });

  it("a stunned boss or one far from every hero does not cast", () => {
    const run = enemyRun();
    const slot = boss(run);
    run.enemies.stunTicks[slot] = 10;
    updateBossSpells(run);
    expect(bossZoneCount(run)).toBe(0);
    run.enemies.stunTicks[slot] = 0;
    run.enemies.x[slot] = run.hero.x + run.data.rules.bossSpells.castRange + 100;
    updateBossSpells(run);
    expect(bossZoneCount(run)).toBe(0);
  });

  it("each faction elite casts its own boss spell, firstSeconds after it is seen, then every everySeconds", () => {
    const run = enemyRun();
    const elites = run.data.rules.bossSpells.elites!;
    const counts: Record<string, number> = {
      rain: run.data.rules.bossSpells.rain.count, line: run.data.rules.bossSpells.line.count, nova: 1,
      ring: run.data.rules.bossSpells.phase2.ring.count,
    };
    expect(new Set(Object.values(elites.spells)).size).toBe(Object.keys(elites.spells).length);
    for (const [id, spell] of Object.entries(elites.spells)) {
      for (let i = 0; i < run.enemies.capacity; i++) if (run.enemies.alive[i] === 1) run.enemies.kill(i);
      const slot = run.enemies.spawn(typeOf(run, id), Role.Hunter, run.hero.x + 300, run.hero.y, 1e6, 1, run.tick);
      run.events.clear();
      updateBossSpells(run);
      expect(warnings(run)).toHaveLength(0);
      for (let t = 0; t < elites.firstSeconds * 30; t++) updateBossSpells(run);
      run.events.clear();
      updateBossSpells(run);
      expect(warnings(run), id).toHaveLength(counts[spell]!);
      expect(run.enemies.spellTicks[slot]).toBe(elites.everySeconds * 30);
      for (let t = 0; t < 600; t++) updateBossSpells(run);
    }
  });

  it("a common enemy casts nothing", () => {
    const run = enemyRun();
    run.enemies.spawn(typeOf(run, "shieldbearer"), Role.Hunter, run.hero.x + 300, run.hero.y, 1e6, 1, run.tick);
    run.events.clear();
    for (let t = 0; t < 300; t++) updateBossSpells(run);
    expect(warnings(run)).toHaveLength(0);
  });
});
