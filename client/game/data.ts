import { applyPace, paceOf } from "../../data/pace";
import { type GameData, validateGameData } from "../../data/schema";
import abilities from "../../data/generated/abilities.json";
import constants from "../../data/generated/constants.json";
import enemies from "../../data/generated/enemies.json";
import heroes from "../../data/generated/heroes.json";
import items from "../../data/generated/items.json";
import loot from "../../data/generated/loot.json";
import rules from "../../data/generated/rules.json";
import worlds from "../../data/generated/worlds.json";

/**
 * Bundled game data, validated once at start so a broken data file fails loudly, at the pace of `rules.pace`, or of
 * `paceFactor` (the debug `?pace=`, data/pace.ts).
 */
export function loadGameData(paceFactor?: number): GameData {
  const raw = validateGameData({ heroes, abilities, enemies, rules, items, loot, constants, worlds });
  return applyPace(raw, paceFactor === undefined ? undefined : paceOf(paceFactor));
}
