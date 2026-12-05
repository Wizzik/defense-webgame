export const Role = { Sieger: 0, Hunter: 1 } as const;
export const Action = { Move: 0, Attack: 1, Stunned: 2 } as const;
/**
 * A crisis's part for an enemy (sim/crises.ts): none, the ram, a raider of the caravan, a saboteur, the portal's
 * keeper, the ritualist (crisis step 7), a pursuer of refugees, a thief (step 7c).
 */
export const CrisisRole = { None: 0, Ram: 1, Raider: 2, Saboteur: 3, Keeper: 4, Ritualist: 5, Pursuer: 6, Thief: 7, Golem: 8, Captor: 9 } as const;

/** Enemies in typed arrays of fixed capacity; a slot is stable while the enemy lives. */
export class EnemyStore {
  readonly capacity: number;
  aliveCount = 0;
  readonly alive: Uint8Array;
  readonly type: Uint16Array;
  readonly role: Uint8Array;
  readonly aggro: Uint8Array;
  /** CrisisRole of the slot. */
  readonly crisis: Uint8Array;
  /** The gate a crisis unit belongs to (a saboteur's target), -1 none. */
  readonly crisisGate: Int8Array;
  /** An elite's affix or a boss's modifier (sim/elite-affixes.ts Affix, crisis step 7), 0 none. */
  readonly affix: Uint8Array;
  /** A shielded boss's shield hp (taken before its hp). */
  readonly shield: Float64Array;
  /** A modifier's timer: a summoner's next call, a broken shield's regrowth. */
  readonly affixTicks: Int32Array;
  /** The player whose hero this enemy goes for (sim/targets.ts `enemyTarget`); -1 until it first looks. */
  readonly target: Int8Array;
  readonly action: Uint8Array;
  readonly x: Float64Array;
  readonly y: Float64Array;
  readonly prevX: Float64Array;
  readonly prevY: Float64Array;
  readonly facingX: Float64Array;
  readonly facingY: Float64Array;
  readonly hp: Float64Array;
  readonly maxHp: Float64Array;
  readonly damageScale: Float64Array;
  readonly attackCooldown: Int32Array;
  readonly stunTicks: Int32Array;
  /** Steps a boss ignores new stuns (rules.enemies.bossStunImmuneSeconds); 0 for common enemies. */
  readonly stunImmuneTicks: Int32Array;
  /** Steps until an enemy with a heal may heal again. */
  readonly healCooldown: Int32Array;
  readonly spawnTick: Int32Array;
  readonly lastHitTick: Int32Array;
  readonly lastAttackTick: Int32Array;
  /** Knockback velocity (world units per second) at its start, and the ticks left; it fades linearly. */
  readonly knockVX: Float64Array;
  readonly knockVY: Float64Array;
  readonly knockTicks: Int32Array;
  /** Slow: ticks left and the share of walking speed removed (0..1). */
  readonly slowTicks: Int32Array;
  readonly slowFactor: Float64Array;
  /** Charge (sim/enemy-charge.ts): state, ticks left of the state, ticks until the next charge, locked direction. */
  readonly chargeState: Uint8Array;
  readonly chargeTicks: Int32Array;
  readonly chargeCooldown: Int32Array;
  readonly chargeDirX: Float64Array;
  readonly chargeDirY: Float64Array;
  /** 1 while an enemy with an aura is near (sim/enemy-aura.ts); recomputed every step. */
  readonly buffed: Uint8Array;
  /** Slam (sim/enemy-slam.ts): state, ticks left of the windup, ticks until the next slam, centre of the circle. */
  readonly slamState: Uint8Array;
  readonly slamTicks: Int32Array;
  readonly slamCooldown: Int32Array;
  readonly slamX: Float64Array;
  readonly slamY: Float64Array;
  /** Bloodlust (sim/enemy-bloodlust.ts): ticks left of the effect, the type that gave it, ticks until a caster casts again. */
  readonly bloodlustTicks: Int32Array;
  readonly bloodlustType: Uint16Array;
  readonly bloodlustCooldown: Int32Array;
  /** Ticks until a gravebinder raises again (sim/enemy-raise.ts). */
  readonly raiseCooldown: Int32Array;
  /** Ticks until the next strike from afar (sim/enemy-strike.ts); its windup lives in the slam fields. */
  readonly strikeCooldown: Int32Array;
  /** Bosses: ticks until the next boss spell, and which of the three comes next (sim/boss-spells.ts). */
  readonly spellTicks: Int32Array;
  readonly spellNext: Uint8Array;
  /** A boss's phase: 0 the first, 1 from half its hp on (crisis step 9, sim/boss-spells.ts). */
  readonly bossPhase: Uint8Array;

  constructor(capacity: number) {
    this.capacity = capacity;
    this.alive = new Uint8Array(capacity);
    this.type = new Uint16Array(capacity);
    this.role = new Uint8Array(capacity);
    this.aggro = new Uint8Array(capacity);
    this.crisis = new Uint8Array(capacity);
    this.crisisGate = new Int8Array(capacity);
    this.affix = new Uint8Array(capacity);
    this.shield = new Float64Array(capacity);
    this.affixTicks = new Int32Array(capacity);
    this.target = new Int8Array(capacity);
    this.action = new Uint8Array(capacity);
    this.x = new Float64Array(capacity);
    this.y = new Float64Array(capacity);
    this.prevX = new Float64Array(capacity);
    this.prevY = new Float64Array(capacity);
    this.facingX = new Float64Array(capacity);
    this.facingY = new Float64Array(capacity);
    this.hp = new Float64Array(capacity);
    this.maxHp = new Float64Array(capacity);
    this.damageScale = new Float64Array(capacity);
    this.attackCooldown = new Int32Array(capacity);
    this.stunTicks = new Int32Array(capacity);
    this.stunImmuneTicks = new Int32Array(capacity);
    this.healCooldown = new Int32Array(capacity);
    this.spawnTick = new Int32Array(capacity);
    this.lastHitTick = new Int32Array(capacity);
    this.lastAttackTick = new Int32Array(capacity);
    this.knockVX = new Float64Array(capacity);
    this.knockVY = new Float64Array(capacity);
    this.knockTicks = new Int32Array(capacity);
    this.slowTicks = new Int32Array(capacity);
    this.slowFactor = new Float64Array(capacity);
    this.chargeState = new Uint8Array(capacity);
    this.chargeTicks = new Int32Array(capacity);
    this.chargeCooldown = new Int32Array(capacity);
    this.chargeDirX = new Float64Array(capacity);
    this.chargeDirY = new Float64Array(capacity);
    this.buffed = new Uint8Array(capacity);
    this.slamState = new Uint8Array(capacity);
    this.slamTicks = new Int32Array(capacity);
    this.slamCooldown = new Int32Array(capacity);
    this.slamX = new Float64Array(capacity);
    this.slamY = new Float64Array(capacity);
    this.strikeCooldown = new Int32Array(capacity);
    this.spellTicks = new Int32Array(capacity);
    this.spellNext = new Uint8Array(capacity);
    this.bossPhase = new Uint8Array(capacity);
    this.bloodlustTicks = new Int32Array(capacity);
    this.bloodlustType = new Uint16Array(capacity);
    this.bloodlustCooldown = new Int32Array(capacity);
    this.raiseCooldown = new Int32Array(capacity);
  }

  /** Takes the lowest free slot; returns -1 when the store is full. */
  spawn(
    type: number, role: number, x: number, y: number,
    hp: number, damageScale: number, tick: number,
  ): number {
    let slot = -1;
    for (let i = 0; i < this.capacity; i++) {
      if (this.alive[i] === 0) {
        slot = i;
        break;
      }
    }
    if (slot < 0) return -1;
    this.alive[slot] = 1;
    this.aliveCount++;
    this.type[slot] = type;
    this.role[slot] = role;
    this.aggro[slot] = 0;
    this.crisis[slot] = 0;
    this.crisisGate[slot] = -1;
    this.affix[slot] = 0;
    this.shield[slot] = 0;
    this.affixTicks[slot] = 0;
    this.target[slot] = -1;
    this.action[slot] = Action.Move;
    this.x[slot] = x;
    this.y[slot] = y;
    this.prevX[slot] = x;
    this.prevY[slot] = y;
    this.facingX[slot] = 0;
    this.facingY[slot] = -1;
    this.hp[slot] = hp;
    this.maxHp[slot] = hp;
    this.damageScale[slot] = damageScale;
    this.attackCooldown[slot] = 0;
    this.stunTicks[slot] = 0;
    this.stunImmuneTicks[slot] = 0;
    this.healCooldown[slot] = 0;
    this.spawnTick[slot] = tick;
    this.lastHitTick[slot] = -1;
    this.lastAttackTick[slot] = -1;
    this.knockVX[slot] = 0;
    this.knockVY[slot] = 0;
    this.knockTicks[slot] = 0;
    this.slowTicks[slot] = 0;
    this.slowFactor[slot] = 0;
    this.chargeState[slot] = 0;
    this.chargeTicks[slot] = 0;
    this.chargeCooldown[slot] = 0;
    this.chargeDirX[slot] = 0;
    this.chargeDirY[slot] = 0;
    this.buffed[slot] = 0;
    this.slamState[slot] = 0;
    this.slamTicks[slot] = 0;
    this.slamCooldown[slot] = 0;
    this.slamX[slot] = 0;
    this.slamY[slot] = 0;
    this.strikeCooldown[slot] = 0;
    this.spellTicks[slot] = 0;
    this.spellNext[slot] = 0;
    this.bossPhase[slot] = 0;
    this.bloodlustTicks[slot] = 0;
    this.bloodlustType[slot] = 0;
    this.bloodlustCooldown[slot] = 0;
    this.raiseCooldown[slot] = 0;
    return slot;
  }

  kill(slot: number): void {
    if (this.alive[slot] === 0) return;
    this.alive[slot] = 0;
    this.aliveCount--;
  }

  /**
   * Slot of the living enemy with the lowest `spawnTick` whose type is not marked in `skip`
   * (indexed by type); the lower slot on a tie, -1 when there is none.
   */
  oldestWhere(skip: Uint8Array): number {
    let best = -1;
    for (let i = 0; i < this.capacity; i++) {
      if (this.alive[i] === 0 || skip[this.type[i]] === 1) continue;
      if (best < 0 || this.spawnTick[i] < this.spawnTick[best]) best = i;
    }
    return best;
  }
}

/** Slows an enemy; with a slow already active, both the factor and the ticks keep the larger value. */
export function applySlow(e: EnemyStore, slot: number, factor: number, ticks: number): void {
  if (ticks <= 0) return;
  e.slowFactor[slot] = e.slowTicks[slot] > 0 ? Math.max(e.slowFactor[slot], factor) : factor;
  e.slowTicks[slot] = Math.max(e.slowTicks[slot], ticks);
}
