import { describe, expect, it } from "vitest";
import { createRun, METER_ATTACK, TICKS_PER_SECOND } from "../../sim";
import { gameData } from "../../sim/testing/game-data";
import { compareColumns, damageRows, killRows, playerKills, playerName } from "./party-meter-lines";

function partyRun() {
  const run = createRun(gameData(), {
    seed: 1, players: [{ hero: "stonehorn" }, { hero: "frostweaver", companion: true }, { hero: "deadeye" }],
  });
  run.tick = 10 * TICKS_PER_SECOND;
  run.players[0]!.meter.add(0, 300, true);
  run.players[0]!.meter.add(METER_ATTACK, 100, false);
  run.players[1]!.meter.add(1, 600, true);
  run.players[1]!.meter.add(1, 200, true);
  return run;
}

describe("party meter lines (Petr 2026-12-05, after Details!)", () => {
  it("one damage bar per player, the biggest first, with share and per second", () => {
    const rows = damageRows("en", partyRun(), 0);
    expect(rows.map((r) => [r.player, r.value, r.share, r.perSecond])).toEqual([
      [1, 800, 800 / 1200, 80], [0, 400, 400 / 1200, 40], [2, 0, 0, 0],
    ]);
  });

  it("names the local player, a companion and the others", () => {
    const run = partyRun();
    expect(playerName("en", run, 0, 0)).toBe("Stonehorn (you)");
    expect(playerName("en", run, 1, 0)).toContain("(companion)");
    expect(playerName("en", run, 2, 0)).toContain("Player 3");
  });

  it("kills per player from the meter, and the world's kills apart", () => {
    const run = partyRun();
    run.stats.kills = 5;
    expect(playerKills(run.players[1]!)).toBe(2);
    const { rows, world } = killRows("en", run, 0);
    expect(rows.map((r) => [r.player, r.value])).toEqual([[1, 2], [0, 1], [2, 0]]);
    expect(world).toBe(2);
  });

  it("a compare column per player in player order", () => {
    const columns = compareColumns("en", partyRun(), 0);
    expect(columns.map((c) => c.player)).toEqual([0, 1, 2]);
    expect(columns[1]).toMatchObject({ damage: 800, dps: 80, kills: 2, hits: 2, top: 600 });
    expect(columns[0]!.best).not.toBe("");
    expect(columns[2]!.best).toBe("");
  });
});
