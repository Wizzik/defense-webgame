import { TICKS_PER_SECOND } from "./constants";
import { CrisisKind, payAll, removeStanding, spawnStanding, standingAlive } from "./crisis-common";
import { CrisisRole, Role } from "./enemies";
import { EventKind } from "./events";
import type { Run } from "./run";
import { spawnAt } from "./spawner";
import { pickType } from "./spawn-tables";

/** Eight directions round the castle for the risen dead (no trigonometry in the sim). */
const H = Math.SQRT1_2;
const RISE_X = [0, H, 1, H, 0, -H, -1, -H];
const RISE_Y = [1, H, 0, -H, -1, -H, 0, H];
/** Each further ring of risen stands this much farther out. */
const RISE_RING = 120;

/**
 * The ritual (crisis step 7, backlog item 2): a ritualist (the phase's elite, `hpScale` x its hp) stands still at
 * `distance` on a gate's axis with `guards` heavies for `seconds`. Killed in time: done (gold to every player). Else
 * it leaves and `risen` of the phase's common foot rise inside the wall, on a circle of `riseRadius` round the castle.
 */
export function startRitual(run: Run, gate: number): void {
  const c = run.crises;
  const rule = run.data.rules.crises!.ritual!;
  const slot = spawnStanding(run, gate, rule.distance, rule.hpScale, rule.guards, CrisisRole.Ritualist);
  if (slot < 0) return;
  c.ritualSlot = slot;
  c.ritualSpawn = run.tick;
  c.ritualGate = gate;
  c.ritualX = run.enemies.x[slot]!;
  c.ritualY = run.enemies.y[slot]!;
  run.events.push(EventKind.CrisisStart, CrisisKind.Ritual, slot, c.ritualX, c.ritualY, gate, 0);
}

/** Seconds left of the running ritual (0 when none). */
export function ritualSecondsLeft(run: Run): number {
  const c = run.crises;
  if (c.ritualSlot < 0) return 0;
  const end = c.ritualSpawn + Math.round(run.data.rules.crises!.ritual!.seconds * TICKS_PER_SECOND);
  return Math.max(0, (end - run.tick) / TICKS_PER_SECOND);
}

/** Called from updateCrises: the ritual's end, killed in time or completed. */
export function updateRitual(run: Run): void {
  const c = run.crises;
  if (c.ritualSlot < 0) return;
  const rule = run.data.rules.crises!.ritual!;
  if (!standingAlive(run, c.ritualSlot, c.ritualSpawn)) {
    endRitual(run, run.enemies.hp[c.ritualSlot]! <= 0);
    return;
  }
  c.ritualX = run.enemies.x[c.ritualSlot]!;
  c.ritualY = run.enemies.y[c.ritualSlot]!;
  if (run.tick - c.ritualSpawn < Math.round(rule.seconds * TICKS_PER_SECOND)) return;
  removeStanding(run, c.ritualSlot);
  const table = run.phaseTables[run.phaseIndex]!;
  for (let k = 0; k < rule.risen; k++) {
    const d = rule.riseRadius + RISE_RING * Math.floor(k / RISE_X.length);
    const x = run.castle.x + RISE_X[k % RISE_X.length]! * d;
    const y = run.castle.y + RISE_Y[k % RISE_Y.length]! * d;
    spawnAt(run, pickType(table, run.rng.next()), Role.Sieger, x, y);
  }
  run.events.push(EventKind.PackSpawn, Role.Sieger, rule.risen, run.castle.x, run.castle.y, 0, 0);
  endRitual(run, false);
}

function endRitual(run: Run, killed: boolean): void {
  const c = run.crises;
  const gold = killed ? run.data.rules.crises!.ritual!.gold : 0;
  if (killed) {
    c.ritualsStopped++;
    payAll(run, gold);
  } else {
    c.ritualsFailed++;
  }
  run.events.push(EventKind.CrisisDone, CrisisKind.Ritual, killed ? 1 : 0, c.ritualX, c.ritualY, c.ritualGate, gold);
  c.ritualSlot = -1;
  c.ritualSpawn = -1;
  c.ritualGate = -1;
}
