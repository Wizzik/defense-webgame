import { DIFFICULTY_IDS, type DifficultyId, type GameData, type Rules } from "../data/schema";
import type { Run } from "./run";

/** Multipliers of one world, difficulty and player count (spec 2026-11-21 4.2, rules.coop), computed once when the run is created. */
export interface DifficultyMods {
  hp: number;
  damage: number;
  packSize: number;
  /** Elites and bosses: on top of `hp`. */
  eliteHp: number;
  gold: number;
  /** Added to the hero's magic find from gear. */
  magicFind: number;
  /**
   * Share of a kill's XP each hero gains: 1 alone, 1 / (1 + perPlayer.packSize x extra players) in co-op, so the bigger
   * packs of a group do not level it faster than one hero (Petr's batch 3: one XP curve, level 60-70 at the end).
   */
  xp: number;
}

/**
 * The extra players a group of `players` counts as for the co-op multipliers and the XP share:
 * `rules.coop.extraPlayers` for 2-4 players (2026-11-28), 0 alone.
 */
export function extraPlayers(rules: Rules, players: number): number {
  if (players <= 1) return 0;
  return rules.coop.extraPlayers[Math.min(players, 4) - 2]!;
}

/** `strength` is the world's own multiplier on enemy hp and damage (`World.strength`, default 1). */
export function difficultyMods(rules: Rules, world: number, difficulty: DifficultyId, players = 1, strength = 1): DifficultyMods {
  const { worldStep, reward, levels } = rules.difficulty;
  const level = levels[difficulty];
  const above = world - 1;
  // co-op (multiplayer migration step 6): every extra player adds rules.coop.perPlayer, counted by
  // rules.coop.extraPlayers (2026-11-28); one player x 1
  const more = extraPlayers(rules, players);
  const per = rules.coop.perPlayer;
  return {
    hp: level.hp * (1 + worldStep.hp * above) * strength * (1 + per.hp * more),
    damage: level.damage * (1 + worldStep.damage * above) * strength * (1 + per.damage * more),
    packSize: level.packSize * (1 + per.packSize * more),
    eliteHp: level.eliteHp * (1 + per.eliteHp * more),
    gold: 1 + reward.goldPerWorld * above,
    magicFind: reward.magicFindPerWorld * above + level.magicFind,
    xp: 1 / (1 + per.packSize * more),
  };
}

/** Checks `RunOptions.world` and `RunOptions.difficulty`; throws an Error naming the field. */
export function checkCourse(data: GameData, world: number, difficulty: string): DifficultyId {
  if (!Number.isInteger(world) || world < 1 || world > data.worlds.length) {
    throw new Error(`createRun: world must be a whole number from 1 to ${data.worlds.length}, got ${world}`);
  }
  if (!(DIFFICULTY_IDS as readonly string[]).includes(difficulty)) {
    throw new Error(`createRun: unknown difficulty "${difficulty}"`);
  }
  return difficulty as DifficultyId;
}

/**
 * Growth of new enemies with the heroes' level (`rules.enemies.levelScaling`, Petr 2026-11-26): 1 + per level x
 * (level - 1); XP is shared, so player 0's hero has the level of every hero.
 */
function levelScale(run: Run, perLevel: number): number {
  return 1 + perLevel * (run.players[0]!.hero.level - 1);
}

/** Hp of a new enemy of `type`: its base hp x rules.enemies.base.hp x time x hero level x the run's multipliers (elites and bosses x eliteHp). */
export function enemyHp(run: Run, type: number, timeScale: number): number {
  const mods = run.mods;
  const strong = run.isElite[type] === 1 || run.isBoss[type] === 1;
  const level = levelScale(run, run.data.rules.enemies.levelScaling.hp);
  const base = run.data.rules.enemies.base?.hp ?? 1;
  return run.data.enemies[type]!.hp * base * timeScale * level * mods.hp * (strong ? mods.eliteHp : 1);
}

/** Damage multiplier of a new enemy: base x time x hero level x the run's multiplier. */
export function enemyDamageScale(run: Run, timeScale: number): number {
  const base = run.data.rules.enemies.base?.damage ?? 1;
  return base * timeScale * levelScale(run, run.data.rules.enemies.levelScaling.damage) * run.mods.damage;
}

/** Magic find of chest rolls: gear plus the world's and difficulty's bonus. */
export function runMagicFind(run: Run): number {
  return run.hero.gear.magicFind + run.mods.magicFind;
}
