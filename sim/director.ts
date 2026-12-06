import { teamGearScore } from "./boss-modifiers";
import { TICKS_PER_SECOND } from "./constants";
import { difficultyDirector } from "./elite-affixes";
import type { Run } from "./run";

/** The director's states (crisis step 6, rules.director). */
export const DirectorMode = { Build: 0, Peak: 1, Relax: 2 } as const;

/** The span of kills and spawns dominance reads, in seconds. */
const SPAN = 20;

/**
 * The intensity director (crisis step 6; batch 4 stage 6): once a second it reads the team's stress and dominance and
 * moves between build, peak and relax. Typed fields, so a step does not allocate.
 */
export class DirectorState {
  mode: number = DirectorMode.Build;
  stress = 0;
  dominance = 0;
  /** The tick a peak or a relax ends (-1 in build). */
  until = -1;
  /** Seconds in a row with dominance over the peak line. */
  dominantSeconds = 0;
  /** The tick the last peak began (or the run's start). */
  lastPeakTick = 0;
  /** Ticks left of the stress bump after a hero fell. */
  downTicks = 0;
  fallen = 0;
  /** Kills and spawns of the last SPAN seconds, one cell a second. */
  readonly kills = new Int32Array(SPAN);
  readonly spawns = new Int32Array(SPAN);
  cell = 0;
  lastKills = 0;
  lastSpawned = 0;
  /** The team's gear score 0..1 (sim/boss-modifiers.ts), read at the first step; -1 before. */
  gearScore = -1;
  /** Seconds spent in each mode (sim:run reports the shares). */
  readonly seconds = new Int32Array(3);
}

/** Is the director on in this run (rules present, not the Lab)? */
function active(run: Run): boolean {
  return run.data.rules.director !== undefined && !run.lab;
}

/**
 * Once a second (called after updateWalls): updates stress and dominance and the mode. In the finale the director stays
 * in build. Draws from the run's rng only when a peak or a relax begins (its length).
 */
export function updateDirector(run: Run): void {
  const rule = run.data.rules.director;
  if (!rule || run.lab) return;
  const d = run.director;
  if (d.gearScore < 0) d.gearScore = teamGearScore(run);
  if (d.downTicks > 0) d.downTicks--;
  let fallen = 0;
  for (let p = 0; p < run.players.length; p++) if (run.players[p]!.hero.hp <= 0) fallen++;
  if (fallen > d.fallen) d.downTicks = Math.round(rule.downSeconds * TICKS_PER_SECOND);
  d.fallen = fallen;
  if (run.tick % TICKS_PER_SECOND !== 0) return;

  // the span: this second's kills and spawns
  d.cell = (d.cell + 1) % SPAN;
  d.kills[d.cell] = run.stats.kills - d.lastKills;
  d.spawns[d.cell] = run.stats.spawned - d.lastSpawned;
  d.lastKills = run.stats.kills;
  d.lastSpawned = run.stats.spawned;

  // stress: the worst of the heroes' hp, the castle, the crowd and the enemies inside; a bump after a fall
  let lowest = 1;
  for (let p = 0; p < run.players.length; p++) {
    const hero = run.players[p]!.hero;
    if (hero.hp > 0) lowest = Math.min(lowest, hero.hp / hero.stats.maxHp);
  }
  let target = 1 - lowest;
  target = Math.max(target, (1 - run.castle.hp / run.castle.maxHp) * rule.castleWeight);
  target = Math.max(target, run.enemies.aliveCount / run.data.rules.enemies.maxAlive);
  if (rule.insideFull > 0) target = Math.max(target, run.walls.inside / rule.insideFull);
  if (d.downTicks > 0) target += rule.downStress;
  target = Math.min(1, target);
  d.stress += (target - d.stress) * rule.smoothing;

  let kills = 0;
  let spawns = 0;
  for (let k = 0; k < SPAN; k++) {
    kills += d.kills[k]!;
    spawns += d.spawns[k]!;
  }
  const share = spawns > 0 ? Math.min(1, kills / spawns) : 0;
  d.dominance = share * (1 - d.stress);

  d.seconds[d.mode]!++;
  if (run.inFinale) {
    d.mode = DirectorMode.Build;
    d.until = -1;
    return;
  }
  if (d.stress > rule.relaxStress && d.mode !== DirectorMode.Relax) {
    startRelax(run);
    return;
  }
  if (d.mode === DirectorMode.Build) {
    d.dominantSeconds = d.dominance > rule.peakDominance ? d.dominantSeconds + 1 : 0;
    const overdue = run.tick - d.lastPeakTick >= Math.round(rule.peakEverySeconds * TICKS_PER_SECOND);
    if (d.dominantSeconds >= rule.peakAfterSeconds || overdue) {
      d.mode = DirectorMode.Peak;
      d.lastPeakTick = run.tick;
      d.dominantSeconds = 0;
      // a hard difficulty's peaks last longer (crisis step 7)
      const scale = difficultyDirector(run)?.peakScale ?? 1;
      d.until = run.tick + Math.round(drawTicks(run, rule.peakSeconds.min, rule.peakSeconds.max) * scale);
    }
  } else if (run.tick >= d.until) {
    if (d.mode === DirectorMode.Peak) startRelax(run);
    else {
      d.mode = DirectorMode.Build;
      d.until = -1;
    }
  }
}

function startRelax(run: Run): void {
  const rule = run.data.rules.director!;
  const d = run.director;
  d.mode = DirectorMode.Relax;
  d.dominantSeconds = 0;
  d.until = run.tick + drawTicks(run, rule.relaxSeconds.min, rule.relaxSeconds.max);
}

/** Whole seconds from min to max drawn from the run's rng, in ticks. */
function drawTicks(run: Run, min: number, max: number): number {
  const seconds = min + Math.floor(run.rng.next() * (max - min + 1));
  return seconds * TICKS_PER_SECOND;
}

/** Pack size factor: larger in a peak. */
export function directorPackScale(run: Run): number {
  return active(run) && run.director.mode === DirectorMode.Peak ? run.data.rules.director!.peakPackScale : 1;
}

/** Pack interval factor: sparser in a relax. */
export function directorIntervalScale(run: Run): number {
  return active(run) && run.director.mode === DirectorMode.Relax ? run.data.rules.director!.relaxIntervalScale : 1;
}

/** The chance of one more elite in each pack but the first: only in a peak. */
export function directorEliteChance(run: Run): number {
  return active(run) && run.director.mode === DirectorMode.Peak ? run.data.rules.director!.peakEliteChance : 0;
}

/** Does the director hold back a rush (in a relax)? */
export function directorHoldsRush(run: Run): boolean {
  return active(run) && run.director.mode === DirectorMode.Relax;
}

/** Does the director hold back a crisis's warning (in a relax or under stress)? */
export function directorHoldsCrisis(run: Run): boolean {
  if (!active(run)) return false;
  const d = run.director;
  return d.mode === DirectorMode.Relax || d.stress > run.data.rules.director!.crisisStress;
}

/** Do a peak's packs come from two opposite sides (crisis step 7, co-op with pincerPlayers or more)? */
export function directorPincer(run: Run): boolean {
  if (!active(run) || run.director.mode !== DirectorMode.Peak) return false;
  const players = run.data.rules.director!.pincerPlayers ?? 0;
  return players > 0 && run.difficultyPlayers >= players;
}
