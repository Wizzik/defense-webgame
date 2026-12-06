import { barricadeDistance, barricadeMaxHp } from "./walls";
import { workersCost, workersTime } from "./crisis-refugees";
import type { GameData } from "../data/schema";
import { TICKS_PER_SECOND } from "./constants";
import { EventKind } from "./events";
import { InputAction, inputTower, type TickInput, TowerKind } from "./input";
import type { Run } from "./run";

/**
 * The job of a site: none, a repair of its barricade, a tower of a TowerKind (1-3), an upgrade of the built tower
 * (BuildJob.Upgrade + a TowerUpgrade, crisis step 8), or an upgrade of the barricade (Fortify, Petr 2026-12-05).
 */
export const BuildJob = { None: -1, Repair: 0, Upgrade: 10, Fortify: 20 } as const;

/** A tower's upgrades (crisis step 8): the tower keys at a built tower pick one. */
export const TowerUpgrade = { Power: 1, Speed: 2, Special: 3 } as const;

/**
 * Building at the ring wall (crisis step 4, rules.build): every gate has two sites, its barricade (site g) and a
 * tower spot beside it (site gates + g). A hero starts a job with an input bit and pays its whole price at once; the
 * job advances only while a living hero stands at the site (faster with more heroes, rules.build.teamSpeed), stops
 * when nobody is there and decays after `decayAfterSeconds` alone. One job per site at a time, so a second press
 * never pays twice. A finished repair gives the barricade its full hp; a finished tower stays for the run.
 */
export class BuildState {
  readonly gates: number;
  /** Tower spots (map.castleWall.towerSpots; crisis step 8c: on the diagonals between the gates, not one per gate). */
  readonly spots: number;
  /** Sites: the gates' barricades (0..gates-1), then the tower spots (gates..gates+spots-1). */
  readonly sites: number;
  /** The tower spots. */
  readonly spotX: Float64Array;
  readonly spotY: Float64Array;
  /** Per site: the running job (BuildJob.None, BuildJob.Repair or a TowerKind). */
  readonly job: Int8Array;
  /** Per site: the share of the job done, 0..1. */
  readonly progress: Float64Array;
  /** Per site: the steps the job takes for one hero. */
  readonly needTicks: Float64Array;
  /** Per site: steps since a hero last stood there. */
  readonly idleTicks: Int32Array;
  /** Per site: the player who paid the job, -1 for none. */
  readonly payer: Int8Array;
  /** Per site: living heroes there in the last step (the client shows it). */
  readonly workers: Uint8Array;
  /** Per spot: the tower built there (TowerKind, 0 none). */
  readonly tower: Uint8Array;
  /** Per spot and TowerUpgrade: the level of that upgrade (index g x 3 + option - 1; Petr: up to 5 in all). */
  readonly towerUps: Uint8Array;
  /** Per spot: steps until its tower shoots again. */
  readonly towerCooldown: Int32Array;
  /** Repairs finished in the run (sim:run reports it). */
  repairsDone = 0;

  constructor(data: GameData, world: number) {
    const ring = data.worlds[world - 1]!.map.castleWall;
    const spots = ring?.towerSpots ?? [];
    this.gates = ring?.gates.length ?? 0;
    this.spots = spots.length;
    this.sites = this.gates + this.spots;
    this.spotX = Float64Array.from(spots, (s) => s[0]);
    this.spotY = Float64Array.from(spots, (s) => s[1]);
    this.job = new Int8Array(this.sites).fill(BuildJob.None);
    this.progress = new Float64Array(this.sites);
    this.needTicks = new Float64Array(this.sites);
    this.idleTicks = new Int32Array(this.sites);
    this.payer = new Int8Array(this.sites).fill(-1);
    this.workers = new Uint8Array(this.sites);
    this.tower = new Uint8Array(this.spots);
    this.towerCooldown = new Int32Array(this.spots);
    this.towerUps = new Uint8Array(this.spots * 3);
  }
}

/** Centre of site `s`. */
export function siteX(run: Run, s: number): number {
  const b = run.build;
  return s < b.gates ? run.walls.x[s]! : b.spotX[s - b.gates]!;
}

export function siteY(run: Run, s: number): number {
  const b = run.build;
  return s < b.gates ? run.walls.y[s]! : b.spotY[s - b.gates]!;
}

/** A hero stands at site `s` when his centre is within the site's radius + rules.build.reachMargin of its centre. */
export function siteReach(run: Run, s: number): number {
  const rule = run.data.rules.build;
  return (s < run.build.gates ? run.walls.radius : rule.spotRadius) + rule.reachMargin;
}

function atSite(run: Run, s: number, x: number, y: number): boolean {
  // a barricade's site runs along the palisade across its gate (crisis step 8b)
  if (s < run.build.gates) return barricadeDistance(run, s, x, y) <= siteReach(run, s);
  const dx = x - siteX(run, s);
  const dy = y - siteY(run, s);
  const r = siteReach(run, s);
  return dx * dx + dy * dy <= r * r;
}

/** The share of barricade `g`'s max hp it misses. */
function missingShare(run: Run, g: number): number {
  const max = barricadeMaxHp(run, g);
  return (max - run.walls.hp[g]!) / max;
}

/**
 * The price of barricade `g`'s next upgrade (Petr 2026-12-05), 0 when it is broken, at its top level or the rules
 * have none.
 */
export function fortifyPrice(run: Run, g: number): number {
  const rule = run.data.rules.build.barricadeUpgrades;
  const level = run.walls.level[g]!;
  if (rule === undefined || level >= rule.max || run.walls.hp[g]! <= 0) return 0;
  return rule.cost[Math.min(level, rule.cost.length - 1)]!;
}

/** The price of repairing barricade `g` now, 0 when it needs no repair (misses less than repair.minMissing). */
export function repairPrice(run: Run, g: number): number {
  const { repair } = run.data.rules.build;
  const missing = missingShare(run, g);
  if (missing < repair.minMissing) return 0;
  // workers saved from refugees (crisis step 7c) make repairs cheaper
  return Math.ceil(repair.cost * missing * workersCost(run));
}

/** The price of a tower of `kind` (1-3). */
export function towerPrice(run: Run, kind: number): number {
  return towerRule(run, kind).cost;
}

export function towerRule(run: Run, kind: number): { cost: number; seconds: number } {
  const { towers } = run.data.rules.build;
  return kind === TowerKind.Frost ? towers.frost : kind === TowerKind.Lightning ? towers.lightning : towers.ballista;
}

/** The level of upgrade `option` (TowerUpgrade) of gate `g`'s tower. */
export function upgradeLevel(run: Run, g: number, option: number): number {
  return run.build.towerUps[g * 3 + option - 1]!;
}

/** Upgrades gate `g`'s tower has in all. */
export function upgradeCount(run: Run, g: number): number {
  const u = run.build.towerUps;
  return u[g * 3]! + u[g * 3 + 1]! + u[g * 3 + 2]!;
}

/** The price of the next upgrade of gate `g`'s tower, 0 when it has no tower or no upgrade is left. */
export function upgradePrice(run: Run, g: number): number {
  const rule = run.data.rules.build.upgrades;
  const n = upgradeCount(run, g);
  if (run.build.tower[g] === TowerKind.None || n >= rule.max) return 0;
  return rule.cost[Math.min(n, rule.cost.length - 1)]!;
}

/**
 * Player `p`'s build input: the Repair bit starts a repair of a barricade he stands by, the tower bits a tower at an
 * empty spot he stands at, or an upgrade of a built one (crisis step 8). Nothing happens for a fallen hero, a site
 * with a job, or without the gold.
 */
export function applyBuild(run: Run, p: number, input: Readonly<TickInput>): void {
  const b = run.build;
  if (b.sites === 0) return;
  const repair = (input.actions & InputAction.Repair) !== 0;
  const kind = inputTower(input.actions);
  if (!repair && kind === 0) return;
  const player = run.players[p]!;
  const hero = player.hero;
  // a co-op player in his choice time picks a card with 1 / 2 / 3: those keys do not build then
  if (hero.hp <= 0 || player.choosingTicks > 0) return;
  for (let g = 0; g < b.gates; g++) {
    if (b.job[g] !== BuildJob.None || !atSite(run, g, hero.x, hero.y)) continue;
    if (repair) {
      const price = repairPrice(run, g);
      if (price > 0 && player.gold >= price) {
        // the full time whatever it misses (Petr 2026-12-05); workers from refugees make it faster
        const seconds = run.data.rules.build.repair.seconds * workersTime(run);
        start(run, g, BuildJob.Repair, price, seconds, p);
      }
    } else if (kind === TowerKind.Frost) {
      // key 1 at a barricade: its upgrade, the full time of a build job (Petr 2026-12-05)
      const price = fortifyPrice(run, g);
      if (price > 0 && player.gold >= price) start(run, g, BuildJob.Fortify, price, run.data.rules.build.barricadeUpgrades!.seconds, p);
    }
  }
  for (let g = 0; g < b.spots; g++) {
    const s = b.gates + g;
    if (kind !== 0 && b.tower[g] === 0 && b.job[s] === BuildJob.None && atSite(run, s, hero.x, hero.y)) {
      const rule = towerRule(run, kind);
      if (player.gold >= rule.cost) start(run, s, kind, rule.cost, rule.seconds, p);
    } else if (kind !== 0 && b.tower[g] !== 0 && b.job[s] === BuildJob.None && atSite(run, s, hero.x, hero.y)) {
      const price = upgradePrice(run, g);
      if (price > 0 && player.gold >= price) {
        start(run, s, BuildJob.Upgrade + kind, price, run.data.rules.build.upgrades.seconds, p);
      }
    }
  }
}

function start(run: Run, s: number, job: number, price: number, seconds: number, p: number): void {
  const b = run.build;
  run.players[p]!.gold -= price;
  b.job[s] = job;
  b.progress[s] = 0;
  // co-op: x the players in the run (rules.build.playerScale, Petr 2026-12-05), then x coopScale (Petr 2026-12-06)
  const rule = run.data.rules.build;
  const coop = run.humans > 1 ? rule.coopScale ?? 1 : 1;
  const scale = (1 + (rule.playerScale ?? 0) * (run.humans - 1)) * coop;
  b.needTicks[s] = Math.round(seconds * scale * TICKS_PER_SECOND);
  b.idleTicks[s] = 0;
  b.payer[s] = p;
  run.events.push(EventKind.BuildStart, s, price, siteX(run, s), siteY(run, s), job, p);
}

/** Advances every job by the living heroes at its site; finishes a job at full progress. */
export function updateBuild(run: Run): void {
  const b = run.build;
  if (b.sites === 0) return;
  const rule = run.data.rules.build;
  const decayAfter = Math.round(rule.decayAfterSeconds * TICKS_PER_SECOND);
  for (let s = 0; s < b.sites; s++) {
    let n = 0;
    for (let p = 0; p < run.players.length; p++) {
      const hero = run.players[p]!.hero;
      if (hero.hp > 0 && atSite(run, s, hero.x, hero.y)) n++;
    }
    b.workers[s] = n;
    if (b.job[s] === BuildJob.None) continue;
    if (b.needTicks[s] === 0) {
      // a job of 0 s (towers and their upgrades, Petr 2026-12-06) is done in the step it starts
      b.progress[s] = 1;
    } else if (n > 0) {
      b.idleTicks[s] = 0;
      b.progress[s] = b.progress[s]! + rule.teamSpeed[Math.min(n, rule.teamSpeed.length) - 1]! / b.needTicks[s]!;
    } else {
      b.idleTicks[s] = b.idleTicks[s]! + 1;
      if (b.idleTicks[s]! > decayAfter) {
        b.progress[s] = Math.max(0, b.progress[s]! - rule.decayPerSecond / TICKS_PER_SECOND);
      }
    }
    if (b.progress[s]! < 1) continue;
    const job = b.job[s]!;
    if (s < b.gates && job === BuildJob.Fortify) {
      // the hp gained comes at once; a barricade broken meanwhile stays broken until a repair
      const walls = run.walls;
      walls.level[s] = walls.level[s]! + 1;
      if (walls.hp[s]! > 0) walls.hp[s] = walls.hp[s]! + walls.maxHp * run.data.rules.build.barricadeUpgrades!.hpShare;
    } else if (s < b.gates) {
      run.walls.hp[s] = barricadeMaxHp(run, s);
      b.repairsDone++;
    } else if (job >= BuildJob.Upgrade) {
      const k = (s - b.gates) * 3 + job - BuildJob.Upgrade - 1;
      b.towerUps[k] = b.towerUps[k]! + 1;
    } else {
      b.tower[s - b.gates] = job;
      b.towerCooldown[s - b.gates] = 0;
    }
    b.job[s] = BuildJob.None;
    b.progress[s] = 0;
    b.payer[s] = -1;
    run.events.push(EventKind.BuildDone, s, job, siteX(run, s), siteY(run, s), 0, 0);
  }
}
