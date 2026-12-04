import type { Run } from "./run";

/**
 * How a hero or the castle was hit (crisis step 9: the end screen names the cause). Attack: an enemy's own attack,
 * melee or shot; Slam, Strike, Charge: a boss's or an elite's move; Spell: a boss's danger circle (or an explosive
 * elite's); Cloud, Storm, Fire: the poison cloud, the world's storm, a fire pool; Blast: a saboteur's charge.
 */
export const HitWay = { Attack: 0, Slam: 1, Strike: 2, Charge: 3, Spell: 4, Cloud: 5, Storm: 6, Fire: 7, Blast: 8 } as const;

/**
 * The last hit on each hero and on the castle, and what struck each hero when he fell. Derived state: no rule reads
 * it and it is not part of `stateHash`. A type of -1 is no enemy (the storm, a fire, a circle of a boss already dead
 * that nobody remembered).
 */
export class DeathCauseState {
  readonly lastType: Int32Array;
  readonly lastWay: Int8Array;
  /** What struck the hero when his hp reached 0 (way -1: he has not fallen). */
  readonly deathType: Int32Array;
  readonly deathWay: Int8Array;
  readonly deathTick: Int32Array;
  castleType = -1;
  castleWay = -1;

  constructor(players: number) {
    this.lastType = new Int32Array(players).fill(-1);
    this.lastWay = new Int8Array(players).fill(-1);
    this.deathType = new Int32Array(players).fill(-1);
    this.deathWay = new Int8Array(players).fill(-1);
    this.deathTick = new Int32Array(players).fill(-1);
  }
}

/** The current player's hero lost `dealt` hp (before: his hp before the hit) to enemy type `type` in way `way`. */
export function recordHeroHit(run: Run, type: number, way: number, before: number): void {
  const c = run.causes;
  const p = run.current;
  c.lastType[p] = type;
  c.lastWay[p] = way;
  if (before > 0 && run.hero.hp <= 0) {
    c.deathType[p] = type;
    c.deathWay[p] = way;
    c.deathTick[p] = run.tick;
  }
}

/** The castle was hit by enemy type `type` (-1 none) in way `way`. */
export function recordCastleHit(run: Run, type: number, way: number): void {
  run.causes.castleType = type;
  run.causes.castleWay = way;
}
