import { describe, expect, it } from "vitest";
import { BuildJob, TowerUpgrade, upgradeCount, upgradeLevel, upgradePrice } from "./build";
import { TICKS_PER_SECOND } from "./constants";
import { Role } from "./enemies";
import { EventKind } from "./events";
import { NO_INPUT, type TickInput, TowerKind, towerBits } from "./input";
import { createRun, type Run } from "./run";
import { gameData } from "./testing/game-data";
import { silenceSpawns } from "./testing/silence";

function quietRun(): Run {
  const data = gameData();
  silenceSpawns(data);
  // the jobs' times as before 2026-12-06 (live data: at once), so the steps below still measure them
  for (const tower of Object.values(data.rules.build.towers)) tower.seconds = 5;
  data.rules.build.upgrades.seconds = 2.5;
  data.rules.crises!.pool = [];
  const run = createRun(data, { seed: 3, durationSeconds: 100000 });
  run.nextEvent = run.timeline.length;
  for (let i = 0; i < run.orbs.alive.length; i++) run.orbs.timer[i] = 1_000_000;
  for (const slot of run.abilities) slot.cooldown = 1_000_000;
  run.hero.stats.maxHp = 1e9;
  run.hero.hp = 1e9;
  return run;
}

function press(option: number): TickInput {
  return { moveX: 0, moveY: 0, card: -1, actions: towerBits(option) };
}

/** Stands the hero at gate g's tower spot and holds `option` for `seconds`. */
function upgrade(run: Run, g: number, option: number, seconds: number): void {
  for (let t = 0; t < seconds * TICKS_PER_SECOND; t++) {
    run.hero.x = run.build.spotX[g]!;
    run.hero.y = run.build.spotY[g]!;
    run.step(t === 0 ? press(option) : NO_INPUT);
  }
}

function shots(run: Run, g: number): number {
  let n = 0;
  for (let k = 0; k < run.events.count; k++) if (run.events.kind[k] === EventKind.TowerShot && run.events.a[k] === g) n++;
  return n;
}

describe("tower upgrades (crisis step 8)", () => {
  it("the tower keys at a built tower buy upgrade levels, any mix, up to `max` in all; prices rise", () => {
    const run = quietRun();
    const rule = run.data.rules.build.upgrades;
    run.build.tower[0] = TowerKind.Frost;
    // enough for every level (Petr 2026-12-05: up to 15)
    const gold = rule.cost.reduce((a, b) => a + b, 0) + 1000;
    run.players[0]!.gold = gold;
    expect(upgradePrice(run, 0)).toBe(rule.cost[0]);
    upgrade(run, 0, TowerUpgrade.Power, 0.1);
    expect(run.build.job[run.build.gates]).toBe(BuildJob.Upgrade + TowerUpgrade.Power);
    expect(run.players[0]!.gold).toBe(gold - rule.cost[0]!);
    upgrade(run, 0, TowerUpgrade.Power, rule.seconds + 0.5);
    expect(upgradeLevel(run, 0, TowerUpgrade.Power)).toBe(1);
    // the same option again: level 2
    upgrade(run, 0, TowerUpgrade.Power, rule.seconds + 0.6);
    expect(upgradeLevel(run, 0, TowerUpgrade.Power)).toBe(2);
    for (let n = 2; n < rule.max; n++) {
      expect(upgradePrice(run, 0)).toBe(rule.cost[n]);
      upgrade(run, 0, TowerUpgrade.Special, rule.seconds + 0.6);
    }
    expect(upgradeCount(run, 0)).toBe(rule.max);
    expect(upgradePrice(run, 0)).toBe(0);
    const left = run.players[0]!.gold;
    upgrade(run, 0, TowerUpgrade.Speed, 0.2);
    expect(run.players[0]!.gold).toBe(left);
    expect(upgradeLevel(run, 0, TowerUpgrade.Speed)).toBe(0);
  });

  it("no upgrade on an empty spot (the keys build a tower there)", () => {
    const run = quietRun();
    run.players[0]!.gold = 5000;
    upgrade(run, 0, TowerUpgrade.Power, 0.1);
    expect(run.build.job[run.build.gates]).toBe(TowerKind.Frost);
  });

  it("the specials: Frost hits two, Lightning jumps further, Ballista splashes; power and speed scale", () => {
    const run = quietRun();
    const type = run.data.enemies.findIndex((e) => e.id === "shieldbearer");
    const b = run.build;
    // two enemies by the north spot, a crowd by the east one
    const n1 = run.enemies.spawn(type, Role.Sieger, b.spotX[0]!, b.spotY[0]! + 150, 1e6, 0, 0);
    run.enemies.spawn(type, Role.Sieger, b.spotX[0]! - 150, b.spotY[0]! + 150, 1e6, 0, 0);
    b.tower[0] = TowerKind.Frost;
    run.hero.x = 0;
    run.hero.y = -400;
    run.step(NO_INPUT);
    expect(shots(run, 0)).toBe(1);
    const plain = 1e6 - run.enemies.hp[n1]!;
    b.towerUps[0 * 3 + TowerUpgrade.Special - 1] = 1;
    b.towerUps[0 * 3 + TowerUpgrade.Power - 1] = 1;
    b.towerCooldown[0] = 0;
    run.enemies.hp[n1] = 1e6;
    run.step(NO_INPUT);
    expect(shots(run, 0)).toBe(2);
    expect(1e6 - run.enemies.hp[n1]!).toBeCloseTo(plain * (1 + run.data.rules.build.upgrades.power), 3);

    b.tower[1] = TowerKind.Ballista;
    b.towerUps[1 * 3 + TowerUpgrade.Special - 1] = 1;
    const big = run.enemies.spawn(type, Role.Sieger, b.spotX[1]! + 100, b.spotY[1]!, 5e6, 0, 0);
    const near = run.enemies.spawn(type, Role.Sieger, b.spotX[1]! + 180, b.spotY[1]!, 1e6, 0, 0);
    run.step(NO_INPUT);
    expect(run.enemies.hp[big]).toBeLessThan(5e6);
    expect(run.enemies.hp[near]).toBeLessThan(1e6);
  });

  it("speed shortens the time between shots", () => {
    const run = quietRun();
    const type = run.data.enemies.findIndex((e) => e.id === "shieldbearer");
    const b = run.build;
    const target = run.enemies.spawn(type, Role.Sieger, b.spotX[0]!, b.spotY[0]! + 150, 1e9, 0, 0);
    // it stands still
    run.enemies.stunTicks[target] = 1e9;
    b.tower[0] = TowerKind.Lightning;
    const count = (): number => {
      let n = 0;
      for (let t = 0; t < 12 * TICKS_PER_SECOND; t++) {
        run.hero.x = 0;
        run.hero.y = -400;
        run.step(NO_INPUT);
        n += shots(run, 0);
      }
      return n;
    };
    const slow = count();
    b.towerUps[0 * 3 + TowerUpgrade.Speed - 1] = 2;
    expect(count()).toBeGreaterThan(slow * 1.3);
  });
});
