import { describe, expect, it } from "vitest";
import type { GameData } from "../data/schema";
import { damageEnemy } from "./combat";
import { TICKS_PER_SECOND } from "./constants";
import { CrisisKind } from "./crises";
import { CrisisRole } from "./enemies";
import { EventKind } from "./events";
import { NO_INPUT, type TickInput } from "./input";
import { botInput } from "./bot";
import { createRun, type Run } from "./run";
import { gameData } from "./testing/game-data";
import { silenceSpawns } from "./testing/silence";

/** World 1 with no packs, rushes or bosses and one scheduled crisis at `at` seconds. */
function crisisRun(kind: "ram" | "caravan" | "choice", at = 20, players = 1, tune?: (d: GameData) => void): Run {
  const data = gameData();
  silenceSpawns(data);
  data.rules.crises!.schedule = [{ atSeconds: at, kind }];
  tune?.(data);
  const run = createRun(data, { seed: 7, durationSeconds: 100000, players: Array.from({ length: players }, () => ({})) });
  run.nextEvent = run.timeline.length;
  for (let i = 0; i < run.orbs.alive.length; i++) run.orbs.timer[i] = 1_000_000;
  for (const player of run.players) {
    player.hero.stats.maxHp = 1e9;
    player.hero.hp = 1e9;
    for (const slot of player.abilities) slot.cooldown = 1_000_000;
  }
  return run;
}

/** Parks every hero inside, south of the castle, out of every crisis's way. */
function park(run: Run): void {
  for (const player of run.players) {
    player.hero.x = 0;
    player.hero.y = -900;
  }
}

function stepSeconds(run: Run, seconds: number, each?: () => void): void {
  for (let t = 0; t < seconds * TICKS_PER_SECOND; t++) {
    park(run);
    run.step(run.players.length === 1 ? NO_INPUT : run.players.map(() => NO_INPUT));
    each?.();
  }
}

function dist(x: number, y: number): number {
  return Math.sqrt(x * x + y * y);
}

function find(run: Run, kind: number): number {
  for (let k = 0; k < run.events.count; k++) if (run.events.kind[k] === kind) return k;
  return -1;
}

describe("crises (crisis step 5)", () => {
  it("warns warnSeconds ahead with the gate, then the ram comes at its gate with escorts", () => {
    const run = crisisRun("ram");
    const warnTick = (20 - run.data.rules.crises!.warnSeconds) * TICKS_PER_SECOND;
    let warned = -1;
    let gate = -1;
    for (let t = 0; t < 21 * TICKS_PER_SECOND && run.crises.ramSlot < 0; t++) {
      park(run);
      run.step(NO_INPUT);
      const k = find(run, EventKind.CrisisWarning);
      if (k >= 0) {
        warned = run.tick - 1;
        gate = run.events.u[k]!;
        expect(run.events.a[k]).toBe(CrisisKind.Ram);
        expect(run.events.value[k]).toBeCloseTo(run.data.rules.crises!.warnSeconds, 6);
      }
    }
    expect(warned).toBe(warnTick);
    const slot = run.crises.ramSlot;
    expect(slot).toBeGreaterThanOrEqual(0);
    expect(run.crises.ramGate).toBe(gate);
    expect(run.enemies.crisis[slot]).toBe(CrisisRole.Ram);
    expect(run.isElite[run.enemies.type[slot]!]).toBe(1);
    let escorts = 0;
    for (let i = 0; i < run.enemies.capacity; i++) if (run.enemies.alive[i] === 1 && i !== slot) escorts++;
    expect(escorts).toBe(run.data.rules.crises!.ram.escorts);
  });

  it("an ignored ram breaks its gate's barricade and only that one", () => {
    const run = crisisRun("ram", 16);
    stepSeconds(run, 17);
    const gate = run.crises.ramGate;
    expect(gate).toBeGreaterThanOrEqual(0);
    // its escorts would hit the gate too: only the ram stays
    for (let i = 0; i < run.enemies.capacity; i++) if (i !== run.crises.ramSlot) run.enemies.alive[i] = 0;
    let broken = -1;
    for (let t = 0; t < 180 * TICKS_PER_SECOND && broken < 0; t++) {
      park(run);
      run.step(NO_INPUT);
      const k = find(run, EventKind.BarricadeBroken);
      if (k >= 0) broken = run.events.a[k]!;
    }
    expect(broken).toBe(gate);
    for (let g = 0; g < run.walls.count; g++) if (g !== gate) expect(run.walls.hp[g]).toBe(run.walls.maxHp);
  });

  it("a killed ram pays every player once", () => {
    const run = crisisRun("ram", 16, 2);
    stepSeconds(run, 17);
    const slot = run.crises.ramSlot;
    const before = run.players.map((p) => p.gold);
    damageEnemy(run, slot, 1e12, 0);
    let done = -1;
    stepSeconds(run, 1, () => {
      const k = find(run, EventKind.CrisisDone);
      if (k >= 0) done = run.events.value[k]!;
    });
    expect(done).toBe(1);
    expect(run.crises.ramsKilled).toBe(1);
    const gold = run.data.rules.crises!.ram.gold;
    // coins of the kill fall on the ground; the crisis's gold goes straight to every player
    run.players.forEach((p, i) => expect(p.gold).toBeGreaterThanOrEqual(before[i]! + gold));
    stepSeconds(run, 2);
    expect(run.crises.ramsKilled).toBe(1);
  });

  it("an escorted caravan rolls to its gate and pays every player", () => {
    const run = crisisRun("caravan", 16, 2, (d) => {
      d.rules.crises!.caravan.raiders.packs = 0;
    });
    stepSeconds(run, 17);
    const c = run.crises;
    expect(c.caravanActive).toBe(1);
    const startX = c.caravanX;
    const startY = c.caravanY;
    // unescorted it stands
    stepSeconds(run, 2);
    expect(c.caravanX).toBe(startX);
    expect(c.caravanY).toBe(startY);
    const before = run.players.map((p) => p.gold);
    let saved = -1;
    for (let t = 0; t < 60 * TICKS_PER_SECOND && c.caravanActive === 1; t++) {
      run.hero.x = c.caravanX;
      run.hero.y = c.caravanY;
      run.players[1]!.hero.x = 0;
      run.players[1]!.hero.y = -900;
      run.step([NO_INPUT, NO_INPUT]);
      const k = find(run, EventKind.CrisisDone);
      if (k >= 0) saved = run.events.value[k]!;
    }
    expect(saved).toBe(1);
    expect(c.caravansSaved).toBe(1);
    const gold = run.data.rules.crises!.caravan.gold;
    run.players.forEach((p, i) => expect(p.gold).toBe(before[i]! + gold));
  });

  it("raiders go for the caravan; an unescorted one is lost at 0 hp and its raiders become siegers", () => {
    const run = crisisRun("caravan", 16);
    stepSeconds(run, 17);
    const c = run.crises;
    let raiders = 0;
    for (let i = 0; i < run.enemies.capacity; i++) if (run.enemies.crisis[i] === CrisisRole.Raider) raiders++;
    expect(raiders).toBe(run.data.rules.crises!.caravan.raiders.size);
    let lost = -1;
    for (let t = 0; t < 120 * TICKS_PER_SECOND && c.caravanActive === 1; t++) {
      park(run);
      run.step(NO_INPUT);
      const k = find(run, EventKind.CrisisDone);
      if (k >= 0) lost = run.events.value[k]!;
    }
    expect(lost).toBe(0);
    expect(c.caravanHp).toBe(0);
    expect(c.caravansLost).toBe(1);
    for (let i = 0; i < run.enemies.capacity; i++) expect(run.enemies.crisis[i]).not.toBe(CrisisRole.Raider);
  });

  it("an unescorted caravan with no raiders leaves after leaveSeconds", () => {
    const run = crisisRun("caravan", 16, 1, (d) => {
      d.rules.crises!.caravan.raiders.packs = 0;
    });
    stepSeconds(run, 17);
    stepSeconds(run, run.data.rules.crises!.caravan.leaveSeconds + 1);
    expect(run.crises.caravanActive).toBe(0);
    expect(run.crises.caravansLost).toBe(1);
    expect(run.crises.caravanHp).toBe(run.crises.caravanMaxHp);
  });

  it("a choice brings the ram and the caravan at once at the east and west gates", () => {
    const run = crisisRun("choice", 16);
    stepSeconds(run, 17);
    const c = run.crises;
    expect(c.ramSlot).toBeGreaterThanOrEqual(0);
    expect(c.caravanActive).toBe(1);
    expect([c.ramGate, c.caravanGate].sort()).toEqual([1, 2]);
  });

  it("no crises in a world without a ring wall or in the Lab", () => {
    // every world has a castle since 2026-12-05: take world 2's away
    const data = gameData();
    delete data.worlds[1]!.map.castleWall;
    const run = createRun(data, { seed: 1, world: 2 });
    expect(run.crises.ticks.length).toBe(0);
    const lab = createRun(gameData(), { seed: 1, lab: true });
    expect(lab.crises.ticks.length).toBe(0);
    expect(run.crises.poolKinds.length).toBe(0);
    expect(lab.crises.poolKinds.length).toBe(0);
    expect(createRun(gameData(), { seed: 1 }).crises.poolKinds.length).toBeGreaterThan(0);
  });

  it("is deterministic", () => {
    const play = (): number[] => {
      const run = crisisRun("choice", 16);
      stepSeconds(run, 40);
      return [run.crises.ramGate, run.crises.caravanX, run.crises.caravanHp, run.enemies.aliveCount];
    };
    expect(play()).toEqual(play());
  });

  it("the autopilot escorts a caravan when nothing is inside and fights a ram at its gate", () => {
    const run = crisisRun("caravan", 16, 1, (d) => {
      d.rules.crises!.caravan.raiders.packs = 0;
    });
    stepSeconds(run, 17);
    const c = run.crises;
    const input: TickInput = { moveX: 0, moveY: 0, card: -1, actions: 0 };
    run.hero.x = 0;
    run.hero.y = 0;
    const d0 = dist(c.caravanX - run.hero.x, c.caravanY - run.hero.y);
    for (let t = 0; t < 5 * TICKS_PER_SECOND; t++) run.step(botInput(run, input));
    expect(dist(c.caravanX - run.hero.x, c.caravanY - run.hero.y)).toBeLessThan(d0 - 500);

    const ramRun = crisisRun("ram", 16);
    stepSeconds(ramRun, 17);
    const slot = ramRun.crises.ramSlot;
    const g = ramRun.crises.ramGate;
    // the ram at its gate, everything else gone: the bot's target is the ram
    for (let i = 0; i < ramRun.enemies.capacity; i++) if (i !== slot) ramRun.enemies.alive[i] = 0;
    ramRun.enemies.x[slot] = ramRun.walls.x[g]! * 1.15;
    ramRun.enemies.y[slot] = ramRun.walls.y[g]! * 1.15;
    ramRun.hero.x = ramRun.walls.x[g]! * 0.8;
    ramRun.hero.y = ramRun.walls.y[g]! * 0.8;
    const r0 = dist(ramRun.enemies.x[slot]! - ramRun.hero.x, ramRun.enemies.y[slot]! - ramRun.hero.y);
    for (let t = 0; t < 2 * TICKS_PER_SECOND; t++) ramRun.step(botInput(ramRun, input));
    expect(dist(ramRun.enemies.x[slot]! - ramRun.hero.x, ramRun.enemies.y[slot]! - ramRun.hero.y)).toBeLessThan(r0);
  });

  it("a run that starts after a crisis's warning skips it", () => {
    const scheduled = (startPhase: number): Run => {
      const data = gameData();
      data.rules.crises!.schedule = [
        { atSeconds: 300, kind: "caravan" }, { atSeconds: 440, kind: "ram" }, { atSeconds: 640, kind: "choice" },
      ];
      return createRun(data, { seed: 3, startPhase });
    };
    const late = scheduled(10);
    const warn = late.data.rules.crises!.warnSeconds * TICKS_PER_SECOND;
    for (let k = 0; k < late.crises.next; k++) expect(late.crises.ticks[k]! - warn).toBeLessThan(late.tick);
    expect(late.crises.next).toBeGreaterThan(0);
    const finale = scheduled(21);
    expect(finale.crises.next).toBe(finale.crises.ticks.length);
    // the director's picks count from the late start
    const picked = createRun(gameData(), { seed: 3, startPhase: 15 });
    expect(picked.crises.lastStartTick).toBe(picked.tick);
    expect(picked.crises.choiceDone).toBe(1);
  });
});

