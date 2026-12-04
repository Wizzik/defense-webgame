import type { DifficultyId, GameData } from "../../data/schema";
import { abilityCooldownTicks, debugSetAbilityLevel, isEmptySlot, learnAbility, passiveSlotRange, sharedSlotRange, ULTIMATE_SLOT, firstEmptySlot } from "../abilities/slots";
import { TICKS_PER_SECOND } from "../constants";
import { METER_ATTACK, METER_ITEM, METER_SOURCES, METER_THORNS } from "../damage-meter";
import { enemyDamageScale, enemyHp } from "../difficulty";
import { Role } from "../enemies";
import type { LoadoutEntry } from "../gear";
import { NO_INPUT } from "../input";
import { debugGrantXp, xpToNext } from "../level-up";
import { createRun, type Run } from "../run";
import { timeScale } from "../spawner";

/**
 * The Lab (crisis rebuild step 1): measures one hero against a group of one enemy type in the real simulation, a
 * normal Run with `lab: true`. The hero stands still (no input) and casts on his own; nothing is stored.
 */

/** What the Lab measures: the hero, his level, spells and gear, and the enemy group. */
export interface LabSetup {
  hero: string;
  /** 1 to LAB_MAX_LEVEL. */
  level: number;
  /**
   * The hero's spells and levels: his signature spells and ultimate by id (one missing here is not learned, level 0
   * too), shared spells and passives by id into their free slots (level 0 leaves the slot empty).
   */
  abilities: readonly { id: string; level: number }[];
  loadout: readonly LoadoutEntry[];
  enemy: string;
  /** 1 to LAB_MAX_COUNT; other values are clamped. */
  count: number;
  /** 1 to the phases of the run: the enemies' time scale at the phase start. */
  phase: number;
  difficulty: DifficultyId;
  seed: number;
}

/** One damage source: an ability id, `attack`, `item` or `thorns`. */
export interface LabSource {
  name: string;
  dps: number;
  /** Share of the total, 0-1. */
  share: number;
  hits: number;
  averageHit: number;
  /** Casts of the ability in the DPS run; 0 for the attack, items, thorns and passives. */
  casts: number;
  /** Hits per cast (how many enemies a cast hits); null without casts. */
  hitsPerCast: number | null;
}

/** A learned spell: cooldown in seconds, range and area (world units) at its level, or null. */
export interface LabAbility {
  id: string;
  level: number;
  cooldown: number;
  range: number | null;
  area: number | null;
}

/** The three measurements; a time is null when it did not happen within LAB_SECONDS.limit. */
export interface LabResult {
  /** Damage per second over LAB_SECONDS.dps against enemies that do not fall and do not hurt. */
  dps: number;
  /** The biggest first. */
  sources: LabSource[];
  abilities: LabAbility[];
  /** Seconds until the first and the last enemy of the group fell (real hp, no damage to the hero). */
  firstKill: number | null;
  allKilled: number | null;
  /** Seconds until the hero fell to the group (enemies that do not fall, real damage). */
  heroDeath: number | null;
  /** Hp of one enemy of the group. */
  enemyHp: number;
  /** Damage the hero took per second in the death run (net of the regeneration within a step). */
  enemyDps: number;
}

export const LAB_SECONDS = { dps: 30, limit: 60 } as const;
export const LAB_MAX_COUNT = 100;
export const LAB_MAX_LEVEL = 70;

/** Where the hero stands: south of the castle, inside world 1's ring wall (radius 1500), away from it and the castle. */
const HERO_X = 0;
const HERO_Y = -900;
/** The enemy group: a square grid this far apart, its centre this far north of the hero. */
const GRID_STEP = 100;
const GROUP_NORTH = 300;
/** Hp of an enemy that must not fall. */
const UNKILLABLE = 1e9;

const SOURCE_NAMES: Record<number, string> = { [METER_ATTACK]: "attack", [METER_ITEM]: "item", [METER_THORNS]: "thorns" };

function clampInt(value: number, min: number, max: number): number {
  return Number.isFinite(value) ? Math.max(min, Math.min(max, Math.floor(value))) : min;
}

/** Measures `setup` in three runs (DPS, kill times, the hero's death). Throws for an unknown hero, enemy or ability. */
export function measureLab(data: GameData, setup: LabSetup): LabResult {
  if (!data.heroes.some((h) => h.id === setup.hero)) throw new Error(`measureLab: unknown hero "${setup.hero}"`);
  const type = data.enemies.findIndex((e) => e.id === setup.enemy);
  if (type < 0) throw new Error(`measureLab: unknown enemy "${setup.enemy}"`);
  for (const a of setup.abilities) {
    if (!data.abilities.some((d) => d.id === a.id)) throw new Error(`measureLab: unknown ability "${a.id}"`);
  }
  const count = clampInt(setup.count, 1, LAB_MAX_COUNT);

  // 1: DPS against enemies that neither fall nor hurt
  const dpsRun = labRun(data, setup);
  const placed = place(dpsRun, type, count, UNKILLABLE, 0);
  const casts = new Array<number>(dpsRun.abilities.length).fill(0);
  const before = new Array<number>(dpsRun.abilities.length).fill(0);
  stepFor(dpsRun, LAB_SECONDS.dps, () => {
    dpsRun.abilities.forEach((s, k) => (before[k] = s.cooldown));
  }, () => {
    dpsRun.abilities.forEach((s, k) => {
      if (s.cooldown > before[k]!) casts[k]!++;
    });
  }, true);
  const meter = dpsRun.players[0]!.meter;
  const total = meter.total();
  const seconds = dpsRun.tick / TICKS_PER_SECOND;
  const sources: LabSource[] = [];
  for (let s = 0; s < METER_SOURCES; s++) {
    const damage = meter.damage[s]!;
    if (damage <= 0) continue;
    const hits = meter.hits[s]!;
    const slotCasts = s < dpsRun.abilities.length ? casts[s]! : 0;
    sources.push({
      name: s < dpsRun.abilities.length ? dpsRun.abilities[s]!.def.id : SOURCE_NAMES[s]!,
      dps: damage / seconds,
      share: damage / total,
      hits,
      averageHit: damage / hits,
      casts: slotCasts,
      hitsPerCast: slotCasts > 0 ? hits / slotCasts : null,
    });
  }
  sources.sort((a, b) => b.dps - a.dps);
  const abilities = learned(dpsRun);
  void placed;

  // 2: kill times against the real hp, the hero unhurt
  const killRun = labRun(data, setup);
  const scale = phaseScale(killRun, setup.phase);
  const hp = enemyHp(killRun, type, scale);
  const group = place(killRun, type, count, hp, 0);
  let firstKill: number | null = null;
  let allKilled: number | null = null;
  stepFor(killRun, LAB_SECONDS.limit, () => {}, () => {
    let fallen = 0;
    for (const slot of group) if (!alivePlaced(killRun, slot)) fallen++;
    const now = killRun.tick / TICKS_PER_SECOND;
    if (fallen > 0 && firstKill === null) firstKill = now;
    if (fallen === group.length) allKilled = now;
    return allKilled !== null;
  }, true);

  // 3: the hero's death against enemies that do not fall and hit for real
  const deathRun = labRun(data, setup);
  place(deathRun, type, count, UNKILLABLE, enemyDamageScale(deathRun, phaseScale(deathRun, setup.phase)));
  let taken = 0;
  let hpBefore = 0;
  stepFor(deathRun, LAB_SECONDS.limit, () => {
    hpBefore = deathRun.hero.hp;
  }, () => {
    taken += Math.max(0, hpBefore - Math.max(0, deathRun.hero.hp));
  }, false);
  const heroDeath = deathRun.state === "lost" ? deathRun.tick / TICKS_PER_SECOND : null;
  const deathSeconds = deathRun.tick / TICKS_PER_SECOND;

  return {
    dps: total / seconds, sources, abilities, firstKill, allKilled, heroDeath,
    enemyHp: hp, enemyDps: deathSeconds > 0 ? taken / deathSeconds : 0,
  };
}

/** A lab run of the setup's hero at its level, with its spells and gear; the hero stands at HERO_X, HERO_Y. */
function labRun(data: GameData, setup: LabSetup): Run {
  const run = createRun(data, {
    seed: setup.seed, hero: setup.hero, loadout: setup.loadout, difficulty: setup.difficulty, lab: true,
  });
  const level = clampInt(setup.level, 1, LAB_MAX_LEVEL);
  let xp = 0;
  for (let l = 1; l < level; l++) xp += xpToNext(data.rules, l);
  if (xp > 0) debugGrantXp(run, xp);
  run.hero.pendingLevelUps = 0;
  setAbilities(run, setup.abilities);
  const { hero } = run;
  hero.x = hero.prevX = HERO_X;
  hero.y = hero.prevY = HERO_Y;
  hero.hp = hero.stats.maxHp;
  return run;
}

/** Signature spells and the ultimate by id at their levels (missing = 0), then shared spells and passives. */
function setAbilities(run: Run, list: LabSetup["abilities"]): void {
  for (let k = 0; k <= ULTIMATE_SLOT; k++) {
    const slot = run.abilities[k]!;
    const wanted = list.find((a) => a.id === slot.def.id);
    debugSetAbilityLevel(run, k, wanted?.level ?? 0);
  }
  const own = new Set(run.abilities.slice(0, ULTIMATE_SLOT + 1).map((s) => s.def.id));
  for (const a of list) {
    if (own.has(a.id) || a.level <= 0) continue;
    const index = run.data.abilities.findIndex((d) => d.id === a.id);
    const def = run.data.abilities[index]!;
    const range = def.kind === "passive" ? passiveSlotRange(run) : sharedSlotRange(run);
    const slot = firstEmptySlot(run, range);
    if (slot < 0) throw new Error(`measureLab: no free slot for "${a.id}"`);
    learnAbility(run, slot, index);
    debugSetAbilityLevel(run, slot, a.level);
  }
}

/** The enemies' time scale at the start of `phase` (clamped to the run's phases). */
function phaseScale(run: Run, phase: number): number {
  const { rules } = run.data;
  const p = clampInt(phase, 1, rules.phases.length);
  return timeScale(rules, Math.round((p - 1) * rules.run.phaseSeconds * TICKS_PER_SECOND));
}

/** Places `count` hunters of `type` in a square grid north of the hero; returns their slots. */
function place(run: Run, type: number, count: number, hp: number, damageScale: number): number[] {
  const def = run.data.enemies[type]!;
  const store = run.enemies;
  const side = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / side);
  const cx = run.hero.x;
  const cy = run.hero.y + GROUP_NORTH;
  const slots: number[] = [];
  for (let k = 0; k < count; k++) {
    const x = cx + ((k % side) - (side - 1) / 2) * GRID_STEP;
    const y = cy + (Math.floor(k / side) - (rows - 1) / 2) * GRID_STEP;
    const slot = store.spawn(type, Role.Hunter, x, y, hp, damageScale, run.tick);
    if (slot < 0) break;
    // the timers of a fresh boss or striker, as sim/timeline.ts spawnBoss and sim/spawner.ts set them
    if (def.slam) store.slamCooldown[slot] = Math.round(def.slam.cooldownSeconds[0] * TICKS_PER_SECOND);
    if (def.strike) store.strikeCooldown[slot] = Math.round(def.strike.cooldownSeconds * TICKS_PER_SECOND);
    if (def.boss) {
      store.spellTicks[slot] = Math.round(run.data.rules.bossSpells.firstSeconds * TICKS_PER_SECOND);
      run.bossCount++;
    }
    run.stats.spawned++;
    slots.push(slot);
  }
  return slots;
}

/** A placed enemy still stands: its slot is alive and was not taken again by one risen later. */
function alivePlaced(run: Run, slot: number): boolean {
  return run.enemies.alive[slot] === 1 && run.enemies.spawnTick[slot] === 0;
}

/**
 * Steps `run` for up to `seconds` with no input; `after` may return true to stop. With `unhurt` the hero is healed
 * to full before every step, so he lives through runs whose enemies do no damage (poison clouds, for one).
 */
function stepFor(run: Run, seconds: number, beforeStep: () => void, after: () => boolean | void, unhurt: boolean): void {
  const ticks = Math.round(seconds * TICKS_PER_SECOND);
  for (let t = 0; t < ticks && run.state === "playing"; t++) {
    if (unhurt) run.hero.hp = run.hero.stats.maxHp;
    beforeStep();
    run.step(NO_INPUT);
    if (after() === true) return;
  }
}

/** The learned spells and passives in slot order, with cooldown, range and area at their level. */
function learned(run: Run): LabAbility[] {
  const out: LabAbility[] = [];
  for (const slot of run.abilities) {
    if (isEmptySlot(slot) || slot.level <= 0) continue;
    const params = slot.def.params as Record<string, readonly number[] | undefined>;
    const at = (key: string) => params[key]?.[slot.level - 1];
    const area = at("radius") ?? at("hitRadius") ?? at("width");
    out.push({
      id: slot.def.id,
      level: slot.level,
      cooldown: abilityCooldownTicks(run, slot) / TICKS_PER_SECOND,
      range: at("range") ?? null,
      area: area === undefined ? null : area * run.hero.stats.areaScale,
    });
  }
  return out;
}
