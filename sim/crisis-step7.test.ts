import { describe, expect, it } from "vitest";
import { damageEnemy } from "./combat";
import { TICKS_PER_SECOND } from "./constants";
import { CrisisKind } from "./crises";
import { saboteursLeft } from "./crisis-saboteurs";
import { blessingBarricade, blessingDamage } from "./crisis-obelisk";
import { CrisisRole } from "./enemies";
import { EventKind } from "./events";
import { NO_INPUT } from "./input";
import { botInput } from "./bot";
import { createRun, type Run } from "./run";
import { gameData } from "./testing/game-data";
import { silenceSpawns } from "./testing/silence";

type Kind = "saboteurs" | "portal" | "ritual" | "obelisk";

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

/** Steps `seconds` with the hero parked south of the castle; returns the CrisisDone events (value, gold). */
function stepSeconds(run: Run, seconds: number, each?: () => void): { ok: number; gold: number }[] {
  const done: { ok: number; gold: number }[] = [];
  for (let t = 0; t < seconds * TICKS_PER_SECOND; t++) {
    run.hero.x = 0;
    run.hero.y = -900;
    // the packs of the harder crises (2026-12-06) bring level-ups: a card is taken, the hero stays immortal
    run.hero.stats.maxHp = 1e9;
    run.hero.hp = 1e9;
    run.step(run.state === "levelUp" ? { ...NO_INPUT, card: 0 } : NO_INPUT);
    for (let k = 0; k < run.events.count; k++) {
      if (run.events.kind[k] === EventKind.CrisisDone) done.push({ ok: run.events.value[k]!, gold: run.events.v[k]! });
    }
    each?.();
  }
  return done;
}

function len(x: number, y: number): number {
  return Math.sqrt(x * x + y * y);
}

function count(run: Run, role: number): number {
  let n = 0;
  for (let i = 0; i < run.enemies.capacity; i++) if (run.enemies.alive[i] === 1 && run.enemies.crisis[i] === role) n++;
  return n;
}

function inside(run: Run): number {
  let n = 0;
  for (let i = 0; i < run.enemies.capacity; i++) {
    if (run.enemies.alive[i] === 1 && len(run.enemies.x[i]!, run.enemies.y[i]!) < 1400) n++;
  }
  return n;
}

describe("saboteurs (crisis step 7)", () => {
  it("two groups at two gates; ignored, they blow up their barricades and the crisis fails", () => {
    const run = crisisRun("saboteurs");
    stepSeconds(run, 20.5);
    const c = run.crises;
    expect(c.sabActive).toBe(1);
    expect(c.sabGateA).not.toBe(c.sabGateB);
    const group = run.data.rules.crises!.saboteurs!.group;
    expect(count(run, CrisisRole.Saboteur)).toBe(2 * group);
    const done = stepSeconds(run, 90);
    expect(done).toEqual([{ ok: 0, gold: 0 }]);
    expect(c.sabActive).toBe(0);
    expect(c.sabBlown).toBe(2 * group);
    // three blasts of 40 % break a full gate
    expect(run.walls.hp[c.sabGateA]).toBe(0);
    expect(run.walls.hp[c.sabGateB]).toBe(0);
    expect(run.stats.kills).toBe(0);
  });

  it("all killed before any blew up: done, gold paid once", () => {
    const run = crisisRun("saboteurs");
    stepSeconds(run, 20.5);
    const gold0 = run.players[0]!.gold;
    const done = stepSeconds(run, 3, () => {
      for (let i = 0; i < run.enemies.capacity; i++) {
        if (run.enemies.alive[i] === 1 && run.enemies.crisis[i] === CrisisRole.Saboteur) damageEnemy(run, i, 1e12, 0);
      }
    });
    const gold = run.data.rules.crises!.saboteurs!.gold;
    expect(done).toEqual([{ ok: 1, gold }]);
    expect(saboteursLeft(run)).toBe(0);
    expect(run.players[0]!.gold).toBeGreaterThanOrEqual(gold0 + gold);
  });
});

describe("portal (crisis step 7)", () => {
  it("a standing keeper sends growing packs; it closes by itself after leaveSeconds, unpaid", () => {
    const run = crisisRun("portal");
    stepSeconds(run, 20.5);
    const c = run.crises;
    const rule = run.data.rules.crises!.portal!;
    expect(c.portalSlot).toBeGreaterThanOrEqual(0);
    const x0 = c.portalX;
    const y0 = c.portalY;
    expect(Math.abs(len(x0, y0) - rule.distance)).toBeLessThan(60);
    const spawned0 = run.stats.spawned;
    stepSeconds(run, rule.everySeconds * 2 + 1);
    expect(run.stats.spawned - spawned0).toBe(2 * rule.packBase + rule.packGrowth);
    // it stands still
    expect(len(c.portalX - x0, c.portalY - y0)).toBeLessThan(60);
    const done = stepSeconds(run, rule.leaveSeconds);
    expect(done).toEqual([{ ok: 0, gold: 0 }]);
    expect(c.portalSlot).toBe(-1);
    expect(count(run, CrisisRole.Keeper)).toBe(0);
  });

  it("keeper killed: done, paid once, no more packs", () => {
    const run = crisisRun("portal");
    stepSeconds(run, 21);
    const c = run.crises;
    const done = stepSeconds(run, 1, () => {
      if (c.portalSlot >= 0 && run.enemies.alive[c.portalSlot] === 1) damageEnemy(run, c.portalSlot, 1e12, 0);
    });
    expect(done).toEqual([{ ok: 1, gold: run.data.rules.crises!.portal!.gold }]);
    const spawned = run.stats.spawned;
    stepSeconds(run, 40);
    expect(run.stats.spawned).toBe(spawned);
  });
});

describe("ritual (crisis step 7)", () => {
  it("not stopped in time: the ritualist leaves and the risen dead rise inside the wall", () => {
    const run = crisisRun("ritual");
    stepSeconds(run, 20.5);
    const c = run.crises;
    const rule = run.data.rules.crises!.ritual!;
    expect(c.ritualSlot).toBeGreaterThanOrEqual(0);
    const before = inside(run);
    const done = stepSeconds(run, rule.seconds);
    expect(done).toEqual([{ ok: 0, gold: 0 }]);
    expect(count(run, CrisisRole.Ritualist)).toBe(0);
    expect(inside(run) - before).toBeGreaterThanOrEqual(rule.risen);
  });

  it("killed in time: done and paid", () => {
    const run = crisisRun("ritual");
    stepSeconds(run, 25);
    const c = run.crises;
    const done = stepSeconds(run, 1, () => {
      if (c.ritualSlot >= 0 && run.enemies.alive[c.ritualSlot] === 1) damageEnemy(run, c.ritualSlot, 1e12, 0);
    });
    expect(done).toEqual([{ ok: 1, gold: run.data.rules.crises!.ritual!.gold }]);
    expect(c.ritualsStopped).toBe(1);
  });

  it("is deterministic", () => {
    const play = (kind: Kind): number[] => {
      const run = crisisRun(kind, 3);
      stepSeconds(run, 60);
      return [run.enemies.aliveCount, run.stats.spawned, run.walls.hp[0]!, run.walls.hp[1]!, run.walls.hp[2]!];
    };
    for (const kind of ["saboteurs", "portal", "ritual"] as const) expect(play(kind)).toEqual(play(kind));
    expect(CrisisKind.Ritual).toBe(6);
  });
});

describe("the autopilot and the crises of step 7", () => {
  it("goes out to the portal's keeper when nothing is inside", () => {
    const run = crisisRun("portal");
    stepSeconds(run, 20.5);
    const c = run.crises;
    for (let i = 0; i < run.enemies.capacity; i++) if (i !== c.portalSlot) run.enemies.alive[i] = 0;
    run.hero.x = 0;
    run.hero.y = 0;
    const input = { moveX: 0, moveY: 0, card: -1, actions: 0 };
    const d0 = len(c.portalX - run.hero.x, c.portalY - run.hero.y);
    for (let t = 0; t < 8 * TICKS_PER_SECOND; t++) run.step(botInput(run, input));
    expect(len(c.portalX - run.hero.x, c.portalY - run.hero.y)).toBeLessThan(d0 - 800);
  });
});

describe("obelisk (crisis step 7b)", () => {
  it("ignored: the stones go dark after limitSeconds, no penalty", () => {
    const run = crisisRun("obelisk");
    stepSeconds(run, 20.5);
    const c = run.crises;
    const rule = run.data.rules.crises!.obelisk!;
    expect(c.obeliskActive).toBe(1);
    expect(c.stoneCount).toBe(3);
    const hp = Array.from(run.walls.hp);
    const done = stepSeconds(run, rule.limitSeconds);
    expect(done).toEqual([{ ok: 0, gold: 0 }]);
    expect(Array.from(run.walls.hp)).toEqual(hp);
    expect(run.enemies.aliveCount).toBe(0);
  });

  it("standing at each stone lights it and calls guards; all three bless the heroes and the gates", () => {
    const run = crisisRun("obelisk");
    stepSeconds(run, 20.5);
    const c = run.crises;
    const rule = run.data.rules.crises!.obelisk!;
    const done: { ok: number; gold: number }[] = [];
    for (let k = 0; k < 3; k++) {
      for (let t = 0; t < (rule.seconds + 0.2) * TICKS_PER_SECOND; t++) {
        run.hero.x = c.stoneX[k]!;
        run.hero.y = c.stoneY[k]!;
        run.step(NO_INPUT);
        for (let j = 0; j < run.events.count; j++) {
          if (run.events.kind[j] === EventKind.CrisisDone) done.push({ ok: run.events.value[j]!, gold: run.events.v[j]! });
        }
      }
      if (k < 2) expect(c.stoneLit[k]).toBe(1);
    }
    expect(done).toEqual([{ ok: 1, gold: rule.gold }]);
    expect(run.enemies.aliveCount).toBeGreaterThanOrEqual(2 * rule.guards);
    expect(blessingDamage(run)).toBe(rule.damage);
    expect(blessingBarricade(run)).toBe(rule.barricadeTaken);
    stepSeconds(run, rule.blessSeconds + 1);
    expect(blessingDamage(run)).toBe(1);
  });

  it("a hero at a stone draws a pack at once and again every channel.everySeconds, from beyond it (2026-12-06)", () => {
    const run = crisisRun("obelisk");
    stepSeconds(run, 20.5);
    const c = run.crises;
    const channel = run.data.rules.crises!.channel!;
    expect(run.enemies.aliveCount).toBe(0);
    run.hero.x = c.stoneX[0]!;
    run.hero.y = c.stoneY[0]!;
    run.step(NO_INPUT);
    expect(run.enemies.aliveCount).toBe(channel.size);
    // they come from beyond the stone, away from the castle
    for (let i = 0; i < run.enemies.capacity; i++) {
      if (run.enemies.alive[i] === 1) expect(len(run.enemies.x[i]!, run.enemies.y[i]!)).toBeGreaterThan(len(c.stoneX[0]!, c.stoneY[0]!));
    }
    for (let t = 0; t <= channel.everySeconds * TICKS_PER_SECOND; t++) {
      run.hero.x = c.stoneX[0]!;
      run.hero.y = c.stoneY[0]!;
      run.hero.hp = 1e9;
      run.step(NO_INPUT);
    }
    expect(run.enemies.aliveCount).toBe(2 * channel.size);
  });
});
