import { describe, expect, it } from "vitest";
import { NO_INPUT } from "../input";
import { createRun } from "../run";
import { gameData } from "../testing/game-data";
import { LAB_SECONDS, measureLab, type LabSetup } from "./measure";

const data = gameData();

function lab(over: Partial<LabSetup>): LabSetup {
  return {
    hero: "stonehorn", level: 1, abilities: [{ id: "rock-rupture", level: 1 }], loadout: [],
    enemy: "shieldbearer", count: 5, phase: 1, difficulty: "normal", seed: 1, ...over,
  };
}

describe("measureLab", () => {
  it("is deterministic", () => {
    expect(measureLab(data, lab({}))).toEqual(measureLab(data, lab({})));
  });

  it("measures damage per source, kill times and the hero's death", () => {
    const r = measureLab(data, lab({}));
    expect(r.dps).toBeGreaterThan(0);
    expect(r.sources.reduce((s, x) => s + x.dps, 0)).toBeCloseTo(r.dps);
    expect(r.sources.reduce((s, x) => s + x.share, 0)).toBeCloseTo(1);
    expect(r.sources.map((s) => s.name)).toContain("attack");
    expect(r.sources.map((s) => s.name)).toContain("rock-rupture");
    const rupture = r.sources.find((s) => s.name === "rock-rupture")!;
    expect(rupture.casts).toBeGreaterThan(0);
    expect(rupture.hitsPerCast).toBeCloseTo(rupture.hits / rupture.casts);
    expect(rupture.averageHit).toBeCloseTo((rupture.dps * LAB_SECONDS.dps) / rupture.hits);
    expect(r.sources.find((s) => s.name === "attack")!.hitsPerCast).toBeNull();
    expect(r.firstKill!).toBeGreaterThan(0);
    expect(r.firstKill!).toBeLessThanOrEqual(r.allKilled!);
    expect(r.enemyHp).toBeGreaterThan(0);
    expect(r.enemyDps).toBeGreaterThan(0);
  });

  it("lists the learned spells with cooldown, range and area", () => {
    const r = measureLab(data, lab({}));
    expect(r.abilities).toHaveLength(1);
    const a = r.abilities[0]!;
    const def = data.abilities.find((x) => x.id === "rock-rupture")!;
    expect(a).toMatchObject({ id: "rock-rupture", level: 1 });
    // the hero's own cooldown, Int and gear included: never longer than the data's
    expect(a.cooldown).toBeGreaterThan(0);
    expect(a.cooldown).toBeLessThanOrEqual(def.cooldown[0]!);
    if (def.kind === "area") {
      expect(a.range).toBe(def.params.range[0]);
      expect(a.area).toBeGreaterThan(0);
    }
  });

  it("grows with the hero's level", () => {
    expect(measureLab(data, lab({ level: 20 })).dps).toBeGreaterThan(measureLab(data, lab({})).dps);
  });

  it("gives null when the enemy does not fall or the hero lives through the limit", () => {
    const r = measureLab(data, lab({ enemy: "dread-regent", count: 1 }));
    expect(r.allKilled).toBeNull();
    expect(r.firstKill).toBeNull();
    const safe = measureLab(data, lab({ level: 30, enemy: "scout", count: 1 }));
    expect(safe.heroDeath).toBeNull();
  });

  it("counts a summon's damage for its spell", () => {
    const summon = measureLab(data, lab({ hero: "serpent-shaman", abilities: [{ id: "serpent-totem", level: 1 }] }));
    expect(summon.sources.find((s) => s.name === "serpent-totem")!.dps).toBeGreaterThan(0);
  });

  it("counts a shared spell's ticking area for its slot", () => {
    const r = measureLab(data, lab({ abilities: [{ id: "holy-ground", level: 3 }] }));
    expect(r.sources.find((s) => s.name === "holy-ground")!.dps).toBeGreaterThan(0);
    expect(r.abilities.map((a) => a.id)).toEqual(["holy-ground"]);
  });

  it("clamps the count to 1-100", () => {
    expect(measureLab(data, lab({ count: 0 }))).toEqual(measureLab(data, lab({ count: 1 })));
    expect(measureLab(data, lab({ count: -5 }))).toEqual(measureLab(data, lab({ count: 1 })));
    expect(measureLab(data, lab({ count: 999 }))).toEqual(measureLab(data, lab({ count: 100 })));
  });

  it("rejects unknown ids", () => {
    expect(() => measureLab(data, lab({ hero: "nobody" }))).toThrow("unknown hero");
    expect(() => measureLab(data, lab({ enemy: "nobody" }))).toThrow("unknown enemy");
    expect(() => measureLab(data, lab({ abilities: [{ id: "nobody", level: 1 }] }))).toThrow("unknown ability");
  });

  it("does not change the data it reads", () => {
    const before = JSON.parse(JSON.stringify(data)) as typeof data;
    measureLab(data, lab({ hero: "serpent-shaman", abilities: [{ id: "serpent-totem", level: 2 }, { id: "might", level: 2 }] }));
    expect(data).toEqual(before);
  });
});

describe("a lab run", () => {
  it("sends no packs, no bosses and no world events, and builds no islands", () => {
    const run = createRun(data, { seed: 3, hero: "stonehorn", lab: true });
    expect(run.map.islandCount).toBe(0);
    for (let i = 0; i < 120 * 30; i++) run.step(NO_INPUT);
    expect(run.stats.spawned).toBe(0);
    expect(run.enemies.aliveCount).toBe(0);
    expect(run.hazard.waves).toBe(0);
    expect(run.state).toBe("playing");
  });
});
