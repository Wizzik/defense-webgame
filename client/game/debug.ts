import type { GearSession } from "./gear-session";
import { emptyCounts, type VfxCounts } from "../render/vfx/vfx";
import type { DifficultyId, Rarity, SlotType, StatId } from "../../data/schema";
import { RARITIES, SLOT_TYPES, STAT_IDS } from "../../data/schema";
import { groundSpeedScale,
  type ChestOffer, chestPrice, debugDropHeart, debugGrantGold, debugGrantXp, debugSetAbilityLevel, debugSpawnEach, debugSpawnOrb,
  debugWear, killEnemy, recomputeGear, Rng, rollItem, wearRolled, learnAbility, OrbKind, debugHazard, hazardPending,
  type Run,
  EMPTY_ITEM, itemStatAt, MAX_ROWS, ROLLED_ITEM, SLOT_IDS, type SlotId, slotTypeOf, TICKS_PER_SECOND, CrisisKind, saboteursLeft, thievesLeft, golemCracked, firesBurning,
} from "../../sim";
import { enemyName } from "../ui/boss-name";
import { latestBoss, runPhase } from "./boss";
import type { Backend, GpuInfo } from "../render/gpu";
import type { PlayerSnapshot } from "./net-snapshot";
import type { NetStats } from "../net/coop-net";
import { cardItem } from "../ui/rolled-item";
import { meterLines } from "../ui/damage-meter-lines";
import { killRows, playerKills } from "../ui/party-meter-lines";
import { namedLevels } from "../../meta";

const CHEST_ACTIONS = ["new", "choice", "level"] as const;
/** Orb kinds by OrbKind value. */
const ORB_TYPES = ["boots", "berserk", "heal"] as const;
type OrbType = (typeof ORB_TYPES)[number];
/** The chest offer `chestCards` was built from. */
let shownOffer: ChestOffer | null = null;

/** Read by the e2e tests; refreshed every frame. */
/** Crisis names for `debug.crisis` (crisis steps 5 and 7). */
type CrisisName = "caravan" | "ram" | "choice" | "saboteurs" | "portal" | "ritual" | "obelisk" | "refugees" | "nest" | "thieves" | "golem" | "fire" | "knight";
const CRISIS_KINDS: Record<CrisisName, number> = {
  caravan: CrisisKind.Caravan, ram: CrisisKind.Ram, choice: CrisisKind.Choice,
  saboteurs: CrisisKind.Saboteurs, portal: CrisisKind.Portal, ritual: CrisisKind.Ritual, obelisk: CrisisKind.Obelisk,
  refugees: CrisisKind.Refugees, nest: CrisisKind.Nest, thieves: CrisisKind.Thieves, golem: CrisisKind.Golem,
  fire: CrisisKind.Fire, knight: CrisisKind.Captive,
};

export interface GameSnapshot {
  backend: Backend;
  gpu: GpuInfo;
  frames: number;
  screen: "menu" | "playing" | "levelUp" | "chest" | "won" | "lost";
  tick: number;
  level: number;
  kills: number;
  heroHp: number;
  castleHp: number;
  /** Crisis step 3: the weighted count of enemies inside the ring wall and the hp of each gate's barricade. */
  inside: number;
  barricades: number[];
  /** Crisis step 4: per site (barricades, then tower spots) the running job (-1 none, 0 repair, 1-3 a tower) and its
   *  progress 0..1; per gate the built tower (0 none, 1 Frost, 2 Lightning, 3 Ballista). */
  /** `upgrades`: per gate the levels of the tower's upgrades [power, speed, special] (crisis step 8). */
  build: { jobs: number[]; progress: number[]; towers: number[]; upgrades: number[][] };
  /** Crisis step 5: the ram's gate (-1 none), the caravan (gate -1 none, hp, escorted) and the outcomes so far. */
  /** Crisis step 6: the director's mode ("build", "peak", "relax"), stress and dominance (0..1, two decimals). */
  director: { state: string; stress: number; dominance: number };
  crisis: {
    ramGate: number; caravanGate: number; caravanHp: number; escorted: boolean; saved: number; killed: number;
    /** Crisis step 7: saboteurs left, the portal's and the ritual's gate (-1 none), crises done in all. */
    saboteurs: number; portalGate: number; ritualGate: number; done: number;
    /** Crisis step 7b: the obelisk's stones (1 lit) while it waits, and whether its blessing runs. */
    stones: number[]; blessed: boolean;
    /** Crisis step 7c: the refugees' and the nest's gate (-1 none), thieves still running. */
    refugeeGate: number; nestGate: number; thieves: number;
    /** The golem's gate (-1 none) and whether its skin is cracked (Petr 2026-12-05); its runes are in `stones`. */
    golemGate: number; golemCracked: boolean;
    /** The forest fire's nearest gate (-1 none), patches burning and the first patch's place; the knight's KnightState (0 none, 1 chained, 2 walking,
     *  3 guard) and gate (Petr 2026-12-05). The fire's well is `stones[0]`. */
    fireGate: number; fires: number; fireX: number; fireY: number; knight: number; knightGate: number;
  };
  enemies: number;
  /** How many different enemy types are alive. */
  enemyTypes: number;
  hero: string;
  heroX: number;
  heroY: number;
  /** Level per slot (10 slots: 0-2 signature, 3 ultimate, 4-5 shared spells, 6-9 passives; 0 = not learned). */
  abilityLevels: number[];
  /** Ticks left per slot. */
  abilityCooldowns: number[];
  /** Ability id per slot, "" for an empty shared-spell or passive slot. */
  abilityIds: string[];
  ultimateAuto: boolean;
  allies: number;
  projectiles: number;
  /** Pack arrows on screen. */
  packArrows: number;
  /** Enemies in a charge (windup or run). */
  charging: number;
  /** Phase of the run from 1; the finale is one past the last phase (21). */
  phase: number;
  /** The living boss that came last; `x`, `y` are simulation coordinates. */
  boss: { id: string; name: string; hp: number; maxHp: number; x: number; y: number } | null;
  /** Slams winding up (warning circles on the ground). */
  slams: number;
  /** What the renderer built: `heroModels` is how many hero figures stand in the scene (refreshed every frame), `slamRings` how many slam circles lie on the floor, `bossZoneRings` how many boss spell circles, `particles` how many weather particles are drawn, `vfx` the live spell effect instances per VFX layer. */
  render: { enemyMeshes: number; heroModels: number; shadows: boolean; slamRings: number; healthBars: number; bossZoneRings: number; hazardRings: number; particles: number; pools: number; vfx: VfxCounts };
  /** Co-op (multiplayer migration step 7): the player this window steers, every player, and the net loop's numbers (null alone). */
  local: number;
  players: PlayerSnapshot[];
  net: NetStats | null;
  /** Gold the hero holds. */
  gold: number;
  /** Gold the next chest costs. */
  chestPrice: number;
  /** The chests on the map, in simulation coordinates. */
  chests: { x: number; y: number }[];
  chestsOpened: number;
  /** The cards of the open chest (slot id, item id, its rarity, what the pick does); null outside the "chest" screen. */
  /** `item` of a rolled (random) card is "rolled-<base id>"; `rolled` tells it apart; `name` in both languages. */
  chestCards: {
    slot: SlotId; item: string; rarity: Rarity; action: "new" | "choice" | "level"; rolled: boolean; name: { en: string; cs: string };
  }[] | null;
  /** Index of the chest card whose compare panel is open, or null. */
  chestCompare: number | null;
  /** The settings panel is open. */
  settingsOpen: boolean;
  /** The 16 gear slots in the order of `SLOT_IDS`: item id and levels, or null for an empty slot. */
  /**
   * `item` of a rolled item is "rolled-<base id>" and `rolled` is true; `rows` are its rows (the base's own first):
   * stat id, value at the slot's levels (base + temp) and tier (1-4 for T1-T4, 0 for the base's row); a named item
   * has no rows.
   */
  gear: ({ item: string; base: number; temp: number; rolled: boolean; rows: GearRowSnapshot[] } | null)[];
  /** The named items of the collection: item id to its permanent level. */
  collection: Record<string, number>;
  /** Records in the collection: named and rolled items. */
  collectionSize: number;
  /** Whether the gear is stored in this browser (false with ?debug=1 and without storage). */
  gearSaved: boolean;
  /** The living orbs on the map, in simulation coordinates. */
  orbs: { type: OrbType; x: number; y: number }[];
  /** Hearts on the ground. */
  hearts: number;
  /** Seconds left of each orb effect (0 when it does not run). */
  buffs: { boots: number; berserk: number; heal: number };
  /** The hero's lifesteal from gear (a share). */
  lifesteal: number;
  /**
   * The local player's damage meter (sim/damage-meter.ts), refreshed every 15 steps: `total` and one row per source
   * with damage, the biggest first (`source`: slot 0-9, 10 attack, 11 item effects, 12 thorns; `ability` id or "").
   */
  meter: { total: number; rows: { source: number; ability: string; damage: number; share: number }[];
    /** The party meter (Petr 2026-12-05): damage and kills per player in player order, kills by nobody's hits. */
    party: { hero: string; damage: number; kills: number }[]; worldKills: number };
  /** Id of the enemy faction of the current phase (`human`, `orc`, `undead`, `elf`). */
  faction: string;
  /** Seconds left of the web's slow and of the roots on the hero (0 when none runs). */
  slowed: number;
  rooted: number;
  /** World (1-5) and difficulty of the current run. */
  world: number;
  difficulty: DifficultyId;
  /** courseKey ("3-insane") of every unlocked world and difficulty. */
  unlocked: string[];
  /** Whether the world progress is stored in this browser (false with ?debug=1 and without storage). */
  progressSaved: boolean;
  /** Obstacles of the run's map: islands + wall segments. */
  obstacles: number;
  /**
   * The world's natural event: its kind, seconds until the nearest bolt strikes (0 when none waits), storm waves or
   * weathers so far, seconds left of the running weather, seconds until an announced weather starts, and the walking
   * speed scale of the ground under the hero (paths 1.15, thicket 0.7, else 1).
   */
  hazard: {
    kind: "storm" | "weather" | "thicket" | "meteors"; pending: number; waves: number; weather: number; warning: number; ground: number;
    /** The local hero is chilled by the blizzard (world 4). */
    chilled: boolean;
    /** Burning pools of fire (world 5). */
    pools: number;
  };
  /** Only with ?debug=1. */
  debug?: {
    grantXp(amount: number): void;
    grantGold(amount: number): void;
    /** Crisis steps 5 and 7: a crisis of `kind` is warned now (it starts after the warning), whatever the director says. */
    crisis(kind: CrisisName): void;
    /** Puts an item into the collection at a permanent level. */
    grantItem(id: string, level: number): void;
    /** Empties the collection and the dolls. */
    clearGear(): void;
    /**
     * Rolls a random item into the collection: slot type or slot id, rarity, item power (0-12: tiers and level), for
     * the local hero's primary attribute; returns its uid. Throws an Error for an unknown slot or rarity.
     */
    grantRolled(slot: string, rarity: string, power: number): number;
    setAbilityLevel(slot: number, level: number): void;
    /** Learns a shared spell or passive (by id) into an empty slot; throws an Error when the rules refuse it. */
    learn(slot: number, abilityId: string): void;
    /** One hunter of every common enemy type of the current faction (no risen), in a row north of the hero. */
    spawnEach(): void;
    /** One hunter of every type of the faction `id` (no risen); throws an Error for an unknown faction. */
    spawnFaction(id: string): void;
    /** Moves the hero to simulation coordinates, clamped to the arena. */
    teleport(x: number, y: number): void;
    /** Kills every living boss; the fall of the final boss wins the run in the next step. */
    killBoss(): void;
    /** Multiplies the hp and max hp of every living boss by `factor` (e2e: a boss that lives to its first slam). */
    scaleBossHp(factor: number): void;
    /** Picks chest card `index` through the next step's input; for a Choice card `side` keeps or takes. */
    chooseChest(index: number, side: "keep" | "take"): void;
    /** Puts an item (by id) into a gear slot (by id) of the run as a chest item at level 1; throws on an unknown id. */
    wear(slotId: string, itemId: string): void;
    /**
     * Puts a random item of `rarity` (item power 0, the hero's attribute, a generator seeded by the slot) into a gear
     * slot of the run as a chest item at level 1; throws on an unknown slot or rarity.
     */
    wearRolled(slotId: string, rarity: string): void;
    /** An orb of the type 150 ahead of the hero; throws on an unknown type. */
    spawnOrb(type: string): void;
    /** A heart 100 ahead of the hero. */
    dropHeart(): void;
    /** A wave of the world's storm, or its weather, at once (nothing in a thicket world). */
    hazard(): void;
    /** Co-op (?mate): player `p`'s hero falls (hp 0); a teammate standing on him revives him. Only a local run. */
    down(p: number): void;
    /** Takes `amount` hp from the local hero (at least 1 left): a hurt hero for tests without waiting on enemies. */
    hurt(amount: number): void;
  };
}

declare global {
  interface Window {
    __game?: GameSnapshot;
  }
}

/** One row of a worn random item in `window.__game.gear`. */
export interface GearRowSnapshot {
  stat: StatId;
  value: number;
  tier: number;
}

/** Creates the snapshot and publishes it as `window.__game`. */
export function publishSnapshot(backend: Backend, gpu: GpuInfo): GameSnapshot {
  const snapshot: GameSnapshot = {
    backend, gpu, frames: 0, screen: "menu", tick: 0, level: 0, kills: 0, heroHp: 0, castleHp: 0, inside: 0, barricades: [], build: { jobs: [], progress: [], towers: [], upgrades: [] },
    director: { state: "build", stress: 0, dominance: 0 },
    crisis: {
      ramGate: -1, caravanGate: -1, caravanHp: 0, escorted: false, saved: 0, killed: 0, saboteurs: 0, portalGate: -1,
      ritualGate: -1, done: 0, stones: [], blessed: false,
      refugeeGate: -1, nestGate: -1, thieves: 0, golemGate: -1, golemCracked: false,
      fireGate: -1, fires: 0, fireX: 0, fireY: 0, knight: 0, knightGate: -1,
    }, enemies: 0, enemyTypes: 0,
    hero: "", heroX: 0, heroY: 0, abilityLevels: [], abilityCooldowns: [], abilityIds: [], ultimateAuto: true, allies: 0,
    projectiles: 0, packArrows: 0, charging: 0, phase: 1, boss: null, slams: 0,
    render: { enemyMeshes: 0, heroModels: 0, shadows: false, slamRings: 0, healthBars: 0, bossZoneRings: 0, hazardRings: 0, particles: 0, pools: 0, vfx: emptyCounts() },
    local: 0, players: [], net: null,
    gold: 0, chestPrice: 0, chests: [], chestsOpened: 0, chestCards: null, chestCompare: null, settingsOpen: false, gear: [], collection: {}, collectionSize: 0, gearSaved: false,
    orbs: [], hearts: 0, buffs: { boots: 0, berserk: 0, heal: 0 }, lifesteal: 0, meter: { total: 0, rows: [], party: [], worldKills: 0 },
    faction: "human", slowed: 0, rooted: 0, world: 1, difficulty: "normal", unlocked: [], progressSaved: false,
    obstacles: 0, hazard: { kind: "storm", pending: 0, waves: 0, weather: 0, warning: 0, ground: 1, chilled: false, pools: 0 },
  };
  window.__game = snapshot;
  return snapshot;
}

/** Adds `window.__game.debug`; `getRun` is read at call time because the run is replaced on every start. */
/** `deliver` hands the run's events to the views, as the session does after a step; `pick` sets the next step's card. */
export function addDebugHooks(
  snapshot: GameSnapshot, getRun: () => Run | null, gear: GearSession, deliver: (run: Run) => void,
  pick: (index: number, keep: boolean) => void,
): void {
  snapshot.debug = {
    grantXp(amount: number): void {
      const run = getRun();
      if (run) debugGrantXp(run, amount);
    },
    // the snapshot's collection is refreshed once a frame; a test that reads it right after a change must not
    // depend on a frame having passed (a slow software renderer), so these two publish at once
    grantItem(id: string, level: number): void {
      gear.grant(id, level);
      snapshot.collection = namedLevels(gear.save);
      snapshot.collectionSize = gear.save.items.length;
    },
    grantRolled(slot: string, rarity: string, power: number): number {
      const index = (SLOT_IDS as readonly string[]).indexOf(slot);
      const type = index >= 0 ? slotTypeOf(index) : (SLOT_TYPES as readonly string[]).includes(slot) ? (slot as SlotType) : null;
      if (!type) throw new Error(`debug.grantRolled: unknown slot "${slot}"`);
      if (!(RARITIES as readonly string[]).includes(rarity)) throw new Error(`debug.grantRolled: unknown rarity "${rarity}"`);
      const primary = getRun()?.hero.def.primary ?? "str";
      const uid = gear.grantRolled(type, rarity as Rarity, Math.max(0, power), primary);
      snapshot.collectionSize = gear.save.items.length;
      return uid;
    },
    clearGear(): void {
      gear.clear();
      snapshot.collection = namedLevels(gear.save);
      snapshot.collectionSize = gear.save.items.length;
    },
    grantGold(amount: number): void {
      const run = getRun();
      if (run) debugGrantGold(run, amount);
    },
    crisis(kind: CrisisName): void {
      const run = getRun();
      const rule = run?.data.rules.crises;
      if (!run || !rule || run.walls.count === 0 || run.lab) return;
      const c = run.crises;
      c.pendingKind = CRISIS_KINDS[kind];
      c.pendingTick = run.tick + 1 + Math.round(rule.warnSeconds * TICKS_PER_SECOND);
      c.warned = false;
      c.held = Number.MAX_SAFE_INTEGER;
    },
    setAbilityLevel(slot: number, level: number): void {
      const run = getRun();
      if (run) debugSetAbilityLevel(run, slot, level);
    },
    learn(slot: number, abilityId: string): void {
      const run = getRun();
      if (!run) return;
      const index = run.data.abilities.findIndex((a) => a.id === abilityId);
      if (index < 0) throw new Error(`debug.learn: unknown ability "${abilityId}"`);
      learnAbility(run, slot, index);
    },
    spawnEach(): void {
      const run = getRun();
      if (run) debugSpawnEach(run);
    },
    spawnFaction(id: string): void {
      const run = getRun();
      if (!run) return;
      const faction = run.data.rules.factions.find((f) => f.id === id);
      if (!faction) throw new Error(`debug.spawnFaction: unknown faction "${id}"`);
      debugSpawnEach(run, faction.id);
    },
    teleport(x: number, y: number): void {
      const run = getRun();
      if (!run) return;
      const { hero } = run;
      const { arena } = run.data.rules;
      const limitX = arena.width / 2 - hero.stats.collision;
      const limitY = arena.height / 2 - hero.stats.collision;
      hero.x = hero.prevX = Math.max(-limitX, Math.min(limitX, x));
      hero.y = hero.prevY = Math.max(-limitY, Math.min(limitY, y));
    },
    scaleBossHp(factor: number): void {
      const run = getRun();
      if (!run) return;
      const { enemies } = run;
      for (let i = 0; i < enemies.capacity; i++) {
        if (enemies.alive[i] === 1 && run.isBoss[enemies.type[i]!] === 1) {
          enemies.hp[i] = enemies.hp[i]! * factor;
          enemies.maxHp[i] = enemies.maxHp[i]! * factor;
        }
      }
    },
    killBoss(): void {
      const run = getRun();
      if (!run) return;
      const { enemies } = run;
      // the kill happens between two steps: its events (death, boss death and the drop) are delivered here
      run.events.clear();
      for (let i = 0; i < enemies.capacity; i++) {
        if (enemies.alive[i] === 1 && run.isBoss[enemies.type[i]!] === 1) killEnemy(run, i);
      }
      deliver(run);
    },
    chooseChest(index: number, side: "keep" | "take"): void {
      pick(index, side === "keep");
    },
    wear(slotId: string, itemId: string): void {
      const run = getRun();
      if (!run) return;
      const slot = (SLOT_IDS as readonly string[]).indexOf(slotId);
      if (slot < 0) throw new Error(`debug.wear: unknown slot "${slotId}"`);
      const item = run.data.items.findIndex((i) => i.id === itemId);
      if (item < 0) throw new Error(`debug.wear: unknown item "${itemId}"`);
      debugWear(run, slot, item);
    },
    wearRolled(slotId: string, rarity: string): void {
      const run = getRun();
      if (!run) return;
      const slot = (SLOT_IDS as readonly string[]).indexOf(slotId);
      if (slot < 0) throw new Error(`debug.wearRolled: unknown slot "${slotId}"`);
      if (!(RARITIES as readonly string[]).includes(rarity)) throw new Error(`debug.wearRolled: unknown rarity "${rarity}"`);
      const rolled = rollItem(run.data, new Rng(slot + 1), slotTypeOf(slot), rarity as Rarity, 0, run.hero.def.primary);
      wearRolled(run.gear, slot, rolled);
      run.gear.base[slot] = 0;
      run.gear.temp[slot] = 1;
      recomputeGear(run);
    },
    spawnOrb(type: string): void {
      const kind = (ORB_TYPES as readonly string[]).indexOf(type);
      if (kind < 0) throw new Error(`debug.spawnOrb: unknown type "${type}"`);
      const run = getRun();
      if (run) debugSpawnOrb(run, kind as OrbKind);
    },
    dropHeart(): void {
      const run = getRun();
      if (run) debugDropHeart(run);
    },
    down(p: number): void {
      const hero = getRun()?.players[p]?.hero;
      if (hero) hero.hp = 0;
    },
    hurt(amount: number): void {
      const run = getRun();
      const hero = run?.players[run.current]?.hero;
      if (hero) hero.hp = Math.max(1, hero.hp - amount);
    },
    hazard(): void {
      const run = getRun();
      if (!run) return;
      // the warnings are events of no step: hand them to the views now, the next step clears them
      run.events.clear();
      debugHazard(run);
      deliver(run);
    },
  };
}

/** Scratch for `countTypes`; it grows only when the data has more enemy types. */
let seenTypes = new Uint8Array(0);

/** Different enemy types alive, without allocating. */
function countTypes(run: Run): number {
  const types = run.data.enemies.length;
  if (seenTypes.length < types) seenTypes = new Uint8Array(types);
  seenTypes.fill(0);
  const { enemies } = run;
  let n = 0;
  for (let i = 0; i < enemies.capacity; i++) {
    if (enemies.alive[i] === 0) continue;
    const type = enemies.type[i]!;
    if (seenTypes[type] === 0) {
      seenTypes[type] = 1;
      n++;
    }
  }
  return n;
}

/** Counts a rendered frame and copies the run state; `menuOpen` shows "menu" in place of the run state. */
export function updateSnapshot(snapshot: GameSnapshot, run: Run | null, menuOpen: boolean, packArrows = 0): void {
  snapshot.frames++;
  if (!run) return;
  snapshot.screen = menuOpen ? "menu" : run.state;
  snapshot.tick = run.tick;
  snapshot.level = run.hero.level;
  snapshot.kills = run.stats.kills;
  snapshot.heroHp = run.hero.hp;
  snapshot.castleHp = run.castle.hp;
  snapshot.inside = run.walls.inside;
  snapshot.barricades = Array.from(run.walls.hp, Math.round);
  snapshot.build = {
    jobs: Array.from(run.build.job),
    progress: Array.from(run.build.progress, (p) => Math.round(p * 100) / 100),
    towers: Array.from(run.build.tower),
    upgrades: Array.from({ length: run.build.spots }, (_, g) => Array.from(run.build.towerUps.subarray(g * 3, g * 3 + 3))),
  };
  const d = run.director;
  snapshot.director = {
    state: ["build", "peak", "relax"][d.mode] ?? "build",
    stress: Math.round(d.stress * 100) / 100, dominance: Math.round(d.dominance * 100) / 100,
  };
  const c = run.crises;
  snapshot.crisis = {
    ramGate: c.ramSlot >= 0 ? c.ramGate : -1, caravanGate: c.caravanActive === 1 ? c.caravanGate : -1,
    caravanHp: Math.round(c.caravanHp), escorted: c.caravanEscorted === 1, saved: c.caravansSaved, killed: c.ramsKilled,
    saboteurs: c.sabActive === 1 ? saboteursLeft(run) : 0, portalGate: c.portalGate, ritualGate: c.ritualGate,
    stones: c.obeliskActive === 1 || c.golemSlot >= 0 || c.fireActive === 1 ? Array.from(c.stoneLit.subarray(0, c.stoneCount)) : [],
    blessed: run.tick < c.blessUntil,
    refugeeGate: c.refActive === 1 ? c.refGate : -1, nestGate: c.nestGate, thieves: c.thieves.active === 1 ? thievesLeft(run) : 0,
    done: c.ramsKilled + c.caravansSaved + c.saboteursStopped + c.portalsClosed + c.ritualsStopped + c.obelisksDone +
      c.refugeesDone + c.nestsDone + c.thievesDone + c.golemsKilled + c.firesDone + c.knightsSaved,
    golemGate: c.golemGate, golemCracked: golemCracked(run),
    fireGate: c.fireActive === 1 ? c.fireGate : -1, fires: firesBurning(run), fireX: Math.round(c.fireX[0]!), fireY: Math.round(c.fireY[0]!), knight: c.knightState, knightGate: c.knightGate,
  };
  snapshot.enemies = run.enemies.aliveCount;
  snapshot.enemyTypes = countTypes(run);
  snapshot.hero = run.hero.def.id;
  snapshot.world = run.world;
  snapshot.obstacles = run.map.islandCount + run.map.segCount;
  snapshot.hazard.pending = hazardPending(run) / TICKS_PER_SECOND;
  snapshot.hazard.waves = run.hazard.waves;
  snapshot.hazard.kind = run.data.worlds[run.world - 1]!.hazard.kind;
  snapshot.hazard.weather = run.hazard.weatherTicks / TICKS_PER_SECOND;
  snapshot.hazard.warning = run.hazard.warnTicks / TICKS_PER_SECOND;
  snapshot.hazard.ground = groundSpeedScale(run.map, run.hero.x, run.hero.y);
  snapshot.hazard.chilled = run.players[run.current]!.chilled;
  let pools = 0;
  for (let i = 0; i < run.hazard.poolTicks.length; i++) if (run.hazard.poolTicks[i]! > 0) pools++;
  snapshot.hazard.pools = pools;
  snapshot.difficulty = run.difficulty;
  snapshot.heroX = run.hero.x;
  snapshot.heroY = run.hero.y;
  // the slot count is fixed (10), so these arrays are filled in place after the first frame
  const { abilities } = run;
  snapshot.abilityLevels.length = abilities.length;
  snapshot.abilityCooldowns.length = abilities.length;
  snapshot.abilityIds.length = abilities.length;
  for (let i = 0; i < abilities.length; i++) {
    snapshot.abilityLevels[i] = abilities[i]!.level;
    snapshot.abilityCooldowns[i] = abilities[i]!.cooldown;
    snapshot.abilityIds[i] = abilities[i]!.def.id;
  }
  snapshot.ultimateAuto = run.ultimateAuto;
  snapshot.allies = run.allies.count;
  snapshot.projectiles = run.projectiles.count;
  snapshot.packArrows = packArrows;
  let charging = 0;
  let slams = 0;
  const { enemies } = run;
  for (let i = 0; i < enemies.capacity; i++) {
    if (enemies.alive[i] === 0) continue;
    if (enemies.chargeState[i] !== 0) charging++;
    if (enemies.slamState[i] !== 0) slams++;
  }
  snapshot.charging = charging;
  snapshot.slams = slams;
  snapshot.gold = run.gold;
  snapshot.chestPrice = chestPrice(run);
  snapshot.chestsOpened = run.chestsOpened;
  // fixed sizes: the objects are made once and filled in place
  const { chests, gear } = run;
  while (snapshot.chests.length < chests.x.length) snapshot.chests.push({ x: 0, y: 0 });
  for (let i = 0; i < chests.x.length; i++) {
    snapshot.chests[i]!.x = chests.x[i]!;
    snapshot.chests[i]!.y = chests.y[i]!;
  }
  const offer = run.state === "chest" ? run.chestOffer : null;
  if (offer !== shownOffer) {
    // rebuilt only when the offer changes, not every frame
    shownOffer = offer;
    snapshot.chestCards = offer
      ? offer.cards.map((card) => {
        const item = cardItem(run.data, card);
        return {
          slot: SLOT_IDS[card.slot]!, item: item.id, rarity: item.rarity, action: CHEST_ACTIONS[card.action]!,
          rolled: card.rolled != null, name: item.name,
        };
      })
      : null;
  }
  snapshot.gear.length = gear.item.length;
  for (let slot = 0; slot < gear.item.length; slot++) {
    const index = gear.item[slot]!;
    if (index === EMPTY_ITEM) {
      snapshot.gear[slot] = null;
      continue;
    }
    const entry = snapshot.gear[slot] ?? (snapshot.gear[slot] = { item: "", base: 0, temp: 0, rolled: false, rows: [] });
    entry.rolled = index === ROLLED_ITEM;
    entry.item = entry.rolled ? `rolled-${run.data.loot.bases[gear.rolledBase[slot]!]!.id}` : run.data.items[index]!.id;
    entry.base = gear.base[slot]!;
    entry.temp = gear.temp[slot]!;
    // read straight from the typed arrays and filled in place, like the orbs below
    const count = entry.rolled ? gear.rowCount[slot]! : 0;
    entry.rows.length = count;
    for (let r = 0; r < count; r++) {
      const at = slot * MAX_ROWS + r;
      const row = entry.rows[r] ?? (entry.rows[r] = { stat: "str", value: 0, tier: 0 });
      row.stat = STAT_IDS[gear.rowStat[at]!]!;
      row.value = itemStatAt(gear.rowValue[at]!, entry.base, entry.temp, run.data.rules.gear);
      row.tier = gear.rowTier[at]! < 0 ? 0 : gear.rowTier[at]! + 1;
    }
  }
  // the orb objects are made once per place and filled in place; the array holds the living ones
  const { orbs, buffs } = run;
  let live = 0;
  for (let i = 0; i < orbs.alive.length; i++) {
    if (orbs.alive[i] === 0) continue;
    const entry = snapshot.orbs[live] ?? (snapshot.orbs[live] = { type: "boots", x: 0, y: 0 });
    entry.type = ORB_TYPES[orbs.kind[i]!] ?? "boots";
    entry.x = orbs.x[i]!;
    entry.y = orbs.y[i]!;
    live++;
  }
  snapshot.orbs.length = live;
  snapshot.hearts = run.hearts.count;
  snapshot.buffs.boots = buffs.bootsTicks / TICKS_PER_SECOND;
  snapshot.buffs.berserk = buffs.berserkTicks / TICKS_PER_SECOND;
  snapshot.buffs.heal = buffs.healTicks / TICKS_PER_SECOND;
  snapshot.lifesteal = run.hero.gear.lifesteal;
  if (run.tick % 15 === 0 || run.state !== "playing") {
    const lines = meterLines("en", run.players[run.current]!, run.tick);
    snapshot.meter.total = lines.total;
    snapshot.meter.rows = lines.rows.map((row) => ({ source: row.source, ability: row.ability, damage: row.damage, share: row.share }));
    snapshot.meter.party = run.players.map((p) => ({ hero: p.hero.def.id, damage: p.meter.total(), kills: playerKills(p) }));
    snapshot.meter.worldKills = killRows("en", run, run.current).world;
  }
  snapshot.faction = run.data.rules.factions[run.phaseFaction[run.phaseIndex]!]!.id;
  snapshot.slowed = run.hero.slowTicks / TICKS_PER_SECOND;
  snapshot.rooted = run.hero.rootTicks / TICKS_PER_SECOND;
  snapshot.phase = runPhase(run);
  const boss = latestBoss(run);
  if (boss < 0) {
    snapshot.boss = null;
  } else {
    // one object, filled in place while a boss lives
    const info = snapshot.boss ?? (snapshot.boss = { id: "", name: "", hp: 0, maxHp: 0, x: 0, y: 0 });
    info.id = run.data.enemies[enemies.type[boss]!]!.id;
    // the boss's name in the run's world (English), as the boss bar shows it
    info.name = enemyName(run.data, run.world, enemies.type[boss]!, "en");
    info.hp = enemies.hp[boss]!;
    info.maxHp = enemies.maxHp[boss]!;
    info.x = enemies.x[boss]!;
    info.y = enemies.y[boss]!;
  }
}
