import { TICKS_PER_SECOND } from "./constants";
import { CrisisKind, gateDir, gateDirX, gateDirY, payAll } from "./crisis-common";
import { CrisisRole, Role } from "./enemies";
import { EventKind } from "./events";
import type { Run } from "./run";
import { packHalf, scatterMember, timeScale } from "./spawner";

/** Refugees of one crisis at most. */
export const REFUGEE_SLOTS = 8;
/** A refugee's state: walking, safe inside, fallen. */
export const RefugeeState = { Walking: 0, Safe: 1, Fallen: 2 } as const;
/** Refugees walk this far apart, across their way. */
const REFUGEE_GAP = 60;

/**
 * Refugees (crisis step 7c, backlog item 14): `count` villagers at `distance` on a gate's axis walk to the gate by
 * themselves at `speed`, chased by `pursuers.packs` packs of `pursuers.size` heavies `pursuers.behind` farther out
 * that go for the nearest walking refugee (a hero pulls them as usual). A refugee within `arriveRange` of the gate is
 * safe. When none walks any more: `gold` per saved refugee to every player; at least `minSaved` saved is done (an
 * item, and workers: repairs cost x `workers.cost` and take x `workers.time` for the rest of the run).
 */
export function startRefugees(run: Run, gate: number): void {
  const c = run.crises;
  const { rules } = run.data;
  const rule = rules.crises!.refugees!;
  gateDir(run, gate);
  const n = Math.min(REFUGEE_SLOTS, rule.count);
  c.refCount = n;
  c.refGate = gate;
  c.refActive = 1;
  // across the way: the gate's direction turned a quarter
  const ax = -gateDirY;
  const ay = gateDirX;
  for (let k = 0; k < n; k++) {
    const side = (k - (n - 1) / 2) * REFUGEE_GAP;
    c.refX[k] = run.castle.x + gateDirX * rule.distance + ax * side;
    c.refY[k] = run.castle.y + gateDirY * rule.distance + ay * side;
    c.refHp[k] = rule.hp;
    c.refState[k] = RefugeeState.Walking;
  }
  const px = run.castle.x + gateDirX * (rule.distance + rule.pursuers.behind);
  const py = run.castle.y + gateDirY * (rule.distance + rule.pursuers.behind);
  const faction = run.phaseFaction[run.phaseIndex]!;
  const type = run.heavyTypes[faction]!;
  const half = packHalf(rules, rule.pursuers.size);
  const scale = timeScale(rules, run.tick);
  const store = run.enemies;
  for (let p = 0; p < rule.pursuers.packs; p++) {
    for (let k = 0; k < rule.pursuers.size && store.aliveCount < store.capacity; k++) {
      const slot = scatterMember(run, type, Role.Sieger, px + ax * (p * 2 - 1) * 200, py + ay * (p * 2 - 1) * 200, half, scale);
      if (slot >= 0) store.crisis[slot] = CrisisRole.Pursuer;
    }
  }
  run.events.push(EventKind.CrisisStart, CrisisKind.Refugees, n, c.refX[0]!, c.refY[0]!, gate, 0);
}

/** The walking refugee nearest to (x, y), or -1. */
export function nearestRefugee(run: Run, x: number, y: number): number {
  const c = run.crises;
  if (c.refActive === 0) return -1;
  let best = -1;
  let bestSq = Infinity;
  for (let k = 0; k < c.refCount; k++) {
    if (c.refState[k] !== RefugeeState.Walking) continue;
    const dx = c.refX[k]! - x;
    const dy = c.refY[k]! - y;
    if (dx * dx + dy * dy < bestSq) {
      bestSq = dx * dx + dy * dy;
      best = k;
    }
  }
  return best;
}

/** A pursuer hits refugee `k` (nothing while a player's shield runs); at 0 hp it falls. */
export function damageRefugee(run: Run, k: number, amount: number): void {
  const c = run.crises;
  if (c.refState[k] !== RefugeeState.Walking) return;
  for (let p = 0; p < run.players.length; p++) if (run.players[p]!.shieldTicks > 0) return;
  c.refHp[k] = Math.max(0, c.refHp[k]! - amount);
  if (c.refHp[k] === 0) c.refState[k] = RefugeeState.Fallen;
}

/** Refugees saved so far in the running crisis. */
export function refugeesSaved(run: Run): number {
  const c = run.crises;
  let n = 0;
  for (let k = 0; k < c.refCount; k++) if (c.refState[k] === RefugeeState.Safe) n++;
  return n;
}

/** Refugees still walking. */
export function refugeesWalking(run: Run): number {
  const c = run.crises;
  let n = 0;
  for (let k = 0; k < c.refCount; k++) if (c.refState[k] === RefugeeState.Walking) n++;
  return n;
}

/** Called from updateCrises: the refugees walk to their gate; the crisis ends when none walks. */
export function updateRefugees(run: Run): void {
  const c = run.crises;
  if (c.refActive === 0) return;
  const rule = run.data.rules.crises!.refugees!;
  const gx = run.walls.x[c.refGate]!;
  const gy = run.walls.y[c.refGate]!;
  const step = rule.speed / TICKS_PER_SECOND;
  for (let k = 0; k < c.refCount; k++) {
    if (c.refState[k] !== RefugeeState.Walking) continue;
    const dx = gx - c.refX[k]!;
    const dy = gy - c.refY[k]!;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d <= rule.arriveRange) {
      c.refState[k] = RefugeeState.Safe;
      continue;
    }
    const move = Math.min(step, d - rule.arriveRange + 1);
    c.refX[k] = c.refX[k]! + (dx / d) * move;
    c.refY[k] = c.refY[k]! + (dy / d) * move;
  }
  if (refugeesWalking(run) > 0) return;
  const saved = refugeesSaved(run);
  const gold = saved * rule.gold;
  const done = saved >= rule.minSaved;
  payAll(run, gold);
  if (done) {
    c.refugeesDone++;
    c.workers = 1;
  } else {
    c.refugeesFailed++;
  }
  c.refActive = 0;
  const e = run.enemies;
  for (let i = 0; i < e.capacity; i++) if (e.crisis[i] === CrisisRole.Pursuer) e.crisis[i] = CrisisRole.None;
  run.events.push(EventKind.CrisisDone, CrisisKind.Refugees, done ? 1 : 0, gx, gy, c.refGate, gold);
}

/** Repair price factor: workers saved from the refugees make repairs cheaper. */
export function workersCost(run: Run): number {
  return run.crises.workers === 1 ? run.data.rules.crises!.refugees!.workers.cost : 1;
}

/** Repair time factor: workers make repairs faster. */
export function workersTime(run: Run): number {
  return run.crises.workers === 1 ? run.data.rules.crises!.refugees!.workers.time : 1;
}
