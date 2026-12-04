import { describe, expect, it } from "vitest";
import { BuildJob, fortifyPrice, repairPrice } from "./build";
import { TICKS_PER_SECOND } from "./constants";
import { InputAction, NO_INPUT, type TickInput, TowerKind, towerBits } from "./input";
import { createRun, type Run } from "./run";
import { gameData } from "./testing/game-data";
import { silenceSpawns } from "./testing/silence";
import { barricadeMaxHp } from "./walls";

function quietRun(): Run {
  const data = gameData();
  silenceSpawns(data);
  data.rules.crises!.pool = [];
  const run = createRun(data, { seed: 5, durationSeconds: 100000 });
  for (const slot of run.abilities) slot.cooldown = 1_000_000;
  run.nextEvent = run.timeline.length;
  for (let i = 0; i < run.orbs.alive.length; i++) run.orbs.timer[i] = 1_000_000;
  run.hero.stats.maxHp = 1e9;
  run.hero.hp = 1e9;
  return run;
}

function press(actions: number): TickInput {
  return { moveX: 0, moveY: 0, card: -1, actions };
}

/** Stands the hero at barricade g and presses `actions` once, then waits `seconds`. */
function work(run: Run, g: number, actions: number, seconds: number): void {
  for (let t = 0; t < seconds * TICKS_PER_SECOND; t++) {
    run.hero.x = run.walls.x[g]!;
    run.hero.y = run.walls.y[g]!;
    run.hero.prevX = run.hero.x;
    run.hero.prevY = run.hero.y;
    run.step(t === 0 ? press(actions) : NO_INPUT);
  }
}

describe("barricade upgrades (Petr 2026-12-05)", () => {
  it("key 1 at a barricade buys a level in the full build time: +25 % of the base hp, at once", () => {
    const run = quietRun();
    const rule = run.data.rules.build.barricadeUpgrades!;
    const base = run.walls.maxHp;
    run.gold = 10_000;
    expect(fortifyPrice(run, 0)).toBe(rule.cost[0]);
    work(run, 0, towerBits(TowerKind.Frost), 0.1);
    expect(run.build.job[0]).toBe(BuildJob.Fortify);
    expect(run.gold).toBe(10_000 - rule.cost[0]!);
    expect(run.build.needTicks[0]).toBe(rule.seconds * TICKS_PER_SECOND);
    work(run, 0, 0, rule.seconds + 0.2);
    expect(run.walls.level[0]).toBe(1);
    expect(barricadeMaxHp(run, 0)).toBeCloseTo(base * (1 + rule.hpShare), 6);
    expect(run.walls.hp[0]).toBeCloseTo(base * (1 + rule.hpShare), 6);
    // the other keys do nothing at a barricade
    work(run, 0, towerBits(TowerKind.Lightning), 0.1);
    expect(run.build.job[0]).toBe(BuildJob.None);
  });

  it("stops at `max` levels; a broken barricade is not upgraded; a repair fills to the upgraded max", () => {
    const run = quietRun();
    const rule = run.data.rules.build.barricadeUpgrades!;
    run.gold = 100_000;
    for (let k = 0; k < rule.max; k++) work(run, 0, towerBits(TowerKind.Frost), rule.seconds + 0.2);
    expect(run.walls.level[0]).toBe(rule.max);
    expect(fortifyPrice(run, 0)).toBe(0);
    expect(barricadeMaxHp(run, 0)).toBeCloseTo(run.walls.maxHp * (1 + rule.hpShare * rule.max), 6);

    run.walls.hp[1] = 0;
    expect(fortifyPrice(run, 1)).toBe(0);
    run.walls.hp[0] = 0;
    expect(repairPrice(run, 0)).toBeGreaterThan(0);
    work(run, 0, InputAction.Repair, run.data.rules.build.repair.seconds + 0.2);
    expect(run.walls.hp[0]).toBeCloseTo(barricadeMaxHp(run, 0), 6);
  });
});
