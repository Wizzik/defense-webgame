import { describe, expect, it } from "vitest";
import { TICKS_PER_SECOND } from "./constants";
import { CrisisKind } from "./crises";
import { firesBurning } from "./crisis-fire";
import { EventKind } from "./events";
import { NO_INPUT } from "./input";
import { createRun, type Run } from "./run";
import { gameData } from "./testing/game-data";
import { silenceSpawns } from "./testing/silence";
import { barricadeMaxHp } from "./walls";

/** World 1 with no packs, rushes or bosses and the fire at 20 s (its heavies are left out). */
function fireRun(): Run {
  const data = gameData();
  silenceSpawns(data);
  data.rules.crises!.schedule = [{ atSeconds: 20, kind: "fire" }];
  data.rules.crises!.fire!.pack = 0;
  const run = createRun(data, { seed: 7, durationSeconds: 100000 });
  run.nextEvent = run.timeline.length;
  for (let i = 0; i < run.orbs.alive.length; i++) run.orbs.timer[i] = 1_000_000;
  for (const slot of run.abilities) slot.cooldown = 1_000_000;
  return run;
}

/** Steps with the hero standing at (x, y) (default: inside, south of the castle); returns kind, a, value of each event. */
function stepAt(run: Run, seconds: number, x = 0, y = -900): number[] {
  const kinds: number[] = [];
  for (let t = 0; t < seconds * TICKS_PER_SECOND; t++) {
    run.hero.x = x;
    run.hero.y = y;
    run.step(NO_INPUT);
    for (let k = 0; k < run.events.count; k++) kinds.push(run.events.kind[k]!, run.events.a[k]!, run.events.value[k]!);
  }
  return kinds;
}

function done(kinds: number[]): number {
  for (let k = 0; k < kinds.length; k += 3) if (kinds[k] === EventKind.CrisisDone && kinds[k + 1] === CrisisKind.Fire) return kinds[k + 2]!;
  return -1;
}

describe("the forest fire (Petr 2026-12-05)", () => {
  it("breaks out far in the woods, off every gate's axis, with its well outside the wall", () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const data = gameData();
      silenceSpawns(data);
      data.rules.crises!.schedule = [{ atSeconds: 20, kind: "fire" }];
      const run = createRun(data, { seed, durationSeconds: 100000 });
      run.nextEvent = run.timeline.length;
      const rule = data.rules.crises!.fire!;
      stepAt(run, 21);
      const c = run.crises;
      expect(c.fireActive).toBe(1);
      expect(c.fireStart).toBeGreaterThanOrEqual(rule.minDistance - 1);
      expect(c.fireStart).toBeLessThanOrEqual(rule.maxDistance + 1);
      for (let g = 0; g < run.walls.count; g++) {
        const gx = run.walls.x[g]! - run.castle.x;
        const gy = run.walls.y[g]! - run.castle.y;
        expect((gx * c.fireDirX + gy * c.fireDirY) / Math.sqrt(gx * gx + gy * gy)).toBeLessThanOrEqual(rule.gateAvoid + 1e-9);
      }
      const wx = c.stoneX[0]! - run.castle.x;
      const wy = c.stoneY[0]! - run.castle.y;
      expect(Math.sqrt(wx * wx + wy * wy)).toBeGreaterThan(1800);
    }
  });


  it("ignored, its patches reach the wall: the barricade and every player's gold burn and the crisis is lost", () => {
    const run = fireRun();
    const rule = run.data.rules.crises!.fire!;
    stepAt(run, 21);
    const c = run.crises;
    expect(c.fireActive).toBe(1);
    expect(firesBurning(run)).toBe(rule.patches);
    const gate = c.fireGate;
    run.gold = 1000;
    const hp = run.walls.hp[gate]!;
    const kinds = stepAt(run, 90);
    expect(done(kinds)).toBe(0);
    expect(c.fireActive).toBe(0);
    expect(c.fireReached).toBe(rule.patches);
    // the barricade regenerates a little meanwhile
    // (8 patches x 0.2 since 2026-12-06 break it: it cannot fall below 0)
    expect(run.walls.hp[gate]!).toBeLessThanOrEqual(Math.max(0, hp - rule.patches * rule.barricadeShare * barricadeMaxHp(run, gate) * 0.9));
    expect(run.gold).toBeLessThanOrEqual(1000 - rule.patches * rule.goldLoss + 50);
  });

  it("a hero standing in a patch burns and beats it out", () => {
    const run = fireRun();
    const rule = run.data.rules.crises!.fire!;
    stepAt(run, 21);
    const c = run.crises;
    const hp = run.hero.hp;
    stepAt(run, rule.douseSeconds + 0.2, c.fireX[0]!, c.fireY[0]!);
    expect(c.fireOn[0]).toBe(0);
    expect(firesBurning(run)).toBe(rule.patches - 1);
    expect(run.hero.hp).toBeLessThan(hp);
  });

  it("the well puts out every patch at once: done, gold to every player", () => {
    const run = fireRun();
    const rule = run.data.rules.crises!.fire!;
    stepAt(run, 21);
    const c = run.crises;
    const gold = run.gold;
    const kinds = stepAt(run, rule.wellSeconds + 0.2, c.stoneX[0]!, c.stoneY[0]!);
    expect(done(kinds)).toBe(1);
    expect(c.fireActive).toBe(0);
    expect(c.firesDone).toBe(1);
    expect(run.gold).toBeGreaterThanOrEqual(gold + rule.gold);
  });
});
