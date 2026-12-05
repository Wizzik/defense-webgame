import { golemCracked } from "./crisis-golem";
import { KnightState } from "./crisis-knight";
import { CrisisRole } from "./enemies";
import type { Run } from "./run";

/**
 * The autopilot's part in the newer crises (Petr 2026-12-05: "Autopilota, plus ať má vždy pomocníka"): the fire's well,
 * the lost knight and the golem's runes. Only the sortie player goes (in co-op the last one, so the companion; solo
 * the hero when nothing is inside and he has `minHp` of his hp), like the obelisk's stones (sim/bot.ts).
 */

/** The place botCrisisSpot chose and how near the hero should stand. */
export let spotX = 0;
export let spotY = 0;
export let spotStand = 0;

/** A captor this close to the walking knight is fought first. */
const CAPTOR_NEAR = 350;
/** The hero keeps this close behind the walking knight. */
const KNIGHT_STAND = 150;
const STAND_SHARE = 0.5;

/** Is the current player the one who leaves the walls for a crisis now? */
export function sortiePlayer(run: Run, busyInside: boolean, minHp: number): boolean {
  const count = run.players.length;
  const hero = run.hero;
  return count > 1 ? run.current === count - 1 : !busyInside && hero.hp >= hero.stats.maxHp * minHp;
}

/**
 * An enemy the sortie player goes for: the cracked golem, or a captor near the walking knight; -1 none.
 */
export function crisisTarget(run: Run): number {
  const c = run.crises;
  const e = run.enemies;
  if (c.golemSlot >= 0 && e.alive[c.golemSlot] === 1 && golemCracked(run)) return c.golemSlot;
  if (c.knightState === KnightState.Walking) {
    let best = -1;
    let bestSq = CAPTOR_NEAR * CAPTOR_NEAR;
    for (let i = 0; i < e.capacity; i++) {
      if (e.alive[i] === 0 || e.crisis[i] !== CrisisRole.Captor) continue;
      const dx = e.x[i]! - c.knightX;
      const dy = e.y[i]! - c.knightY;
      if (dx * dx + dy * dy <= bestSq) {
        bestSq = dx * dx + dy * dy;
        best = i;
      }
    }
    return best;
  }
  return -1;
}

/**
 * A place the sortie player walks to and stands at: the fire's well until it is filled, the chained knight (he is
 * freed on arrival), the walking knight (escort), the golem's nearest unlit rune while its skin holds. Returns false
 * when none; the place is left in spotX / spotY / spotStand.
 */
export function crisisSpot(run: Run): boolean {
  const c = run.crises;
  const rules = run.data.rules.crises;
  const hero = run.hero;
  if (c.fireActive === 1 && c.stoneLit[0] === 0) {
    return spot(c.stoneX[0]!, c.stoneY[0]!, rules!.fire!.wellRange * STAND_SHARE);
  }
  if (c.knightState === KnightState.Chained) return spot(c.knightX, c.knightY, rules!.knight!.freeRange * STAND_SHARE);
  if (c.knightState === KnightState.Walking) return spot(c.knightX, c.knightY, KNIGHT_STAND);
  if (c.golemSlot >= 0 && !golemCracked(run)) {
    let best = -1;
    let bestSq = Infinity;
    for (let k = 0; k < c.stoneCount; k++) {
      if (c.stoneLit[k] === 1) continue;
      const dx = c.stoneX[k]! - hero.x;
      const dy = c.stoneY[k]! - hero.y;
      if (dx * dx + dy * dy < bestSq) {
        bestSq = dx * dx + dy * dy;
        best = k;
      }
    }
    if (best >= 0) return spot(c.stoneX[best]!, c.stoneY[best]!, rules!.golem!.runeRange * STAND_SHARE);
  }
  return false;
}

function spot(x: number, y: number, stand: number): boolean {
  spotX = x;
  spotY = y;
  spotStand = stand;
  return true;
}
