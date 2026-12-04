import { armorReduction, damageEnemy } from "./combat";
import { TICKS_PER_SECOND } from "./constants";
import { applySlow } from "./enemies";
import { EventKind } from "./events";
import { TowerKind } from "./input";
import type { Run } from "./run";

/** Room for the enemies one Lightning shot hits (the first and its jumps). */
const MAX_CHAIN = 16;
const chain = new Int32Array(MAX_CHAIN);

/**
 * The towers built at the ring wall's spots (crisis step 4, rules.build.towers) shoot on their own. Frost: the nearest
 * enemy, a small hit and a slow around it. Lightning: the nearest enemy, then jumps to the nearest not yet hit.
 * Ballista: the enemy with the most hp, ignoring armor. Damage x the hero level scale of a new enemy's hp, credited to
 * nobody's meter (source 2: no knockback, no lifesteal).
 */
export function updateTowers(run: Run): void {
  const b = run.build;
  const { towers } = run.data.rules.build;
  const level = 1 + run.data.rules.enemies.levelScaling.hp * (run.players[0]!.hero.level - 1);
  for (let g = 0; g < b.gates; g++) {
    const kind = b.tower[g]!;
    if (kind === TowerKind.None) continue;
    if (b.towerCooldown[g]! > 0) {
      b.towerCooldown[g] = b.towerCooldown[g]! - 1;
      continue;
    }
    const x = b.spotX[g]!;
    const y = b.spotY[g]!;
    let fired = false;
    if (kind === TowerKind.Frost) {
      const rule = towers.frost;
      const target = nearestEnemy(run, x, y, rule.range, 0);
      if (target >= 0) {
        fired = true;
        const tx = run.enemies.x[target]!;
        const ty = run.enemies.y[target]!;
        run.events.push(EventKind.TowerShot, g, kind, x, y, tx, ty);
        slowAround(run, tx, ty, rule.slowRadius, rule.slow, Math.round(rule.slowSeconds * TICKS_PER_SECOND));
        hit(run, target, rule.damage * level, true);
      }
      if (fired) b.towerCooldown[g] = Math.round(rule.everySeconds * TICKS_PER_SECOND) - 1;
    } else if (kind === TowerKind.Lightning) {
      const rule = towers.lightning;
      const count = lightningChain(run, x, y, rule.range, rule.jumps, rule.jumpRange);
      let fromX = x;
      let fromY = y;
      let damage = rule.damage * level;
      for (let k = 0; k < count; k++) {
        const slot = chain[k]!;
        const tx = run.enemies.x[slot]!;
        const ty = run.enemies.y[slot]!;
        run.events.push(EventKind.TowerShot, g, kind, fromX, fromY, tx, ty);
        hit(run, slot, damage, true);
        fromX = tx;
        fromY = ty;
        damage *= rule.jumpScale;
      }
      if (count > 0) b.towerCooldown[g] = Math.round(rule.everySeconds * TICKS_PER_SECOND) - 1;
    } else {
      const rule = towers.ballista;
      const target = strongestEnemy(run, x, y, rule.range);
      if (target >= 0) {
        run.events.push(EventKind.TowerShot, g, kind, x, y, run.enemies.x[target]!, run.enemies.y[target]!);
        hit(run, target, rule.damage * level, false);
        b.towerCooldown[g] = Math.round(rule.everySeconds * TICKS_PER_SECOND) - 1;
      }
    }
  }
}

function hit(run: Run, slot: number, amount: number, armored: boolean): void {
  const k = armored
    ? 1 - armorReduction(run.data.enemies[run.enemies.type[slot]!]!.armor, run.data.constants.defenseArmor)
    : 1;
  damageEnemy(run, slot, amount * k, 2);
}

/** The living enemy nearest to (x, y) within `range` that is not among the first `skip` entries of `chain`, or -1. */
function nearestEnemy(run: Run, x: number, y: number, range: number, skip: number): number {
  const e = run.enemies;
  let best = -1;
  let bestSq = range * range;
  for (let i = 0; i < e.capacity; i++) {
    if (e.alive[i] === 0) continue;
    const dx = e.x[i]! - x;
    const dy = e.y[i]! - y;
    const sq = dx * dx + dy * dy;
    if (sq > bestSq) continue;
    let taken = false;
    for (let k = 0; k < skip; k++) if (chain[k] === i) taken = true;
    if (taken) continue;
    bestSq = sq;
    best = i;
  }
  return best;
}

/** Fills `chain` with the Lightning's targets: the nearest within `range`, then up to `jumps` more; returns the count. */
function lightningChain(run: Run, x: number, y: number, range: number, jumps: number, jumpRange: number): number {
  let count = 0;
  let slot = nearestEnemy(run, x, y, range, 0);
  const most = Math.min(MAX_CHAIN, jumps + 1);
  while (slot >= 0 && count < most) {
    chain[count++] = slot;
    if (count >= most) break;
    slot = nearestEnemy(run, run.enemies.x[slot]!, run.enemies.y[slot]!, jumpRange, count);
  }
  return count;
}

/** The living enemy with the most hp within `range` of (x, y) (the lower slot wins a tie), or -1. */
function strongestEnemy(run: Run, x: number, y: number, range: number): number {
  const e = run.enemies;
  let best = -1;
  let bestHp = 0;
  const rangeSq = range * range;
  for (let i = 0; i < e.capacity; i++) {
    if (e.alive[i] === 0) continue;
    const dx = e.x[i]! - x;
    const dy = e.y[i]! - y;
    if (dx * dx + dy * dy > rangeSq || e.hp[i]! <= bestHp) continue;
    bestHp = e.hp[i]!;
    best = i;
  }
  return best;
}

function slowAround(run: Run, x: number, y: number, radius: number, factor: number, ticks: number): void {
  const e = run.enemies;
  const sq = radius * radius;
  for (let i = 0; i < e.capacity; i++) {
    if (e.alive[i] === 0) continue;
    const dx = e.x[i]! - x;
    const dy = e.y[i]! - y;
    if (dx * dx + dy * dy <= sq) applySlow(e, i, factor, ticks);
  }
}
