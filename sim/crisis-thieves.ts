import { CrisisKind, gateDir, gateDirX, gateDirY } from "./crisis-common";
import { CrisisRole, Role } from "./enemies";
import { EventKind } from "./events";
import type { Run } from "./run";
import { packHalf, scatterMember, timeScale } from "./spawner";
import { pickType } from "./spawn-tables";

/** Thieves of one crisis at most. */
export const THIEF_SLOTS = 8;
/** Players at most (the stolen gold per player). */
const PLAYERS = 4;

/**
 * Thieves (crisis step 7c, backlog item 18): at the start they steal `share` of every player's gold (at most `most`
 * each) and `count` carriers (the phase's common foot, hp x `hpScale`, walking x `speedScale`) run from just outside
 * a gate (`from`) out to `escape` from the castle; they ignore the heroes. Each carrier killed gives every player his
 * part of what was stolen from him back x `bonus`; one that gets away is gone with its part. All caught: done (an
 * item).
 */
export class ThiefState {
  readonly slots = new Int32Array(THIEF_SLOTS);
  readonly spawn = new Int32Array(THIEF_SLOTS);
  /** Gold stolen from each player. */
  readonly stolen = new Float64Array(PLAYERS);
  count = 0;
  active = 0;
  gate = -1;
  escaped = 0;
  caught = 0;
  /** The point they run to. */
  goalX = 0;
  goalY = 0;
}

export function startThieves(run: Run, gate: number): void {
  const t = run.crises.thieves;
  const { rules } = run.data;
  const rule = rules.crises!.thieves!;
  t.active = 1;
  t.gate = gate;
  t.escaped = 0;
  t.caught = 0;
  for (let p = 0; p < run.players.length && p < PLAYERS; p++) {
    const player = run.players[p]!;
    const take = Math.min(rule.most, Math.floor(player.gold * rule.share));
    player.gold -= take;
    t.stolen[p] = take;
  }
  gateDir(run, gate);
  t.goalX = run.castle.x + gateDirX * rule.escape;
  t.goalY = run.castle.y + gateDirY * rule.escape;
  const cx = run.castle.x + gateDirX * rule.from;
  const cy = run.castle.y + gateDirY * rule.from;
  const table = run.phaseTables[run.phaseIndex]!;
  const n = Math.min(THIEF_SLOTS, rule.count);
  const half = packHalf(rules, n);
  const scale = timeScale(rules, run.tick);
  const store = run.enemies;
  t.count = 0;
  for (let k = 0; k < n && store.aliveCount < store.capacity; k++) {
    const slot = scatterMember(run, pickType(table, run.rng.next()), Role.Sieger, cx, cy, half, scale);
    if (slot < 0) continue;
    store.hp[slot] = store.hp[slot]! * rule.hpScale;
    store.maxHp[slot] = store.hp[slot]!;
    store.crisis[slot] = CrisisRole.Thief;
    t.slots[t.count] = slot;
    t.spawn[t.count] = run.tick;
    t.count++;
  }
  run.events.push(EventKind.CrisisStart, CrisisKind.Thieves, t.count, cx, cy, gate, 0);
}

/** A thief reached its goal: it is gone with its part, without a kill. */
export function thiefEscape(run: Run, i: number): void {
  const t = run.crises.thieves;
  for (let k = 0; k < t.count; k++) {
    if (t.slots[k] === i) {
      t.slots[k] = -1;
      t.escaped++;
    }
  }
  run.events.push(EventKind.CrisisBlast, CrisisKind.Thieves, i, run.enemies.x[i]!, run.enemies.y[i]!, -1, 0);
  run.enemies.kill(i);
}

/** Thieves still running. */
export function thievesLeft(run: Run): number {
  const t = run.crises.thieves;
  const e = run.enemies;
  let n = 0;
  for (let k = 0; k < t.count; k++) {
    const i = t.slots[k]!;
    if (i >= 0 && e.alive[i] === 1 && e.spawnTick[i] === t.spawn[k]) n++;
  }
  return n;
}

/** Called from updateCrises: a carrier killed gives its part back; the crisis ends when none runs. */
export function updateThieves(run: Run): void {
  const t = run.crises.thieves;
  if (t.active === 0) return;
  const rule = run.data.rules.crises!.thieves!;
  const e = run.enemies;
  for (let k = 0; k < t.count; k++) {
    const i = t.slots[k]!;
    if (i < 0 || (e.alive[i] === 1 && e.spawnTick[i] === t.spawn[k])) continue;
    // gone without escaping: caught
    t.slots[k] = -1;
    t.caught++;
    let back = 0;
    for (let p = 0; p < run.players.length && p < PLAYERS; p++) {
      const gold = Math.round((t.stolen[p]! / t.count) * rule.bonus);
      run.players[p]!.gold += gold;
      run.stats.goldGained += gold;
      back += gold;
    }
    run.events.push(EventKind.CrisisStep, CrisisKind.Thieves, k, e.x[i]!, e.y[i]!, t.caught, back);
  }
  if (thievesLeft(run) > 0) return;
  const done = t.escaped === 0;
  if (done) run.crises.thievesDone++;
  else run.crises.thievesFailed++;
  t.active = 0;
  t.stolen.fill(0);
  const g = t.gate;
  run.events.push(EventKind.CrisisDone, CrisisKind.Thieves, done ? 1 : 0, run.walls.x[g]!, run.walls.y[g]!, g, 0);
}
