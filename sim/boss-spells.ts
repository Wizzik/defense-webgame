import { armorReduction, damageHero, HeroHitSource } from "./combat";
import { HitWay } from "./death-cause";
import { TICKS_PER_SECOND } from "./constants";
import { EventKind } from "./events";
import type { GameData } from "../data/schema";
import type { Run } from "./run";
import { enemyType } from "./spawn-tables";

/** Danger zones that can wait at once (a cast lays at most a handful; casts are seconds apart). */
export const BOSS_ZONE_CAPACITY = 64;
/** Steps between the circles of a line: they land one after another, away from the boss. */
const LINE_STAGGER_TICKS = 3;

/**
 * The three spells every boss casts in turn (Petr 2026-11-28: "3 spelly, každé 2s"); the ring joins them in phase 2
 * (crisis step 9).
 */
export const BossSpell = { Rain: 0, Line: 1, Nova: 2, Ring: 3 } as const;
const SPELL_COUNT = 3;
const PHASE2_SPELL_COUNT = 4;
/** The ring's fixed directions: 12 at 30 degrees apart (a ring of 4 or 6 takes every 3rd or 2nd). */
const HALF_ROOT3 = Math.sqrt(3) / 2;
const RING_X = [1, HALF_ROOT3, 0.5, 0, -0.5, -HALF_ROOT3, -1, -HALF_ROOT3, -0.5, 0, 0.5, HALF_ROOT3];
const RING_Y = [0, 0.5, HALF_ROOT3, 1, HALF_ROOT3, 0.5, 0, -0.5, -HALF_ROOT3, -1, -HALF_ROOT3, -0.5];

const SPELL_IDS = ["rain", "line", "nova", "ring"] as const;

/** Per enemy type the boss spell it casts as an elite (rules.bossSpells.elites.spells), -1 none. */
export function buildEliteSpells(data: GameData): Int8Array {
  const out = new Int8Array(data.enemies.length).fill(-1);
  const spells = data.rules.bossSpells.elites?.spells ?? {};
  for (const [id, spell] of Object.entries(spells)) {
    out[enemyType(data, id, `rules.bossSpells.elites.spells.${id}`)] = SPELL_IDS.indexOf(spell);
  }
  return out;
}

/** `value` of a BossZone event. */
export const BossZoneEvent = { Warning: 0, Hit: 1 } as const;

/**
 * Danger circles of the bosses' spells (sim/boss-spells.ts). Fixed arrays; `ticks` 0 = a free place.
 * `cast` groups the circles of one cast: a hero is hit at most once per cast.
 */
export class BossZoneState {
  readonly ticks = new Int32Array(BOSS_ZONE_CAPACITY);
  readonly x = new Float64Array(BOSS_ZONE_CAPACITY);
  readonly y = new Float64Array(BOSS_ZONE_CAPACITY);
  readonly radius = new Float64Array(BOSS_ZONE_CAPACITY);
  readonly damage = new Float64Array(BOSS_ZONE_CAPACITY);
  readonly cast = new Int32Array(BOSS_ZONE_CAPACITY);
  readonly source = new Int32Array(BOSS_ZONE_CAPACITY);
  /** The caster's enemy type (-1 none): the end screen names it even when the caster is gone (crisis step 9). */
  readonly sourceType = new Int32Array(BOSS_ZONE_CAPACITY);
  /** Per player: the last cast that hit him (-1 none). */
  readonly lastHit: Int32Array;
  casts = 0;

  constructor(players: number) {
    this.lastHit = new Int32Array(players).fill(-1);
  }
}

/** Danger circles waiting now. */
export function bossZoneCount(run: Run): number {
  let n = 0;
  for (let i = 0; i < BOSS_ZONE_CAPACITY; i++) if (run.bossZones.ticks[i]! > 0) n++;
  return n;
}

/**
 * Once per step, after the enemies moved: lands the circles whose warning ran out, then lets every living boss that
 * is not stunned cast its next spell when its timer ran out and a living hero is within castRange.
 * Rain: circles around the hero. Line: circles from the boss towards the hero, landing one after another.
 * Nova: one wide circle where the hero stands. Damage is a share of the boss's slam (else attack) damage, through
 * armor, at most once per cast and hero.
 */
export function updateBossSpells(run: Run): void {
  landZones(run);
  const rules = run.data.rules.bossSpells;
  const e = run.enemies;
  for (let i = 0; i < e.capacity; i++) {
    if (e.alive[i] === 0) continue;
    if (run.isBoss[e.type[i]!] === 0) {
      if (run.eliteSpell[e.type[i]!]! >= 0) eliteCast(run, i);
      continue;
    }
    if (e.bossPhase[i] === 0 && e.hp[i]! <= e.maxHp[i]! * rules.phase2.hpShare) enterPhase2(run, i);
    if (e.spellTicks[i]! > 0) {
      e.spellTicks[i]--;
      continue;
    }
    if (e.stunTicks[i]! > 0) continue;
    const target = nearestHero(run, e.x[i]!, e.y[i]!, rules.castRange);
    if (target < 0) continue;
    const def = run.data.enemies[e.type[i]!]!;
    const base = def.slam !== undefined ? def.slam.damage : def.attack.damageMax;
    const damage = base * rules.damageShare * e.damageScale[i]!;
    const hero = run.players[target]!.hero;
    const spell = e.spellNext[i]!;
    const phase2 = e.bossPhase[i] === 1;
    e.spellNext[i] = (spell + 1) % (phase2 ? PHASE2_SPELL_COUNT : SPELL_COUNT);
    e.spellTicks[i] = Math.round(rules.everySeconds * (phase2 ? rules.phase2.spellEvery : 1) * TICKS_PER_SECOND);
    const cast = run.bossZones.casts++;
    if (spell === BossSpell.Rain) castRain(run, i, cast, hero.x, hero.y, damage);
    else if (spell === BossSpell.Line) castLine(run, i, cast, hero.x, hero.y, damage);
    else if (spell === BossSpell.Ring) castRing(run, i, cast, damage);
    else {
      const nova = rules.nova;
      addZone(run, i, cast, hero.x, hero.y, nova.radius, ticksOf(nova.windupSeconds), damage);
    }
  }
}

/**
 * An elite's own boss spell (Petr 2026-12-06): armed the first step it is seen (`spellNext` 0 -> 1, the first cast
 * firstSeconds later), then one cast every everySeconds while a living hero is within castRange.
 */
function eliteCast(run: Run, i: number): void {
  const e = run.enemies;
  const rules = run.data.rules.bossSpells;
  const elites = rules.elites!;
  if (e.spellNext[i] === 0) {
    e.spellNext[i] = 1;
    e.spellTicks[i] = Math.round(elites.firstSeconds * TICKS_PER_SECOND);
    return;
  }
  if (e.spellTicks[i]! > 0) {
    e.spellTicks[i]--;
    return;
  }
  if (e.stunTicks[i]! > 0) return;
  const target = nearestHero(run, e.x[i]!, e.y[i]!, rules.castRange);
  if (target < 0) return;
  const damage = run.data.enemies[e.type[i]!]!.attack.damageMax * elites.damageShare * e.damageScale[i]!;
  const hero = run.players[target]!.hero;
  e.spellTicks[i] = Math.round(elites.everySeconds * TICKS_PER_SECOND);
  const cast = run.bossZones.casts++;
  const spell = run.eliteSpell[e.type[i]!]!;
  if (spell === BossSpell.Rain) castRain(run, i, cast, hero.x, hero.y, damage);
  else if (spell === BossSpell.Line) castLine(run, i, cast, hero.x, hero.y, damage);
  else if (spell === BossSpell.Ring) castRing(run, i, cast, damage);
  else addZone(run, i, cast, hero.x, hero.y, rules.nova.radius, ticksOf(rules.nova.windupSeconds), damage);
}

/** Half hp (crisis step 9): the boss casts the ring next, at once, and from then on four spells faster. */
function enterPhase2(run: Run, slot: number): void {
  const e = run.enemies;
  e.bossPhase[slot] = 1;
  e.spellTicks[slot] = 0;
  e.spellNext[slot] = BossSpell.Ring;
  run.events.push(EventKind.BossPhase, slot, e.type[slot]!, e.x[slot]!, e.y[slot]!, 0, 0);
}

/** Walking scale of a boss in phase 2 (1 for every other enemy). */
export function bossPhaseSpeedScale(run: Run, slot: number): number {
  return run.enemies.bossPhase[slot] === 1 ? run.data.rules.bossSpells.phase2.speed : 1;
}

/** Ring: circles in a band around the boss itself; the hero steps in to the boss or out of the band. */
function castRing(run: Run, boss: number, cast: number, damage: number): void {
  const ring = run.data.rules.bossSpells.phase2.ring;
  const e = run.enemies;
  const step = 12 / ring.count;
  const windup = ticksOf(ring.windupSeconds);
  for (let k = 0; k < 12; k += step) {
    addZone(run, boss, cast, e.x[boss]! + RING_X[k]! * ring.distance, e.y[boss]! + RING_Y[k]! * ring.distance, ring.radius, windup, damage);
  }
}

function ticksOf(seconds: number): number {
  return Math.max(1, Math.round(seconds * TICKS_PER_SECOND));
}

function castRain(run: Run, boss: number, cast: number, hx: number, hy: number, damage: number): void {
  const rain = run.data.rules.bossSpells.rain;
  const rng = run.bossRng;
  const windup = ticksOf(rain.windupSeconds);
  for (let k = 0; k < rain.count; k++) {
    // a point in the square, pulled into the circle of `spread` by its length (no trig)
    let dx = rng.next() * 2 - 1;
    let dy = rng.next() * 2 - 1;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    addZone(run, boss, cast, hx + dx * rain.spread, hy + dy * rain.spread, rain.radius, windup, damage);
  }
}

function castLine(run: Run, boss: number, cast: number, hx: number, hy: number, damage: number): void {
  const line = run.data.rules.bossSpells.line;
  const e = run.enemies;
  const bx = e.x[boss]!;
  const by = e.y[boss]!;
  let dx = hx - bx;
  let dy = hy - by;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len < 1) {
    dx = 1;
    dy = 0;
  } else {
    dx /= len;
    dy /= len;
  }
  const windup = ticksOf(line.windupSeconds);
  for (let k = 1; k <= line.count; k++) {
    const d = line.step * k;
    addZone(run, boss, cast, bx + dx * d, by + dy * d, line.radius, windup + (k - 1) * LINE_STAGGER_TICKS, damage);
  }
}

function addZone(run: Run, boss: number, cast: number, x: number, y: number, radius: number, ticks: number, damage: number): void {
  const z = run.bossZones;
  const arena = run.data.rules.arena;
  const cx = Math.max(-arena.width / 2, Math.min(arena.width / 2, x));
  const cy = Math.max(-arena.height / 2, Math.min(arena.height / 2, y));
  for (let s = 0; s < BOSS_ZONE_CAPACITY; s++) {
    if (z.ticks[s]! > 0) continue;
    z.ticks[s] = ticks;
    z.x[s] = cx;
    z.y[s] = cy;
    z.radius[s] = radius;
    z.damage[s] = damage;
    z.cast[s] = cast;
    z.source[s] = boss;
    z.sourceType[s] = boss >= 0 ? run.enemies.type[boss]! : -1;
    run.events.push(EventKind.BossZone, s, BossZoneEvent.Warning, cx, cy, radius, ticks);
    return;
  }
}

/**
 * A danger circle of its own cast (crisis step 7: an explosive elite's death): lands after `ticks` for `damage`
 * through armor on each hero inside. `source` is the enemy slot it came from (-1 nobody).
 */
export function addDangerZone(run: Run, source: number, x: number, y: number, radius: number, ticks: number, damage: number): void {
  addZone(run, source, run.bossZones.casts++, x, y, radius, Math.max(1, ticks), damage);
}

function landZones(run: Run): void {
  const z = run.bossZones;
  const k = run.data.constants.defenseArmor;
  for (let s = 0; s < BOSS_ZONE_CAPACITY; s++) {
    if (z.ticks[s]! === 0 || --z.ticks[s] > 0) continue;
    const cx = z.x[s]!;
    const cy = z.y[s]!;
    const r2 = z.radius[s]! * z.radius[s]!;
    run.events.push(EventKind.BossZone, s, BossZoneEvent.Hit, cx, cy, z.radius[s]!, 0);
    // the boss that cast it may be gone (its slot may hold another enemy): the hit is then nobody's
    const from = z.source[s]! >= 0 && run.enemies.alive[z.source[s]!] === 1 ? z.source[s]! : -1;
    const current = run.current;
    for (let p = 0; p < run.players.length; p++) {
      run.current = p;
      const hero = run.hero;
      if (hero.hp <= 0 || z.lastHit[p] === z.cast[s]) continue;
      const hx = hero.x - cx;
      const hy = hero.y - cy;
      if (hx * hx + hy * hy > r2) continue;
      z.lastHit[p] = z.cast[s]!;
      damageHero(run, z.damage[s]! * (1 - armorReduction(hero.stats.armor, k)), from, HeroHitSource.Hit, HitWay.Spell, z.sourceType[s]!);
    }
    run.current = current;
  }
}

function nearestHero(run: Run, x: number, y: number, range: number): number {
  let best = -1;
  let bestD = range * range;
  for (let p = 0; p < run.players.length; p++) {
    const hero = run.players[p]!.hero;
    if (hero.hp <= 0) continue;
    const dx = hero.x - x;
    const dy = hero.y - y;
    const d = dx * dx + dy * dy;
    if (d <= bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}
