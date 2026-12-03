import { describe, expect, it } from "vitest";
import { gameData } from "../../sim/testing/game-data";
import { applyTrial, clampTrial, NO_TRIAL } from "./lab-trial";

describe("lab trial changes", () => {
  it("changes a copy and never the data it got", () => {
    const data = gameData();
    const before = JSON.stringify(data);
    const out = applyTrial(data, { spellDamage: 2, spellCooldown: 0.5, heroHp: 3, enemyHp: 4, enemyDamage: 5 });
    expect(JSON.stringify(data)).toBe(before);
    const rupture = (d: typeof data) => d.abilities.find((a) => a.id === "rock-rupture")!;
    const r = rupture(data);
    if (r.kind !== "line") throw new Error("rock-rupture is a line");
    const o = rupture(out);
    if (o.kind !== "line") throw new Error("rock-rupture is a line");
    expect(o.params.damage[0]).toBeCloseTo(r.params.damage[0]! * 2);
    expect(o.cooldown[0]).toBeCloseTo(r.cooldown[0]! * 0.5);
    expect(out.heroes[0]!.hp).toBeCloseTo(data.heroes[0]!.hp * 3);
    expect(out.constants.strHitPointBonus).toBeCloseTo(data.constants.strHitPointBonus * 3);
    expect(out.enemies[0]!.hp).toBeCloseTo(data.enemies[0]!.hp * 4);
    expect(out.enemies[0]!.attack.damageMax).toBeCloseTo(data.enemies[0]!.attack.damageMax * 5);
    const slam = data.enemies.findIndex((e) => e.slam);
    expect(out.enemies[slam]!.slam!.damage).toBeCloseTo(data.enemies[slam]!.slam!.damage * 5);
  });

  it("returns the same data without a change", () => {
    const data = gameData();
    expect(applyTrial(data, NO_TRIAL)).toBe(data);
  });

  it("clamps a factor to 0.1-10, and a bad one to 1", () => {
    expect(clampTrial(0)).toBe(0.1);
    expect(clampTrial(50)).toBe(10);
    expect(clampTrial(Number.NaN)).toBe(1);
    expect(clampTrial(2.5)).toBe(2.5);
  });
});
