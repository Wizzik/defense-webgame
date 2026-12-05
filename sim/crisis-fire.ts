import { damageHero, heroDamageScale, HeroHitSource } from "./combat";
import { TICKS_PER_SECOND } from "./constants";
import { CrisisKind, gateDir, gateDirX, gateDirY, payAll } from "./crisis-common";
import { Role } from "./enemies";
import { EventKind } from "./events";
import type { Run } from "./run";
import { packHalf, scatterMember, timeScale } from "./spawner";
import { barricadeMaxHp, damageBarricade } from "./walls";
import { nearestFree, pushX, pushY } from "./world-map/geometry";

/** Fire patches of one fire at most. */
export const FIRE_PATCHES = 8;
/** The well is kept this far from obstacles. */
const WELL_RADIUS = 40;

/**
 * The forest fire (Petr 2026-12-05, backlog item 10): a front of `patches` fire patches `distance` from the castle on
 * gate `gate`'s axis creeps straight to that gate's wall; a pack of the phase's heavies comes with it. A hero standing
 * in a patch beats it out (and burns); the well inside the wall (the obelisk's stone 0: one crisis runs at a time)
 * puts out every patch once filled. A patch that reaches the wall burns the barricade and every player's gold.
 */
export function startFire(run: Run, gate: number): void {
  const c = run.crises;
  const { rules } = run.data;
  const rule = rules.crises!.fire!;
  gateDir(run, gate);
  const dx = gateDirX;
  const dy = gateDirY;
  const n = Math.min(FIRE_PATCHES, rule.patches);
  c.fireActive = 1;
  c.fireGate = gate;
  c.fireCount = n;
  c.fireReached = 0;
  for (let k = 0; k < n; k++) {
    // across the way: the gate's direction turned a quarter
    const side = (k - (n - 1) / 2) * rule.spacing;
    c.fireX[k] = run.castle.x + dx * rule.distance - dy * side;
    c.fireY[k] = run.castle.y + dy * rule.distance + dx * side;
    c.fireFill[k] = 0;
    c.fireOn[k] = 1;
  }
  nearestFree(run.map, run.castle.x + dx * rule.wellDistance, run.castle.y + dy * rule.wellDistance, WELL_RADIUS);
  c.stoneCount = 1;
  c.stoneX[0] = pushX;
  c.stoneY[0] = pushY;
  c.stoneFill[0] = 0;
  c.stoneLit[0] = 0;
  // the enemies using the chaos: common siegers just behind the front
  const px = run.castle.x + dx * (rule.distance + rule.spacing);
  const py = run.castle.y + dy * (rule.distance + rule.spacing);
  const type = run.heavyTypes[run.phaseFaction[run.phaseIndex]!]!;
  const half = packHalf(rules, rule.pack);
  const scale = timeScale(rules, run.tick);
  const store = run.enemies;
  for (let k = 0; k < rule.pack && store.aliveCount < store.capacity; k++) scatterMember(run, type, Role.Sieger, px, py, half, scale);
  run.events.push(EventKind.CrisisStart, CrisisKind.Fire, n, c.fireX[0]!, c.fireY[0]!, gate, 0);
}

/** Fire patches still burning. */
export function firesBurning(run: Run): number {
  const c = run.crises;
  let n = 0;
  for (let k = 0; k < c.fireCount; k++) n += c.fireOn[k]!;
  return n;
}

/** Called from updateCrises: the front creeps, heroes burn and beat it out, the well, the wall; ends when none burns. */
export function updateFire(run: Run): void {
  const c = run.crises;
  if (c.fireActive === 0) return;
  const rule = run.data.rules.crises!.fire!;
  const gate = c.fireGate;
  gateDir(run, gate);
  const dx = gateDirX;
  const dy = gateDirY;
  const wall = (run.walls.x[gate]! - run.castle.x) * dx + (run.walls.y[gate]! - run.castle.y) * dy;
  const step = rule.speed / TICKS_PER_SECOND;
  const douse = 1 / (rule.douseSeconds * TICKS_PER_SECOND);
  const r2 = rule.radius * rule.radius;
  for (let k = 0; k < c.fireCount; k++) {
    if (c.fireOn[k] === 0) continue;
    c.fireX[k] = c.fireX[k]! - dx * step;
    c.fireY[k] = c.fireY[k]! - dy * step;
    const along = (c.fireX[k]! - run.castle.x) * dx + (c.fireY[k]! - run.castle.y) * dy;
    if (along <= wall) {
      reachWall(run, k);
      continue;
    }
    // heroes inside burn and beat it out
    let inside = false;
    for (let p = 0; p < run.players.length; p++) {
      run.current = p;
      const hero = run.hero;
      const hx = hero.x - c.fireX[k]!;
      const hy = hero.y - c.fireY[k]!;
      if (hero.hp <= 0 || hx * hx + hy * hy > r2) continue;
      inside = true;
      damageHero(run, (rule.burnShare * hero.stats.maxHp) / TICKS_PER_SECOND / heroDamageScale(run), -1, HeroHitSource.Fire);
    }
    run.current = 0;
    if (!inside) continue;
    c.fireFill[k] = Math.min(1, c.fireFill[k]! + douse);
    if (c.fireFill[k]! >= 1) {
      c.fireOn[k] = 0;
      run.events.push(EventKind.CrisisStep, CrisisKind.Fire, k, c.fireX[k]!, c.fireY[k]!, firesBurning(run), c.fireCount);
    }
  }
  // the well: filled once, it puts out every patch
  if (c.stoneLit[0] === 0 && heroWithin(run, c.stoneX[0]!, c.stoneY[0]!, rule.wellRange)) {
    c.stoneFill[0] = Math.min(1, c.stoneFill[0]! + 1 / (rule.wellSeconds * TICKS_PER_SECOND));
    if (c.stoneFill[0]! >= 1) {
      c.stoneLit[0] = 1;
      for (let k = 0; k < c.fireCount; k++) c.fireOn[k] = 0;
      run.events.push(EventKind.CrisisStep, CrisisKind.Fire, -1, c.stoneX[0]!, c.stoneY[0]!, 0, c.fireCount);
    }
  }
  if (firesBurning(run) === 0) endFire(run);
}

/** Patch `k` reached the wall: the barricade and every player's gold burn. */
function reachWall(run: Run, k: number): void {
  const c = run.crises;
  const rule = run.data.rules.crises!.fire!;
  c.fireOn[k] = 0;
  c.fireReached++;
  damageBarricade(run, c.fireGate, rule.barricadeShare * barricadeMaxHp(run, c.fireGate), -1);
  for (let p = 0; p < run.players.length; p++) {
    const player = run.players[p]!;
    player.gold = Math.max(0, player.gold - rule.goldLoss);
  }
  run.events.push(EventKind.CrisisBlast, CrisisKind.Fire, k, c.fireX[k]!, c.fireY[k]!, c.fireGate, rule.goldLoss);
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

function endFire(run: Run): void {
  const c = run.crises;
  const done = c.fireReached === 0;
  const gold = done ? run.data.rules.crises!.fire!.gold : 0;
  if (done) {
    c.firesDone++;
    payAll(run, gold);
  } else {
    c.firesFailed++;
  }
  const g = c.fireGate;
  run.events.push(EventKind.CrisisDone, CrisisKind.Fire, done ? 1 : 0, run.walls.x[g]!, run.walls.y[g]!, g, gold);
  c.fireActive = 0;
  c.fireGate = -1;
  c.stoneCount = 0;
}
