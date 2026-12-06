import type { GameData } from "./schema";

/** The game's pace (crisis rebuild step 1): multipliers on walking speeds, spell cooldowns and enemy attack pauses. */
export interface Pace {
  move: number;
  spellCooldown: number;
  enemyAttack: number;
}

/** The debug paces of `?pace=` (spec, step 1): 0.85, 0.75 or 0.65. */
export const DEBUG_PACES = [0.85, 0.75, 0.65] as const;
export type DebugPace = (typeof DEBUG_PACES)[number];

/** One factor for all three: walking x factor, cooldowns and enemy pauses x (2 - factor); 0.75 gives 1.25. */
export function paceOf(factor: number): Pace {
  const slower = Math.round((2 - factor) * 1e6) / 1e6;
  return { move: factor, spellCooldown: slower, enemyAttack: slower };
}

/**
 * Returns a copy of `data` at the given pace (else `data.rules.pace`, else unchanged), without `rules.pace`, so a
 * second call changes nothing. Walking: heroes, enemies and pets (`params.moveSpeed`). Spell cooldowns: every
 * `abilities[].cooldown` row. Enemy pauses: attack, heal, charge, slam (both ends), strike, raise, bloodlust and
 * `rules.bossSpells.everySeconds` (and its `elites.everySeconds`). Base attack, dash, blink, warning circles and spawns stay. No rounding.
 */
export function applyPace(data: GameData, pace?: Pace): GameData {
  // a deep copy: the data is plain JSON (no structuredClone in sim/'s libraries)
  const out = JSON.parse(JSON.stringify(data)) as GameData;
  const p = pace ?? data.rules.pace;
  delete out.rules.pace;
  if (p === undefined) return out;
  const { move, spellCooldown: cd, enemyAttack: ea } = p;
  for (const hero of out.heroes) hero.moveSpeed *= move;
  for (const ability of out.abilities) {
    ability.cooldown = ability.cooldown.map((c) => c * cd);
    if (ability.kind === "summon" && ability.params.moveSpeed !== undefined) {
      ability.params.moveSpeed = ability.params.moveSpeed.map((v) => v * move);
    }
  }
  for (const enemy of out.enemies) {
    enemy.moveSpeed *= move;
    enemy.attack.cooldown *= ea;
    if (enemy.heal) enemy.heal.cooldown *= ea;
    if (enemy.charge) enemy.charge.cooldownSeconds *= ea;
    if (enemy.slam) enemy.slam.cooldownSeconds = [enemy.slam.cooldownSeconds[0] * ea, enemy.slam.cooldownSeconds[1] * ea];
    if (enemy.strike) enemy.strike.cooldownSeconds *= ea;
    if (enemy.raise) enemy.raise.cooldownSeconds *= ea;
    if (enemy.bloodlust) enemy.bloodlust.cooldownSeconds *= ea;
  }
  out.rules.bossSpells.everySeconds *= ea;
  if (out.rules.bossSpells.elites) out.rules.bossSpells.elites.everySeconds *= ea;
  return out;
}
