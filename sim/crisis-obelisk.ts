import { channelPressure } from "./crisis-channel";
import { TICKS_PER_SECOND } from "./constants";
import { CrisisKind, gateDir, gateDirX, gateDirY, payAll } from "./crisis-common";
import { Role } from "./enemies";
import { EventKind } from "./events";
import type { Run } from "./run";
import { packHalf, scatterMember, timeScale } from "./spawner";
import { nearestFree, pushX, pushY } from "./world-map/geometry";

/** Rune stones of an obelisk at most (one per gate). */
export const OBELISK_STONES = 3;
/** A stone is kept this far from obstacles. */
const STONE_RADIUS = 40;

/**
 * The obelisk (crisis step 7b, backlog item 19): a chance, not a threat. Rune stones stand outside on the gates' axes;
 * a living hero within `range` of one fills it in `seconds`; a lit stone calls `guards` heavies beside it. All lit
 * within `limitSeconds`: gold to every player and a blessing for `blessSeconds` (hero damage x `damage`, barricades
 * take x `barricadeTaken`). Not in time: the stones go dark, no penalty.
 */
export function startObelisk(run: Run): void {
  const c = run.crises;
  const rule = run.data.rules.crises!.obelisk!;
  c.obeliskActive = 1;
  c.obeliskStart = run.tick;
  c.stoneCount = Math.min(OBELISK_STONES, run.walls.count);
  for (let g = 0; g < c.stoneCount; g++) {
    gateDir(run, g);
    nearestFree(run.map, run.castle.x + gateDirX * rule.distance, run.castle.y + gateDirY * rule.distance, STONE_RADIUS);
    c.stoneX[g] = pushX;
    c.stoneY[g] = pushY;
    c.stoneFill[g] = 0;
    c.stoneLit[g] = 0;
  }
  run.events.push(EventKind.CrisisStart, CrisisKind.Obelisk, c.stoneCount, run.castle.x, run.castle.y, -1, 0);
}

/** Stones lit so far. */
export function stonesLit(run: Run): number {
  const c = run.crises;
  let n = 0;
  for (let k = 0; k < c.stoneCount; k++) n += c.stoneLit[k]!;
  return n;
}

/** Called from updateCrises: fills the stones heroes stand at, lights them, ends the obelisk. */
export function updateObelisk(run: Run): void {
  const c = run.crises;
  if (c.obeliskActive === 0) return;
  const rule = run.data.rules.crises!.obelisk!;
  const step = 1 / (rule.seconds * TICKS_PER_SECOND);
  for (let k = 0; k < c.stoneCount; k++) {
    if (c.stoneLit[k] === 1 || !heroAt(run, c.stoneX[k]!, c.stoneY[k]!, rule.range)) continue;
    channelPressure(run, CrisisKind.Obelisk, c.stoneX[k]!, c.stoneY[k]!);
    c.stoneFill[k] = Math.min(1, c.stoneFill[k]! + step);
    if (c.stoneFill[k]! < 1) continue;
    c.stoneLit[k] = 1;
    callGuards(run, c.stoneX[k]!, c.stoneY[k]!, rule.guards);
    run.events.push(EventKind.CrisisStep, CrisisKind.Obelisk, k, c.stoneX[k]!, c.stoneY[k]!, stonesLit(run), c.stoneCount);
  }
  if (stonesLit(run) === c.stoneCount) endObelisk(run, true);
  else if (run.tick - c.obeliskStart >= Math.round(rule.limitSeconds * TICKS_PER_SECOND)) endObelisk(run, false);
}

/** Seconds left to light the stones (0 when no obelisk). */
export function obeliskSecondsLeft(run: Run): number {
  const c = run.crises;
  if (c.obeliskActive === 0) return 0;
  const end = c.obeliskStart + Math.round(run.data.rules.crises!.obelisk!.limitSeconds * TICKS_PER_SECOND);
  return Math.max(0, (end - run.tick) / TICKS_PER_SECOND);
}

/** The blessing's hero damage factor (1 when none runs). */
export function blessingDamage(run: Run): number {
  return run.tick < run.crises.blessUntil ? run.data.rules.crises!.obelisk!.damage : 1;
}

/** The blessing's factor on damage to a barricade (1 when none runs). */
export function blessingBarricade(run: Run): number {
  return run.tick < run.crises.blessUntil ? run.data.rules.crises!.obelisk!.barricadeTaken : 1;
}

function heroAt(run: Run, x: number, y: number, range: number): boolean {
  for (let p = 0; p < run.players.length; p++) {
    const hero = run.players[p]!.hero;
    const dx = hero.x - x;
    const dy = hero.y - y;
    if (hero.hp > 0 && dx * dx + dy * dy <= range * range) return true;
  }
  return false;
}

function callGuards(run: Run, x: number, y: number, count: number): void {
  const { rules } = run.data;
  const store = run.enemies;
  const type = run.heavyTypes[run.phaseFaction[run.phaseIndex]!]!;
  const half = packHalf(rules, count);
  const scale = timeScale(rules, run.tick);
  let spawned = 0;
  for (let k = 0; k < count && store.aliveCount < store.capacity; k++) {
    if (scatterMember(run, type, Role.Hunter, x, y, half, scale) >= 0) spawned++;
  }
  if (spawned > 0) run.events.push(EventKind.PackSpawn, Role.Hunter, spawned, x, y, 0, 0);
}

function endObelisk(run: Run, done: boolean): void {
  const c = run.crises;
  const rule = run.data.rules.crises!.obelisk!;
  const gold = done ? rule.gold : 0;
  if (done) {
    c.obelisksDone++;
    payAll(run, gold);
    c.blessUntil = run.tick + Math.round(rule.blessSeconds * TICKS_PER_SECOND);
  } else {
    c.obelisksFailed++;
  }
  c.obeliskActive = 0;
  run.events.push(EventKind.CrisisDone, CrisisKind.Obelisk, done ? 1 : 0, run.castle.x, run.castle.y, -1, gold);
}
