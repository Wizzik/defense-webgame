import { enemyDamageScale, enemyHp } from "./difficulty";
import { Role } from "./enemies";
import type { Run } from "./run";
import { packHalf, scatterMember, timeScale } from "./spawner";

/** The kinds of a crisis (`rules.crises`); a choice is a ram and a caravan at once. */
export const CrisisKind = { None: 0, Caravan: 1, Ram: 2, Choice: 3, Saboteurs: 4, Portal: 5, Ritual: 6, Obelisk: 7, Refugees: 8, Nest: 9, Thieves: 10, Golem: 11, Fire: 12, Captive: 13 } as const;

/** Pays `gold` to every player (a crisis done). */
export function payAll(run: Run, gold: number): void {
  for (let p = 0; p < run.players.length; p++) run.players[p]!.gold += gold;
  run.stats.goldGained += gold * run.players.length;
}

/** A unit vector from the castle to gate `g`, left in gateDirX / gateDirY. */
export let gateDirX = 0;
export let gateDirY = 0;
export function gateDir(run: Run, g: number): void {
  const dx = run.walls.x[g]! - run.castle.x;
  const dy = run.walls.y[g]! - run.castle.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  gateDirX = dx / d;
  gateDirY = dy / d;
}

/**
 * Spawns a standing crisis unit (a portal keeper, a ritualist: crisis step 7): the phase faction's elite with
 * `hpScale` x its hp at `distance` from the castle on gate `gate`'s axis, with `guards` of the faction's heavies
 * round it. Returns its slot (-1 when the store is full).
 */
export function spawnStanding(run: Run, gate: number, distance: number, hpScale: number, guards: number, role: number): number {
  const { rules } = run.data;
  const store = run.enemies;
  if (store.aliveCount >= store.capacity) return -1;
  gateDir(run, gate);
  const x = run.castle.x + gateDirX * distance;
  const y = run.castle.y + gateDirY * distance;
  const faction = run.phaseFaction[run.phaseIndex]!;
  const type = run.eliteTypes[faction]!;
  const scale = timeScale(rules, run.tick);
  const slot = store.spawn(type, Role.Sieger, x, y, enemyHp(run, type, scale) * hpScale, enemyDamageScale(run, scale), run.tick);
  if (slot < 0) return -1;
  store.crisis[slot] = role;
  store.crisisGate[slot] = gate;
  run.stats.spawned++;
  const half = packHalf(rules, guards);
  for (let k = 0; k < guards && store.aliveCount < store.capacity; k++) {
    scatterMember(run, run.heavyTypes[faction]!, Role.Sieger, x, y, half, scale);
  }
  return slot;
}

/** Is the crisis unit spawned in `slot` at `spawnTick` still alive (a slot is reused after death)? */
export function standingAlive(run: Run, slot: number, spawnTick: number): boolean {
  return slot >= 0 && run.enemies.alive[slot] === 1 && run.enemies.spawnTick[slot] === spawnTick;
}

/** Removes a crisis unit without a kill (it leaves): no xp, no gold, no drop. */
export function removeStanding(run: Run, slot: number): void {
  run.enemies.kill(slot);
}
