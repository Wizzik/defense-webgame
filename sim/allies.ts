import { armorReduction, damageEnemy, rollDamage } from "./combat";
import { TICKS_PER_SECOND, TICK_SECONDS } from "./constants";
import { priorityEnemy } from "./abilities/targeting";
import {
  IMAGE_OFFSETS, IMAGE_SPEED_FACTOR, IMAGE_STAND_DISTANCE, PET_BITE_REACH, PET_COLLISION, PET_LEASH, PET_OFFSETS,
  SUMMON_CHASE_RANGE,
} from "./abilities/summon";
import type { Run } from "./run";
import { slotSpellPower } from "./abilities/slot-power";

/**
 * Ward: stands where it was raised and shoots (totems, sentry wards). Image: a copy of the hero. Pet: a summoned beast
 * (a ward ability with `moveSpeed`, the wolves of Spirit Pack) that walks with its hero and runs at the enemies near
 * him (Petr, 2026-11-29).
 */
export const AllyKind = { Ward: 0, Image: 1, Pet: 2 } as const;
/**
 * Room for 4 players' wards and images: since Petr's batch 3 (wards x5) a Serpent Shaman holds up to 30 totems and
 * any hero 15 sentry wards, so 4 x 45 plus the images of an ultimate.
 */
export const ALLY_CAPACITY = 256;

/**
 * Summoned allies (wards, shadow copies and pets) in typed arrays of fixed capacity.
 * Enemies neither see nor block them, so the `damageTaken` param of a summon is not used.
 */
export class AllyStore {
  readonly capacity: number;
  count = 0;
  readonly alive: Uint8Array;
  readonly kind: Uint8Array;
  /** Ability slot that summoned the ally. */
  readonly ability: Uint8Array;
  /** Index of the player whose ability summoned the ally. */
  readonly owner: Uint8Array;
  /** Index into IMAGE_OFFSETS (images only). */
  readonly formation: Uint8Array;
  readonly moving: Uint8Array;
  readonly x: Float64Array;
  readonly y: Float64Array;
  readonly prevX: Float64Array;
  readonly prevY: Float64Array;
  readonly facingX: Float64Array;
  readonly facingY: Float64Array;
  readonly spawnTick: Int32Array;
  readonly expiresTick: Int32Array;
  readonly attackCooldown: Int32Array;
  readonly lastAttackTick: Int32Array;

  constructor(capacity: number) {
    this.capacity = capacity;
    this.alive = new Uint8Array(capacity);
    this.kind = new Uint8Array(capacity);
    this.ability = new Uint8Array(capacity);
    this.owner = new Uint8Array(capacity);
    this.formation = new Uint8Array(capacity);
    this.moving = new Uint8Array(capacity);
    this.x = new Float64Array(capacity);
    this.y = new Float64Array(capacity);
    this.prevX = new Float64Array(capacity);
    this.prevY = new Float64Array(capacity);
    this.facingX = new Float64Array(capacity);
    this.facingY = new Float64Array(capacity);
    this.spawnTick = new Int32Array(capacity);
    this.expiresTick = new Int32Array(capacity);
    this.attackCooldown = new Int32Array(capacity);
    this.lastAttackTick = new Int32Array(capacity);
  }

  /** Takes the lowest free slot; returns -1 when the store is full. */
  spawn(
    kind: number, ability: number, formation: number, x: number, y: number, tick: number, expiresTick: number,
    owner = 0,
  ): number {
    for (let i = 0; i < this.capacity; i++) {
      if (this.alive[i] !== 0) continue;
      this.alive[i] = 1;
      this.kind[i] = kind;
      this.ability[i] = ability;
      this.owner[i] = owner;
      this.formation[i] = formation;
      this.moving[i] = 0;
      this.x[i] = x;
      this.y[i] = y;
      this.prevX[i] = x;
      this.prevY[i] = y;
      this.facingX[i] = 0;
      this.facingY[i] = 1;
      this.spawnTick[i] = tick;
      this.expiresTick[i] = expiresTick;
      this.attackCooldown[i] = 0;
      this.lastAttackTick[i] = -1;
      this.count++;
      return i;
    }
    return -1;
  }

  remove(i: number): void {
    if (this.alive[i] === 0) return;
    this.alive[i] = 0;
    this.count--;
  }
}

/** Expires, moves and attacks every ally, in ascending slot order; each acts as its owner (`run.current`). */
export function updateAllies(run: Run): void {
  const a = run.allies;
  if (a.count === 0) return;
  const previous = run.current;
  for (let i = 0; i < a.capacity; i++) {
    if (a.alive[i] === 0) continue;
    if (run.tick >= a.expiresTick[i]) {
      a.remove(i);
      continue;
    }
    run.current = a.owner[i]!;
    if (a.kind[i] === AllyKind.Ward) updateWard(run, i);
    else if (a.kind[i] === AllyKind.Pet) updatePet(run, i);
    else updateImage(run, i);
  }
  run.current = previous;
}

function updateWard(run: Run, i: number): void {
  const a = run.allies;
  const slot = run.abilities[a.ability[i]];
  const def = slot.def;
  if (def.kind !== "summon") return;
  const p = def.params;
  if (!p.damage || !p.attackRange || !p.attackInterval) return;
  if (a.attackCooldown[i] > 0) a.attackCooldown[i]--;
  if (a.attackCooldown[i] > 0) return;
  const L = Math.max(0, slot.level - 1);
  const e = run.enemies;
  const target = priorityEnemy(run, a.x[i], a.y[i], p.attackRange[L]);
  if (target < 0) return;
  const reduction = armorReduction(run.data.enemies[e.type[target]].armor, run.data.constants.defenseArmor);
  face(run, i, e.x[target], e.y[target]);
  a.attackCooldown[i] = Math.round(p.attackInterval[L] * TICKS_PER_SECOND);
  a.lastAttackTick[i] = run.tick;
  damageEnemy(run, target, p.damage[L] * slotSpellPower(run, a.ability[i]!) * (1 - reduction), 2, i, a.ability[i]!);
}

function updateImage(run: Run, i: number): void {
  const a = run.allies;
  const { hero, enemies: e, data } = run;
  const slot = run.abilities[a.ability[i]];
  const def = slot.def;
  if (def.kind !== "summon" || !def.params.damageDealt) return;
  const stats = hero.stats;
  const range = hero.def.baseAttack.range;

  // Run at the enemy near the hero (within SUMMON_CHASE_RANGE) a summon goes for first (priorityEnemy) until it is
  // in reach, else walk to the formation point
  // (Petr, 2026-11-29: copies used to stand by the hero and a melee copy hit nothing).
  const offset = IMAGE_OFFSETS[a.formation[i]];
  const prey = priorityEnemy(run, hero.x, hero.y, SUMMON_CHASE_RANGE);
  const speed = stats.moveSpeed * IMAGE_SPEED_FACTOR;
  if (prey >= 0) {
    const reach = stats.collision + data.enemies[e.type[prey]].collision + range;
    walkTo(run, i, e.x[prey], e.y[prey], reach * 0.9, speed);
  } else {
    walkTo(run, i, hero.x + offset[0], hero.y + offset[1], IMAGE_STAND_DISTANCE, speed);
  }

  // Attack like the hero: the prey when it is in reach, else the nearest enemy in reach.
  if (a.attackCooldown[i] > 0) a.attackCooldown[i]--;
  if (a.attackCooldown[i] > 0) return;
  const best = prey >= 0 && inReach(run, prey, a.x[i], a.y[i], stats.collision, range)
    ? prey
    : nearestInReach(run, a.x[i], a.y[i], stats.collision, range);
  if (best < 0) return;
  const L = Math.max(0, slot.level - 1);
  const reduction = armorReduction(data.enemies[e.type[best]].armor, data.constants.defenseArmor);
  const amount = rollDamage(run.rng, stats.damageMin, stats.damageMax) * def.params.damageDealt[L] * (1 - reduction);
  if (a.moving[i] === 0) face(run, i, e.x[best], e.y[best]);
  a.attackCooldown[i] = Math.round(stats.attackIntervalSeconds * TICKS_PER_SECOND);
  a.lastAttackTick[i] = run.tick;
  damageEnemy(run, best, amount, 2, i, a.ability[i]!);
}

/**
 * A pet bites the enemy near the hero (within SUMMON_CHASE_RANGE) a summon goes for first (priorityEnemy): it runs
 * there and bites in reach. With nobody near, or once it is PET_LEASH from its hero, it comes back to its place
 * beside him.
 */
function updatePet(run: Run, i: number): void {
  const a = run.allies;
  const { hero, enemies: e, data } = run;
  const slot = run.abilities[a.ability[i]];
  const def = slot.def;
  if (def.kind !== "summon") return;
  const p = def.params;
  if (!p.damage || !p.attackInterval || !p.moveSpeed) return;
  const L = Math.max(0, slot.level - 1);
  const speed = p.moveSpeed[L];
  const hx = a.x[i] - hero.x;
  const hy = a.y[i] - hero.y;
  const leashed = hx * hx + hy * hy > PET_LEASH * PET_LEASH;
  const prey = leashed ? -1 : priorityEnemy(run, hero.x, hero.y, SUMMON_CHASE_RANGE);
  if (prey >= 0) {
    walkTo(run, i, e.x[prey], e.y[prey], PET_COLLISION + data.enemies[e.type[prey]].collision + PET_BITE_REACH * 0.5, speed);
  } else {
    const offset = PET_OFFSETS[a.formation[i] % PET_OFFSETS.length];
    walkTo(run, i, hero.x + offset[0], hero.y + offset[1], IMAGE_STAND_DISTANCE, speed);
  }

  if (a.attackCooldown[i] > 0) a.attackCooldown[i]--;
  if (a.attackCooldown[i] > 0) return;
  const best = prey >= 0 && inReach(run, prey, a.x[i], a.y[i], PET_COLLISION, PET_BITE_REACH)
    ? prey
    : nearestInReach(run, a.x[i], a.y[i], PET_COLLISION, PET_BITE_REACH);
  if (best < 0) return;
  const reduction = armorReduction(data.enemies[e.type[best]].armor, data.constants.defenseArmor);
  if (a.moving[i] === 0) face(run, i, e.x[best], e.y[best]);
  a.attackCooldown[i] = Math.round(p.attackInterval[L] * TICKS_PER_SECOND);
  a.lastAttackTick[i] = run.tick;
  damageEnemy(run, best, p.damage[L] * slotSpellPower(run, a.ability[i]!) * (1 - reduction), 2, i, a.ability[i]!);
}

/** Moves ally i towards (x, y) at `speed` until it is within `stop`; sets `moving` and the facing; stays in the arena. */
function walkTo(run: Run, i: number, x: number, y: number, stop: number, speed: number): void {
  const a = run.allies;
  const dx = x - a.x[i];
  const dy = y - a.y[i];
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d <= stop) {
    a.moving[i] = 0;
    return;
  }
  const step = Math.min(d - stop, speed * TICK_SECONDS);
  const { arena } = run.data.rules;
  a.x[i] = Math.max(-arena.width / 2, Math.min(arena.width / 2, a.x[i] + (dx / d) * step));
  a.y[i] = Math.max(-arena.height / 2, Math.min(arena.height / 2, a.y[i] + (dy / d) * step));
  a.facingX[i] = dx / d;
  a.facingY[i] = dy / d;
  a.moving[i] = 1;
}

/** Enemy t's edge is within `range` of a body of radius `collision` at (x, y). */
function inReach(run: Run, t: number, x: number, y: number, collision: number, range: number): boolean {
  const e = run.enemies;
  const reach = collision + run.data.enemies[e.type[t]].collision + range;
  const ex = e.x[t] - x;
  const ey = e.y[t] - y;
  return ex * ex + ey * ey <= reach * reach;
}

/** The nearest living enemy whose edge is within `range` of a body of radius `collision` at (x, y), or -1. */
function nearestInReach(run: Run, x: number, y: number, collision: number, range: number): number {
  const e = run.enemies;
  let best = -1;
  let bestSq = 0;
  for (let t = 0; t < e.capacity; t++) {
    if (e.alive[t] === 0) continue;
    const reach = collision + run.data.enemies[e.type[t]].collision + range;
    const ex = e.x[t] - x;
    const ey = e.y[t] - y;
    const sq = ex * ex + ey * ey;
    if (sq > reach * reach) continue;
    if (best < 0 || sq < bestSq) {
      best = t;
      bestSq = sq;
    }
  }
  return best;
}

function face(run: Run, i: number, x: number, y: number): void {
  const a = run.allies;
  const dx = x - a.x[i];
  const dy = y - a.y[i];
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d <= 1e-6) return;
  a.facingX[i] = dx / d;
  a.facingY[i] = dy / d;
}
