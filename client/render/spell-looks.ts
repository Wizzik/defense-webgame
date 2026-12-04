import type { Ability } from "../../data/schema/ability";
import { abilityElement } from "../ui/ability-icons";
import type { ElementId } from "./elements";

/** The effect recipes of `vfx/vfx.ts` a look may name. */
export const RECIPES = [
  "castFlash", "burst", "groundBlast", "meteor", "strike", "zap", "slash", "swing", "shockwave", "cataclysm",
  "spikes", "flames", "hitSpark", "rise", "orb", "vortex", "shieldDome",
] as const;
export type RecipeId = (typeof RECIPES)[number];

/**
 * How one ability is drawn: its element (the palette, the same as its icon) and the recipe for each moment.
 * `cast` plays on the Cast event, `impact` where it lands (a blast, a projectile or cone hit), `tick` on each burst
 * of a running area, `step` at each point along a line spell, `travel` while it flies (projectile; a ball along a
 * line), `sustain` every frame while it runs (a ticking area, an aura). `scale` sizes the recipe.
 */
export interface SpellLook {
  element: ElementId;
  cast?: RecipeId;
  impact?: RecipeId;
  tick?: RecipeId;
  step?: RecipeId;
  travel?: RecipeId;
  sustain?: RecipeId;
  scale?: number;
}

type Kind = Ability["kind"];

/**
 * Bespoke looks: the pilot heroes Stonehorn (earth), Gravecaller (bone / soul), Ashsinger (fire) and Frostweaver
 * (frost), Petr 2026-11-29. Every other ability is drawn by `kindLook` in its icon's element.
 */
const LOOKS: Record<string, Omit<SpellLook, "element"> & { element?: ElementId }> = {
  // Stonehorn
  "rock-rupture": { step: "spikes", scale: 1.2 },
  "enhanced-totem": { cast: "hitSpark" },
  "seismic-echo": { cast: "shockwave" },
  groundbreaker: { cast: "cataclysm", step: "spikes" },
  // Gravecaller
  "grave-grasp": { cast: "groundBlast", step: "spikes", scale: 0.8 },
  "skull-ring": { cast: "shockwave", step: "spikes" },
  "soul-bolt": { cast: "castFlash", travel: "orb", impact: "burst" },
  "bone-stampede": { cast: "castFlash", sustain: "vortex", tick: "spikes", scale: 0.6 },
  // Ashsinger
  "cinder-wave": { step: "flames" },
  "pyre-mantle": { cast: "castFlash", sustain: "vortex", tick: "burst", scale: 0.6 },
  "ember-comet": { step: "flames", travel: "orb", scale: 1.3 },
  "phoenix-wrath": { cast: "cataclysm" },
  // Frostweaver
  "frost-slice": { step: "spikes", scale: 0.7 },
  "frost-slap": { impact: "zap" },
  "chill-field": { sustain: "vortex" },
  "ice-fall": { cast: "castFlash", sustain: "vortex", tick: "meteor", scale: 0.8 },
  // Mirrorblade (batch 4 task 1.3): a small spinning blade flies along each of the three lanes
  "shuriken-lane": { step: "hitSpark", travel: "orb", scale: 0.5 },
};

/** The look of an ability by its kind alone, for those without a bespoke one. */
export function kindLook(kind: Kind, element: ElementId): SpellLook {
  switch (kind) {
    case "nova":
    case "on_cast":
      return { element, cast: "shockwave" };
    case "area":
      return { element, cast: "groundBlast" };
    case "line":
      return { element, step: element === "fire" || element === "spark" ? "flames" : isHard(element) ? "spikes" : "burst" };
    case "cone":
      return { element, cast: "slash", impact: "hitSpark" };
    case "chain":
      return { element, impact: "zap" };
    case "instant":
      return { element, impact: "strike" };
    case "projectile":
      return { element, cast: "castFlash", travel: "orb", impact: "burst" };
    case "ticking_area":
      return { element, cast: "castFlash", sustain: "vortex", tick: element === "fire" ? "meteor" : "burst" };
    case "heal":
    case "summon":
      return { element, cast: "rise" };
    case "shield":
      return { element, cast: "castFlash", sustain: "shieldDome" };
    case "transform":
      return { element, cast: "shockwave" };
    case "on_hit":
      return { element, cast: "hitSpark" };
    case "aura":
    case "passive":
      return { element };
  }
}

function isHard(element: ElementId): boolean {
  return element === "earth" || element === "frost" || element === "bone" || element === "steel";
}

/** The look of an ability (made once per id): bespoke where there is one, else by kind; the element is the icon's (steel if none). */
export function spellLook(def: Pick<Ability, "id" | "kind">): SpellLook {
  let look = CACHE.get(def.id);
  if (!look) {
    const element = abilityElement(def.id) ?? "steel";
    const own = LOOKS[def.id];
    look = own ? { ...own, element: own.element ?? element } : kindLook(def.kind, element);
    CACHE.set(def.id, look);
  }
  return look;
}

const CACHE = new Map<string, SpellLook>();

/** Whether an ability has a bespoke look (the pilot heroes'). */
export function hasBespokeLook(id: string): boolean {
  return id in LOOKS;
}

/** The element of a hero's attacks: the element of his first signature spell. */
export function heroElement(signatureAbilities: readonly string[]): ElementId {
  return abilityElement(signatureAbilities[0] ?? "") ?? "steel";
}
