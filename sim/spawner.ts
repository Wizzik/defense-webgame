import { directorEliteChance, directorIntervalScale, directorPackScale, directorPincer } from "./director";
import { affixesOn, rollAffix } from "./elite-affixes";
import { TICKS_PER_SECOND } from "./constants";
import { Role } from "./enemies";
import { EventKind } from "./events";
import type { Rules } from "../data/schema";
import type { Run } from "./run";
import { dirX, dirY, randomDirection, rotatedDirection } from "./spawn-direction";
import { pickType } from "./spawn-tables";
import { nearestFree, pushX, pushY } from "./world-map/geometry";
import { enemyDamageScale, enemyHp } from "./difficulty";

/** A pack of this size fits `arena.spawn.spread`; a bigger one spreads over a wider square. */
const PACK_AT_SPREAD = 8;

/** Enemy hp and damage multiplier: min(cap, 1 + t / seconds), t in seconds. */
export function timeScale(rules: Rules, tick: number): number {
  const { seconds, cap } = rules.run.timeScaling;
  return Math.min(cap, 1 + tick / TICKS_PER_SECOND / seconds);
}

/**
 * Sends the packs of an interval when its time comes. Each pack has its own direction on the circle
 * `arena.spawn.radius` around the castle (the packs of one interval are spread evenly around it), its
 * own size and its own role; its members come all at once in a square around the pack's centre, clamped
 * to the arena. The elites of a phase come with the first pack of its first interval, ahead of the
 * others. At the cap a pack fills only the free slots and the rest is dropped. In the finale the packs of the
 * last phase come at `finale.packScale` of their size.
 * The order of the rng draws is part of the determinism.
 */
export function spawnEnemies(run: Run): void {
  if (run.tick < run.nextPackTick) return;
  const { rules } = run.data;
  const phaseIndex = run.phaseIndex;
  const phase = rules.phases[phaseIndex];
  const table = run.phaseTables[phaseIndex];
  const store = run.enemies;
  const { rng } = run;
  const { arena } = rules;
  // the director (crisis step 6): sparser packs in a relax, bigger ones and an extra elite chance in a peak
  run.nextPackTick = run.tick + Math.max(1, Math.round(phase.pack.everySeconds * directorIntervalScale(run) * TICKS_PER_SECOND));
  const packScale = directorPackScale(run);
  const eliteChance = directorEliteChance(run);
  const elites = run.elitePhase !== phaseIndex ? phase.elites : 0;
  const elite = run.eliteTypes[run.phaseFaction[phaseIndex]!]!;
  run.elitePhase = phaseIndex;
  const scale = timeScale(rules, run.tick);
  const finale = run.inFinale;
  randomDirection(rng);
  const baseX = dirX;
  const baseY = dirY;
  // co-op in a peak (crisis step 7): a pincer, the packs (a single one split in two) from two opposite sides
  const pincer = directorPincer(run);
  const packs = pincer ? Math.max(2, phase.packs) : phase.packs;
  const share = phase.packs / packs;
  const affixed = affixesOn(run);
  for (let p = 0; p < packs; p++) {
    // at most three directions (one, opposite, or 120° apart); packs beyond three come again from them
    const directions = pincer ? 2 : Math.min(phase.packs, 3);
    rotatedDirection(baseX, baseY, p % directions, directions);
    const rolled = phase.pack.min + Math.floor(rng.next() * (phase.pack.max - phase.pack.min + 1));
    const sized = Math.max(1, Math.round(rolled * run.mods.packSize * packScale * share));
    const size = finale ? Math.max(1, Math.round(sized * rules.run.finale.packScale)) : sized;
    const role = rng.next() < phase.hunterShare ? Role.Hunter : Role.Sieger;
    const cx = arena.castle.x + dirX * arena.spawn.radius;
    const cy = arena.castle.y + dirY * arena.spawn.radius;
    const packElites = p === 0 ? elites : eliteChance > 0 && rng.next() < eliteChance ? 1 : 0;
    const n = size + packElites;
    const half = packHalf(rules, n);
    let spawned = 0;
    for (let k = 0; k < n; k++) {
      if (store.aliveCount >= store.capacity) break;
      const type = k < packElites ? elite : pickType(table, rng.next());
      const slot = scatterMember(run, type, role, cx, cy, half, scale);
      if (k < packElites && affixed && slot >= 0) rollAffix(run, slot);
      spawned++;
    }
    if (spawned > 0) run.events.push(EventKind.PackSpawn, role, spawned, cx, cy, 0, 0);
  }
}

/** Half the side of the square a pack of `members` is scattered in. */
export function packHalf(rules: Rules, members: number): number {
  return rules.arena.spawn.spread * Math.max(1, Math.sqrt(members / PACK_AT_SPREAD));
}

/**
 * Spawns one pack member at a random point of the square around (cx, cy), clamped into the arena.
 * Draws two rng values (x, then y). The caller checks that a slot is free.
 */
export function scatterMember(
  run: Run, type: number, role: number, cx: number, cy: number, half: number, scale: number,
): number {
  const { arena } = run.data.rules;
  const def = run.data.enemies[type];
  const rx = cx + (run.rng.next() * 2 - 1) * half;
  const ry = cy + (run.rng.next() * 2 - 1) * half;
  nearestFree(run.map, rx, ry, def.collision);
  const x = clamp(pushX, arena.width / 2 - def.collision);
  const y = clamp(pushY, arena.height / 2 - def.collision);
  run.stats.spawned++;
  const slot = run.enemies.spawn(type, role, x, y, enemyHp(run, type, scale), enemyDamageScale(run, scale), run.tick);
  // a strike from afar waits its whole cooldown after the spawn (a boss's first strike: sim/timeline.ts spawnBoss)
  if (slot >= 0 && def.strike !== undefined) run.enemies.strikeCooldown[slot] = Math.round(def.strike.cooldownSeconds * TICKS_PER_SECOND);
  return slot;
}

/**
 * Spawns one enemy of `type` at (x, y) (moved to the nearest free place, clamped into the arena) with the hp and damage of this moment, like a pack member.
 * Draws nothing from the rng. Never pushes another enemy out: returns -1 when the store is full.
 */
export function spawnAt(run: Run, type: number, role: number, x: number, y: number): number {
  const store = run.enemies;
  if (store.aliveCount >= store.capacity) return -1;
  const { arena } = run.data.rules;
  const def = run.data.enemies[type];
  const scale = timeScale(run.data.rules, run.tick);
  nearestFree(run.map, x, y, def.collision);
  const slot = store.spawn(
    type, role, clamp(pushX, arena.width / 2 - def.collision), clamp(pushY, arena.height / 2 - def.collision),
    enemyHp(run, type, scale), enemyDamageScale(run, scale), run.tick,
  );
  if (slot < 0) return -1;
  run.stats.spawned++;
  if (def.strike !== undefined) store.strikeCooldown[slot] = Math.round(def.strike.cooldownSeconds * TICKS_PER_SECOND);
  return slot;
}

function clamp(value: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, value));
}
