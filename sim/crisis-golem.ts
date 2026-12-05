import { enemyDamageScale, enemyHp } from "./difficulty";
import { TICKS_PER_SECOND } from "./constants";
import { CrisisKind, gateDir, gateDirX, gateDirY, payAll, standingAlive } from "./crisis-common";
import { CrisisRole, Role } from "./enemies";
import { EventKind } from "./events";
import type { Run } from "./run";
import { timeScale } from "./spawner";
import { nearestFree, pushX, pushY } from "./world-map/geometry";

/** The golem's runes: one on each side of its gate's axis (they reuse the obelisk's stone arrays). */
export const GOLEM_RUNES = 2;
/** A rune is kept this far from obstacles. */
const RUNE_RADIUS = 40;

/**
 * The golem (Petr 2026-12-05, backlog item 12): the phase faction's elite, `hpScale` x its hp, wakes on the spawn ring
 * on gate `gate`'s axis and walks slowly to that gate's barricade, then to the castle (sim/enemy-ai.ts). Two runes
 * stand inside its path; lighting both cracks its stone skin for a while. Only one crisis runs at a time, so the runes
 * use the obelisk's stone arrays (and its view).
 */
export function startGolem(run: Run, gate: number): void {
  const c = run.crises;
  const { rules } = run.data;
  const rule = rules.crises!.golem!;
  const store = run.enemies;
  if (store.aliveCount >= store.capacity) return;
  gateDir(run, gate);
  const dx = gateDirX;
  const dy = gateDirY;
  const x = run.castle.x + dx * rules.arena.spawn.radius;
  const y = run.castle.y + dy * rules.arena.spawn.radius;
  const type = run.eliteTypes[run.phaseFaction[run.phaseIndex]!]!;
  const scale = timeScale(rules, run.tick);
  const slot = store.spawn(type, Role.Sieger, x, y, enemyHp(run, type, scale) * rule.hpScale, enemyDamageScale(run, scale), run.tick);
  if (slot < 0) return;
  store.crisis[slot] = CrisisRole.Golem;
  store.crisisGate[slot] = gate;
  run.stats.spawned++;
  c.golemSlot = slot;
  c.golemSpawn = run.tick;
  c.golemGate = gate;
  c.golemX = x;
  c.golemY = y;
  c.crackUntil = -1;
  // the runes: at runeDistance on the axis, runeSide to the left and to the right of it
  c.stoneCount = GOLEM_RUNES;
  for (let k = 0; k < GOLEM_RUNES; k++) {
    const side = k === 0 ? rule.runeSide : -rule.runeSide;
    nearestFree(run.map, run.castle.x + dx * rule.runeDistance - dy * side, run.castle.y + dy * rule.runeDistance + dx * side, RUNE_RADIUS);
    c.stoneX[k] = pushX;
    c.stoneY[k] = pushY;
    c.stoneFill[k] = 0;
    c.stoneLit[k] = 0;
  }
  run.events.push(EventKind.CrisisStart, CrisisKind.Golem, slot, x, y, gate, 0);
}

/** Is the golem cracked now (its runes lit, crackSeconds not over)? */
export function golemCracked(run: Run): boolean {
  return run.tick < run.crises.crackUntil;
}

/** The factor on damage to enemy `slot`: the golem's stone skin or its crack; 1 for every other enemy. */
export function golemTaken(run: Run, slot: number): number {
  const c = run.crises;
  if (slot !== c.golemSlot || run.enemies.crisis[slot] !== CrisisRole.Golem) return 1;
  const rule = run.data.rules.crises!.golem!;
  return golemCracked(run) ? rule.crackedTaken : rule.armoredTaken;
}

/** Runes lit now. */
export function runesLit(run: Run): number {
  const c = run.crises;
  return c.golemSlot < 0 ? 0 : c.stoneLit[0]! + c.stoneLit[1]!;
}

/** Called from updateCrises: fills the runes, cracks the golem, ends the crisis when the golem fell. */
export function updateGolem(run: Run): void {
  const c = run.crises;
  if (c.golemSlot < 0) return;
  const rule = run.data.rules.crises!.golem!;
  if (!standingAlive(run, c.golemSlot, c.golemSpawn)) {
    endGolem(run, run.enemies.hp[c.golemSlot]! <= 0);
    return;
  }
  c.golemX = run.enemies.x[c.golemSlot]!;
  c.golemY = run.enemies.y[c.golemSlot]!;
  if (golemCracked(run)) return;
  if (c.crackUntil >= 0) {
    // the crack closed: the runes go dark and can be lit again
    c.crackUntil = -1;
    for (let k = 0; k < GOLEM_RUNES; k++) {
      c.stoneFill[k] = 0;
      c.stoneLit[k] = 0;
    }
    run.events.push(EventKind.CrisisStep, CrisisKind.Golem, -1, c.golemX, c.golemY, 0, GOLEM_RUNES);
  }
  const step = 1 / (rule.runeSeconds * TICKS_PER_SECOND);
  for (let k = 0; k < GOLEM_RUNES; k++) {
    if (c.stoneLit[k] === 1 || !heroNear(run, c.stoneX[k]!, c.stoneY[k]!, rule.runeRange)) continue;
    c.stoneFill[k] = Math.min(1, c.stoneFill[k]! + step);
    if (c.stoneFill[k]! < 1) continue;
    c.stoneLit[k] = 1;
    run.events.push(EventKind.CrisisStep, CrisisKind.Golem, k, c.stoneX[k]!, c.stoneY[k]!, runesLit(run), GOLEM_RUNES);
  }
  if (runesLit(run) === GOLEM_RUNES) {
    c.crackUntil = run.tick + Math.round(rule.crackSeconds * TICKS_PER_SECOND);
    run.events.push(EventKind.CrisisStep, CrisisKind.Golem, GOLEM_RUNES, c.golemX, c.golemY, GOLEM_RUNES, GOLEM_RUNES);
  }
}

function heroNear(run: Run, x: number, y: number, range: number): boolean {
  for (let p = 0; p < run.players.length; p++) {
    const hero = run.players[p]!.hero;
    const dx = hero.x - x;
    const dy = hero.y - y;
    if (hero.hp > 0 && dx * dx + dy * dy <= range * range) return true;
  }
  return false;
}

function endGolem(run: Run, killed: boolean): void {
  const c = run.crises;
  const gold = killed ? run.data.rules.crises!.golem!.gold : 0;
  if (killed) {
    c.golemsKilled++;
    payAll(run, gold);
  }
  run.events.push(EventKind.CrisisDone, CrisisKind.Golem, killed ? 1 : 0, c.golemX, c.golemY, c.golemGate, gold);
  c.golemSlot = -1;
  c.golemSpawn = -1;
  c.golemGate = -1;
  c.crackUntil = -1;
  c.stoneCount = 0;
}
