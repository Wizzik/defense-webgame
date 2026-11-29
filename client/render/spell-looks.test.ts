import { describe, expect, it } from "vitest";
import abilities from "../../data/generated/abilities.json";
import heroes from "../../data/generated/heroes.json";
import { ELEMENT_IDS } from "./elements";
import { hasBespokeLook, heroElement, RECIPES, spellLook } from "./spell-looks";
import { Vfx } from "./vfx/vfx";

const PILOTS = ["stonehorn", "gravecaller", "ashsinger", "frostweaver"];
const RECIPE_KEYS = ["cast", "impact", "tick", "step", "travel", "sustain"] as const;

describe("spell looks", () => {
  it("every ability resolves to a look of a known element and known recipes", () => {
    for (const def of abilities as unknown as { id: string; kind: never }[]) {
      const look = spellLook(def);
      expect(ELEMENT_IDS, def.id).toContain(look.element);
      for (const key of RECIPE_KEYS) {
        const recipe = look[key];
        if (recipe !== undefined) expect(RECIPES, `${def.id}.${key}`).toContain(recipe);
      }
    }
  });

  it("every recipe a look names is drawn by the engine", () => {
    const proto = Vfx.prototype as unknown as Record<string, unknown>;
    for (const recipe of RECIPES) expect(typeof proto[recipe], recipe).toBe("function");
  });

  it("the pilot heroes have a bespoke look for every ability, ultimate included", () => {
    for (const id of PILOTS) {
      const hero = (heroes as { id: string; signatureAbilities: string[]; ultimate: string }[]).find((h) => h.id === id)!;
      for (const ability of [...hero.signatureAbilities, hero.ultimate]) expect(hasBespokeLook(ability), ability).toBe(true);
    }
  });

  it("every drawn ability kind has something to show", () => {
    for (const def of abilities as { id: string; kind: string }[]) {
      if (def.kind === "passive" || def.kind === "aura") continue;
      const look = spellLook(def as never);
      expect(RECIPE_KEYS.some((k) => look[k] !== undefined), def.id).toBe(true);
    }
  });

  it("heroes attack in the element of their first spell", () => {
    expect(heroElement(["cinder-wave"])).toBe("fire");
    expect(heroElement([])).toBe("steel");
  });
});
