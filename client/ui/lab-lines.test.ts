import { describe, expect, it } from "vitest";
import type { LabResult } from "../../sim";
import { t } from "./i18n";
import { labAbilityRows, labChange, labRows, labTime } from "./lab-lines";

const sample: LabResult = {
  dps: 200,
  sources: [{ name: "attack", dps: 120, share: 0.6, hits: 90, averageHit: 40, casts: 0, hitsPerCast: null }],
  abilities: [
    { id: "rock-rupture", level: 2, cooldown: 3.43, range: null, area: 215 },
    { id: "might", level: 1, cooldown: 0, range: 600, area: null },
  ],
  firstKill: 1, allKilled: null, heroDeath: 12.34, enemyHp: 193.3, enemyDps: 61.9,
};

describe("lab lines", () => {
  it("writes a time, and > 60 s for one that did not come", () => {
    expect(labTime(null)).toBe("> 60 s");
    expect(labTime(3.14)).toBe("3.1 s");
    expect(labTime(0)).toBe("0.0 s");
  });

  it("writes a row per source: name, DPS, share, average hit, hits per cast", () => {
    expect(labRows(sample, (s) => s)[0]).toEqual(["attack", "120", "60 %", "40", "-"]);
    const spell = { ...sample, sources: [{ ...sample.sources[0]!, name: "x", casts: 4, hitsPerCast: 3.25 }] };
    expect(labRows(spell, (s) => s.toUpperCase())[0]).toEqual(["X", "120", "60 %", "40", "3.3"]);
  });

  it("writes a row per spell: name, level, cooldown, range, area", () => {
    expect(labAbilityRows(sample, (s) => s)).toEqual([
      ["rock-rupture", "2", "3.4 s", "-", "215"],
      ["might", "1", "-", "600", "-"],
    ]);
  });

  it("gives the change against a kept result in percent", () => {
    expect(labChange(110, 100)).toBe("+10 %");
    expect(labChange(75, 100)).toBe("-25 %");
    expect(labChange(100, 100)).toBe("0 %");
    expect(labChange(null, 10)).toBe("-");
    expect(labChange(5, null)).toBe("-");
    expect(labChange(5, 0)).toBe("-");
  });

  it("says that hits per cast counts every tick, not distinct enemies", () => {
    expect(t("en", "lab.hitsPerCast")).toMatch(/tick/);
  });
});
