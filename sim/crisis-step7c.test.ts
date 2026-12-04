import { describe, expect, it } from "vitest";
import { damageEnemy } from "./combat";
import { TICKS_PER_SECOND } from "./constants";
import { nestBusy } from "./crisis-nest";
import { RefugeeState, refugeesSaved } from "./crisis-refugees";
import { thievesLeft } from "./crisis-thieves";
import { repairPrice } from "./build";
import { CrisisRole } from "./enemies";
import { EventKind } from "./events";
import { NO_INPUT } from "./input";
import { botInput } from "./bot";
import { createRun, type Run } from "./run";
import { gameData } from "./testing/game-data";
import { silenceSpawns } from "./testing/silence";

type Kind = "refugees" | "nest" | "thieves";

/** World 1 with no packs, rushes or bosses and one scheduled crisis at 20 s; an immortal hero parked inside. */
function crisisRun(kind: Kind, seed = 7): Run {
  const data = gameData();
  silenceSpawns(data);
  data.rules.crises!.schedule = [{ atSeconds: 20, kind }];
  const run = createRun(data, { seed, durationSeconds: 100000 });
  run.nextEvent = run.timeline.length;
  for (let i = 0; i < run.orbs.alive.length; i++) run.orbs.timer[i] = 1_000_000;
  for (const slot of run.abilities) slot.cooldown = 1_000_000;
  run.hero.stats.maxHp = 1e9;
  run.hero.hp = 1e9;
  return run;
}

function stepSeconds(run: Run, seconds: number, each?: () => void): { ok: number; gold: number }[] {
  const done: { ok: number; gold: number }[] = [];
  for (let t = 0; t < seconds * TICKS_PER_SECOND; t++) {
    run.hero.x = 0;
    run.hero.y = -900;
    run.step(NO_INPUT);
    for (let k = 0; k < run.events.count; k++) {
      if (run.events.kind[k] === EventKind.CrisisDone) done.push({ ok: run.events.value[k]!, gold: run.events.v[k]! });
    }
    each?.();
  }
  return done;
}

function killRole(run: Run, role: number): void {
  const e = run.enemies;
  for (let i = 0; i < e.capacity; i++) if (e.alive[i] === 1 && e.crisis[i] === role) damageEnemy(run, i, 1e12, 0);
}

describe("refugees (crisis step 7c)", () => {
  it("unguarded, the pursuers catch most of them: no workers", () => {
    const run = crisisRun("refugees");
    stepSeconds(run, 20.5);
    const c = run.crises;
    expect(c.refActive).toBe(1);
    expect(c.refCount).toBe(run.data.rules.crises!.refugees!.count);
    const done = stepSeconds(run, 40);
    expect(done.length).toBe(1);
    expect(c.refActive).toBe(0);
    if (done[0]!.ok === 0) expect(c.workers).toBe(0);
  });

  it("with the pursuers gone, all walk in: done, gold per refugee, cheaper and faster repairs", () => {
    const run = crisisRun("refugees");
    stepSeconds(run, 20.5);
    const rule = run.data.rules.crises!.refugees!;
    run.walls.hp[0] = run.walls.maxHp * 0.5;
    const before = repairPrice(run, 0);
    const done = stepSeconds(run, 30, () => killRole(run, CrisisRole.Pursuer));
    expect(done).toEqual([{ ok: 1, gold: rule.count * rule.gold }]);
    expect(refugeesSaved(run)).toBe(rule.count);
    expect(run.crises.refState[0]).toBe(RefugeeState.Safe);
    expect(run.crises.workers).toBe(1);
    expect(repairPrice(run, 0)).toBeLessThan(before);
  });
});

describe("nest (crisis step 7c)", () => {
  it("broods come faster and faster, hunters for the heroes; it stays until killed, then pays", () => {
    const run = crisisRun("nest");
    stepSeconds(run, 20.5);
    const c = run.crises;
    const rule = run.data.rules.crises!.nest!;
    expect(c.nestSlot).toBeGreaterThanOrEqual(0);
    expect(nestBusy(run)).toBe(true);
    stepSeconds(run, rule.busySeconds + 1);
    expect(nestBusy(run)).toBe(false);
    // 14 + 13 + 12 + 11 = 50 s: four broods within busySeconds 60
    expect(c.nestBroods).toBeGreaterThanOrEqual(4);
    expect(c.nestSlot).toBeGreaterThanOrEqual(0);
    const done = stepSeconds(run, 1, () => {
      if (c.nestSlot >= 0 && run.enemies.alive[c.nestSlot] === 1) damageEnemy(run, c.nestSlot, 1e12, 0);
    });
    expect(done).toEqual([{ ok: 1, gold: rule.gold }]);
    expect(c.nestSlot).toBe(-1);
  });
});

describe("thieves (crisis step 7c)", () => {
  it("steal gold and run off; ignored, they all escape and the gold is gone", () => {
    const run = crisisRun("thieves");
    run.players[0]!.gold = 800;
    stepSeconds(run, 20.5);
    const rule = run.data.rules.crises!.thieves!;
    expect(run.players[0]!.gold).toBe(800 - Math.min(rule.most, 800 * rule.share));
    expect(thievesLeft(run)).toBe(rule.count);
    const done = stepSeconds(run, 60);
    expect(done).toEqual([{ ok: 0, gold: 0 }]);
    expect(run.crises.thieves.escaped).toBe(rule.count);
    expect(run.stats.kills).toBe(0);
  });

  it("all caught: done, the gold comes back with a bonus", () => {
    const run = crisisRun("thieves");
    run.players[0]!.gold = 800;
    stepSeconds(run, 20.5);
    const rule = run.data.rules.crises!.thieves!;
    const stolen = Math.min(rule.most, 800 * rule.share);
    const goldAfterTheft = run.players[0]!.gold;
    const done = stepSeconds(run, 2, () => killRole(run, CrisisRole.Thief));
    expect(done).toEqual([{ ok: 1, gold: 0 }]);
    // their kills drop coins too; the stolen part alone comes back x bonus
    expect(run.players[0]!.gold - goldAfterTheft).toBeGreaterThanOrEqual(Math.round(stolen * rule.bonus) - rule.count);
  });

  it("is deterministic", () => {
    const play = (kind: Kind): number[] => {
      const run = crisisRun(kind, 3);
      stepSeconds(run, 50);
      return [run.enemies.aliveCount, run.stats.spawned, run.players[0]!.gold, run.crises.refHp[0]!];
    };
    for (const kind of ["refugees", "nest", "thieves"] as const) expect(play(kind)).toEqual(play(kind));
  });
});

describe("the autopilot and the crises of step 7c", () => {
  it("goes out after a thief when nothing is inside", () => {
    const run = crisisRun("thieves");
    run.players[0]!.gold = 800;
    stepSeconds(run, 20.5);
    const e = run.enemies;
    for (let i = 0; i < e.capacity; i++) if (e.crisis[i] !== CrisisRole.Thief) e.alive[i] = 0;
    run.hero.x = 0;
    run.hero.y = 0;
    const goal = run.crises.thieves;
    const d0 = Math.sqrt(goal.goalX * goal.goalX + goal.goalY * goal.goalY);
    const input = { moveX: 0, moveY: 0, card: -1, actions: 0 };
    for (let t = 0; t < 5 * TICKS_PER_SECOND; t++) run.step(botInput(run, input));
    const towards = (run.hero.x * goal.goalX + run.hero.y * goal.goalY) / d0;
    expect(towards).toBeGreaterThan(600);
  });
});
