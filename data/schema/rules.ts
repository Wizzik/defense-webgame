import { z } from "zod";
import { LocalizedText, Slug } from "./common";
import { FactionId } from "./enemy";
import { EffectSchema, RaritySchema, SlotTypeSchema, type SlotType } from "./item";

/** Gear slots of these item types (a ring and a trinket have two slots each). */
function slotCount(types: readonly SlotType[]): number {
  return new Set(types).size + (types.includes("ring") ? 1 : 0) + (types.includes("trinket") ? 1 : 0);
}

/** The kinds of a crisis (sim/crises.ts CrisisKind). */
const crisisKind = z.enum(["ram", "caravan", "choice", "saboteurs", "portal", "ritual", "obelisk", "refugees", "nest", "thieves", "golem", "fire", "knight"]);

export const PointSchema = z.object({ x: z.number(), y: z.number() }).strict();
export type Point = z.infer<typeof PointSchema>;

const positive = z.number().positive();
const nonNegative = z.number().min(0);

/** Weights of rarities for a draw; at least one rarity. */
export const RarityWeightsSchema = z.partialRecord(RaritySchema, positive)
  .refine((w) => Object.keys(w).length > 0, "needs at least one rarity");
export type RarityWeights = z.infer<typeof RarityWeightsSchema>;

export const DIFFICULTY_IDS = ["normal", "insane", "hell"] as const;
export type DifficultyId = (typeof DIFFICULTY_IDS)[number];

/** One difficulty: multipliers on enemy strength, extra magic find and elite rushes on top of `rules.events`. */
const DifficultyLevelSchema = z.object({
  hp: positive,
  damage: positive,
  packSize: positive,
  /** Elites and bosses get this on top of `hp`. */
  eliteHp: positive,
  magicFind: nonNegative,
  extraRushes: z.array(z.object({
    atSeconds: positive,
    elites: z.number().int().min(0),
    heavies: z.number().int().min(0),
  }).strict().refine((r) => r.elites + r.heavies > 0, "needs at least one unit")),
  /** Crisis step 7: the director's rules of this difficulty (sim/director.ts): elite affixes always (not only in a
   *  dominant peak), peaks `peakScale` x longer, boss modifiers always (not only with high gear). Missing: none. */
  director: z.object({ affixesAlways: z.boolean(), peakScale: positive, bossModifiers: z.boolean() }).strict().optional(),
}).strict();

export const RulesSchema = z.object({
  start: z.object({ hero: Slug }).strict(),
  run: z.object({
    durationSeconds: positive,
    phaseSeconds: positive,
    /** The first pack of the run comes at this time. */
    firstPackSeconds: nonNegative,
    timeScaling: z.object({ seconds: positive, cap: z.number().min(1) }).strict(),
    /** An elite rush is announced this long before it comes. */
    rushWarningSeconds: nonNegative,
    /** The final boss comes at `durationSeconds`; the run is won when it falls. */
    finale: z.object({
      boss: Slug,
      /** Pack sizes of the last phase are multiplied by this while the finale lasts. */
      packScale: positive.max(1),
      /** Counted from the arrival of the final boss. */
      enrageAfterSeconds: positive,
      enrage: z.object({ damage: positive, moveSpeed: positive, slamCooldown: positive }).strict(),
    }).strict(),
  }).strict(),
  /**
   * The game's pace (crisis rebuild step 1, data/pace.ts): walking speeds x `move`, spell cooldowns x `spellCooldown`,
   * pauses between enemy attacks x `enemyAttack`. The loaders apply it and drop it; missing = 1 each.
   */
  pace: z.object({ move: positive, spellCooldown: positive, enemyAttack: positive }).strict().optional(),
  arena: z.object({
    width: positive,
    height: positive,
    castle: PointSchema,
    heroStart: PointSchema,
    /** Packs appear on a circle of `radius` around the castle, scattered within `spread` of their centre. */
    spawn: z.object({ radius: positive, spread: positive }).strict(),
  }).strict().refine(
    (arena) => arena.spawn.radius + arena.spawn.spread <= Math.min(arena.width, arena.height) / 2,
    { path: ["spawn"], message: "arena.spawn: the ring does not fit the arena" },
  ),
  castle: z.object({ hp: positive, radius: positive, regenPercentPerMinute: nonNegative }).strict(),
  /**
   * The ring wall's barricades and the inside counter (crisis step 3, sim/walls.ts). barricade: one per gate of the
   * world's `map.castleWall`; enemies outside whose target is inside attack the live one nearest to them within
   * `aggroRange`. inside: the weights per enemy class of the count shown in the HUD.
   */
  walls: z.object({
    barricade: z.object({
      hp: positive, radius: positive, regenPercentPerMinute: nonNegative, aggroRange: positive,
    }).strict(),
    inside: z.object({
      weights: z.object({ common: positive, elite: positive, boss: positive }).strict(),
    }).strict(),
  }).strict(),
  /**
   * Building at the ring wall's sites (crisis step 4, sim/build.ts): a living hero within `reachMargin` of a site's
   * edge works there; `teamSpeed[n - 1]` is the speed of n heroes; with nobody there the progress stops and after
   * `decayAfterSeconds` falls by `decayPerSecond` of the job a second. repair: a barricade missing at least
   * `minMissing` of its hp; price ceil(cost x missing share), time max(1, seconds x missing share). towers: one spot
   * per gate (`map.castleWall.towerSpots`), the kinds and their shots (sim/towers.ts).
   */
  build: z.object({
    reachMargin: positive,
    /** Petr 2026-12-05: every job's seconds x (1 + playerScale x (players in the run - 1)); missing: 0 (no change). */
    playerScale: nonNegative.optional(),
    /** Petr 2026-12-06: with two or more humans every job's time is x coopScale on top (0.67: a third shorter). */
    coopScale: positive.optional(),
    spotRadius: positive,
    teamSpeed: z.array(positive).length(4),
    decayAfterSeconds: nonNegative,
    decayPerSecond: nonNegative,
    repair: z.object({ cost: positive, seconds: positive, minMissing: z.number().gt(0).max(1) }).strict(),
    /** Crisis step 8: at a built tower the tower keys buy an upgrade level (1 power: damage + `power` a level; 2 speed:
     *  shots + `speed` faster a level; 3 special a level: Frost + `frostTargets` targets, Lightning + `lightningJumps`
     *  jumps, Ballista `splash` (radius / share at level 1, + `radiusPerLevel` / `sharePerLevel` a further level)), at
     *  most `max` levels a tower in all (Petr: 5); the n-th costs `cost[n]` and takes `seconds` like a build job (0: at once). */
    upgrades: z.object({
      max: z.number().int().min(0).max(20), cost: z.array(positive).min(1), seconds: nonNegative, power: positive,
      speed: positive, frostTargets: z.number().int().min(1).max(4), lightningJumps: z.number().int().min(0),
      splash: z.object({
        radius: positive, share: z.number().gt(0).max(1), radiusPerLevel: nonNegative, sharePerLevel: nonNegative,
      }).strict(),
    }).strict(),
    /**
     * Petr 2026-12-05: a standing barricade upgrades with key 1, the full `seconds` like a build job, each level
     * +hpShare of its base max hp (gained at once), up to `max` levels at `cost[level]`.
     */
    barricadeUpgrades: z.object({
      max: z.number().int().min(0).max(20), cost: z.array(positive).min(1), seconds: positive, hpShare: positive,
    }).strict().optional(),
    towers: z.object({
      frost: z.object({
        cost: positive, seconds: nonNegative, range: positive, everySeconds: positive, damage: nonNegative,
        slow: z.number().gt(0).max(1), slowSeconds: positive, slowRadius: positive,
      }).strict(),
      lightning: z.object({
        cost: positive, seconds: nonNegative, range: positive, everySeconds: positive, damage: positive,
        jumps: z.number().int().min(0), jumpRange: positive, jumpScale: positive,
      }).strict(),
      ballista: z.object({
        cost: positive, seconds: nonNegative, range: positive, everySeconds: positive, damage: positive,
      }).strict(),
    }).strict(),
  }).strict(),
  /**
   * Crises (crisis steps 5 and 7, sim/crises.ts; plans 2026-12-04-crisis-step-5-crises.md and -step-7-), only in a
   * world with a ring wall. The director picks them (step 7): with nothing on its way or on the field, from
   * `firstSeconds` to `lastSeconds` and `gapSeconds` after the last start, one comes in a peak or once `overdueSeconds`
   * passed since the last start; the first pick after `choiceSeconds` is the choice (a ram and a caravan at once on
   * opposite gates, once a run), else a kind of `pool` by `weight` from its `fromSeconds`, never the last kind again.
   * `schedule` (tests, debug) replaces the pool by fixed times. Each is announced `warnSeconds` ahead. ram: the faction's elite with `hpScale` x its hp walking at `speedScale` to one gate, a hit on
   * its barricade of `hit` every `everySeconds`, with `escorts` heavies; killed it pays `gold` to every player.
   * caravan: a cart of `hp` at `distance` from the castle on its gate's axis; it rolls to the gate at `speed` while a
   * living hero is within `escortRange`; saved within `arriveRange` of the gate's centre it pays `gold` to every
   * player; lost at 0 hp or after `leaveSeconds`. Raiders: `raiders.packs` packs of `raiders.size` heavies, every
   * `raiders.everySeconds` from the start, at `raiders.angle` degrees to either side of the cart on its circle.
   * Missing: no crises.
   */
  crises: z.object({
    warnSeconds: positive,
    schedule: z.array(z.object({ atSeconds: positive, kind: crisisKind }).strict()).optional(),
    firstSeconds: nonNegative,
    gapSeconds: nonNegative,
    overdueSeconds: positive,
    lastSeconds: positive,
    choiceSeconds: positive,
    /** Crises of different kinds on the field at once (Petr 2026-12-06: "2x víc eventů"); missing: 1. */
    maxActive: z.number().int().min(1).optional(),
    pool: z.array(z.object({ kind: crisisKind.exclude(["choice"]), weight: positive, fromSeconds: nonNegative }).strict()),
    ram: z.object({
      hpScale: positive, speedScale: positive, hit: positive, everySeconds: positive,
      escorts: z.number().int().min(0), gold: nonNegative,
    }).strict(),
    caravan: z.object({
      hp: positive, distance: positive, speed: positive, escortRange: positive, arriveRange: positive,
      leaveSeconds: positive, gold: nonNegative, radius: positive,
      raiders: z.object({
        packs: z.number().int().min(0), size: z.number().int().min(1), everySeconds: positive, angle: positive,
      }).strict(),
    }).strict(),
    /** Crisis step 7 (sim/crisis-saboteurs.ts): `group` per gate, hp and walking x `hpScale` / `speedScale`; a blast
     *  takes `blast` of a barricade's max hp or `castleBlast` from the castle; none blew up: `gold` to every player. */
    saboteurs: z.object({
      group: z.number().int().min(1).max(6), hpScale: positive, speedScale: positive, blast: positive,
      castleBlast: nonNegative, gold: nonNegative,
    }).strict().optional(),
    /** sim/crisis-portal.ts: the keeper at `distance` with `hpScale`, `guards`; a pack of `packBase` + `packGrowth` x
     *  the packs before every `everySeconds`; it closes after `leaveSeconds`; killed: `gold` to every player. */
    portal: z.object({
      distance: positive, hpScale: positive, guards: z.number().int().min(0), everySeconds: positive,
      packBase: z.number().int().min(1), packGrowth: z.number().int().min(0), leaveSeconds: positive, gold: nonNegative,
    }).strict().optional(),
    /** sim/crisis-ritual.ts: the ritualist at `distance` with `hpScale`, `guards` for `seconds`; then `risen` rise
     *  `riseRadius` from the castle; killed in time: `gold` to every player. */
    ritual: z.object({
      distance: positive, hpScale: positive, guards: z.number().int().min(0), seconds: positive,
      risen: z.number().int().min(0), riseRadius: positive, gold: nonNegative,
    }).strict().optional(),
    /**
     * The golem (Petr 2026-12-05: "pokračuj na vývoji dalších eventů"; backlog item 12; sim/crisis-golem.ts): the
     * phase's elite with `hpScale` x its hp wakes on the spawn ring on a gate's axis and walks at `speedScale` to that
     * gate's barricade (hits x `barricadeHit`), then to the castle. Its stone skin takes x `armoredTaken`; two runes at
     * `runeDistance` from the castle, `runeSide` to either side of the gate's axis, each filled in `runeSeconds` by a
     * hero within `runeRange`; both lit crack it for `crackSeconds` (takes x `crackedTaken`), then the runes go dark
     * again. Killed: `gold` to every player (and the crisis's item).
     */
    golem: z.object({
      hpScale: positive, speedScale: positive, barricadeHit: positive, armoredTaken: positive, crackedTaken: positive,
      runeDistance: positive, runeSide: positive, runeRange: positive, runeSeconds: positive, crackSeconds: positive,
      gold: nonNegative,
    }).strict().optional(),
    /**
     * The forest fire (Petr 2026-12-05; backlog item 10; sim/crisis-fire.ts): `patches` fire patches of `radius`,
     * `spacing` apart across the way, start on a trees island `minDistance`..`maxDistance` from the castle off every
     * gate's axis (dot below `gateAvoid`) and creep to the ring wall (its radius + `wallMargin`) at `speed`, with a
     * `pack` of the phase's heavies. A hero inside a patch burns (`burnShare` of his max hp a second) and beats it out
     * in `douseSeconds`; the well `wellDistance` from the castle on the fire's way, `wellSide` to one side, filled in
     * `wellSeconds` by a hero within `wellRange`, puts out every patch. A patch at the wall burns `barricadeShare` of
     * the nearest barricade's max hp and `goldLoss` of every player's gold. None reached the wall: `gold` to every
     * player (and the crisis's item).
     */
    fire: z.object({
      patches: z.number().int().min(1).max(8), radius: positive, spacing: positive, minDistance: positive,
      maxDistance: positive, gateAvoid: z.number().min(-1).max(1), wallMargin: nonNegative, speed: positive,
      pack: z.number().int().min(0), burnShare: nonNegative, douseSeconds: positive, wellDistance: positive, wellSide: nonNegative,
      wellRange: positive, wellSeconds: positive, barricadeShare: nonNegative, goldLoss: nonNegative, gold: nonNegative,
    }).strict().optional(),
    /**
     * The lost knight (Petr 2026-12-05; backlog item 25; sim/crisis-knight.ts): in chains `distance` from the castle on
     * a gate's axis among `captors` heavies; a hero within `freeRange` frees him, else he dies after `limitSeconds`.
     * Free, he walks at `speed` to his gate while a hero is within `escortRange`, with `hp` x the enemies' damage scale;
     * every `everySeconds` the nearest enemy within `range` loses `share` of its max hp (a boss `bossShare`). Within
     * `arriveRange` of the gate: `gold` to every player (and the crisis's item), and he guards the gate for the rest of
     * the run (`guard`: the same strike, unhurt).
     */
    knight: z.object({
      distance: positive, captors: z.number().int().min(0), freeRange: positive, limitSeconds: positive, speed: positive,
      escortRange: positive, hp: positive, everySeconds: positive, range: positive, share: positive, bossShare: positive,
      arriveRange: positive, gold: nonNegative,
      guard: z.object({
        everySeconds: positive, range: positive, share: positive,
        /** 2026-12-06: the saved knight plays like the companion (sim/crisis-knight.ts updateAlly); missing: he stands. */
        speed: positive.optional(), follow: positive.optional(), fightRadius: positive.optional(),
      }).strict(),
    }).strict().optional(),
    /** Petr 2026-12-06 (sim/crisis-channel.ts): while a hero holds a crisis circle (obelisk stone, fire well), `size`
     *  heavies come at him every `everySeconds` (the first at once) from `distance` beyond the spot. */
    channel: z.object({ everySeconds: positive, size: z.number().int().min(1), distance: nonNegative }).strict().optional(),
    /** Crisis step 7b (sim/crisis-obelisk.ts): rune stones at `distance` on the gates' axes, each filled in `seconds`
     *  by a hero within `range`, calling `guards` heavies when lit; all lit within `limitSeconds`: `gold` to every
     *  player and for `blessSeconds` hero damage x `damage`, barricades take x `barricadeTaken`. */
    obelisk: z.object({
      distance: positive, range: positive, seconds: positive, limitSeconds: positive, guards: z.number().int().min(0),
      gold: nonNegative, blessSeconds: positive, damage: positive, barricadeTaken: positive,
    }).strict().optional(),
    /** Crisis step 7c (sim/crisis-refugees.ts): `count` refugees at `distance` walk at `speed` to the gate, safe within
     *  `arriveRange`, each of `hp`; `pursuers.packs` x `pursuers.size` heavies `pursuers.behind` farther out chase them;
     *  `gold` per saved one to every player; `minSaved` saved: done, and repairs cost x `workers.cost`, take x
     *  `workers.time` for the rest of the run. */
    refugees: z.object({
      count: z.number().int().min(1).max(8), distance: positive, speed: positive, hp: positive, arriveRange: positive,
      gold: nonNegative, minSaved: z.number().int().min(1),
      pursuers: z.object({ packs: z.number().int().min(0), size: z.number().int().min(1), behind: nonNegative }).strict(),
      workers: z.object({ cost: positive, time: positive }).strict(),
    }).strict().optional(),
    /** sim/crisis-nest.ts: a standing mother at `distance` with `hpScale`, `guards`; `brood` hunters after
     *  `firstSeconds`, each brood `fasterSeconds` sooner down to `fastestSeconds`; holds other crises back
     *  `busySeconds`; killed: `gold` to every player. */
    nest: z.object({
      distance: positive, hpScale: positive, guards: z.number().int().min(0), brood: z.number().int().min(1),
      firstSeconds: positive, fasterSeconds: nonNegative, fastestSeconds: positive, busySeconds: nonNegative,
      gold: nonNegative,
    }).strict().optional(),
    /** sim/crisis-thieves.ts: steal `share` of every player's gold (at most `most`); `count` carriers (hp x `hpScale`,
     *  walking x `speedScale`) run from `from` to `escape` on a gate's axis; each caught gives its part back x `bonus`. */
    thieves: z.object({
      count: z.number().int().min(1).max(8), share: z.number().min(0).max(1), most: nonNegative, from: positive,
      escape: positive, hpScale: positive, speedScale: positive, bonus: nonNegative,
    }).strict().optional(),
  }).strict().optional(),
  /**
   * The intensity director (crisis step 6, sim/director.ts): build -> peak -> relax. Stress (0..1, smoothed by
   * `smoothing`): the worst of 1 - the lowest living hero's hp share, (1 - castle hp share) x `castleWeight`, enemies
   * alive / maxAlive, enemies inside / `insideFull`, + `downStress` for `downSeconds` after a hero falls. Dominance:
   * kills / spawns of the last 20 s x (1 - stress). A peak after `peakAfterSeconds` of dominance over `peakDominance`
   * or `peakEverySeconds` after the last; it lasts `peakSeconds`, then a relax of `relaxSeconds` (at once when stress
   * passes `relaxStress`). Peak: packs x `peakPackScale`, one more elite in each pack but the first with
   * `peakEliteChance`. Relax: pack interval x `relaxIntervalScale`, rushes wait. A crisis is warned only out of a
   * relax and with stress up to `crisisStress`, waiting at most `crisisMaxWaitSeconds`. Missing: no director.
   */
  director: z.object({
    smoothing: z.number().gt(0).max(1),
    castleWeight: positive,
    insideFull: nonNegative,
    downStress: nonNegative,
    downSeconds: nonNegative,
    peakDominance: z.number().min(0).max(1),
    peakAfterSeconds: positive,
    peakEverySeconds: positive,
    peakSeconds: z.object({ min: z.number().int().positive(), max: z.number().int().positive() }).strict(),
    relaxSeconds: z.object({ min: z.number().int().positive(), max: z.number().int().positive() }).strict(),
    relaxStress: z.number().min(0).max(1),
    peakPackScale: positive,
    peakEliteChance: z.number().min(0).max(1),
    relaxIntervalScale: positive,
    crisisStress: z.number().min(0).max(1),
    crisisMaxWaitSeconds: nonNegative,
    /** Crisis step 7 (sim/elite-affixes.ts): an elite spawned in a peak with dominance over `dominance` gets one affix:
     *  swift (walking x `swift`), armored (damage taken x `armored`), vampiric (heals `vampiric` of its damage to a
     *  hero), explosive (at death a danger circle of `explosive.radius` lands after `explosive.seconds` for
     *  `explosive.damage` x its attack damage). */
    affixes: z.object({
      dominance: z.number().min(0).max(1), swift: positive, armored: positive, vampiric: nonNegative,
      explosive: z.object({ radius: positive, seconds: positive, damage: positive }).strict(),
    }).strict().optional(),
    /** Crisis step 7 (sim/boss-modifiers.ts): with the team's gear score (worn share x permanent level / max, 0..1) over
     *  `gear`, every boss gets one: enraged (damage x `enraged.damage`, walking x `enraged.speed`), shielded (a shield
     *  of `shield.share` of its hp taken first, regrown `shield.regrowSeconds` after it broke), summoner (`summoner.count`
     *  of the faction's foot beside it every `summoner.everySeconds`). */
    bossModifiers: z.object({
      gear: z.number().min(0).max(1),
      enraged: z.object({ damage: positive, speed: positive }).strict(),
      /** Petr 2026-12-06: gained only when the boss kills a hero (no regrow). */
      shield: z.object({ share: z.number().gt(0).max(1) }).strict(),
      summoner: z.object({ count: z.number().int().min(1), everySeconds: positive }).strict(),
    }).strict().optional(),
    /** Crisis step 7: with this many players or more, a peak's packs come from two opposite sides (0 = never). */
    pincerPlayers: z.number().int().min(0).optional(),
  }).strict().optional(),
  /**
   * The solo AI companion (plan 2026-12-05-solo-companion.md): `forMelee` plays with a melee hero, `forRanged` with a
   * ranged one; its hits deal `damage` of their damage, or `damageOf[its hero id]` when listed; a human's ping orders it for `orders.*Seconds`: Defend and
   * Assist / On my way hold the point within `holdRadius` and fight within `fightRadius` of it. Missing: no companion.
   */
  companion: z.object({
    forMelee: Slug, forRanged: Slug, damage: positive, damageOf: z.record(Slug, positive).optional(),
    orders: z.object({
      defendSeconds: positive, assistSeconds: positive, retreatSeconds: positive, repairSeconds: positive,
      holdRadius: positive, fightRadius: positive,
    }).strict(),
  }).strict().optional(),
  hero: z.object({
    collision: positive,
    baseRegen: nonNegative,
    regenPerStr: nonNegative,
    spellPowerPerInt: nonNegative,
    /**
     * The `power` a shared spell (slots after the ultimate) scales with, in place of the hero's own `power`, so a
     * shared spell bites the same for every hero (Int, gear and passives still count). Without it the hero's power.
     */
    sharedSpellPower: positive.optional(),
    cooldownSpeedPerInt: nonNegative,
    dash: z.object({
      distance: positive,
      seconds: positive,
      cooldownSeconds: positive,
      /** From hero level `fromLevel` the dash holds `count` charges; a spent charge comes back after cooldownSeconds, one at a time. */
      charges: z.object({ fromLevel: z.number().int().min(1), count: z.number().int().min(2).max(5) }).strict(),
    }).strict(),
    /**
     * The blink (key F) from hero level `fromLevel`: an instant teleport to the aimed point at any distance (straight
     * ahead by `aheadDistance` without an aim), then a burst of
     * `damage` x spell power within `radius` around the landing spot that stuns for `stunSeconds`.
     */
    blink: z.object({
      fromLevel: z.number().int().min(1),
      cooldownSeconds: positive,
      aheadDistance: positive,
      radius: positive,
      damage: positive,
      stunSeconds: z.number().min(0),
    }).strict(),
  }).strict(),
  autocast: z.object({
    novaMinEnemies: z.number().int().min(1),
    healBelow: z.number().min(0).max(1),
    shieldBelow: z.number().min(0).max(1),
  }).strict(),
  enemies: z.object({
    /** Every enemy's base hp and damage x this on every difficulty (Petr 2026-12-05: -15 %). Missing: x 1. */
    base: z.object({ hp: positive, damage: positive }).strict().optional(),
    maxAlive: z.number().int().positive(),
    siegerAggroRange: positive,
    leashRange: positive,
    /** New enemies get 1 + hp (damage) x (hero level - 1) times their hp (damage), on top of the time scaling. */
    levelScaling: z.object({ hp: z.number().min(0), damage: z.number().min(0) }).strict(),
    /** Knockback for the base attack and for an ability: initial speed = value / `seconds` (world units),
     *  fading linearly to zero over `seconds`, so the enemy travels about 0.67 × value. */
    knockback: z.object({ attack: nonNegative, ability: nonNegative, seconds: positive }).strict(),
    /** A stun lasts this share of its time on a boss. */
    bossStunScale: z.number().min(0).max(1),
    /** After a stun lands on a boss, further stuns do nothing for this long, counted from the stun's start
     *  (Petr 2026-11-29: bosses hit often froze in a chain of stuns). */
    bossStunImmuneSeconds: nonNegative.optional(),
  }).strict(),
  /** Timed events of the run, in the order of their time: elite rushes and minibosses. */
  events: z.array(z.discriminatedUnion("kind", [
    z.object({
      atSeconds: nonNegative,
      kind: z.literal("rush"),
      /** The elite and the heavy type of the faction of the rush's phase (sim/factions.ts); elites come first. */
      elites: z.number().int().min(0),
      heavies: z.number().int().min(0),
    }).strict().refine((r) => r.elites + r.heavies > 0, "needs at least one unit"),
    z.object({ atSeconds: nonNegative, kind: z.literal("boss"), enemy: Slug }).strict(),
  ])).superRefine((events, ctx) => {
    for (let i = 1; i < events.length; i++) {
      if (events[i]!.atSeconds < events[i - 1]!.atSeconds) {
        ctx.addIssue({ code: "custom", path: [i, "atSeconds"], message: "below the event before it" });
      }
    }
  }),
  /**
   * Enemy factions by phase, ascending by `fromPhase` (1-based); the first starts at phase 1. A faction's elite comes as
   * the elite of its phases and of its rushes; its heavy type fills a rush after the elites.
   */
  factions: z.array(z.object({
    id: FactionId,
    name: LocalizedText,
    fromPhase: z.number().int().min(1),
    elite: Slug,
    heavy: Slug,
  }).strict()).min(1).superRefine((factions, ctx) => {
    if (factions[0]!.fromPhase !== 1) ctx.addIssue({ code: "custom", path: [0, "fromPhase"], message: "the first faction must start at phase 1" });
    for (let i = 1; i < factions.length; i++) {
      if (factions[i]!.fromPhase <= factions[i - 1]!.fromPhase) {
        ctx.addIssue({ code: "custom", path: [i, "fromPhase"], message: "not above the faction before it" });
      }
    }
  }),
  /** Values for debug tools only. `phaseXp[n]` is the XP a hero has at the start of phase n + 1 (`?phase`). */
  debug: z.object({
    phaseXp: z.array(nonNegative).superRefine((xp, ctx) => {
      for (let i = 1; i < xp.length; i++) {
        if (xp[i]! < xp[i - 1]!) ctx.addIssue({ code: "custom", path: [i], message: "below the value before it" });
      }
    }),
  }).strict(),
  /** Enemies come in packs: one pack is one direction and one role. */
  phases: z.array(z.object({
    /** Enemy id to weight; each member of a pack is drawn from it. */
    mix: z.record(Slug, positive).refine((mix) => Object.keys(mix).length > 0, "needs at least one enemy"),
    pack: z.object({
      min: z.number().int().min(1),
      max: z.number().int().min(1),
      everySeconds: positive,
    }).strict().refine((pack) => pack.min <= pack.max, "min is above max"),
    /** Packs sent at once in every interval, from different sides. */
    packs: z.number().int().min(1).max(6),
    /** Chance that a pack hunts the hero in place of walking to the castle. */
    hunterShare: z.number().min(0).max(1),
    /** Elites that come once, with the first pack of the first interval of the phase. */
    elites: z.number().int().min(0),
  }).strict()).min(1),
  /**
   * Boss spells (Petr 2026-11-28, sim/boss-spells.ts): every boss casts rain, line and nova in turn, one every
   * everySeconds (the first firstSeconds after it arrives) while a hero is within castRange. A circle deals
   * damageShare x the boss's slam damage (else its attack's damageMax), x its damage scale, through armor, at most
   * once per cast and hero.
   */
  bossSpells: z.object({
    everySeconds: positive,
    firstSeconds: nonNegative,
    castRange: positive,
    damageShare: positive,
    rain: z.object({ count: z.number().int().min(1).max(12), radius: positive, spread: positive, windupSeconds: positive }).strict(),
    line: z.object({ count: z.number().int().min(1).max(12), radius: positive, step: positive, windupSeconds: positive }).strict(),
    nova: z.object({ radius: positive, windupSeconds: positive }).strict(),
    /**
     * Crisis step 9 (spec: the boss changes at 50 % hp): at hpShare of its max hp a boss enters phase 2 once, casts
     * the ring at once, then four spells in turn every everySeconds x spellEvery and walks x speed. The ring: `count`
     * circles (a divisor of 12: fixed angles, no trig) of `radius` at `distance` around the boss.
     */
    phase2: z.object({
      hpShare: z.number().positive().max(1),
      spellEvery: positive,
      speed: positive,
      ring: z.object({
        count: z.union([z.literal(4), z.literal(6), z.literal(12)]),
        radius: positive,
        distance: positive,
        windupSeconds: positive,
      }).strict(),
    }).strict(),
    /**
     * Petr 2026-12-06 ("každým rozdílným elitám přidej jeden ze signature spellů bosse"): each faction elite named in
     * `spells` casts that one boss spell (rain, line, nova or ring) every everySeconds (the first firstSeconds after
     * it is first seen) while a hero is within castRange; a circle deals damageShare x its attack's damageMax, x its
     * damage scale, through armor.
     */
    elites: z.object({
      everySeconds: positive,
      firstSeconds: nonNegative,
      damageShare: positive,
      spells: z.record(z.string(), z.enum(["rain", "line", "nova", "ring"])),
    }).strict().optional(),
  }).strict(),
  /** Multiplier on all damage enemies deal to the hero (not to the castle). */
  threat: z.object({ heroDamageTaken: positive }).strict(),
  /**
   * Sustain (spec 2026-11-19): lifesteal from gear with a cap per second, hearts dropped by enemies and orbs on the map
   * whose effects last buffSeconds (sim/buffs.ts, sim/orbs.ts).
   */
  sustain: z.object({
    buffSeconds: positive,
    /** Lifesteal heals at most capPerSecond x max hp in one second. */
    lifesteal: z.object({ capPerSecond: z.number().positive().max(1) }).strict(),
    /** A common enemy drops a heart with `chance` (elites and bosses always); a heart heals healShare x max hp. */
    hearts: z.object({ chance: z.number().positive().max(1), healShare: z.number().positive().max(1) }).strict(),
    orbs: z.object({
      maxOnMap: z.number().int().min(1).max(8),
      /** When each orb place first spawns its orb; one value per place. */
      firstSeconds: z.array(nonNegative),
      respawnSeconds: z.object({ min: positive, max: positive }).strict()
        .refine((r) => r.min <= r.max, "min is above max"),
      minCastleDistance: nonNegative,
      maxCastleDistance: positive,
      minSpacing: nonNegative,
      chestSpacing: nonNegative,
      pickupRadius: positive,
    }).strict()
      .refine((o) => o.firstSeconds.length === o.maxOnMap, { path: ["firstSeconds"], message: "needs one value per orb place (maxOnMap)" })
      .refine((o) => o.minCastleDistance < o.maxCastleDistance, { path: ["minCastleDistance"], message: "minCastleDistance is not below maxCastleDistance" }),
    boots: z.object({ moveSpeed: positive }).strict(),
    berserk: z.object({ damage: positive }).strict(),
    heal: z.object({ share: positive }).strict(),
  }).strict(),
  /**
   * Item numbers with permanent level B and chest levels T: the level-1 numbers x
   * (1 + levelStep x max(B - 1, 0) + chestLevelStep x T); an item a chest gave has B = 0.
   */
  gear: z.object({ levelStep: nonNegative, chestLevelStep: nonNegative, maxPermanentLevel: z.number().int().min(1) }).strict(),
  /** `count` chests lie on the map; the n-th one opened costs basePrice x priceGrowth^(n - 1) gold. */
  chests: z.object({
    count: z.number().int().min(1).max(8),
    basePrice: positive,
    priceGrowth: z.number().min(1),
    minCastleDistance: nonNegative,
    maxCastleDistance: positive,
    minSpacing: nonNegative,
    pickupRadius: positive,
    slotsPerOffer: z.number().int().min(1).max(16),
    /** Weights of the rarity each card of an offer rolls, before magic find. */
    rarityWeights: RarityWeightsSchema,
    /**
     * The item types a chest offers (Petr 2026-12-04: chests only get and raise rings, trinkets and the neck); every
     * slot of these types can get a card. Missing: every type.
     */
    slotTypes: z.array(SlotTypeSchema).min(1).optional(),
  }).strict().refine((c) => c.minCastleDistance < c.maxCastleDistance, "minCastleDistance is not below maxCastleDistance")
    .refine((c) => c.slotTypes === undefined || slotCount(c.slotTypes) >= c.slotsPerOffer, "slotTypes have fewer slots than slotsPerOffer"),
  /**
   * Magic find: effective = MF x limit / (MF + limit); every rarity above the lowest of a weight table is
   * multiplied by (1 + effective x rarityFactor[rarity]) (sim/magic-find.ts).
   */
  magicFind: z.object({
    limit: positive,
    rarityFactor: z.object({ rare: nonNegative, epic: nonNegative, legendary: nonNegative, mythic: nonNegative }).strict(),
  }).strict(),
  /**
   * Random items (spec 2026-11-26 random items, docs/DECISIONS.md section Random items). A rolled item has the
   * base's implicit row (`implicitPoints`) and `affixCount` affix rows that share the rest of the rarity's budget:
   * row i gets (budget - implicitPoints) x weight_i / sum of weights x a roll in [1 - rowRoll, 1 + rowRoll], where
   * weight_i is the weight of the row's tier. A tier rolls only when the item power reaches its `minPower`.
   * Item power = power.boss[boss order] or chestBase + chestPerPhase x phase, + perWorld x (world - 1) +
   * difficulty; a dropped item's level is the highest whose `levelAtPower` the power reaches.
   */
  loot: z.object({
    /** Share of the affixes drawn from the hero's primary attribute's pool (the rest from all). */
    smartShare: z.number().min(0).max(1),
    /** Items the collection holds at most. */
    collectionLimit: z.number().int().positive(),
    /** Point budget of an item at level 1 (the design/items.yaml header); named items are held to it by the tests. */
    budget: z.object({ common: positive, rare: positive, epic: positive, legendary: positive, mythic: positive }).strict(),
    implicitPoints: positive,
    rowRoll: z.number().min(0).max(0.5),
    affixCount: z.object({
      common: z.number().int().min(1), rare: z.number().int().min(1), epic: z.number().int().min(1),
      legendary: z.number().int().min(1), mythic: z.number().int().min(1),
    }).strict(),
    /** Share of a drop or chest card of the rarity that is a named item instead of a rolled one. */
    namedShare: z.object({
      common: z.number().min(0).max(1), rare: z.number().min(0).max(1), epic: z.number().min(0).max(1),
      legendary: z.number().min(0).max(1), mythic: z.number().min(0).max(1),
    }).strict(),
    /**
     * Share of the chest cards drawn for a slot that already wears the drawn rarity or a higher one that become a
     * Level card of the worn item; the rest move to a slot where the rarity is an upgrade (sim/chests.ts).
     */
    upgradeShare: z.number().min(0).max(1),
    /** Gold a salvaged item of the rarity gives for the next run's chests. */
    salvageGold: z.object({
      common: nonNegative, rare: nonNegative, epic: nonNegative, legendary: nonNegative, mythic: nonNegative,
    }).strict(),
    /** The most salvage gold the bank keeps; the next solo run starts with it. */
    bankLimit: z.number().int().nonnegative(),
    /** T1-T4 from the lowest; a higher tier is a bigger share of the budget. */
    tiers: z.array(z.object({ weight: positive, minPower: nonNegative }).strict()).length(4)
      .refine((t) => t.every((tier, i) => i === 0 || (tier.weight > t[i - 1]!.weight && tier.minPower > t[i - 1]!.minPower)), {
        message: "tier weights and minPower must rise",
      }),
    power: z.object({
      /** By the boss's order in the run (rules.drops). */
      boss: z.array(nonNegative).min(1),
      chestBase: nonNegative,
      chestPerPhase: nonNegative,
      perWorld: nonNegative,
      difficulty: z.object({ normal: nonNegative, insane: nonNegative, hell: nonNegative }).strict(),
    }).strict(),
    /** The least item power of item levels 1, 2, ... (one value per level up to gear.maxPermanentLevel). */
    levelAtPower: z.array(nonNegative).min(1)
      .refine((l) => l[0] === 0 && l.every((v, i) => i === 0 || v > l[i - 1]!), { message: "must start at 0 and rise" }),
    /** Extra damage of a critical basic attack before gear adds crit damage (0.5: a crit deals 150 %). */
    critDamage: positive,
    /** The most the summed gear gives of these shares (sim/hero.ts heroStats). */
    caps: z.object({ critChance: z.number().gt(0).max(1), critDamage: z.number().gt(0), dodge: z.number().gt(0).max(1), damageTaken: z.number().gt(0).max(1) }).strict(),
    /** The effect a mythic roll draws one of (sim/gear-effects.ts), with its fixed numbers. */
    mythicEffects: z.array(EffectSchema).min(1),
  }).strict(),
  /** What a boss drops: the rarity is drawn by these weights. */
  drops: z.array(z.object({
    boss: Slug,
    weights: RarityWeightsSchema,
  }).strict()),
  /** Petr 2026-12-06: only every `every`-th completed crisis gives a permanent item (meta/drop.ts rollCrisisDrop). */
  crisisDrops: z.object({ every: z.number().int().min(1) }).strict().optional(),
  progression: z.object({
    xpFirst: positive,
    xpStep: nonNegative,
    /** XP to leave a level grows by this x (level - 1)^2 on top of the step (Petr's batch 3); none when left out. */
    xpQuad: nonNegative.optional(),
    magnetRadius: positive,
    crystalSpeed: positive,
    pickupRadius: positive,
    attributeCardAmount: positive,
    cardsPerOffer: z.number().int().positive(),
    ultimateFromLevel: z.number().int().min(1),
    ultimateLevelStep: z.number().int().min(1),
    sharedSpells: z.array(Slug).min(1),
    passives: z.array(Slug).min(1),
    sharedSpellSlots: z.number().int().min(0),
    passiveSlots: z.number().int().min(0),
    cardWeights: z.object({
      signature: positive,
      sharedUpgrade: positive,
      newSpell: positive,
      newPassive: positive,
    }).strict(),
  }).strict(),
  /**
   * Difficulties and worlds (spec 2026-11-21 4.2, sim/difficulty.ts): enemy hp and damage x level x
   * (1 + worldStep x (world - 1)); gold x (1 + goldPerWorld x (world - 1)); magic find + magicFindPerWorld x
   * (world - 1) + level.magicFind.
   */
  difficulty: z.object({
    worldStep: z.object({ hp: nonNegative, damage: nonNegative }).strict(),
    reward: z.object({ goldPerWorld: nonNegative, magicFindPerWorld: nonNegative }).strict(),
    levels: z.object({ normal: DifficultyLevelSchema, insane: DifficultyLevelSchema, hell: DifficultyLevelSchema }).strict(),
  }).strict(),
  /**
   * Co-op (multiplayer migration step 6, sim/difficulty.ts, sim/revive.ts): with n players enemy hp, damage, pack
   * sizes, elite hp, the castle's hp (`castleHp`, step 8) and the barricades' hp (`barricadeHp`, crisis step 3) are each x (1 + perPlayer.x x (n - 1)) on top of the
   * difficulty; `chests` more chests lie on
   * the map per extra player. `extraPlayers` (2026-11-28) is the count of extra players (n - 1 before) that the
   * multipliers and the XP share use for 2, 3 and 4 players, so a bigger group need not grow harder in a straight
   * line; the chests stay (n - 1). A fallen hero is revived by a living teammate within `revive.radius` for
   * `revive.seconds`, back at `revive.hpShare` of his max hp. One player: all of it is x 1.
   */
  coop: z.object({
    extraPlayers: z.array(nonNegative).length(3),
    perPlayer: z.object({
      hp: nonNegative, damage: nonNegative, packSize: nonNegative, eliteHp: nonNegative, castleHp: nonNegative, barricadeHp: nonNegative,
      chests: z.number().int().min(0).max(4),
    }).strict(),
    revive: z.object({
      seconds: positive, radius: positive, hpShare: z.number().gt(0).max(1),
      /** Petr 2026-12-05: the speed by the count of revivers (1, 2, 3 ...); a break of graceSeconds keeps the progress. */
      teamSpeed: z.array(positive).min(1).optional(), graceSeconds: nonNegative.optional(),
    }).strict(),
  }).strict(),
}).strict();

export type Rules = z.infer<typeof RulesSchema>;
