import { describe, expect, it } from "vitest";
import { stunEnemy } from "./combat";
import { Role } from "./enemies";
import { NO_INPUT } from "./input";
import { spawnBoss } from "./timeline";
import { enemyRun, typeOf } from "./testing/enemy-run";

describe("boss stun immunity (Petr 2026-11-29: bosses hit often froze)", () => {
  it("a boss ignores new stuns until bossStunImmuneSeconds after a stun ends", () => {
    const run = enemyRun();
    const b = spawnBoss(run, typeOf(run, "iron-marshal"), Role.Hunter);
    const { bossStunScale, bossStunImmuneSeconds } = run.data.rules.enemies;
    expect(bossStunImmuneSeconds).toBe(3);
    stunEnemy(run, b, 60);
    const first = Math.ceil(60 * bossStunScale);
    expect(run.enemies.stunTicks[b]).toBe(first);
    for (let i = 0; i < first; i++) run.step(NO_INPUT);
    expect(run.enemies.stunTicks[b]).toBe(0);
    stunEnemy(run, b, 60);
    expect(run.enemies.stunTicks[b]).toBe(0);
    for (let i = 0; i < 3 * 30; i++) run.step(NO_INPUT);
    stunEnemy(run, b, 60);
    expect(run.enemies.stunTicks[b]).toBe(first);
  });

  it("a common enemy can be stunned again at once", () => {
    const run = enemyRun();
    const slot = run.enemies.spawn(typeOf(run, "shieldbearer"), Role.Hunter, 300, 0, 100, 1, run.tick);
    stunEnemy(run, slot, 10);
    for (let i = 0; i < 10; i++) run.step(NO_INPUT);
    stunEnemy(run, slot, 10);
    expect(run.enemies.stunTicks[slot]).toBe(10);
  });
});
