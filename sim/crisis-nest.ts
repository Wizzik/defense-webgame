import { TICKS_PER_SECOND } from "./constants";
import { CrisisKind, payAll, spawnStanding, standingAlive } from "./crisis-common";
import { CrisisRole, Role } from "./enemies";
import { EventKind } from "./events";
import type { Run } from "./run";
import { packHalf, scatterMember, timeScale } from "./spawner";
import { pickType } from "./spawn-tables";

/**
 * The nest (crisis step 7c, backlog item 24): a brood mother (the phase's elite, `hpScale` x its hp, stands still) at
 * `distance` on a gate's axis with `guards` heavies hatches `brood` of the phase's common foot as hunters (they go for
 * the heroes) every `firstSeconds`, each brood `fasterSeconds` sooner, down to `fastestSeconds`. It stays until killed
 * (no time limit); after `busySeconds` other crises may come meanwhile. Killed: `gold` to every player and an item.
 */
export function startNest(run: Run, gate: number): void {
  const c = run.crises;
  const rule = run.data.rules.crises!.nest!;
  const slot = spawnStanding(run, gate, rule.distance, rule.hpScale, rule.guards, CrisisRole.Keeper);
  if (slot < 0) return;
  c.nestSlot = slot;
  c.nestSpawn = run.tick;
  c.nestGate = gate;
  c.nestBroods = 0;
  c.nestX = run.enemies.x[slot]!;
  c.nestY = run.enemies.y[slot]!;
  c.nestNext = run.tick + Math.round(rule.firstSeconds * TICKS_PER_SECOND);
  run.events.push(EventKind.CrisisStart, CrisisKind.Nest, slot, c.nestX, c.nestY, gate, 0);
}

/** Does the nest still hold back other crises (its first `busySeconds`)? */
export function nestBusy(run: Run): boolean {
  const c = run.crises;
  return c.nestSlot >= 0 && run.tick - c.nestSpawn < Math.round(run.data.rules.crises!.nest!.busySeconds * TICKS_PER_SECOND);
}

/** Called from updateCrises: broods, then the end when the mother fell. */
export function updateNest(run: Run): void {
  const c = run.crises;
  if (c.nestSlot < 0) return;
  if (!standingAlive(run, c.nestSlot, c.nestSpawn)) {
    const killed = run.enemies.hp[c.nestSlot]! <= 0;
    const gold = killed ? run.data.rules.crises!.nest!.gold : 0;
    if (killed) {
      c.nestsDone++;
      payAll(run, gold);
    }
    run.events.push(EventKind.CrisisDone, CrisisKind.Nest, killed ? 1 : 0, c.nestX, c.nestY, c.nestGate, gold);
    c.nestSlot = -1;
    c.nestSpawn = -1;
    c.nestGate = -1;
    return;
  }
  c.nestX = run.enemies.x[c.nestSlot]!;
  c.nestY = run.enemies.y[c.nestSlot]!;
  if (run.tick < c.nestNext) return;
  const { rules } = run.data;
  const rule = rules.crises!.nest!;
  c.nestBroods++;
  const wait = Math.max(rule.fastestSeconds, rule.firstSeconds - rule.fasterSeconds * c.nestBroods);
  c.nestNext = run.tick + Math.round(wait * TICKS_PER_SECOND);
  const table = run.phaseTables[run.phaseIndex]!;
  const half = packHalf(rules, rule.brood);
  const scale = timeScale(rules, run.tick);
  const store = run.enemies;
  let spawned = 0;
  for (let k = 0; k < rule.brood && store.aliveCount < store.capacity; k++) {
    if (scatterMember(run, pickType(table, run.rng.next()), Role.Hunter, c.nestX, c.nestY, half, scale) >= 0) spawned++;
  }
  if (spawned > 0) run.events.push(EventKind.PackSpawn, Role.Hunter, spawned, c.nestX, c.nestY, 0, 0);
}
