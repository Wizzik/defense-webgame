import { damageCastle } from "./combat";
import { HitWay } from "./death-cause";
import { CrisisKind, payAll } from "./crisis-common";
import { CrisisRole, Role } from "./enemies";
import { EventKind } from "./events";
import type { Run } from "./run";
import { packHalf, scatterMember, timeScale } from "./spawner";
import { pickType } from "./spawn-tables";
import { damageBarricade } from "./walls";

/** Saboteurs on the field at most: two groups (rules.crises.saboteurs.group each, capped here). */
export const SABOTEUR_SLOTS = 12;

/**
 * Saboteurs (crisis step 7, backlog item 5): two groups of the phase's common foot, tougher and faster, each going for
 * its gate's barricade (the castle once it is broken); they ignore the heroes. One that reaches its target blows up
 * (the barricade loses `blast` of its max hp, the castle `castleBlast`) and is gone without a kill. When all are gone
 * the crisis ends: done (gold to every player) when none blew up.
 */
export function startSaboteurs(run: Run, gateA: number, gateB: number): void {
  const c = run.crises;
  const { rules } = run.data;
  const rule = rules.crises!.saboteurs!;
  const store = run.enemies;
  const table = run.phaseTables[run.phaseIndex]!;
  const group = Math.min(rule.group, SABOTEUR_SLOTS / 2);
  c.sabCount = 0;
  c.sabBlown = 0;
  c.sabActive = 1;
  c.sabGateA = gateA;
  c.sabGateB = gateB;
  const half = packHalf(rules, group);
  const scale = timeScale(rules, run.tick);
  for (const gate of [gateA, gateB]) {
    const dx = run.walls.x[gate]! - run.castle.x;
    const dy = run.walls.y[gate]! - run.castle.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    const cx = run.castle.x + (dx / d) * rules.arena.spawn.radius;
    const cy = run.castle.y + (dy / d) * rules.arena.spawn.radius;
    for (let k = 0; k < group && store.aliveCount < store.capacity; k++) {
      const type = pickType(table, run.rng.next());
      const slot = scatterMember(run, type, Role.Sieger, cx, cy, half, scale);
      if (slot < 0) continue;
      // scatterMember spawned it at the time's hp scale already; saboteurs are hpScale tougher
      store.hp[slot] = store.hp[slot]! * rule.hpScale;
      store.maxHp[slot] = store.hp[slot]!;
      store.crisis[slot] = CrisisRole.Saboteur;
      store.crisisGate[slot] = gate;
      c.sabSlots[c.sabCount] = slot;
      c.sabSpawn[c.sabCount] = run.tick;
      c.sabCount++;
    }
    run.events.push(EventKind.CrisisStart, CrisisKind.Saboteurs, group, cx, cy, gate, 0);
  }
}

/**
 * The saboteur in slot `i` reached its target: the barricade `barricade` (or the castle when -1) takes the blast, and
 * the saboteur is gone without a kill.
 */
export function saboteurBlast(run: Run, i: number, barricade: number): void {
  const c = run.crises;
  const rule = run.data.rules.crises!.saboteurs!;
  const e = run.enemies;
  if (barricade >= 0) damageBarricade(run, barricade, run.walls.maxHp * rule.blast, i);
  else damageCastle(run, rule.castleBlast, i, HitWay.Blast);
  run.events.push(EventKind.CrisisBlast, CrisisKind.Saboteurs, i, e.x[i]!, e.y[i]!, barricade, 0);
  for (let k = 0; k < c.sabCount; k++) {
    if (c.sabSlots[k] === i) {
      c.sabSlots[k] = -1;
      c.sabBlown++;
    }
  }
  e.kill(i);
}

/** Saboteurs still on the field. */
export function saboteursLeft(run: Run): number {
  const c = run.crises;
  const e = run.enemies;
  let left = 0;
  for (let k = 0; k < c.sabCount; k++) {
    const slot = c.sabSlots[k]!;
    if (slot >= 0 && e.alive[slot] === 1 && e.spawnTick[slot] === c.sabSpawn[k]) left++;
  }
  return left;
}

/** Ends the saboteurs once none is left: done (gold to every player) when none blew up. */
export function followSaboteurs(run: Run): void {
  const c = run.crises;
  if (c.sabActive === 0 || saboteursLeft(run) > 0) return;
  const ok = c.sabBlown === 0;
  const gold = ok ? run.data.rules.crises!.saboteurs!.gold : 0;
  if (ok) {
    c.saboteursStopped++;
    payAll(run, gold);
  } else {
    c.saboteursFailed++;
  }
  c.sabActive = 0;
  c.sabCount = 0;
  const g = c.sabGateA;
  run.events.push(EventKind.CrisisDone, CrisisKind.Saboteurs, ok ? 1 : 0, run.walls.x[g]!, run.walls.y[g]!, g, gold);
}
