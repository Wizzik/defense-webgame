import { describe, expect, it } from "vitest";
import { createRun } from "../../sim";
import { gameData } from "../../sim/testing/game-data";
import { messagesEn } from "./messages-en";
import { hasStatIcon } from "./stat-icons";
import { STAT_GROUPS, statLines } from "./stat-sheet-lines";

describe("stat sheet lines (Petr 2026-12-05)", () => {
  it("lists every parameter with a value and a help text, in English", () => {
    const data = gameData();
    const run = createRun(data, { seed: 1, hero: "stonehorn" });
    const lines = statLines(data, run.hero, "en");
    expect(lines.length).toBeGreaterThanOrEqual(20);
    for (const line of lines) {
      expect(line.name, line.key).not.toBe(`sheet.${line.key}`);
      expect(line.value, line.key).not.toBe("");
      expect(line.help.length, line.key).toBeGreaterThan(10);
      expect(line.help, line.key).not.toMatch(/\{\w+\}/);
      expect(`sheet.${line.key}` in messagesEn, line.key).toBe(true);
    }
    const byKey = new Map(lines.map((l) => [l.key, l.value]));
    expect(byKey.get("maxHp")).toBe(String(Math.round(run.hero.stats.maxHp)));
    expect(byKey.get("primary")).toBe("Strength");
  });
});

describe("stat sheet icons (Petr 2026-12-05)", () => {
  it("every line has an icon of its own stat", () => {
    const data = gameData();
    const { hero } = createRun(data, { seed: 0, hero: "stormseer" });
    for (const line of statLines(data, hero, "en")) expect(hasStatIcon(line.icon), line.key).toBe(true);
  });
});

describe("stat sheet groups (Petr 2026-12-05)", () => {
  it("lines come grouped: attributes, defense, attack, spells, utility", () => {
    const data = gameData();
    const { hero } = createRun(data, { seed: 0, hero: "stormseer" });
    const groups = statLines(data, hero, "en").map((line) => STAT_GROUPS.indexOf(line.group));
    expect(groups).toEqual([...groups].sort((a, b) => a - b));
    expect(new Set(groups).size).toBe(STAT_GROUPS.length);
  });
});
