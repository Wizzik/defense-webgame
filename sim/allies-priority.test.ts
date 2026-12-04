import { describe, expect, it } from "vitest";
import { Role } from "./enemies";
import { EventKind } from "./events";
import { NO_INPUT } from "./input";
import { priorityEnemy } from "./abilities/targeting";
import { abilityRun, eventsOf, quietData, type AbilityRun } from "./testing/ability-run";

// Batch 4 task 1.2 (Petr, 2026-11-30): summons go for a boss, then a ranged enemy, then an elite, then the nearest.
function typeOf(run: AbilityRun, id: string): number {
  const t = run.data.enemies.findIndex((e) => e.id === id);
  expect(t, id).toBeGreaterThanOrEqual(0);
  return t;
}

function put(run: AbilityRun, id: string, dx: number, dy = 0): number {
  const i = run.enemies.spawn(typeOf(run, id), Role.Hunter, run.hero.x + dx, run.hero.y + dy, 1e6, 1, 0);
  run.enemies.stunTicks[i] = 1e6;
  return i;
}

function hitsOn(run: AbilityRun, enemy: number): number {
  return eventsOf(run, EventKind.Hit).filter((k) => run.events.u[k] === 2 && run.events.a[k] === enemy).length;
}

describe("priorityEnemy", () => {
  it("ranks boss over ranged over elite over the rest, then the nearest", () => {
    const run = abilityRun("serpent-shaman", {});
    expect(run.targetPriority[typeOf(run, "iron-marshal")]).toBe(3);
    expect(run.targetPriority[typeOf(run, "musketeer")]).toBe(2);
    expect(run.targetPriority[typeOf(run, "captain")]).toBe(1);
    expect(run.targetPriority[typeOf(run, "shieldbearer")]).toBe(0);
    const near = put(run, "shieldbearer", 100);
    const musketeer = put(run, "musketeer", 400);
    const { x, y } = run.hero;
    expect(priorityEnemy(run, x, y, 650)).toBe(musketeer);
    const boss = put(run, "iron-marshal", -500);
    expect(priorityEnemy(run, x, y, 650)).toBe(boss);
    run.enemies.kill(boss);
    run.enemies.kill(musketeer);
    const far = put(run, "shieldbearer", 300);
    expect(priorityEnemy(run, x, y, 650)).toBe(near);
    expect(far).not.toBe(near);
    expect(priorityEnemy(run, x, y, 50)).toBe(-1);
  });
});

describe("summons use the priority", () => {
  it("a copy runs past a shieldbearer to the musketeer", () => {
    const run = abilityRun("nightglaive", { 3: 1 }, quietData());
    const near = put(run, "shieldbearer", 100);
    const musketeer = put(run, "musketeer", 400);
    run.ultimateRequested = true;
    let onMusketeer = 0;
    let onNear = 0;
    for (let s = 0; s < 150; s++) {
      run.step(NO_INPUT);
      onMusketeer += hitsOn(run, musketeer);
      onNear += hitsOn(run, near);
    }
    expect(onMusketeer).toBeGreaterThan(0);
    expect(onMusketeer).toBeGreaterThan(onNear);
  });

  it("a ward shoots the shieldbearer in reach when the musketeer is out of it", () => {
    const run = abilityRun("serpent-shaman", { 0: 1 }, quietData());
    const near = put(run, "shieldbearer", 150);
    run.step(NO_INPUT);
    let ward = -1;
    for (let i = 0; i < run.allies.capacity; i++) if (run.allies.alive[i] !== 0) ward = i;
    expect(ward).toBeGreaterThanOrEqual(0);
    const musketeer = run.enemies.spawn(typeOf(run, "musketeer"), Role.Hunter,
      run.allies.x[ward]! + 2000, run.allies.y[ward]!, 1e6, 1, 0);
    run.enemies.stunTicks[musketeer] = 1e6;
    let onNear = 0;
    for (let s = 0; s < 60; s++) {
      run.step(NO_INPUT);
      onNear += hitsOn(run, near);
      expect(hitsOn(run, musketeer)).toBe(0);
    }
    expect(onNear).toBeGreaterThan(0);
  });
});
