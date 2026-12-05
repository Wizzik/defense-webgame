import { describe, expect, it } from "vitest";
import { createRun, Role } from "../../sim";
import { gameData } from "../../sim/testing/game-data";
import { hasHealthBar } from "./health-bar-rule";

describe("health bars (crisis step 9, rule 6)", () => {
  it("every living elite gets one; common enemies, bosses and the dead do not", () => {
    const data = gameData();
    const run = createRun(data, { seed: 1, durationSeconds: 1000 });
    const e = run.enemies;
    const elite = run.isElite.indexOf(1);
    const boss = run.isBoss.indexOf(1);
    let common = -1;
    for (let t = 0; t < data.enemies.length; t++) if (run.isElite[t] === 0 && run.isBoss[t] === 0) common = t;
    expect(elite).toBeGreaterThanOrEqual(0);
    const a = e.spawn(elite, Role.Sieger, 3000, 0, 100, 1, 0);
    const b = e.spawn(common, Role.Sieger, 3100, 0, 100, 1, 0);
    expect(hasHealthBar(run, a)).toBe(true);
    expect(hasHealthBar(run, b)).toBe(false);
    expect(boss).toBeGreaterThanOrEqual(0);
    expect(hasHealthBar(run, e.spawn(boss, Role.Sieger, 3200, 0, 100, 1, 0))).toBe(false);
    e.kill(a);
    expect(hasHealthBar(run, a)).toBe(false);
  });
});
