import { describe, expect, it } from "vitest";
import { BuildJob, repairPrice, siteReach } from "./build";
import { barricadeDistance } from "./walls";
import { TICKS_PER_SECOND } from "./constants";
import { Role } from "./enemies";
import { EventKind } from "./events";
import { InputAction, NO_INPUT, type TickInput, TowerKind, towerBits } from "./input";
import { createRun, type Run } from "./run";
import { gameData } from "./testing/game-data";
import { silenceSpawns } from "./testing/silence";

/** `timed`: towers take 5 s as before 2026-12-06, so the job tests keep a time to measure (live data: at once). */
function quietRun(players = 1, timed = true): Run {
  const data = gameData();
  silenceSpawns(data);
  if (timed) {
    for (const tower of Object.values(data.rules.build.towers)) tower.seconds = 5;
    data.rules.build.upgrades.seconds = 2.5;
  }
  const run = createRun(data, { seed: 5, durationSeconds: 100000, players: Array.from({ length: players }, () => ({})) });
  for (const player of run.players) for (const slot of player.abilities) slot.cooldown = 1_000_000;
  run.nextEvent = run.timeline.length;
  for (let i = 0; i < run.orbs.alive.length; i++) run.orbs.timer[i] = 1_000_000;
  for (const player of run.players) {
    player.hero.stats.maxHp = 1e9;
    player.hero.hp = 1e9;
  }
  return run;
}

function stand(run: Run, p: number, x: number, y: number): void {
  const hero = run.players[p]!.hero;
  hero.x = x;
  hero.y = y;
  hero.prevX = x;
  hero.prevY = y;
}

function press(actions: number): TickInput {
  return { moveX: 0, moveY: 0, card: -1, actions };
}

function idle(players: number): TickInput[] {
  return Array.from({ length: players }, () => ({ ...NO_INPUT }));
}

function count(run: Run, kind: number): number {
  let n = 0;
  for (let k = 0; k < run.events.count; k++) if (run.events.kind[k] === kind) n++;
  return n;
}

const SPOT_N = 3; // the tower spot of the north gate: site gates + 0

function len(x: number, y: number): number {
  return Math.sqrt(x * x + y * y);
}

describe("building at the ring wall (crisis step 4)", () => {
  it("world 1 has three gates and four tower spots on the diagonals (crisis step 8c)", () => {
    const run = quietRun();
    expect(run.build.gates).toBe(3);
    expect(run.build.spots).toBe(4);
    expect(run.build.sites).toBe(7);
    expect([...run.build.spotX]).toEqual([841, -841, -841, 841]);
    expect([...run.build.spotY]).toEqual([841, 841, -841, -841]);
  });

  it("a hero at a spot pays once and builds a tower in its time; it then stays", () => {
    const run = quietRun();
    const rule = run.data.rules.build.towers.lightning;
    run.gold = 2000;
    stand(run, 0, 841, 841);
    run.step(press(towerBits(TowerKind.Lightning)));
    expect(run.gold).toBe(2000 - rule.cost);
    expect(run.build.job[SPOT_N]).toBe(TowerKind.Lightning);
    expect(count(run, EventKind.BuildStart)).toBe(1);
    // a second press while it builds does nothing
    run.step(press(towerBits(TowerKind.Frost)));
    expect(run.gold).toBe(2000 - rule.cost);
    let done = -1;
    for (let t = 2; t < rule.seconds * TICKS_PER_SECOND + 5 && done < 0; t++) {
      run.step(NO_INPUT);
      if (count(run, EventKind.BuildDone) > 0) done = t;
    }
    expect(done).toBeGreaterThanOrEqual(rule.seconds * TICKS_PER_SECOND - 1);
    expect(done).toBeLessThanOrEqual(rule.seconds * TICKS_PER_SECOND + 1);
    expect(run.build.tower[0]).toBe(TowerKind.Lightning);
    expect(run.build.job[SPOT_N]).toBe(BuildJob.None);
    // a built spot takes no other tower: the key now starts an upgrade (crisis step 8)
    run.step(press(towerBits(TowerKind.Frost)));
    expect(run.gold).toBe(2000 - rule.cost - run.data.rules.build.upgrades.cost[0]!);
    expect(run.build.tower[0]).toBe(TowerKind.Lightning);
    expect(run.build.job[SPOT_N]).toBe(BuildJob.Upgrade + 1);
  });

  it("without the gold, or away from the spot, nothing starts", () => {
    const run = quietRun();
    run.gold = 10;
    stand(run, 0, 841, 841);
    run.step(press(towerBits(TowerKind.Frost)));
    expect(run.build.job[SPOT_N]).toBe(BuildJob.None);
    run.gold = 5000;
    stand(run, 0, 0, -400);
    run.step(press(towerBits(TowerKind.Frost)));
    expect(run.gold).toBe(5000);
  });

  it("two players pressing in the same step: only the first pays", () => {
    const run = quietRun(2);
    for (const player of run.players) player.gold = 1000;
    stand(run, 0, 841, 841);
    stand(run, 1, 240, 1300);
    run.step([press(towerBits(TowerKind.Frost)), press(towerBits(TowerKind.Ballista))]);
    expect(run.players[0]!.gold).toBe(1000 - run.data.rules.build.towers.frost.cost);
    expect(run.players[1]!.gold).toBe(1000);
    expect(run.build.job[SPOT_N]).toBe(TowerKind.Frost);
    expect(run.build.payer[SPOT_N]).toBe(0);
  });

  it("more heroes build faster (team speed), a fallen one does not count", () => {
    const solo = quietRun();
    const duo = quietRun(2);
    for (const run of [solo, duo]) {
      for (const player of run.players) player.gold = 1000;
      stand(run, 0, 841, 841);
      if (run.players.length > 1) stand(run, 1, 841, 831);
      run.step(run.players.map((_, p) => press(p === 0 ? towerBits(TowerKind.Frost) : 0)));
      for (let t = 0; t < 30; t++) run.step(idle(run.players.length));
    }
    const speed = duo.data.rules.build.teamSpeed;
    // a job of a two-player run takes x (1 + playerScale) x coopScale as long (Petr 2026-12-05, 2026-12-06); two heroes
    // at it build x speed[1]
    const longer = (1 + (duo.data.rules.build.playerScale ?? 0)) * (duo.data.rules.build.coopScale ?? 1);
    expect(duo.build.needTicks[SPOT_N]! / solo.build.needTicks[SPOT_N]!).toBeCloseTo(longer, 2);
    expect(duo.build.progress[SPOT_N]! / solo.build.progress[SPOT_N]!).toBeCloseTo(speed[1]! / speed[0]! / longer, 2);
    duo.players[1]!.hero.hp = 0;
    const before = duo.build.progress[SPOT_N]!;
    duo.step(idle(2));
    expect(duo.build.workers[SPOT_N]).toBe(1);
    expect(duo.build.progress[SPOT_N]! - before).toBeCloseTo(1 / duo.build.needTicks[SPOT_N]!, 9);
  });

  it("alone the job stops, decays after 10 s, never below 0, and stays paid", () => {
    const run = quietRun();
    const rule = run.data.rules.build;
    run.gold = 1000;
    stand(run, 0, 841, 841);
    run.step(press(towerBits(TowerKind.Frost)));
    for (let t = 0; t < 60; t++) run.step(NO_INPUT);
    const reached = run.build.progress[SPOT_N]!;
    stand(run, 0, 0, -400);
    for (let t = 0; t < rule.decayAfterSeconds * TICKS_PER_SECOND; t++) run.step(NO_INPUT);
    expect(run.build.progress[SPOT_N]).toBe(reached);
    for (let t = 0; t < TICKS_PER_SECOND; t++) run.step(NO_INPUT);
    expect(run.build.progress[SPOT_N]).toBeCloseTo(reached - rule.decayPerSecond, 6);
    for (let t = 0; t < 60 * TICKS_PER_SECOND; t++) run.step(NO_INPUT);
    expect(run.build.progress[SPOT_N]).toBe(0);
    expect(run.build.job[SPOT_N]).toBe(TowerKind.Frost);
    expect(run.gold).toBe(1000 - rule.towers.frost.cost);
  });

  it("repairs a broken barricade for its price and gives it full hp", () => {
    const run = quietRun();
    const { repair } = run.data.rules.build;
    run.walls.hp[0] = 0;
    expect(repairPrice(run, 0)).toBe(repair.cost);
    run.gold = 1000;
    stand(run, 0, 0, 1400);
    run.step(press(InputAction.Repair));
    expect(run.gold).toBe(1000 - repair.cost);
    expect(run.build.job[0]).toBe(BuildJob.Repair);
    for (let t = 0; t < repair.seconds * TICKS_PER_SECOND + 2; t++) run.step(NO_INPUT);
    expect(run.walls.hp[0]).toBe(run.walls.maxHp);
    expect(run.build.job[0]).toBe(BuildJob.None);
  });

  it("a damaged barricade costs its missing share; one nearly whole is not repaired", () => {
    const run = quietRun();
    const { repair } = run.data.rules.build;
    run.walls.hp[1] = run.walls.maxHp * 0.6;
    expect(repairPrice(run, 1)).toBe(Math.ceil(repair.cost * 0.4));
    run.walls.hp[1] = run.walls.maxHp * 0.95;
    run.gold = 1000;
    stand(run, 0, 1400, 0);
    run.step(press(InputAction.Repair));
    expect(run.build.job[1]).toBe(BuildJob.None);
    expect(run.gold).toBe(1000);
  });

  it("built towers shoot enemies in range: Frost slows, Ballista hits the strongest", () => {
    const run = quietRun();
    stand(run, 0, 0, -400);
    run.build.tower[0] = TowerKind.Frost;
    run.build.tower[3] = TowerKind.Ballista;
    const type = run.data.enemies.findIndex((e) => e.id === "shieldbearer");
    const north = run.enemies.spawn(type, Role.Sieger, 220, 1600, 1e6, 0, 0);
    const weak = run.enemies.spawn(type, Role.Sieger, 1600, -220, 1000, 0, 0);
    const strong = run.enemies.spawn(type, Role.Sieger, 1650, -150, 5000, 0, 0);
    run.step(NO_INPUT);
    expect(count(run, EventKind.TowerShot)).toBe(2);
    expect(run.enemies.slowTicks[north]).toBeGreaterThan(0);
    expect(run.enemies.hp[north]).toBeLessThan(1e6);
    expect(run.enemies.hp[strong]).toBeLessThan(5000);
    expect(run.enemies.hp[weak]).toBe(1000);
  });

  it("Lightning jumps to more enemies, weaker each jump", () => {
    const run = quietRun();
    stand(run, 0, 0, -400);
    run.build.tower[0] = TowerKind.Lightning;
    const type = run.data.enemies.findIndex((e) => e.id === "shieldbearer");
    const slots = [0, 1, 2, 3, 4].map((k) => run.enemies.spawn(type, Role.Sieger, 841 - k * 150, 991, 1e6, 0, 0));
    run.step(NO_INPUT);
    const rule = run.data.rules.build.towers.lightning;
    expect(count(run, EventKind.TowerShot)).toBe(rule.jumps + 1);
    const lost = slots.map((s) => 1e6 - run.enemies.hp[s]!);
    expect(lost[0]).toBeGreaterThan(lost[1]!);
    expect(lost[1]).toBeGreaterThan(lost[2]!);
    expect(lost[3]).toBeGreaterThan(0);
    expect(lost[4]).toBe(0);
  });

  it("no tower spot's ring touches a barricade's; the shortest-reaching towers cover 250 outside the wall all round", () => {
    const run = quietRun();
    const b = run.build;
    const { towers } = run.data.rules.build;
    const shortest = Math.min(towers.frost.range, towers.lightning.range, towers.ballista.range);
    for (let g = 0; g < b.spots; g++) {
      for (let h = 0; h < b.gates; h++) {
        expect(barricadeDistance(run, h, b.spotX[g]!, b.spotY[g]!)).toBeGreaterThan(siteReach(run, h) + siteReach(run, b.gates + g));
      }
      // inside the wall
      expect(len(b.spotX[g]!, b.spotY[g]!) + siteReach(run, b.gates + g)).toBeLessThan(run.walls.insideRadius);
    }
    // every point 250 outside the ring wall, all round (every degree; a rotation, no trigonometry), is in some reach
    const outside = run.data.worlds[0]!.map.castleWall!.radius! + 250;
    const c = 0.9998476951563913; // cos 1 degree
    const s1 = 0.01745240643728351; // sin 1 degree
    let px = outside;
    let py = 0;
    for (let k = 0; k < 360; k++) {
      let best = Infinity;
      for (let g = 0; g < b.spots; g++) best = Math.min(best, len(b.spotX[g]! - px, b.spotY[g]! - py));
      expect(best, `degree ${k}`).toBeLessThan(shortest);
      const nx = px * c - py * s1;
      py = px * s1 + py * c;
      px = nx;
    }
  });

  it("every job takes its rule's seconds for one hero (5 s), x the players in the run; a repair its full time", () => {
    const run = quietRun();
    const rule = run.data.rules.build;
    run.gold = 5000;
    run.walls.hp[0] = run.walls.maxHp * 0.85;
    stand(run, 0, 0, 1350);
    run.step(press(InputAction.Repair));
    expect(run.build.job[0]).toBe(BuildJob.Repair);
    expect(run.build.needTicks[0]).toBe(rule.repair.seconds * TICKS_PER_SECOND);
    const trio = quietRun(3);
    for (const player of trio.players) player.gold = 5000;
    stand(trio, 0, 841, 841);
    trio.step(trio.players.map((_, p) => press(p === 0 ? towerBits(TowerKind.Frost) : 0)));
    const coop = rule.coopScale ?? 1;
    expect(trio.build.needTicks[SPOT_N]).toBe(Math.round(rule.towers.frost.seconds * (1 + 2 * (rule.playerScale ?? 0)) * coop * TICKS_PER_SECOND));
  });

  it("co-op jobs take a third less (coopScale); towers and their upgrades are built at once (Petr 2026-12-06)", () => {
    const solo = quietRun(1, false);
    const rule = solo.data.rules.build;
    expect(rule.coopScale).toBe(0.67);
    const duo = quietRun(2, false);
    for (const player of duo.players) player.gold = 5000;
    duo.walls.hp[0] = duo.walls.maxHp * 0.5;
    stand(duo, 0, 0, 1350);
    duo.step([press(InputAction.Repair), press(0)]);
    expect(duo.build.needTicks[0]).toBe(Math.round(rule.repair.seconds * 2 * 0.67 * TICKS_PER_SECOND));
    solo.gold = 5000;
    stand(solo, 0, 841, 841);
    solo.step(press(towerBits(TowerKind.Frost)));
    expect(solo.build.tower[SPOT_N - solo.build.gates]).toBe(TowerKind.Frost);
    expect(solo.build.job[SPOT_N]).toBe(BuildJob.None);
    solo.step(press(0));
    solo.step(press(towerBits(TowerKind.Lightning)));
    expect(solo.build.towerUps.reduce((a, b) => a + b, 0)).toBe(1);
    expect(solo.build.job[SPOT_N]).toBe(BuildJob.None);
  });
});
