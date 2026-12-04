import { blessingBarricade } from "./crisis-obelisk";
import type { GameData } from "../data/schema";
import { TICK_SECONDS } from "./constants";
import { extraPlayers } from "./difficulty";
import { EventKind } from "./events";
import type { Run } from "./run";

/**
 * The castle's ring wall (crisis step 3): one barricade in each gate of the world's `map.castleWall`. Enemies break
 * barricades (heroes walk through them); a broken one stays open (repair comes in step 4). `inside` is the weighted
 * count of the enemies within the wall (rules.walls.inside.weights), shown in the HUD. A world without a ring wall
 * has no barricades and counts nobody inside.
 */
export class WallState {
  readonly x: Float64Array;
  readonly y: Float64Array;
  readonly hp: Float64Array;
  /** The base max hp of a barricade; an upgraded one has more (`barricadeMaxHp`). */
  readonly maxHp: number;
  /** Per barricade: its upgrade level (Petr 2026-12-05, rules.build.barricadeUpgrades). */
  readonly level: Uint8Array;
  /** Half the palisade's thickness (rules.walls.barricade.radius). */
  readonly radius: number;
  /** The palisade's two ends (crisis step 8b: it spans the whole gate) and half its length. */
  readonly ax: Float64Array;
  readonly ay: Float64Array;
  readonly bx: Float64Array;
  readonly by: Float64Array;
  readonly halfLength: number;
  /** Step of the last hit per barricade, -1 = never. */
  readonly lastHitTick: Int32Array;
  readonly count: number;
  /** An enemy whose centre is nearer to the castle than this is inside (the ring's axis less half the thickness); 0 = no wall. */
  readonly insideRadius: number;
  /** The weighted count of the enemies inside, recounted every step by updateWalls. */
  inside = 0;
  /** The highest `inside` of the run (sim:run reports it). */
  insidePeak = 0;

  constructor(data: GameData, world: number, players: number) {
    const { rules } = data;
    const map = data.worlds[world - 1]!.map;
    const ring = map.castleWall;
    const gates = ring?.gates ?? [];
    this.count = gates.length;
    // the palisade spans the gate's chord: its centre is the chord's middle, its ends the gate's two wall ends
    const half = ring === undefined ? 0 : Math.min(ring.gateWidth / 2, ring.radius);
    const cx = rules.arena.castle.x;
    const cy = rules.arena.castle.y;
    this.x = new Float64Array(this.count);
    this.y = new Float64Array(this.count);
    this.ax = new Float64Array(this.count);
    this.ay = new Float64Array(this.count);
    this.bx = new Float64Array(this.count);
    this.by = new Float64Array(this.count);
    this.halfLength = half;
    for (let b = 0; b < this.count; b++) {
      const dx = gates[b]![0] - cx;
      const dy = gates[b]![1] - cy;
      const d = Math.sqrt(dx * dx + dy * dy);
      const ux = dx / d;
      const uy = dy / d;
      const chord = Math.sqrt(d * d - half * half);
      this.x[b] = cx + ux * chord;
      this.y[b] = cy + uy * chord;
      // along the ring: the direction from the castle turned a quarter
      this.ax[b] = this.x[b]! - uy * half;
      this.ay[b] = this.y[b]! + ux * half;
      this.bx[b] = this.x[b]! + uy * half;
      this.by[b] = this.y[b]! - ux * half;
    }
    const { barricade } = rules.walls;
    this.maxHp = barricade.hp * (1 + rules.coop.perPlayer.barricadeHp * extraPlayers(rules, players));
    this.hp = new Float64Array(this.count).fill(this.maxHp);
    this.level = new Uint8Array(this.count);
    this.radius = barricade.radius;
    this.lastHitTick = new Int32Array(this.count).fill(-1);
    this.insideRadius = ring === undefined ? 0 : ring.radius - map.feature.thickness / 2;
  }
}

/** Subtracts `amount` from barricade `b` (nothing while any player's shield runs); a barricade at 0 breaks. */
export function damageBarricade(run: Run, b: number, amount: number, attacker: number): void {
  const walls = run.walls;
  if (walls.hp[b]! <= 0) return;
  for (let p = 0; p < run.players.length; p++) if (run.players[p]!.shieldTicks > 0) return;
  // an obelisk's blessing (crisis step 7b) halves it
  const dealt = Math.min(walls.hp[b]!, amount * blessingBarricade(run));
  walls.hp[b] = walls.hp[b]! - dealt;
  walls.lastHitTick[b] = run.tick;
  run.events.push(EventKind.BarricadeHit, attacker, dealt, walls.x[b]!, walls.y[b]!, b, 0);
  if (walls.hp[b]! <= 0) {
    walls.hp[b] = 0;
    run.events.push(EventKind.BarricadeBroken, b, 0, walls.x[b]!, walls.y[b]!, 0, 0);
  }
}

/**
 * The live barricade whose edge is nearest to (x, y) within `range`, or -1. Leaves the distance to its edge in
 * `barricadeEdge`.
 */
export function nearestBarricade(run: Run, x: number, y: number, range: number): number {
  const walls = run.walls;
  let best = -1;
  let bestEdge = range;
  for (let b = 0; b < walls.count; b++) {
    if (walls.hp[b]! <= 0) continue;
    const edge = barricadeDistance(run, b, x, y) - walls.radius;
    if (edge <= bestEdge) {
      bestEdge = edge;
      best = b;
    }
  }
  barricadeEdge = bestEdge;
  return best;
}

/** The point of barricade `b`'s axis nearest to (x, y), left by barricadeDistance. */
export let closestX = 0;
export let closestY = 0;

/** Distance from (x, y) to barricade `b`'s axis (the segment across its gate); leaves the nearest point in closestX/Y. */
export function barricadeDistance(run: Run, b: number, x: number, y: number): number {
  const w = run.walls;
  const ax = w.ax[b]!;
  const ay = w.ay[b]!;
  const ex = w.bx[b]! - ax;
  const ey = w.by[b]! - ay;
  const len2 = ex * ex + ey * ey;
  let t = len2 > 0 ? ((x - ax) * ex + (y - ay) * ey) / len2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  closestX = ax + ex * t;
  closestY = ay + ey * t;
  const dx = x - closestX;
  const dy = y - closestY;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Second result of nearestBarricade. */
export let barricadeEdge = 0;

/** Is (x, y) within the ring wall (always false in a world without one)? */
export function isInside(run: Run, x: number, y: number): boolean {
  const r = run.walls.insideRadius;
  if (r <= 0) return false;
  const dx = x - run.castle.x;
  const dy = y - run.castle.y;
  return dx * dx + dy * dy < r * r;
}

/** Barricade `b`'s max hp: the base x (1 + hpShare x its upgrade level). */
export function barricadeMaxHp(run: Run, b: number): number {
  const rule = run.data.rules.build.barricadeUpgrades;
  const walls = run.walls;
  return rule === undefined ? walls.maxHp : walls.maxHp * (1 + rule.hpShare * walls.level[b]!);
}

/** Regenerates the standing barricades and recounts the enemies inside (weights: common, faction elite, boss). */
export function updateWalls(run: Run): void {
  const walls = run.walls;
  const { barricade, inside } = run.data.rules.walls;
  const gain = (walls.maxHp * barricade.regenPercentPerMinute) / 100 / 60 * TICK_SECONDS;
  for (let b = 0; b < walls.count; b++) {
    if (walls.hp[b]! > 0) walls.hp[b] = Math.min(barricadeMaxHp(run, b), walls.hp[b]! + gain);
  }
  let count = 0;
  if (walls.insideRadius > 0) {
    const e = run.enemies;
    const { weights } = inside;
    for (let i = 0; i < e.capacity; i++) {
      if (e.alive[i] === 0 || !isInside(run, e.x[i]!, e.y[i]!)) continue;
      const type = e.type[i]!;
      count += run.isBoss[type] === 1 ? weights.boss : run.isElite[type] === 1 ? weights.elite : weights.common;
    }
  }
  walls.inside = count;
  if (count > walls.insidePeak) walls.insidePeak = count;
}
