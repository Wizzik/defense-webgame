import { describe, expect, it } from "vitest";
import { giveOrder } from "./companion";
import { PingKind } from "./input";
import { TICKS_PER_SECOND } from "./constants";
import { CrisisKind } from "./crises";
import { KnightState } from "./crisis-knight";
import { CrisisRole } from "./enemies";
import { EventKind } from "./events";
import { NO_INPUT } from "./input";
import { createRun, type Run } from "./run";
import { gameData } from "./testing/game-data";
import { silenceSpawns } from "./testing/silence";

/** World 1 with no packs, rushes or bosses and the knight at 20 s; an unhurt hero. */
function knightRun(captors?: number): Run {
  const data = gameData();
  silenceSpawns(data);
  data.rules.crises!.schedule = [{ atSeconds: 20, kind: "knight" }];
  if (captors !== undefined) data.rules.crises!.knight!.captors = captors;
  const run = createRun(data, { seed: 7, durationSeconds: 100000 });
  run.nextEvent = run.timeline.length;
  for (let i = 0; i < run.orbs.alive.length; i++) run.orbs.timer[i] = 1_000_000;
  run.hero.stats.maxHp = 1e9;
  run.hero.hp = 1e9;
  for (const slot of run.abilities) slot.cooldown = 1_000_000;
  return run;
}

/** Steps with the hero at (x, y), or following the knight at `follow` behind him; returns kind, a, value of each event. */
function stepAt(run: Run, seconds: number, x = 0, y = -900, follow = false): number[] {
  const kinds: number[] = [];
  for (let t = 0; t < seconds * TICKS_PER_SECOND; t++) {
    run.hero.x = follow ? run.crises.knightX : x;
    run.hero.y = follow ? run.crises.knightY - 1 : y;
    run.step(NO_INPUT);
    for (let k = 0; k < run.events.count; k++) kinds.push(run.events.kind[k]!, run.events.a[k]!, run.events.value[k]!);
  }
  return kinds;
}

function done(kinds: number[]): number {
  for (let k = 0; k < kinds.length; k += 3) if (kinds[k] === EventKind.CrisisDone && kinds[k + 1] === CrisisKind.Captive) return kinds[k + 2]!;
  return -1;
}

describe("the lost knight (Petr 2026-12-05)", () => {
  it("in chains among his captors, who stand; nobody comes in limitSeconds: lost", () => {
    const run = knightRun();
    const rule = run.data.rules.crises!.knight!;
    stepAt(run, 21);
    const c = run.crises;
    expect(c.knightState).toBe(KnightState.Chained);
    const e = run.enemies;
    let captors = 0;
    let moved = 0;
    const x0 = new Float64Array(e.capacity);
    for (let i = 0; i < e.capacity; i++) if (e.alive[i] === 1 && e.crisis[i] === CrisisRole.Captor) { captors++; x0[i] = e.x[i]! + e.y[i]!; }
    expect(captors).toBe(rule.captors);
    stepAt(run, 5);
    for (let i = 0; i < e.capacity; i++) if (e.alive[i] === 1 && e.crisis[i] === CrisisRole.Captor && Math.abs(e.x[i]! + e.y[i]! - x0[i]!) > 30) moved++;
    expect(moved).toBe(0);
    const kinds = stepAt(run, rule.limitSeconds);
    expect(done(kinds)).toBe(0);
    expect(c.knightState).toBe(KnightState.None);
    expect(c.knightsLost).toBe(1);
  });

  it("freed and escorted, he walks to his gate: saved, gold, and he guards the gate striking enemies", () => {
    const run = knightRun(0);
    const rule = run.data.rules.crises!.knight!;
    stepAt(run, 21);
    const c = run.crises;
    const gold = run.gold;
    stepAt(run, 0.5, c.knightX, c.knightY - 50);
    expect(c.knightState).toBe(KnightState.Walking);
    const kinds = stepAt(run, 40, 0, 0, true);
    expect(done(kinds)).toBe(1);
    expect(c.knightState).toBe(KnightState.Guard);
    expect(c.knightsSaved).toBe(1);
    expect(run.gold).toBeGreaterThanOrEqual(gold + rule.gold);
    // a guard strikes an enemy near him
    const type = run.heavyTypes[0]!;
    const slot = run.enemies.spawn(type, 0, c.knightX + 100, c.knightY, 1000, 1, run.tick);
    stepAt(run, rule.guard.everySeconds + 0.1);
    expect(run.enemies.alive[slot] === 0 || run.enemies.hp[slot]! < 1000).toBe(true);
  });

  it("saved, he walks with the hero, fights the enemies near him and obeys a Retreat ping (2026-12-06)", () => {
    const run = knightRun(0);
    const guard = run.data.rules.crises!.knight!.guard;
    stepAt(run, 21);
    const c = run.crises;
    stepAt(run, 0.5, c.knightX, c.knightY - 50);
    stepAt(run, 40, 0, 0, true);
    expect(c.knightState).toBe(KnightState.Guard);
    const dist = (x: number, y: number) => Math.sqrt((c.knightX - x) * (c.knightX - x) + (c.knightY - y) * (c.knightY - y));
    // follows the hero across the map
    stepAt(run, 12, 1500, 1500);
    expect(dist(1500, 1500)).toBeLessThanOrEqual(guard.follow! + 1);
    // goes for an enemy near the hero and hits it
    const type = run.heavyTypes[0]!;
    const slot = run.enemies.spawn(type, 0, 1500 + 400, 1500, 1e6, 1, run.tick);
    stepAt(run, 3, 1500, 1500);
    expect(run.enemies.hp[slot]!).toBeLessThan(1e6);
    run.enemies.kill(slot);
    // a Retreat ping sends him to the castle
    giveOrder(run, PingKind.Retreat, 1500, 1500);
    stepAt(run, 12, 1500, 1500);
    expect(dist(run.castle.x, run.castle.y)).toBeLessThanOrEqual(guard.follow! + 1);
  });

  it("free, he stands without an escort and the captors hunt him; at 0 hp he falls", () => {
    const run = knightRun();
    stepAt(run, 21);
    const c = run.crises;
    stepAt(run, 0.2, c.knightX, c.knightY - 50);
    expect(c.knightState).toBe(KnightState.Walking);
    const x = c.knightX;
    const y = c.knightY;
    c.knightHp = 1;
    const kinds = stepAt(run, 20);
    expect(done(kinds)).toBe(0);
    expect(c.knightState).toBe(KnightState.None);
    expect(Math.abs(c.knightX - x) + Math.abs(c.knightY - y)).toBeLessThan(1);
  });
});
