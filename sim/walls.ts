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
  /** An enemy whose centre is nearer to the castle than this is inside (the ring's axis less half the thickness); 0 = no
   *  wall. A castle with an outline (worlds 2-5) has 0 here and its polygon in outX / outY. */
  readonly insideRadius: number;
  /** The outline of a castle that is not round (map.castleWall.outline): its vertices; outCount 0 = none. */
  readonly outX: Float64Array;
  readonly outY: Float64Array;
  readonly outCount: number;
  /** Half the wall's thickness (map.feature.thickness / 2). */
  readonly halfThickness: number;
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
    const outline = ring?.outline;
    const half = ring === undefined ? 0 : ring.radius === undefined ? ring.gateWidth / 2 : Math.min(ring.gateWidth / 2, ring.radius);
    const cx = rules.arena.castle.x;
    const cy = rules.arena.castle.y;
    this.x = new Float64Array(this.count);
    this.y = new Float64Array(this.count);
    this.ax = new Float64Array(this.count);
    this.ay = new Float64Array(this.count);
    this.bx = new Float64Array(this.count);
    this.by = new Float64Array(this.count);
    this.halfLength = half;
    this.outCount = outline?.length ?? 0;
    this.outX = Float64Array.from(outline ?? [], (p) => p[0]);
    this.outY = Float64Array.from(outline ?? [], (p) => p[1]);
    this.halfThickness = map.feature.thickness / 2;
    for (let b = 0; b < this.count; b++) {
      if (outline !== undefined) {
        this.gateOnEdge(b, gates[b]![0], gates[b]![1], half);
        continue;
      }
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
    this.insideRadius = ring?.radius === undefined ? 0 : ring.radius - map.feature.thickness / 2;
  }

  /** A gate of an outline (counter-clockwise): its palisade lies along the edge nearest to it, `half` to either side. */
  private gateOnEdge(b: number, gx: number, gy: number, half: number): void {
    let best = Infinity;
    let ux = 1;
    let uy = 0;
    for (let k = 0; k < this.outCount; k++) {
      const ax = this.outX[k]!;
      const ay = this.outY[k]!;
      const ex = this.outX[(k + 1) % this.outCount]! - ax;
      const ey = this.outY[(k + 1) % this.outCount]! - ay;
      const d = pointSegmentDistance(gx, gy, ax, ay, ex, ey);
      if (d < best) {
        best = d;
        const len = Math.sqrt(ex * ex + ey * ey);
        ux = ex / len;
        uy = ey / len;
      }
    }
    this.x[b] = gx;
    this.y[b] = gy;
    // from end a to end b clockwise round the castle, as on the ring (the build view draws its bar on the inner side)
    this.ax[b] = gx + ux * half;
    this.ay[b] = gy + uy * half;
    this.bx[b] = gx - ux * half;
    this.by[b] = gy - uy * half;
  }
}

/** Distance from (px, py) to the segment from (ax, ay) along (ex, ey). */
function pointSegmentDistance(px: number, py: number, ax: number, ay: number, ex: number, ey: number): number {
  const len2 = ex * ex + ey * ey;
  let t = len2 > 0 ? ((px - ax) * ex + (py - ay) * ey) / len2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const dx = px - ax - ex * t;
  const dy = py - ay - ey * t;
  return Math.sqrt(dx * dx + dy * dy);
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

/**
 * Is (x, y) within the castle's wall (always false in a world without one)? A round castle: nearer than its inside
 * radius; an outline: inside the polygon and at least half the wall's thickness from every edge (a gate's line too).
 */
export function isInside(run: Run, x: number, y: number): boolean {
  const w = run.walls;
  if (w.outCount > 0) return insideOutline(w, x, y);
  const r = w.insideRadius;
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
  if (walls.insideRadius > 0 || walls.outCount > 0) {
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

function insideOutline(w: WallState, x: number, y: number): boolean {
  let inside = false;
  const n = w.outCount;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = w.outX[i]!, yi = w.outY[i]!, xj = w.outX[j]!, yj = w.outY[j]!;
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  if (!inside) return false;
  for (let k = 0; k < n; k++) {
    const ax = w.outX[k]!;
    const ay = w.outY[k]!;
    if (pointSegmentDistance(x, y, ax, ay, w.outX[(k + 1) % n]! - ax, w.outY[(k + 1) % n]! - ay) < w.halfThickness) return false;
  }
  return true;
}

/**
 * How far from the castle the wall's axis stands in direction (dx, dy) (a unit vector): a round castle's radius, else
 * the farthest crossing of the outline along that ray (crisis fire: where it reaches the wall); 0 = no wall.
 */
export function wallReach(run: Run, dx: number, dy: number): number {
  const w = run.walls;
  const ring = run.data.worlds[run.world - 1]!.map.castleWall;
  if (w.outCount === 0) return ring?.radius ?? 0;
  const cx = run.castle.x;
  const cy = run.castle.y;
  let best = 0;
  for (let k = 0; k < w.outCount; k++) {
    const ax = w.outX[k]! - cx;
    const ay = w.outY[k]! - cy;
    const ex = w.outX[(k + 1) % w.outCount]! - cx - ax;
    const ey = w.outY[(k + 1) % w.outCount]! - cy - ay;
    // the ray t (dx, dy) meets a + s e: t d - s e = a
    const den = dx * -ey - dy * -ex;
    if (den === 0) continue;
    const t = (ax * -ey - ay * -ex) / den;
    const s = (dx * ay - dy * ax) / den;
    if (t > best && s >= 0 && s <= 1) best = t;
  }
  return best;
}
