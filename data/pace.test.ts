import { describe, expect, it } from "vitest";
import abilities from "./generated/abilities.json";
import constants from "./generated/constants.json";
import enemies from "./generated/enemies.json";
import heroes from "./generated/heroes.json";
import items from "./generated/items.json";
import loot from "./generated/loot.json";
import rules from "./generated/rules.json";
import worlds from "./generated/worlds.json";
import { applyPace, paceOf } from "./pace";
import { validateGameData } from "./schema";

/** The data as generated, before any pace. */
const rawData = () => validateGameData({ heroes, abilities, enemies, rules, items, loot, constants, worlds });

const SLOW = { move: 0.75, spellCooldown: 1.25, enemyAttack: 1.25 };

describe("applyPace", () => {
  it("slows walking, spell cooldowns and enemy attacks, and nothing else", () => {
    const raw = rawData();
    const slow = applyPace(raw, SLOW);
    raw.heroes.forEach((h, i) => {
      expect(slow.heroes[i]!.moveSpeed).toBeCloseTo(h.moveSpeed * 0.75);
      expect(slow.heroes[i]!.baseAttack).toEqual(h.baseAttack);
    });
    raw.enemies.forEach((e, i) => {
      const s = slow.enemies[i]!;
      expect(s.moveSpeed).toBeCloseTo(e.moveSpeed * 0.75);
      expect(s.attack.cooldown).toBeCloseTo(e.attack.cooldown * 1.25);
      expect(s.attack.damageMax).toBe(e.attack.damageMax);
      if (e.heal) expect(s.heal!.cooldown).toBeCloseTo(e.heal.cooldown * 1.25);
      if (e.charge) {
        expect(s.charge!.cooldownSeconds).toBeCloseTo(e.charge.cooldownSeconds * 1.25);
        expect(s.charge!.windupSeconds).toBe(e.charge.windupSeconds);
      }
      if (e.slam) {
        expect(s.slam!.cooldownSeconds[0]).toBeCloseTo(e.slam.cooldownSeconds[0] * 1.25);
        expect(s.slam!.cooldownSeconds[1]).toBeCloseTo(e.slam.cooldownSeconds[1] * 1.25);
        expect(s.slam!.windupSeconds).toBe(e.slam.windupSeconds);
      }
      if (e.strike) {
        expect(s.strike!.cooldownSeconds).toBeCloseTo(e.strike.cooldownSeconds * 1.25);
        expect(s.strike!.windupSeconds).toBe(e.strike.windupSeconds);
      }
      if (e.raise) expect(s.raise!.cooldownSeconds).toBeCloseTo(e.raise.cooldownSeconds * 1.25);
      if (e.bloodlust) expect(s.bloodlust!.cooldownSeconds).toBeCloseTo(e.bloodlust.cooldownSeconds * 1.25);
    });
    expect(raw.enemies.some((e) => e.slam)).toBe(true);
    expect(slow.rules.bossSpells.everySeconds).toBeCloseTo(raw.rules.bossSpells.everySeconds * 1.25);
    expect(slow.rules.bossSpells.rain).toEqual(raw.rules.bossSpells.rain);
    expect(slow.rules.run).toEqual(raw.rules.run);
    expect(slow.rules.hero).toEqual(raw.rules.hero);
    expect(slow.rules.phases).toEqual(raw.rules.phases);
    for (const [i, a] of raw.abilities.entries()) {
      a.cooldown.forEach((c, k) => expect(slow.abilities[i]!.cooldown[k]).toBeCloseTo(c * 1.25));
    }
  });

  it("slows pets that walk with the hero", () => {
    const raw = rawData();
    const slow = applyPace(raw, SLOW);
    const pets = raw.abilities.filter((a) => a.kind === "summon" && a.params.moveSpeed !== undefined);
    expect(pets.length).toBeGreaterThan(0);
    for (const pet of pets) {
      const paced = slow.abilities.find((a) => a.id === pet.id)!;
      if (pet.kind !== "summon" || paced.kind !== "summon") throw new Error("not a summon");
      pet.params.moveSpeed!.forEach((v, k) => expect(paced.params.moveSpeed![k]).toBeCloseTo(v * 0.75));
    }
  });

  it("leaves its input untouched and uses rules.pace when no pace is given", () => {
    const raw = rawData();
    const before = structuredClone(raw);
    const slow = applyPace(raw);
    expect(raw).toEqual(before);
    expect(raw.rules.pace).toEqual(SLOW);
    expect(slow).toEqual(applyPace(raw, SLOW));
  });

  it("removes rules.pace, so a second call does not slow the game again", () => {
    const slow = applyPace(rawData());
    expect(slow.rules.pace).toBeUndefined();
    expect(applyPace(slow)).toEqual(slow);
  });

  it("changes nothing without a pace", () => {
    const raw = rawData();
    delete raw.rules.pace;
    expect(applyPace(raw)).toEqual(raw);
  });
});

describe("paceOf", () => {
  it("mirrors the move factor onto the cooldowns", () => {
    expect(paceOf(0.65)).toEqual({ move: 0.65, spellCooldown: 1.35, enemyAttack: 1.35 });
    expect(paceOf(0.75)).toEqual(SLOW);
  });
});
