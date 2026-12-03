import type { GameData } from "../../data/schema";

/** The Lab's trial changes (spec: numbers change only on trial; the game reads design/*.yaml): factors, 1 = none. */
export interface LabTrial {
  /** Every spell's `params.damage` row. */
  spellDamage: number;
  /** Every spell's cooldown row. */
  spellCooldown: number;
  /** The heroes' base hp and the hp a point of Str gives (gear hp stays). */
  heroHp: number;
  /** Every enemy's hp. */
  enemyHp: number;
  /** Every enemy's attack, slam and strike damage (boss spells follow the slam). */
  enemyDamage: number;
}

export const NO_TRIAL: LabTrial = { spellDamage: 1, spellCooldown: 1, heroHp: 1, enemyHp: 1, enemyDamage: 1 };

/** A factor of the trial inputs: 0.1 to 10, anything else (empty, text) 1. */
export function clampTrial(value: number): number {
  return Number.isFinite(value) ? Math.max(0.1, Math.min(10, value)) : 1;
}

/** A changed copy of `data`, or `data` itself when nothing changes; `data` is never written. */
export function applyTrial(data: GameData, trial: LabTrial): GameData {
  if (Object.values(trial).every((v) => v === 1)) return data;
  const out = structuredClone(data);
  for (const ability of out.abilities) {
    ability.cooldown = ability.cooldown.map((c) => c * trial.spellCooldown);
    const params = ability.params as Record<string, number[] | undefined>;
    const damage = params.damage;
    if (damage !== undefined) params.damage = damage.map((d) => d * trial.spellDamage);
  }
  for (const hero of out.heroes) hero.hp *= trial.heroHp;
  out.constants.strHitPointBonus *= trial.heroHp;
  for (const enemy of out.enemies) {
    enemy.hp *= trial.enemyHp;
    enemy.attack.damageMin *= trial.enemyDamage;
    enemy.attack.damageMax *= trial.enemyDamage;
    if (enemy.slam) enemy.slam.damage *= trial.enemyDamage;
    if (enemy.strike?.damage !== undefined) enemy.strike.damage *= trial.enemyDamage;
  }
  return out;
}
