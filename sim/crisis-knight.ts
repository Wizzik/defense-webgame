import { damageEnemy } from "./combat";
import { TICKS_PER_SECOND } from "./constants";
import { CrisisKind, gateDir, gateDirX, gateDirY, payAll } from "./crisis-common";
import { enemyDamageScale } from "./difficulty";
import { CrisisRole, Role } from "./enemies";
import { EventKind } from "./events";
import { PingKind } from "./input";
import type { Run } from "./run";
import { packHalf, scatterMember, timeScale } from "./spawner";

/** The lost knight's state: none, in chains, walking to his gate, saved (Guard: from 2026-12-06 a companion). */
export const KnightState = { None: 0, Chained: 1, Walking: 2, Guard: 3 } as const;
/** The knight's size for the captors' reach. */
export const KNIGHT_RADIUS = 30;
/** The guard stands this far inside his gate, towards the castle. */
const GUARD_INSIDE = 150;

/**
 * The lost knight (Petr 2026-12-05, backlog item 25): he stands in chains `distance` from the castle on gate `gate`'s
 * axis among `captors` of the phase's heavies (CrisisRole.Captor: they stand by him, sim/enemy-ai.ts). A hero within
 * `freeRange` frees him; then he walks to his gate while a hero escorts him, the captors hunt him and he strikes back.
 * At the gate he is saved and fights with the heroes like the companion for the rest of the run (updateAlly).
 */
export function startKnight(run: Run, gate: number): void {
  const c = run.crises;
  const { rules } = run.data;
  const rule = rules.crises!.knight!;
  gateDir(run, gate);
  const x = run.castle.x + gateDirX * rule.distance;
  const y = run.castle.y + gateDirY * rule.distance;
  c.knightState = KnightState.Chained;
  c.knightGate = gate;
  c.knightX = x;
  c.knightY = y;
  c.knightMaxHp = rule.hp * enemyDamageScale(run, timeScale(rules, run.tick));
  c.knightHp = c.knightMaxHp;
  c.knightStart = run.tick;
  c.knightNext = run.tick;
  c.knightEscorted = 0;
  const type = run.heavyTypes[run.phaseFaction[run.phaseIndex]!]!;
  const half = packHalf(rules, rule.captors);
  const scale = timeScale(rules, run.tick);
  const store = run.enemies;
  for (let k = 0; k < rule.captors && store.aliveCount < store.capacity; k++) {
    const slot = scatterMember(run, type, Role.Sieger, x, y, half, scale);
    if (slot >= 0) store.crisis[slot] = CrisisRole.Captor;
  }
  run.events.push(EventKind.CrisisStart, CrisisKind.Captive, 0, x, y, gate, 0);
}

/** Is the knight's crisis running (in chains or walking)? */
export function knightBusy(run: Run): boolean {
  const s = run.crises.knightState;
  return s === KnightState.Chained || s === KnightState.Walking;
}

/** Captors stand still while the knight is in chains. */
export function captorsHold(run: Run): boolean {
  return run.crises.knightState === KnightState.Chained;
}

/** A captor hits the walking knight (nothing while a player's shield runs); at 0 hp he falls. */
export function damageKnight(run: Run, amount: number): void {
  const c = run.crises;
  if (c.knightState !== KnightState.Walking) return;
  for (let p = 0; p < run.players.length; p++) if (run.players[p]!.shieldTicks > 0) return;
  c.knightHp = Math.max(0, c.knightHp - amount);
}

/** Called from updateCrises: frees, walks and ends the knight; the guard strikes for the rest of the run. */
export function updateKnight(run: Run): void {
  const c = run.crises;
  const s = c.knightState;
  if (s === KnightState.None) return;
  const rule = run.data.rules.crises!.knight!;
  if (s === KnightState.Guard) {
    updateAlly(run);
    strike(run, rule.guard.everySeconds, rule.guard.range, rule.guard.share);
    return;
  }
  if (s === KnightState.Chained) {
    if (heroWithin(run, c.knightX, c.knightY, rule.freeRange)) {
      c.knightState = KnightState.Walking;
      run.events.push(EventKind.CrisisStep, CrisisKind.Captive, 1, c.knightX, c.knightY, c.knightGate, 0);
    } else if (run.tick - c.knightStart >= Math.round(rule.limitSeconds * TICKS_PER_SECOND)) {
      endKnight(run, false);
    }
    return;
  }
  if (c.knightHp <= 0) {
    endKnight(run, false);
    return;
  }
  c.knightEscorted = heroWithin(run, c.knightX, c.knightY, rule.escortRange) ? 1 : 0;
  const gx = run.walls.x[c.knightGate]!;
  const gy = run.walls.y[c.knightGate]!;
  const dx = gx - c.knightX;
  const dy = gy - c.knightY;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d <= rule.arriveRange) {
    endKnight(run, true);
    return;
  }
  if (c.knightEscorted === 1) {
    const move = Math.min(rule.speed / TICKS_PER_SECOND, d - rule.arriveRange + 1);
    c.knightX += (dx / d) * move;
    c.knightY += (dy / d) * move;
  }
  strike(run, rule.everySeconds, rule.range, rule.share);
}

/**
 * The saved knight as a companion (Petr 2026-12-06): his anchor is the humans' live ping (Retreat: the castle) or the
 * nearest living hero; he walks at guard.speed to the nearest enemy within guard.fightRadius of the anchor (not on a
 * Retreat), else back within guard.follow of the anchor. Without guard.speed he stands at his gate.
 */
function updateAlly(run: Run): void {
  const c = run.crises;
  const guard = run.data.rules.crises!.knight!.guard;
  if (guard.speed === undefined) return;
  const follow = guard.follow ?? 200;
  const fight = guard.fightRadius ?? 500;
  let ax = run.castle.x;
  let ay = run.castle.y;
  const ordered = c.knightOrderKind !== PingKind.None && c.knightOrderKind !== PingKind.Danger && run.tick < c.knightOrderUntil;
  const retreat = ordered && c.knightOrderKind === PingKind.Retreat;
  if (ordered && !retreat) {
    ax = c.knightOrderX;
    ay = c.knightOrderY;
  } else if (!ordered) {
    let best = Infinity;
    for (let p = 0; p < run.players.length; p++) {
      const hero = run.players[p]!.hero;
      if (hero.hp <= 0) continue;
      const dx = hero.x - c.knightX;
      const dy = hero.y - c.knightY;
      const d = dx * dx + dy * dy;
      if (d < best) {
        best = d;
        ax = hero.x;
        ay = hero.y;
      }
    }
  }
  let tx = ax;
  let ty = ay;
  let stop = follow;
  if (!retreat) {
    const e = run.enemies;
    let bestSq = fight * fight;
    for (let i = 0; i < e.capacity; i++) {
      if (e.alive[i] === 0) continue;
      const dx = e.x[i]! - ax;
      const dy = e.y[i]! - ay;
      const sq = dx * dx + dy * dy;
      if (sq <= bestSq) {
        bestSq = sq;
        tx = e.x[i]!;
        ty = e.y[i]!;
        stop = guard.range * 0.6;
      }
    }
  }
  const dx = tx - c.knightX;
  const dy = ty - c.knightY;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d <= stop || d < 1) return;
  const move = Math.min(guard.speed / TICKS_PER_SECOND, d - stop);
  c.knightX += (dx / d) * move;
  c.knightY += (dy / d) * move;
}

/** Every `everySeconds` the nearest enemy within `range` of the knight loses `share` of its max hp (a boss bossShare). */
function strike(run: Run, everySeconds: number, range: number, share: number): void {
  const c = run.crises;
  if (run.tick < c.knightNext) return;
  const e = run.enemies;
  let best = -1;
  let bestSq = range * range;
  for (let i = 0; i < e.capacity; i++) {
    if (e.alive[i] === 0) continue;
    const dx = e.x[i]! - c.knightX;
    const dy = e.y[i]! - c.knightY;
    const sq = dx * dx + dy * dy;
    if (sq <= bestSq) {
      bestSq = sq;
      best = i;
    }
  }
  if (best < 0) return;
  c.knightNext = run.tick + Math.round(everySeconds * TICKS_PER_SECOND);
  const boss = run.isBoss[e.type[best]!] === 1;
  const rule = run.data.rules.crises!.knight!;
  c.knightStrikes++;
  damageEnemy(run, best, e.maxHp[best]! * (boss ? rule.bossShare : share), 2);
}

function heroWithin(run: Run, x: number, y: number, range: number): boolean {
  for (let p = 0; p < run.players.length; p++) {
    const hero = run.players[p]!.hero;
    const dx = hero.x - x;
    const dy = hero.y - y;
    if (hero.hp > 0 && dx * dx + dy * dy <= range * range) return true;
  }
  return false;
}

function endKnight(run: Run, saved: boolean): void {
  const c = run.crises;
  const gold = saved ? run.data.rules.crises!.knight!.gold : 0;
  const g = c.knightGate;
  const x = c.knightX;
  const y = c.knightY;
  if (saved) {
    c.knightsSaved++;
    payAll(run, gold);
    // the guard stands just inside his gate
    gateDir(run, g);
    c.knightX = run.walls.x[g]! - gateDirX * GUARD_INSIDE;
    c.knightY = run.walls.y[g]! - gateDirY * GUARD_INSIDE;
    c.knightState = KnightState.Guard;
  } else {
    c.knightsLost++;
    c.knightState = KnightState.None;
    c.knightGate = -1;
  }
  c.knightEscorted = 0;
  const e = run.enemies;
  for (let i = 0; i < e.capacity; i++) if (e.crisis[i] === CrisisRole.Captor) e.crisis[i] = CrisisRole.None;
  run.events.push(EventKind.CrisisDone, CrisisKind.Captive, saved ? 1 : 0, x, y, g, gold);
}
