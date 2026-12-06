import { channelPressure } from "./crisis-channel";
import { damageHero, heroDamageScale, HeroHitSource } from "./combat";
import { TICKS_PER_SECOND } from "./constants";
import { CrisisKind, gateDir, gateDirX, gateDirY, payAll } from "./crisis-common";
import { Role } from "./enemies";
import { EventKind } from "./events";
import type { Run } from "./run";
import { packHalf, scatterMember, timeScale } from "./spawner";
import { barricadeMaxHp, damageBarricade, wallReach } from "./walls";
import { nearestFree, pushX, pushY } from "./world-map/geometry";
import { IslandKind } from "./world-map/map";

/** Fire patches of one fire at most. */
export const FIRE_PATCHES = 8;
/** The well is kept this far from obstacles. */
const WELL_RADIUS = 40;

/**
 * Draws where the next fire breaks out (at its warning; Petr 2026-12-05: "k lesům, víc dozadu, mimo směr bran,
 * náhodně"): a trees island `minDistance`..`maxDistance` from the castle whose direction keeps off every gate's axis
 * (dot below `gateAvoid`), else a random direction off the gates at the middle distance; the well's side at random.
 * Returns the gate nearest to it (its barricade burns, the news names it).
 */
export function drawFire(run: Run): number {
  const c = run.crises;
  const rule = run.data.rules.crises!.fire!;
  const map = run.map;
  let n = 0;
  for (let i = 0; i < map.islandCount; i++) if (fireIsland(run, i)) n++;
  let x = 0;
  let y = 0;
  let d = (rule.minDistance + rule.maxDistance) / 2;
  if (n > 0) {
    let k = run.rng.int(n);
    for (let i = 0; i < map.islandCount; i++) {
      if (!fireIsland(run, i) || k-- > 0) continue;
      x = map.islandX[i]! - run.castle.x;
      y = map.islandY[i]! - run.castle.y;
      const r = Math.sqrt(x * x + y * y);
      x /= r;
      y /= r;
      d = r;
      break;
    }
  } else {
    for (let tries = 0; tries < 64; tries++) {
      const rx = run.rng.next() * 2 - 1;
      const ry = run.rng.next() * 2 - 1;
      const r = Math.sqrt(rx * rx + ry * ry);
      if (r < 0.2 || r > 1) continue;
      x = rx / r;
      y = ry / r;
      if (offGates(run, x, y)) break;
    }
  }
  c.fireDirX = x;
  c.fireDirY = y;
  c.fireStart = d;
  c.fireSide = run.rng.next() < 0.5 ? 1 : -1;
  let best = 0;
  let bestDot = -2;
  for (let g = 0; g < run.walls.count; g++) {
    gateDir(run, g);
    const dot = gateDirX * x + gateDirY * y;
    if (dot > bestDot) {
      bestDot = dot;
      best = g;
    }
  }
  return best;
}

/** Can the fire break out on island `i`: trees, in the distance band, off the gates' axes? */
function fireIsland(run: Run, i: number): boolean {
  const map = run.map;
  const rule = run.data.rules.crises!.fire!;
  if (map.islandKind[i] !== IslandKind.Trees) return false;
  const x = map.islandX[i]! - run.castle.x;
  const y = map.islandY[i]! - run.castle.y;
  const r = Math.sqrt(x * x + y * y);
  return r >= rule.minDistance && r <= rule.maxDistance && offGates(run, x / r, y / r);
}

function offGates(run: Run, x: number, y: number): boolean {
  const avoid = run.data.rules.crises!.fire!.gateAvoid;
  for (let g = 0; g < run.walls.count; g++) {
    gateDir(run, g);
    if (gateDirX * x + gateDirY * y > avoid) return false;
  }
  return true;
}

/** Where the drawn fire's warning stands: its start. */
export function fireStartX(run: Run): number {
  return run.castle.x + run.crises.fireDirX * run.crises.fireStart;
}
export function fireStartY(run: Run): number {
  return run.castle.y + run.crises.fireDirY * run.crises.fireStart;
}

/**
 * The forest fire (Petr 2026-12-05, backlog item 10): a front of `patches` fire patches at the drawn start (drawFire)
 * creeps straight to the castle's ring wall; a pack of the phase's heavies comes with it. A hero standing in a patch
 * beats it out (and burns); the well outside between the fire and the wall (the obelisk's stone 0: one crisis runs at
 * a time) puts out every patch once filled. A patch that reaches the wall burns gate `gate`'s barricade (the nearest)
 * and every player's gold.
 */
export function startFire(run: Run, gate: number): void {
  const c = run.crises;
  const { rules } = run.data;
  const rule = rules.crises!.fire!;
  const dx = c.fireDirX;
  const dy = c.fireDirY;
  const n = Math.min(FIRE_PATCHES, rule.patches);
  c.fireActive = 1;
  c.fireGate = gate;
  c.fireCount = n;
  c.fireReached = 0;
  for (let k = 0; k < n; k++) {
    // across the way: the direction turned a quarter
    const side = (k - (n - 1) / 2) * rule.spacing;
    c.fireX[k] = run.castle.x + dx * c.fireStart - dy * side;
    c.fireY[k] = run.castle.y + dy * c.fireStart + dx * side;
    c.fireFill[k] = 0;
    c.fireOn[k] = 1;
  }
  const side = c.fireSide * rule.wellSide;
  nearestFree(run.map, run.castle.x + dx * rule.wellDistance - dy * side, run.castle.y + dy * rule.wellDistance + dx * side, WELL_RADIUS);
  c.stoneCount = 1;
  c.stoneX[0] = pushX;
  c.stoneY[0] = pushY;
  c.stoneFill[0] = 0;
  c.stoneLit[0] = 0;
  // the enemies using the chaos: common siegers just behind the front
  const px = run.castle.x + dx * (c.fireStart + rule.spacing);
  const py = run.castle.y + dy * (c.fireStart + rule.spacing);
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

/** Called from updateCrises: the front creeps to the wall, heroes burn and beat it out, the well, the wall; ends when none burns. */
export function updateFire(run: Run): void {
  const c = run.crises;
  if (c.fireActive === 0) return;
  const rule = run.data.rules.crises!.fire!;
  const dx = c.fireDirX;
  const dy = c.fireDirY;
  const wall = wallReach(run, dx, dy) + rule.wallMargin;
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
    channelPressure(run, CrisisKind.Fire, c.stoneX[0]!, c.stoneY[0]!);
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
