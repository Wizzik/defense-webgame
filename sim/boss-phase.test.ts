import { describe, expect, it } from "vitest";
import { BossSpell, BossZoneEvent, bossPhaseSpeedScale, updateBossSpells } from "./boss-spells";
import { Role } from "./enemies";
import { EventKind } from "./events";
import { spawnBoss } from "./timeline";
import { enemyRun, eventsOf, type EnemyRun, typeOf } from "./testing/enemy-run";

/** An Iron Marshal 300 east of the hero, its spell timer long, standing still. */
function boss(run: EnemyRun): number {
  const slot = spawnBoss(run, typeOf(run, "iron-marshal"), Role.Hunter);
  const e = run.enemies;
  e.x[slot] = run.hero.x + 300;
  e.y[slot] = run.hero.y;
  e.spellTicks[slot] = 1_000;
  return slot;
}

function warnings(run: EnemyRun): number[] {
  return eventsOf(run, EventKind.BossZone).filter((k) => run.events.value[k] === BossZoneEvent.Warning);
}

describe("boss phase 2 (crisis step 9)", () => {
  it("enters once at half hp, casts the ring around itself at once and then four spells faster", () => {
    const run = enemyRun();
    const slot = boss(run);
    const e = run.enemies;
    const rules = run.data.rules.bossSpells;
    e.hp[slot] = e.maxHp[slot]! * rules.phase2.hpShare + 1;
    run.events.clear();
    updateBossSpells(run);
    expect(e.bossPhase[slot]).toBe(0);
    expect(eventsOf(run, EventKind.BossPhase)).toHaveLength(0);
    expect(bossPhaseSpeedScale(run, slot)).toBe(1);

    e.hp[slot] = e.maxHp[slot]! * rules.phase2.hpShare;
    run.events.clear();
    updateBossSpells(run);
    expect(e.bossPhase[slot]).toBe(1);
    expect(eventsOf(run, EventKind.BossPhase)).toHaveLength(1);
    const ring = warnings(run);
    expect(ring).toHaveLength(rules.phase2.ring.count);
    for (const k of ring) {
      const dx = run.events.x[k]! - e.x[slot]!;
      const dy = run.events.y[k]! - e.y[slot]!;
      expect(Math.sqrt(dx * dx + dy * dy)).toBeCloseTo(rules.phase2.ring.distance, 6);
      expect(run.events.u[k]).toBe(rules.phase2.ring.radius);
    }
    // the ring was the last spell of the four: rain comes next, sooner than in phase 1
    expect(e.spellNext[slot]).toBe(BossSpell.Rain);
    expect(e.spellTicks[slot]).toBe(Math.round(rules.everySeconds * rules.phase2.spellEvery * 30));
    expect(bossPhaseSpeedScale(run, slot)).toBe(rules.phase2.speed);

    // never twice
    e.hp[slot] = 1;
    run.events.clear();
    updateBossSpells(run);
    expect(eventsOf(run, EventKind.BossPhase)).toHaveLength(0);
  });

  it("rotates rain, line, nova and ring in phase 2", () => {
    const run = enemyRun();
    const slot = boss(run);
    const e = run.enemies;
    e.bossPhase[slot] = 1;
    const seen: number[] = [];
    for (let n = 0; n < 5; n++) {
      seen.push(e.spellNext[slot]!);
      e.spellTicks[slot] = 0;
      updateBossSpells(run);
    }
    expect(seen).toEqual([BossSpell.Rain, BossSpell.Line, BossSpell.Nova, BossSpell.Ring, BossSpell.Rain]);
  });

  it("a fresh boss in a reused slot starts in phase 1", () => {
    const run = enemyRun();
    const slot = boss(run);
    run.enemies.bossPhase[slot] = 1;
    run.enemies.kill(slot);
    const again = boss(run);
    expect(again).toBe(slot);
    expect(run.enemies.bossPhase[again]).toBe(0);
  });
});
