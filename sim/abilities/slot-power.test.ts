import { describe, expect, it } from "vitest";
import { createRun, type Run } from "../run";
import { refreshHeroStats } from "../level-up";
import { gameData } from "../testing/game-data";
import { silenceSpawns } from "../testing/silence";
import { slotSpellPower } from "./slot-power";
import { sharedSlotRange } from "./slots";

function run(hero: string, sharedSpellPower: number | undefined): Run {
  const data = gameData();
  silenceSpawns(data);
  data.rules.hero.spellPowerPerInt = 0.005;
  data.rules.hero.sharedSpellPower = sharedSpellPower;
  return createRun(data, { seed: 1, hero });
}

const intPart = (r: Run): number => 1 + (r.hero.int + r.hero.gear.int) * r.data.rules.hero.spellPowerPerInt;

describe("slotSpellPower", () => {
  it("a shared spell scales with the common power, every other slot with the hero's own", () => {
    for (const hero of ["serpent-shaman", "deadeye"]) {
      const r = run(hero, 0.4);
      const own = intPart(r) * (r.hero.def.power ?? 1);
      const [first, end] = sharedSlotRange(r);
      for (let slot = 0; slot < r.abilities.length; slot++) {
        // times the ability's own power (design/abilities.yaml `power`, the meter pass of 2026-11-29)
        const ownPower = r.abilities[slot]!.def.power ?? 1;
        const expected = (slot >= first && slot < end ? intPart(r) * 0.4 : own) * ownPower;
        expect(slotSpellPower(r, slot), `${hero} slot ${slot}`).toBeCloseTo(expected, 9);
      }
    }
  });

  it("two heroes of different power bite the same with a shared spell at the same Int", () => {
    const low = run("serpent-shaman", 0.4);
    const high = run("deadeye", 0.4);
    high.hero.int = low.hero.int;
    high.hero.gear.int = low.hero.gear.int;
    refreshHeroStats(high);
    const [first] = sharedSlotRange(low);
    expect(high.hero.def.power).not.toBe(low.hero.def.power);
    expect(slotSpellPower(high, first)).toBeCloseTo(slotSpellPower(low, first), 9);
    expect(slotSpellPower(high, 0)).not.toBeCloseTo(slotSpellPower(low, 0), 3);
  });

  it("without the rule a shared spell keeps the hero's own power", () => {
    const r = run("deadeye", undefined);
    const [first] = sharedSlotRange(r);
    expect(slotSpellPower(r, first)).toBeCloseTo(r.hero.stats.spellPower, 9);
  });
});

describe("wisp ward", () => {
  it("bites like serpent totem at the same Int, every level", () => {
    const mist = run("mistwarden", 0.4);
    const shaman = run("serpent-shaman", 0.4);
    mist.hero.int = shaman.hero.int;
    mist.hero.gear.int = shaman.hero.gear.int;
    refreshHeroStats(mist);
    const wispSlot = mist.abilities.findIndex((a) => a?.def.id === "wisp-ward");
    const totemSlot = shaman.abilities.findIndex((a) => a?.def.id === "serpent-totem");
    const wispDef = mist.abilities[wispSlot]!.def;
    const totemDef = shaman.abilities[totemSlot]!.def;
    const wisp = wispDef.params as Record<string, number[]>;
    const totem = totemDef.params as Record<string, number[]>;
    for (const level of [0, 5]) {
      const a = wisp.damage![level]! * slotSpellPower(mist, wispSlot);
      const b = totem.damage![level]! * slotSpellPower(shaman, totemSlot);
      expect(Math.abs(a / b - 1), `level ${level + 1}`).toBeLessThan(0.01);
    }
    expect(wisp.count).toEqual(totem.count);
    expect(wisp.maxAlive).toEqual(totem.maxAlive);
    expect(wisp.duration).toEqual(totem.duration);
    expect(wispDef.cooldown).toEqual(totemDef.cooldown);
  });
});
