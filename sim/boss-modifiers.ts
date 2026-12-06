import { TICKS_PER_SECOND } from "./constants";
import { Role } from "./enemies";
import { EMPTY_ITEM, SLOT_COUNT } from "./gear";
import { Affix, difficultyDirector } from "./elite-affixes";
import { EventKind } from "./events";
import type { Run } from "./run";
import { spawnAt } from "./spawner";
import { pickType } from "./spawn-tables";

const MODIFIERS = 3;
/** Summoned foot stand this far from the boss, on the four sides. */
const SUMMON_DISTANCE = 140;
const SUMMON_X = [1, 0, -1, 0];
const SUMMON_Y = [0, 1, 0, -1];

/**
 * The team's gear score 0..1 (crisis step 7): the share of the worn slots times their permanent level over the
 * highest, averaged over the players. Read once by the director.
 */
export function teamGearScore(run: Run): number {
  const top = run.data.rules.gear.maxPermanentLevel;
  let sum = 0;
  for (let p = 0; p < run.players.length; p++) {
    const gear = run.players[p]!.gear;
    for (let s = 0; s < SLOT_COUNT; s++) if (gear.item[s] !== EMPTY_ITEM) sum += Math.min(top, gear.base[s]!) / top;
  }
  return sum / (SLOT_COUNT * run.players.length);
}

/** Does a boss spawned now get a modifier? With the team's gear over the line, or always on Hell. */
export function bossModifiersOn(run: Run): boolean {
  const rule = run.data.rules.director?.bossModifiers;
  if (rule === undefined || run.lab) return false;
  if (difficultyDirector(run)?.bossModifiers === true) return true;
  return run.director.gearScore > rule.gear;
}

/**
 * Gives the boss in `slot` one modifier from the run's rng (enraged, shielded or summoner). A shielded boss starts
 * without its shield: it gains it when it kills a hero (bossKilledHero; Petr 2026-12-06: the long hits for 0 on a shield
 * that was there from the start and regrew every 20 s).
 */
export function rollBossModifier(run: Run, slot: number): void {
  const rule = run.data.rules.director!.bossModifiers!;
  const e = run.enemies;
  const m = Affix.Enraged + run.rng.int(MODIFIERS);
  e.affix[slot] = m;
  if (m === Affix.Enraged) e.damageScale[slot] = e.damageScale[slot]! * rule.enraged.damage;
  else if (m === Affix.Shielded) e.shield[slot] = 0;
  else e.affixTicks[slot] = Math.round(rule.summoner.everySeconds * TICKS_PER_SECOND);
}

/** A shielded boss takes the hit on its shield first; returns what is left for its hp. */
export function absorbShield(run: Run, slot: number, amount: number): number {
  const e = run.enemies;
  if (e.shield[slot]! <= 0) return amount;
  const taken = Math.min(e.shield[slot]!, amount);
  e.shield[slot] = e.shield[slot]! - taken;
  if (e.shield[slot]! <= 0) e.shield[slot] = 0;
  return amount - taken;
}

/** A hero fell to a boss of `type`: every living shielded boss of that type gains its shield (share of its max hp). */
export function bossKilledHero(run: Run, type: number): void {
  const rule = run.data.rules.director?.bossModifiers;
  if (rule === undefined) return;
  const e = run.enemies;
  for (let i = 0; i < e.capacity; i++) {
    if (e.alive[i] === 1 && e.type[i] === type && e.affix[i] === Affix.Shielded) e.shield[i] = e.maxHp[i]! * rule.shield.share;
  }
}

/** Once a step: summoners call their foot. */
export function updateBossModifiers(run: Run): void {
  const rule = run.data.rules.director?.bossModifiers;
  if (rule === undefined) return;
  const e = run.enemies;
  for (let i = 0; i < e.capacity; i++) {
    if (e.alive[i] === 0 || e.affix[i]! < Affix.Enraged) continue;
    const m = e.affix[i];
    if (m === Affix.Summoner) {
      if (--e.affixTicks[i] > 0) continue;
      e.affixTicks[i] = Math.round(rule.summoner.everySeconds * TICKS_PER_SECOND);
      if (e.stunTicks[i]! > 0) continue;
      const table = run.phaseTables[run.phaseIndex]!;
      let spawned = 0;
      for (let k = 0; k < rule.summoner.count; k++) {
        const x = e.x[i]! + SUMMON_X[k % 4]! * SUMMON_DISTANCE;
        const y = e.y[i]! + SUMMON_Y[k % 4]! * SUMMON_DISTANCE;
        if (spawnAt(run, pickType(table, run.rng.next()), Role.Hunter, x, y) >= 0) spawned++;
      }
      if (spawned > 0) run.events.push(EventKind.PackSpawn, Role.Hunter, spawned, e.x[i]!, e.y[i]!, 0, 0);
    }
  }
}
