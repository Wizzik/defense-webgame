import { describe, expect, it } from "vitest";
import { botInput } from "./bot";
import { damageEnemy } from "./combat";
import { companionFor } from "./companion";
import { TICKS_PER_SECOND } from "./constants";
import { Role } from "./enemies";
import { NO_INPUT, PingKind, type TickInput } from "./input";
import { createRun, type Run } from "./run";
import { gameData } from "./testing/game-data";
import { silenceSpawns } from "./testing/silence";

function duo(): Run {
  const data = gameData();
  silenceSpawns(data);
  data.rules.crises!.pool = [];
  const run = createRun(data, {
    seed: 3, durationSeconds: 100000,
    players: [{ hero: "stonehorn" }, { hero: "serpent-shaman", companion: true }],
  });
  run.nextEvent = run.timeline.length;
  for (const player of run.players) {
    player.hero.stats.maxHp = 1e9;
    player.hero.hp = 1e9;
  }
  return run;
}

function len(x: number, y: number): number {
  return Math.sqrt(x * x + y * y);
}

/** Steps with the human idle (or pinging once) and the companion on the autopilot. */
function play(run: Run, seconds: number, first?: TickInput): void {
  const bot: TickInput = { ...NO_INPUT };
  for (let t = 0; t < seconds * TICKS_PER_SECOND; t++) {
    run.current = 1;
    botInput(run, bot);
    run.current = 0;
    run.step([t === 0 && first ? first : NO_INPUT, bot]);
  }
}

describe("solo companion (2026-12-05)", () => {
  it("counts as a second player for the difficulty, the castle, the gates and the chests, not for build times", () => {
    const run = duo();
    const pair = createRun(gameData(), { seed: 3, players: [{ hero: "stonehorn" }, { hero: "frostweaver" }] });
    expect(run.humans).toBe(1);
    expect(run.difficultyPlayers).toBe(2);
    expect(run.players[1]!.companion).toBe(true);
    expect(run.mods).toEqual(pair.mods);
    expect(run.castle.maxHp).toBe(pair.castle.maxHp);
    expect(run.walls.maxHp).toEqual(pair.walls.maxHp);
    expect(run.chests.x.length).toBe(pair.chests.x.length);
  });

  it("plays the complementary role, never the player's own hero", () => {
    const data = gameData();
    const rule = data.rules.companion!;
    expect(companionFor(data, "stonehorn")).toBe(rule.forMelee);
    expect(companionFor(data, "frostweaver")).toBe(rule.forRanged);
    expect(companionFor(data, rule.forMelee)).toBe(rule.forRanged);
    for (const id of [rule.forMelee, rule.forRanged]) expect(data.heroes.some((h) => h.id === id)).toBe(true);
  });

  it("its hits deal its hero's rules.companion.damageOf (else damage) of a human's", () => {
    const run = duo();
    const type = run.data.enemies.findIndex((e) => e.id === "shieldbearer");
    const a = run.enemies.spawn(type, Role.Sieger, 2000, 0, 1e6, 1, 0);
    const b = run.enemies.spawn(type, Role.Sieger, -2000, 0, 1e6, 1, 0);
    run.current = 0;
    damageEnemy(run, a, 100, 1, 0);
    run.current = 1;
    damageEnemy(run, b, 100, 1, 0);
    run.current = 0;
    expect((1e6 - run.enemies.hp[b]!) / (1e6 - run.enemies.hp[a]!)).toBeCloseTo(
      run.data.rules.companion!.damageOf?.["serpent-shaman"] ?? run.data.rules.companion!.damage, 9);
  });

  it("a human's Defend ping sends it to the point; Retreat brings it back; Danger and its own pings give no order", () => {
    const run = duo();
    const ping = (kind: number, x: number, y: number): TickInput => ({
      ...NO_INPUT, ping: kind, aimX: x - run.players[0]!.hero.x, aimY: y - run.players[0]!.hero.y,
    });
    play(run, 0.1, ping(PingKind.Danger, 0, -1000));
    expect(run.players[1]!.orderKind).toBe(PingKind.None);
    play(run, 8, ping(PingKind.Defend, 0, -1000));
    const mate = run.players[1]!;
    expect(mate.orderKind).toBe(PingKind.Defend);
    expect(len(mate.hero.x - 0, mate.hero.y + 1000)).toBeLessThan(run.data.rules.companion!.orders.holdRadius + 50);
    play(run, 8, ping(PingKind.Retreat, 0, 0));
    expect(len(mate.hero.x - run.castle.x, mate.hero.y - run.castle.y)).toBeLessThan(700);
  });
});
