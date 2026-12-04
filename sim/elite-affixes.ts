import { addDangerZone } from "./boss-spells";
import { TICKS_PER_SECOND } from "./constants";
import { DirectorMode } from "./director";
import type { Run } from "./run";

/**
 * An elite's affix (crisis step 7, rules.director.affixes) and a boss's modifier (sim/boss-modifiers.ts) share the
 * enemy's `affix` field.
 */
export const Affix = {
  None: 0, Swift: 1, Armored: 2, Vampiric: 3, Explosive: 4, Enraged: 5, Shielded: 6, Summoner: 7,
} as const;
const ELITE_AFFIXES = 4;

/** The director's rules of the run's difficulty (rules.difficulty.levels.<id>.director), or undefined. */
export function difficultyDirector(run: Run): { affixesAlways: boolean; peakScale: number; bossModifiers: boolean } | undefined {
  return run.data.rules.difficulty.levels[run.difficulty].director;
}

/** Does an elite spawned now get an affix? In a peak with dominance over the line, or always on a hard difficulty. */
export function affixesOn(run: Run): boolean {
  const rule = run.data.rules.director?.affixes;
  if (rule === undefined || run.lab) return false;
  if (difficultyDirector(run)?.affixesAlways === true) return true;
  return run.director.mode === DirectorMode.Peak && run.director.dominance > rule.dominance;
}

/** Gives the elite in `slot` one affix from the run's rng. */
export function rollAffix(run: Run, slot: number): void {
  run.enemies.affix[slot] = Affix.Swift + run.rng.int(ELITE_AFFIXES);
}

/** Walking factor of an affix or a modifier (swift, enraged). */
export function affixWalk(run: Run, i: number): number {
  const a = run.enemies.affix[i];
  if (a === Affix.Swift) return run.data.rules.director!.affixes!.swift;
  if (a === Affix.Enraged) return run.data.rules.director!.bossModifiers!.enraged.speed;
  return 1;
}

/** Damage-taken factor (armored). */
export function affixTaken(run: Run, i: number): number {
  return run.enemies.affix[i] === Affix.Armored ? run.data.rules.director!.affixes!.armored : 1;
}

/** A vampiric elite heals a share of the damage it dealt to a hero. */
export function affixHeal(run: Run, i: number, dealt: number): void {
  const e = run.enemies;
  if (e.affix[i] !== Affix.Vampiric || dealt <= 0) return;
  e.hp[i] = Math.min(e.maxHp[i]!, e.hp[i]! + dealt * run.data.rules.director!.affixes!.vampiric);
}

/** An explosive elite's death lays a danger circle where it fell (called by killEnemy before the slot is freed). */
export function affixDeath(run: Run, i: number): void {
  const e = run.enemies;
  if (e.affix[i] !== Affix.Explosive) return;
  const rule = run.data.rules.director!.affixes!.explosive;
  const def = run.data.enemies[e.type[i]!]!;
  const damage = def.attack.damageMax * e.damageScale[i]! * rule.damage;
  addDangerZone(run, -1, e.x[i]!, e.y[i]!, rule.radius, Math.round(rule.seconds * TICKS_PER_SECOND), damage);
}
