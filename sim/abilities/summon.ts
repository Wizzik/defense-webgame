import { TICKS_PER_SECOND } from "../constants";
import { AllyKind } from "../allies";
import type { Run } from "../run";
import { CastMode, castMode, startCast } from "./slots";
import type { AbilitySlot } from "./slots";
import { densestCluster, nearestEnemy } from "./targeting";

/** Radius of the circle of wards around the cluster point. */
export const WARD_RING = 80;
export const WARD_CLUSTER_RADIUS = 300;
export const IMAGE_SEEK_RANGE = 1500;
/** Copies run at this multiple of the hero's move speed. */
export const IMAGE_SPEED_FACTOR = 1.3;
/** A copy within this distance of its formation point stands still. */
export const IMAGE_STAND_DISTANCE = 8;
/** Copies and pets run at the enemy nearest their hero within this distance of him (Petr, 2026-11-29). */
export const SUMMON_CHASE_RANGE = 650;
/** A pet this far from its hero leaves its prey and comes back. */
export const PET_LEASH = 900;
/** Body radius of a pet and how far past the edges its bite reaches. */
export const PET_COLLISION = 22;
export const PET_BITE_REACH = 40;
/** Places of the pets beside the hero when no enemy is near, in world axes. */
export const PET_OFFSETS: readonly (readonly [number, number])[] = [
  [-90, 40], [90, 40], [0, 110], [-150, 100], [150, 100], [0, -110],
];
/** Formation of the copies relative to the hero, in world axes (it does not rotate). */
export const IMAGE_OFFSETS: readonly (readonly [number, number])[] = [
  [-120, -60], [120, -60], [0, -140], [-200, -120], [200, -120], [0, -220],
];

const D = 0.7071067811865476;
/** Eight fixed unit directions for the ward ring (no trigonometry in sim). */
const RING_DIRS: readonly (readonly [number, number])[] = [
  [1, 0], [D, D], [0, 1], [-D, D], [-1, 0], [-D, -D], [0, -1], [D, -D],
];

/** Wards (params with `damage`) or shadow copies (params with `damageDealt`); the schema guarantees exactly one. */
export function updateSummon(run: Run, slot: AbilitySlot, index: number): void {
  const def = slot.def;
  if (def.kind !== "summon") return;
  const mode = castMode(run, index);
  if (mode === CastMode.None) return;
  if (def.params.damage && def.params.moveSpeed) castPets(run, slot, index);
  else if (def.params.damage) castWards(run, slot, index);
  else castImages(run, slot, index, mode);
}

function castWards(run: Run, slot: AbilitySlot, index: number): void {
  const def = slot.def;
  if (def.kind !== "summon") return;
  const p = def.params;
  const L = slot.level - 1;
  const { hero, allies, enemies: e } = run;
  const target = densestCluster(run, hero.x, hero.y, p.range?.[L] ?? 500, WARD_CLUSTER_RADIUS);
  if (target < 0) return;
  const cx = e.x[target];
  const cy = e.y[target];
  const count = p.count[L];
  startCast(run, index, count, cx, cy, 0, 0);
  const expires = run.tick + Math.round(p.duration[L] * TICKS_PER_SECOND);
  const { arena } = run.data.rules;
  const maxAlive = p.maxAlive?.[L] ?? Infinity;
  for (let k = 0; k < count; k++) {
    if (countOf(run, index) >= maxAlive) removeOldest(run, index);
    let x = cx;
    let y = cy;
    if (count > 1) {
      const dir = RING_DIRS[k % 8];
      x += dir[0] * WARD_RING;
      y += dir[1] * WARD_RING;
    }
    x = Math.max(-arena.width / 2, Math.min(arena.width / 2, x));
    y = Math.max(-arena.height / 2, Math.min(arena.height / 2, y));
    if (allies.spawn(AllyKind.Ward, index, 0, x, y, run.tick, expires, run.current) < 0) break;
  }
}

/** Pets come out beside the hero when an enemy is near the cluster point; the oldest goes past `maxAlive`. */
function castPets(run: Run, slot: AbilitySlot, index: number): void {
  const def = slot.def;
  if (def.kind !== "summon") return;
  const p = def.params;
  const L = slot.level - 1;
  const { hero, allies } = run;
  const target = densestCluster(run, hero.x, hero.y, p.range?.[L] ?? 500, WARD_CLUSTER_RADIUS);
  if (target < 0) return;
  const count = p.count[L];
  startCast(run, index, count, hero.x, hero.y, 0, 0);
  const expires = run.tick + Math.round(p.duration[L] * TICKS_PER_SECOND);
  const maxAlive = p.maxAlive?.[L] ?? Infinity;
  const { arena } = run.data.rules;
  for (let k = 0; k < count; k++) {
    if (countOf(run, index) >= maxAlive) removeOldest(run, index);
    const place = countOf(run, index);
    const offset = PET_OFFSETS[place % PET_OFFSETS.length];
    const x = Math.max(-arena.width / 2, Math.min(arena.width / 2, hero.x + offset[0]));
    const y = Math.max(-arena.height / 2, Math.min(arena.height / 2, hero.y + offset[1]));
    if (allies.spawn(AllyKind.Pet, index, place, x, y, run.tick, expires, run.current) < 0) break;
  }
}

function castImages(run: Run, slot: AbilitySlot, index: number, mode: number): void {
  const def = slot.def;
  if (def.kind !== "summon") return;
  const { hero, allies } = run;
  if (mode === CastMode.Auto && nearestEnemy(run, hero.x, hero.y, IMAGE_SEEK_RANGE) < 0) return;
  const L = slot.level - 1;
  for (let i = 0; i < allies.capacity; i++) {
    if (allies.alive[i] !== 0 && allies.ability[i] === index && allies.owner[i] === run.current) allies.remove(i);
  }
  const count = Math.min(def.params.count[L], IMAGE_OFFSETS.length);
  const expires = run.tick + Math.round(def.params.duration[L] * TICKS_PER_SECOND);
  for (let k = 0; k < count; k++) {
    const offset = IMAGE_OFFSETS[k];
    if (allies.spawn(AllyKind.Image, index, k, hero.x + offset[0], hero.y + offset[1], run.tick, expires, run.current) < 0) break;
  }
  startCast(run, index, count, hero.x, hero.y, 0, 0);
}

function countOf(run: Run, ability: number): number {
  const a = run.allies;
  let n = 0;
  for (let i = 0; i < a.capacity; i++) if (a.alive[i] !== 0 && a.ability[i] === ability && a.owner[i] === run.current) n++;
  return n;
}

/** Removes the ally of `ability` with the lowest spawnTick (then the lower slot). */
function removeOldest(run: Run, ability: number): void {
  const a = run.allies;
  let best = -1;
  for (let i = 0; i < a.capacity; i++) {
    if (a.alive[i] === 0 || a.ability[i] !== ability || a.owner[i] !== run.current) continue;
    if (best < 0 || a.spawnTick[i] < a.spawnTick[best]) best = i;
  }
  if (best >= 0) a.remove(best);
}
