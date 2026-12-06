import type { Ability, Enemy, Hero } from "../../data/schema";
import { spreadLevels } from "./spread-levels";

export const SCALING_YAML = "design/scaling.yaml";

/** Uniform multipliers from the map's numbers to the survivors pace (design/scaling.yaml). */
export interface Scaling {
  heroes: { moveSpeed: number; attackCooldown: number; maxAttackRange: number; maxAttacksPerSecond: number };
  abilities: {
    cooldown: number; damage: number; levelGrowthExponent: number; levels: number; ultimateLevels: number; passiveLevels: number;
    areaScale: number; maxReach: number;
  };
  enemies: { hp: number; moveSpeed: number; bossHp: number; bossDamage: number; bossAttack: number };
}

const SHAPE: { [G in keyof Scaling]: readonly string[] } = {
  heroes: ["moveSpeed", "attackCooldown", "maxAttackRange", "maxAttacksPerSecond"],
  abilities: ["cooldown", "damage", "levelGrowthExponent", "levels", "ultimateLevels", "passiveLevels", "areaScale", "maxReach"],
  enemies: ["hp", "moveSpeed", "bossHp", "bossDamage", "bossAttack"],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** Strict check of the parsed scaling.yaml: every group and key present, none unknown, all > 0. */
export function parseScaling(value: unknown): Scaling {
  if (!isRecord(value)) throw new Error(`${SCALING_YAML}: expected a mapping of groups`);
  for (const group of Object.keys(value)) {
    if (!(group in SHAPE)) throw new Error(`${SCALING_YAML}: unknown group "${group}"`);
  }
  for (const [group, keys] of Object.entries(SHAPE)) {
    const entry = value[group];
    if (!isRecord(entry)) throw new Error(`${SCALING_YAML}: ${group}: missing group`);
    for (const key of Object.keys(entry)) {
      if (!keys.includes(key)) throw new Error(`${SCALING_YAML}: ${group}.${key}: unknown key`);
    }
    for (const key of keys) {
      const factor = entry[key];
      if (typeof factor !== "number" || !Number.isFinite(factor) || factor <= 0) {
        throw new Error(`${SCALING_YAML}: ${group}.${key}: expected a number > 0, got ${JSON.stringify(factor)}`);
      }
    }
  }
  const exponent = (value.abilities as Record<string, number>).levelGrowthExponent;
  if (exponent > 1) {
    throw new Error(`${SCALING_YAML}: abilities.levelGrowthExponent: expected 0 < e <= 1, got ${exponent}`);
  }
  for (const key of ["levels", "ultimateLevels", "passiveLevels"]) {
    const levels = (value.abilities as Record<string, number>)[key]!;
    if (!Number.isInteger(levels) || levels < 2 || levels > 10) {
      throw new Error(`${SCALING_YAML}: abilities.${key}: expected a whole number from 2 to 10, got ${levels}`);
    }
  }
  return value as unknown as Scaling;
}

const whole = (n: number): number => Math.round(n);
const seconds = (n: number): number => Math.round(n * 100) / 100;

export function scaleHero(hero: Hero, s: Scaling): Hero {
  const scaled = seconds(hero.baseAttack.cooldown * s.heroes.attackCooldown);
  // Petr 2026-12-05: at most maxAttacksPerSecond base attacks (before attributes and gear); a slower attack hits
  // harder by the same ratio (hitScale), so the attack's damage per second stays.
  const floor = seconds(1 / s.heroes.maxAttacksPerSecond);
  const cooldown = Math.max(scaled, floor);
  const hitScale = cooldown > scaled ? Math.round((cooldown / scaled) * 10000) / 10000 : 1;
  return {
    ...hero,
    moveSpeed: whole(hero.moveSpeed * s.heroes.moveSpeed),
    baseAttack: {
      ...hero.baseAttack,
      range: Math.min(hero.baseAttack.range, s.heroes.maxAttackRange),
      cooldown,
      ...(hitScale === 1 ? {} : { hitScale }),
    },
  };
}

/**
 * Param keys that `abilities.damage` multiplies: direct, per-tick, on-hit bonus and heal/shield amounts. `empower` is not one of them.
 * After the multiplier their growth from level 1 is flattened by `abilities.levelGrowthExponent` (spec 2026-11-19, 4.1).
 */
const DAMAGE_PARAMS: readonly string[] = ["damage", "tickDamage", "amount", "bonusDamage"];

/**
 * value[L] = value[1] * (value[L] / value[1]) ^ e on the already rounded row. Level 1 never changes;
 * a row with 0 at level 1, a 0 at level L or a single level stays as it is.
 */
function flattenGrowth(row: number[], exponent: number): number[] {
  const first = row[0];
  if (!(first > 0)) return row;
  return row.map((v, level) => (level === 0 || !(v > 0) ? v : whole(first * Math.pow(v / first, exponent))));
}

/**
 * Param keys of an ability's area that `abilities.areaScale` multiplies (Petr 2026-11-27, batch 2: "AoE of every
 * spell -50 %"): the radius of novas, areas, auras and rings, the burst radius of ticking areas, and the width of
 * lines and cones, the cleave radius of an on_hit spell. Reach (`range`, `length`, `attackRange`, `bounceRange`) stays. Applied last, on the spread rows.
 */
const AREA_PARAMS: readonly string[] = ["radius", "hitRadius", "width", "endWidth", "splashRadius"];

/**
 * Reach params capped at `abilities.maxReach` (Petr 2026-11-28: the reach of spells down to the ranged enemies', 600):
 * the cast range of every spell. The length of lines and cones stays: capped too, a melee hero's line (his stun) was
 * too short to hold a crowd and the autopilot fell in phase 1.
 */
const REACH_PARAMS: readonly string[] = ["range"];

function capReach(ability: Ability, cap: number): Ability {
  const params: Record<string, number[]> = {};
  for (const [key, value] of Object.entries(ability.params as Record<string, number[]>)) {
    params[key] = REACH_PARAMS.includes(key) && Array.isArray(value) ? value.map((v) => Math.min(v, cap)) : value;
  }
  return { ...ability, params } as Ability;
}

function scaleArea(ability: Ability, factor: number): Ability {
  if (factor === 1) return ability;
  const params: Record<string, number[]> = {};
  for (const [key, value] of Object.entries(ability.params as Record<string, number[]>)) {
    params[key] = AREA_PARAMS.includes(key) && Array.isArray(value) ? value.map((v) => whole(v * factor)) : value;
  }
  return { ...ability, params } as Ability;
}

/** The levels an ability is spread over: an ultimate's, a passive's (kind passive) or a spell's. */
export function levelsFor(ability: Ability, s: Scaling, ultimate: boolean): number {
  if (ultimate) return s.abilities.ultimateLevels;
  return ability.kind === "passive" ? s.abilities.passiveLevels : s.abilities.levels;
}

/** `ultimate`: the ability is a hero's ultimate (design/heroes.yaml). */
export function scaleAbility(ability: Ability, s: Scaling, ultimate = false): Ability {
  const params: Record<string, number[]> = {};
  for (const [key, value] of Object.entries(ability.params as Record<string, number[]>)) {
    params[key] =
      DAMAGE_PARAMS.includes(key) && Array.isArray(value)
        ? flattenGrowth(value.map((v) => whole(v * s.abilities.damage)), s.abilities.levelGrowthExponent)
        : value;
  }
  const scaled = { ...ability, cooldown: ability.cooldown.map((c) => seconds(c * s.abilities.cooldown)), params } as Ability;
  return capReach(scaleArea(spreadLevels(scaled, levelsFor(scaled, s, ultimate)), s.abilities.areaScale), s.abilities.maxReach);
}

/**
 * A boss (Petr 2026-11-27, batch 2: "hp na 3x a dmg na 2x") takes `bossHp` on its scaled hp and `bossDamage` on its
 * attack, slam and strike damage, after the rounding, so whole numbers stay whole; `bossAttack` (Petr 2026-12-06:
 * "útoky bossů jsou slabé, myslím auto attacky, zvyš alespoň o 100 %") once more on the base attack alone.
 */
export function scaleEnemy(enemy: Enemy, s: Scaling): Enemy {
  const hp = whole(enemy.hp * s.enemies.hp);
  const scaled: Enemy = { ...enemy, hp, moveSpeed: whole(enemy.moveSpeed * s.enemies.moveSpeed) };
  if (!enemy.boss) return scaled;
  const d = s.enemies.bossDamage;
  scaled.hp = whole(hp * s.enemies.bossHp);
  const a = d * s.enemies.bossAttack;
  scaled.attack = { ...enemy.attack, damageMin: whole(enemy.attack.damageMin * a), damageMax: whole(enemy.attack.damageMax * a) };
  if (enemy.slam) scaled.slam = { ...enemy.slam, damage: whole(enemy.slam.damage * d) };
  if (enemy.strike?.damage !== undefined) scaled.strike = { ...enemy.strike, damage: whole(enemy.strike.damage * d) };
  return scaled;
}
