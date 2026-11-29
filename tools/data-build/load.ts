import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse as parseYaml } from "yaml";
import type { Ability, Affix, Enemy, Hero, Item, ItemBase, ItemNames, Rules, World } from "../../data/schema";
import { parseScaling, SCALING_YAML, type Scaling } from "./scaling";

/** Design files as they are named in error messages. */
export const HEROES_YAML = "design/heroes.yaml";
export const ABILITIES_YAML = "design/abilities.yaml";
export const ENEMIES_YAML = "design/enemies.yaml";
export const RULES_YAML = "design/rules.yaml";
export const ITEMS_YAML = "design/items.yaml";
export const WORLDS_YAML = "design/worlds.yaml";
export const ITEM_BASES_YAML = "design/item-bases.yaml";
export const AFFIXES_YAML = "design/affixes.yaml";
export const ITEM_NAMES_YAML = "design/item-names.yaml";

/** Object data fields of one export ability level. */
export const DATA_FIELDS = [
  "DataA", "DataB", "DataC", "DataD", "DataE", "DataF", "DataG", "DataH", "DataI",
] as const;
/** Plain per-level fields of one export ability level. */
export const LEVEL_FIELDS = ["cooldown", "area", "range", "duration"] as const;
export type DataField = (typeof DATA_FIELDS)[number];
export type LevelField = (typeof LEVEL_FIELDS)[number];

/** An export value. The export leaves out unknown values; some object data fields are strings. */
export type ExportValue = number | string | null | undefined;

export type ExportLevel = { level: number } & { [F in LevelField]?: ExportValue } & {
  [F in DataField]?: { field: string; name?: string; value: ExportValue } | null;
};

/** The fields data-build reads from an abilities.json record. */
export interface ExportAbility {
  id: string;
  levels: number;
  per_level: ExportLevel[];
  jass_functions?: string[];
  implementation?: "engine" | "engine+script" | "script";
}

/** The fields data-build reads from a heroes.json record. */
export interface ExportHero {
  id: string;
  primary: string;
  str: number;
  agi: number;
  int: number;
  str_per_level: number;
  agi_per_level: number;
  int_per_level: number;
  hp: number;
  armor: number;
  move_speed: number;
  weapon_type: string;
  range: number;
  cooldown: number;
  damage_min: number;
  damage_max: number;
}

/** The fields data-build reads from a units.json record. Any of them may be missing. */
export interface ExportUnit {
  id: string;
  level?: number;
  hp?: number;
  hp_regen?: number;
  armor?: number;
  move_speed?: number;
  collision?: number;
  acquire_range?: number;
  range?: number;
  cooldown?: number;
  damage_min?: number;
  damage_max?: number;
  weapon_type?: string;
}

export interface MapExport {
  heroes: ExportHero[];
  units: ExportUnit[];
  abilities: ExportAbility[];
  mapInfo: { misc_constants: Record<string, unknown> };
}

/** Where a param's per-level numbers come from: an export field or values written in the design. */
export type ParamSpec = DataField | LevelField | { design: number[] };

/** One entry of design/abilities.yaml. */
export interface AbilityEntry {
  id: string;
  /** Map ability the numbers come from. Without it every param and the cooldown are `{ design: [...] }`. */
  source?: string;
  name: Ability["name"];
  description: Ability["description"];
  kind: Ability["kind"];
  targeting: Ability["targeting"];
  params: Record<string, ParamSpec>;
  /** Replaces the export's cooldown (map seconds per level, before `abilities.cooldown` of scaling.yaml). */
  cooldown?: ParamSpec;
  /** Balance multiplier on the ability's damage and heals, copied as it is (data/schema/ability.ts). */
  power?: number;
  /** Porting notes. data-build only checks where they are allowed and never writes them. */
  review?: { notes?: string; jassFunctions?: string[] };
}

/** One entry of design/heroes.yaml. */
export interface HeroEntry {
  id: string;
  source: string;
  /** Name of the hero in the map, only for looking it up. Never written to data/generated. */
  mapName?: string;
  name: Hero["name"];
  role: Hero["role"];
  signatureAbilities: Hero["signatureAbilities"];
  ultimate: string;
  /** Design value, copied as it is when present. */
  damageTaken?: number;
  /** Design value, copied as it is when present. */
  power?: number;
  /** Design changes of the base attack: range and cooldown multipliers on the map's numbers, blows, splash. */
  attack?: {
    /** Design kind and range of the attack instead of the map's (Serpent Shaman shoots, Petr, batch 2). */
    kind?: Hero["baseAttack"]["kind"];
    range?: number;
    rangeScale?: number;
    cooldownScale?: number;
    strikes?: number;
    splash?: { radius: number; share: number };
    bounce?: { count: number; range: number; falloff: number };
  };
}

/** One entry of design/enemies.yaml. */
export interface EnemyEntry {
  id: string;
  source: string;
  /** Name of the unit in the map, only for looking it up. Never written to data/generated. */
  mapName?: string;
  name: Hero["name"];
  xp: number;
  /** Value of the coin the type drops (design value); missing means none. */
  gold?: number;
  /** How the type walks (design value, copied as it is). */
  behavior: Enemy["behavior"];
  /** A variant of the map unit: applied to the map's numbers before scaling.yaml. */
  multipliers?: { hp?: number; damage?: number; moveSpeed?: number; collision?: number; range?: number };
  /** Design value, copied as it is. */
  heal?: { amount: number; range: number; cooldown: number };
  /** Design values, copied as they are. */
  charge?: NonNullable<Enemy["charge"]>;
  aura?: NonNullable<Enemy["aura"]>;
  boss?: true;
  model?: string;
  slam?: NonNullable<Enemy["slam"]>;
  strike?: NonNullable<Enemy["strike"]>;
  hunter?: true;
  /** Design values, copied as they are. */
  faction?: Enemy["faction"];
  knockbackScale?: number;
  bloodlust?: NonNullable<Enemy["bloodlust"]>;
  web?: NonNullable<Enemy["web"]>;
  cloud?: NonNullable<Enemy["cloud"]>;
  raise?: NonNullable<Enemy["raise"]>;
  caster?: true;
}

/** One entry of design/items.yaml. Items have no record in the export: they are validated and copied. */
export interface ItemEntry extends Item {
  /** The map's item category that inspired the item. Never written to data/generated. */
  source?: string;
  review?: { notes?: string };
}

export interface Design {
  heroes: HeroEntry[];
  enemies: EnemyEntry[];
  rules: Rules;
  abilities: AbilityEntry[];
  items: ItemEntry[];
  /** Random items: bases, affixes and rare-name parts; no map record, validated and copied. */
  itemBases: ItemBase[];
  affixes: Affix[];
  itemNames: ItemNames;
  worlds: World[];
  scaling: Scaling;
}

/** Reads one map export (data-source/<label>/out). */
export function loadMapExport(dir: string): MapExport {
  const mapInfo = readJson(join(dir, "map_info.json")) as { misc_constants?: Record<string, unknown> };
  return {
    heroes: list(readJson(join(dir, "heroes.json")), "heroes.json") as ExportHero[],
    abilities: list(readJson(join(dir, "abilities.json")), "abilities.json") as ExportAbility[],
    units: list(readJson(join(dir, "units.json")), "units.json") as ExportUnit[],
    mapInfo: { misc_constants: mapInfo.misc_constants ?? {} },
  };
}

/**
 * Reads heroes.yaml, abilities.yaml, enemies.yaml, items.yaml, item-bases.yaml, affixes.yaml, item-names.yaml,
 * worlds.yaml and rules.yaml from a design folder.
 */
export function loadDesign(dir: string): Design {
  return {
    heroes: list(readYaml(join(dir, "heroes.yaml")), HEROES_YAML) as HeroEntry[],
    abilities: list(readYaml(join(dir, "abilities.yaml")), ABILITIES_YAML) as AbilityEntry[],
    enemies: list(readYaml(join(dir, "enemies.yaml")), ENEMIES_YAML) as EnemyEntry[],
    rules: readYaml(join(dir, "rules.yaml")) as Rules,
    items: list(readYaml(join(dir, "items.yaml")), ITEMS_YAML) as ItemEntry[],
    itemBases: list(readYaml(join(dir, "item-bases.yaml")), ITEM_BASES_YAML) as ItemBase[],
    affixes: list(readYaml(join(dir, "affixes.yaml")), AFFIXES_YAML) as Affix[],
    itemNames: readYaml(join(dir, "item-names.yaml")) as ItemNames,
    worlds: list(readYaml(join(dir, "worlds.yaml")), WORLDS_YAML) as World[],
    scaling: loadScaling(dir),
  };
}

/** Reads and checks scaling.yaml from a design folder. */
export function loadScaling(dir: string): Scaling {
  const path = join(dir, "scaling.yaml");
  if (!existsSync(path)) throw new Error(`${SCALING_YAML}: file is missing (looked in ${dir})`);
  return parseScaling(readYaml(path));
}

function readJson(path: string): unknown {
  return parseFile(path, JSON.parse);
}

function readYaml(path: string): unknown {
  return parseFile(path, parseYaml);
}

function parseFile(path: string, parse: (text: string) => unknown): unknown {
  try {
    return parse(readFileSync(path, "utf8"));
  } catch (e) {
    throw new Error(`${path}: ${(e as Error).message}`);
  }
}

function list(value: unknown, file: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`${file}: expected a list of entries`);
  return value;
}
