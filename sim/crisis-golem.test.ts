import { describe, expect, it } from "vitest";
import { damageEnemy } from "./combat";
import { TICKS_PER_SECOND } from "./constants";
import { CrisisKind } from "./crises";
import { golemCracked, golemTaken, runesLit } from "./crisis-golem";
import { CrisisRole } from "./enemies";
import { EventKind } from "./events";
import { NO_INPUT } from "./input";
import { createRun, type Run } from "./run";
import { gameData } from "./testing/game-data";
import { silenceSpawns } from "./testing/silence";

/** World 1 with no packs, rushes or bosses and the golem at 20 s. */
function golemRun(): Run {
  const data = gameData();
  silenceSpawns(data);
  data.rules.crises!.schedule = [{ atSeconds: 20, kind: "golem" }];
  const run = createRun(data, { seed: 7, durationSeconds: 100000 });
  run.nextEvent = run.timeline.length;
  for (let i = 0; i < run.orbs.alive.length; i++) run.orbs.timer[i] = 1_000_000;
  run.hero.stats.maxHp = 1e9;
  run.hero.hp = 1e9;
  for (const slot of run.abilities) slot.cooldown = 1_000_000;
  return run;
}

/** Steps with the hero standing at (x, y) (default: inside, south of the castle). */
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

describe("the golem (Petr 2026-12-05)", () => {
  it("wakes on the spawn ring at its gate, walks to it slowly and smashes the barricade", () => {
    const run = golemRun();
    stepAt(run, 21);
    const c = run.crises;
    expect(c.golemSlot).toBeGreaterThanOrEqual(0);
    const e = run.enemies;
    expect(e.crisis[c.golemSlot]).toBe(CrisisRole.Golem);
    const gate = c.golemGate;
    expect(e.crisisGate[c.golemSlot]).toBe(gate);
    expect(c.stoneCount).toBe(2);
    const hp = run.walls.hp[gate]!;
    // it reaches its gate and hits it (heroes stay away)
    stepAt(run, 240);
    expect(run.walls.hp[gate]!).toBeLessThan(hp);
  });

  it("takes x armoredTaken until both runes are lit, then x crackedTaken for crackSeconds, then the runes go dark", () => {
    const run = golemRun();
    const rule = run.data.rules.crises!.golem!;
    stepAt(run, 21);
    const c = run.crises;
    const slot = c.golemSlot;
    expect(golemTaken(run, slot)).toBe(rule.armoredTaken);
    const before = run.enemies.hp[slot]!;
    damageEnemy(run, slot, 100, 2);
    expect(before - run.enemies.hp[slot]!).toBeCloseTo(100 * rule.armoredTaken, 6);
    // light both runes
    stepAt(run, rule.runeSeconds + 0.2, c.stoneX[0]!, c.stoneY[0]!);
    expect(runesLit(run)).toBe(1);
    const kinds = stepAt(run, rule.runeSeconds + 0.2, c.stoneX[1]!, c.stoneY[1]!);
    expect(golemCracked(run)).toBe(true);
    expect(golemTaken(run, slot)).toBe(rule.crackedTaken);
    let cracked = false;
    for (let k = 0; k < kinds.length; k += 3) if (kinds[k] === EventKind.CrisisStep && kinds[k + 1] === CrisisKind.Golem && kinds[k + 2] === 2) cracked = true;
    expect(cracked).toBe(true);
    stepAt(run, rule.crackSeconds + 0.1);
    expect(golemCracked(run)).toBe(false);
    expect(runesLit(run)).toBe(0);
    expect(golemTaken(run, slot)).toBe(rule.armoredTaken);
  });

  it("killed: gold to every player and the crisis is done", () => {
    const run = golemRun();
    const rule = run.data.rules.crises!.golem!;
    stepAt(run, 21);
    const slot = run.crises.golemSlot;
    const gold = run.gold;
    run.crises.crackUntil = run.tick + 1000;
    damageEnemy(run, slot, 1e12, 2);
    const kinds = stepAt(run, 0.1);
    let done = false;
    for (let k = 0; k < kinds.length; k += 3) if (kinds[k] === EventKind.CrisisDone && kinds[k + 1] === CrisisKind.Golem && kinds[k + 2] === 1) done = true;
    expect(done).toBe(true);
    expect(run.gold).toBeGreaterThanOrEqual(gold + rule.gold);
    expect(run.crises.golemSlot).toBe(-1);
    expect(run.crises.golemsKilled).toBe(1);
  });
});
