import { TICKS_PER_SECOND } from "./constants";
import { CrisisKind, payAll, removeStanding, spawnStanding, standingAlive } from "./crisis-common";
import { CrisisRole, Role } from "./enemies";
import { EventKind } from "./events";
import type { Run } from "./run";
import { packHalf, scatterMember, timeScale } from "./spawner";
import { pickType } from "./spawn-tables";

/**
 * The portal (crisis step 7, backlog item 6): a keeper (the phase's elite, `hpScale` x its hp) stands still at
 * `distance` on a gate's axis with `guards` heavies, and every `everySeconds` the portal sends a pack of the phase's
 * common foot: `packBase` + `packGrowth` x the packs sent before. Keeper killed: done (gold to every player); not
 * killed in `leaveSeconds`: the portal closes and the keeper leaves, no reward.
 */
export function startPortal(run: Run, gate: number): void {
  const c = run.crises;
  const rule = run.data.rules.crises!.portal!;
  const slot = spawnStanding(run, gate, rule.distance, rule.hpScale, rule.guards, CrisisRole.Keeper);
  if (slot < 0) return;
  c.portalSlot = slot;
  c.portalSpawn = run.tick;
  c.portalGate = gate;
  c.portalPacks = 0;
  c.portalX = run.enemies.x[slot]!;
  c.portalY = run.enemies.y[slot]!;
  run.events.push(EventKind.CrisisStart, CrisisKind.Portal, slot, c.portalX, c.portalY, gate, 0);
}

/** Called from updateCrises: the portal's packs, then its end. */
export function updatePortal(run: Run): void {
  const c = run.crises;
  if (c.portalSlot < 0) return;
  const rule = run.data.rules.crises!.portal!;
  const age = run.tick - c.portalSpawn;
  if (standingAlive(run, c.portalSlot, c.portalSpawn)) {
    c.portalX = run.enemies.x[c.portalSlot]!;
    c.portalY = run.enemies.y[c.portalSlot]!;
    if (age >= Math.round(rule.leaveSeconds * TICKS_PER_SECOND)) {
      removeStanding(run, c.portalSlot);
      endPortal(run, false);
      return;
    }
    if (age >= Math.round((c.portalPacks + 1) * rule.everySeconds * TICKS_PER_SECOND)) sendPack(run);
    return;
  }
  endPortal(run, run.enemies.hp[c.portalSlot]! <= 0);
}

function sendPack(run: Run): void {
  const c = run.crises;
  const { rules } = run.data;
  const rule = rules.crises!.portal!;
  const size = rule.packBase + rule.packGrowth * c.portalPacks;
  c.portalPacks++;
  const table = run.phaseTables[run.phaseIndex]!;
  const half = packHalf(rules, size);
  const scale = timeScale(rules, run.tick);
  const store = run.enemies;
  let spawned = 0;
  for (let k = 0; k < size && store.aliveCount < store.capacity; k++) {
    if (scatterMember(run, pickType(table, run.rng.next()), Role.Sieger, c.portalX, c.portalY, half, scale) >= 0) spawned++;
  }
  if (spawned > 0) run.events.push(EventKind.PackSpawn, Role.Sieger, spawned, c.portalX, c.portalY, 0, 0);
}

function endPortal(run: Run, killed: boolean): void {
  const c = run.crises;
  const gold = killed ? run.data.rules.crises!.portal!.gold : 0;
  if (killed) {
    c.portalsClosed++;
    payAll(run, gold);
  } else {
    c.portalsFailed++;
  }
  run.events.push(EventKind.CrisisDone, CrisisKind.Portal, killed ? 1 : 0, c.portalX, c.portalY, c.portalGate, gold);
  c.portalSlot = -1;
  c.portalSpawn = -1;
  c.portalGate = -1;
}
