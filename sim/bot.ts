import { CrisisRole } from "./enemies";
import { barricadeDistance, barricadeMaxHp } from "./walls";
import { nearestRefugee } from "./crisis-refugees";
import { crisisSpot, crisisTarget, sortiePlayer, spotStand, spotX, spotY } from "./bot-crises";
import { RARITIES, stormOf } from "../data/schema";
import { poolAt } from "./fire-pools";
import { sharedSlotRange, ULTIMATE_SLOT } from "./abilities/slots";
import { OrbKind } from "./buffs";
import type { CardOffer } from "./cards";
import { ChestAction, type ChestCard, chestPrice } from "./chests";
import { Charge } from "./enemy-charge";
import { wornRarity } from "./gear";
import { Slam, windupRadius } from "./enemy-slam";
import { InputAction, PingKind, TowerKind, towerBits } from "./input";
import { BuildJob, fortifyPrice, upgradeLevel, repairPrice, siteReach, siteX, siteY, towerPrice, TowerUpgrade, upgradePrice } from "./build";
import type { TickInput } from "./input";
import type { Run } from "./run";
import { computeFlow, crossesFeature, crossesIsland, flowDir, flowX, flowY } from "./world-map/flow";
import { cellOf } from "./world-map/grid";
import { isInside } from "./walls";

/** An enemy nearer to the castle than this is a threat: the bot goes for the threat nearest to the castle. */
export const DEFEND_RADIUS = 1900;
/** A threat's score is its distance to the castle plus this share of its distance to the hero (crisis step 3). */
const THREAT_HERO_WEIGHT = 0.5;
/** With no threat and nobody near, the bot stands at (castle.x, castle.y + HOME_OFFSET). */
export const HOME_OFFSET = 400;
/** The autopilot stands this share of the revive radius from a fallen teammate (co-op, step 6). */
const REVIVE_STAND_SHARE = 0.5;
const HOME_TOLERANCE = 100;
/**
 * The autopilot's defence circle around the castle (it was rules.enemies.heroDefendRange, dropped in crisis step 3):
 * just beyond the ring wall (radius 1500 since crisis step 5), so it fights at the gates and inside.
 */
export const DEFEND_RANGE = 1800;
/** The bot keeps this far inside the castle's defence circle when it walks to a target beyond the circle. */
const DEFEND_EDGE_MARGIN = 150;
/** Crisis step 5: the bot goes for a ram within RAM_ENGAGE of its gate; it escorts a caravan above CARAVAN_HP of its hp
 * while the hero has CARAVAN_HERO_HP of his, standing within ESCORT_STAND_SHARE of the escort range. */
const RAM_ENGAGE = 900;
const CARAVAN_HP = 0.3;
const CARAVAN_HERO_HP = 0.4;
/** Crisis step 7: solo, the bot goes out to a portal's keeper or a ritualist only above this share of its hp. */
const SORTIE_HERO_HP = 0.5;
const ESCORT_STAND_SHARE = 0.5;
/** With no threat the bot fights the enemy nearest to the hero within this distance. */
export const CHASE_DISTANCE = 400;
/** Farther than this from its post the bot walks back, whatever the enemies do (a retreat must not end in the spawn ring). */
export const LEASH_DISTANCE = 2150;
/**
 * A ranged hero kites like a player (Petr, batch 2): it keeps the nearest enemy at least KITE_KEEP_SHARE of its attack
 * range away (at most KITE_KEEP_MAX), walking away from the weight of every enemy within KITE_REACH and a
 * little sideways (KITE_SIDE, the side towards the castle), so it circles instead of backing into a corner. With
 * KITE_CROWD enemies within KITE_CROWD_RADIUS it dashes out. Below LOW_HP it keeps LOW_HP_DISTANCE more.
 */
const KITE_KEEP_SHARE = 0.6;
const KITE_KEEP_MAX = 450;
/** Every enemy within this distance pushes the kite, by 1 / distance squared: the hero runs to the emptiest side. */
const KITE_REACH = 1000;
const KITE_SIDE = 0.6;
const KITE_CROWD = 4;
const KITE_CROWD_RADIUS = 220;
/** Near the edge of the castle's defence circle the kite loses its outward part within this margin. */
const KITE_EDGE = 250;
/** A melee hero walks up to this distance from its target; a ranged hero up to its attack range minus this. */
const MELEE_STOP = 150;
const RANGED_MARGIN = 50;
/** A charge winding up nearer than this makes the bot step out of its line. */
const DODGE_DISTANCE = 700;
/** Below this share of its hp a ranged hero kites this much farther (melee heroes fight on, Petr, batch 2). */
const LOW_HP = 0.3;
const LOW_HP_DISTANCE = 150;
/** A target with a poison cloud is fought from its edge: the bot keeps between radius + CLOUD_INSIDE and radius + CLOUD_MARGIN. */
const CLOUD_MARGIN = 60;
const CLOUD_INSIDE = 10;
/** The bot leaves a slam circle (a strike's or a root circle too) when it stands nearer than the radius plus this to its centre. */
const SLAM_MARGIN = 60;
/**
 * The bot goes for a chest only with at least this share of the hero's and of the castle's hp. The hero's share is
 * low on purpose: the autopilot fights below half of its hp most of the run (docs/DECISIONS.md, Gear, drops and chests).
 */
const CHEST_HERO_HP = 0.3;
const CHEST_CASTLE_HP = 0.5;
/** The bot walks to a boots or berserk orb within ORB_DISTANCE, to a heal orb within HEAL_ORB_DISTANCE below HEAL_ORB_HP. */
export const ORB_DISTANCE = 900;
export const HEAL_ORB_DISTANCE = 1500;
export const HEAL_ORB_HP = 0.7;
const AXIS_DEADZONE = 30;
/** Share of a unit vector under which an axis is not pressed (between sin 22.5° and cos 67.5°). */
const AXIS_SHARE = 0.38;

/**
 * The card a representative player takes (spec 4.5): the ultimate, an upgrade or the learning of a signature
 * spell, a new shared spell, an upgrade of a shared spell, a new passive, an upgrade of a passive, an attribute.
 * The earlier card of the offer wins a tie.
 */
export function botCard(run: Run, offer: CardOffer): number {
  let best = 0;
  for (let c = 1; c < offer.cards.length; c++) {
    if (cardRank(run, offer.cards[c]) < cardRank(run, offer.cards[best])) best = c;
  }
  return best;
}

/**
 * The card of a player who does nothing (balance tests, `sim:run --idle`): an attribute card when one is
 * offered, else the card the autopilot wants least, so the kit grows as little as the offers allow.
 * The earlier card wins a tie.
 */
export function idleCard(run: Run, offer: CardOffer): number {
  let best = 0;
  for (let c = 1; c < offer.cards.length; c++) {
    if (cardRank(run, offer.cards[c]) > cardRank(run, offer.cards[best])) best = c;
  }
  return best;
}

/** The autopilot's order of spec 4.5: 1 the ultimate ... 7 an attribute. */
function cardRank(run: Run, card: CardOffer["cards"][number]): number {
  if (card.kind === "attribute") return 7;
  const [sharedFirst, sharedEnd] = sharedSlotRange(run);
  const shared = card.slot >= sharedFirst && card.slot < sharedEnd;
  if (card.kind === "learn") return shared ? 3 : 5;
  if (card.slot === ULTIMATE_SLOT) return 1;
  if (card.slot < ULTIMATE_SLOT) return 2;
  return shared ? 4 : 6;
}

/** Rarity rank (common 0 .. mythic 4) of the item a chest card offers (rolled or named). */
function rarityRank(run: Run, card: ChestCard): number {
  return card.rolled ? card.rolled.rarity : RARITIES.indexOf(run.data.items[card.item]!.rarity);
}

/** Whether `card` is a Choice whose offered item has a higher rarity than the worn item. */
function isUpgrade(run: Run, card: ChestCard): boolean {
  return card.action === ChestAction.Choice && rarityRank(run, card) > wornRarity(run.data, run.gear, card.slot);
}

/**
 * The chest card a player who wants loot would take: a Choice with a higher rarity than the worn item (the highest
 * rarity first), else a new item with the highest rarity, else the offered slot with the lowest level (permanent +
 * temporary) among Level cards and Choices without a higher rarity. The first card wins a tie.
 */
export function botChestChoice(run: Run): number {
  const offer = run.chestOffer;
  if (!offer) return 0;
  for (const upgrade of [true, false]) {
    let best = -1;
    let bestRank = -1;
    for (let i = 0; i < offer.cards.length; i++) {
      const card = offer.cards[i]!;
      if (upgrade ? !isUpgrade(run, card) : card.action !== ChestAction.New) continue;
      const rank = rarityRank(run, card);
      if (rank > bestRank) {
        bestRank = rank;
        best = i;
      }
    }
    if (best >= 0) return best;
  }
  let best = 0;
  let bestLevel = Infinity;
  for (let i = 0; i < offer.cards.length; i++) {
    const slot = offer.cards[i]!.slot;
    const level = run.gear.base[slot]! + run.gear.temp[slot]!;
    if (level < bestLevel) {
      bestLevel = level;
      best = i;
    }
  }
  return best;
}

/** The autopilot keeps the worn item of a Choice unless the rolled item has a higher rarity. */
export function botChestKeep(run: Run, card: ChestCard): boolean {
  return card.action === ChestAction.Choice && !isUpgrade(run, card);
}

/** The autopilot repairs a barricade below this share of its hp. */
const BUILD_REPAIR_BELOW = 0.5;
/** It stands this share of a site's reach from the site's centre while it works there. */
const BUILD_STAND_SHARE = 0.5;
/** The tower it builds at the spot of each gate (N, E, W). */
const BOT_TOWERS = [TowerKind.Lightning, TowerKind.Frost, TowerKind.Ballista];

/** With this much gold beyond a tower's price it builds the tower before a repair (2026-12-05 balance check: it
 *  repaired all run long and never built). */
const BUILD_TOWER_RESERVE = 150;
/** It fortifies a barricade (Petr 2026-12-05: key 1 at a gate) only above this share of its hp. */
const BUILD_FORTIFY_ABOVE = 0.8;
/** Set by buildSite: the chosen gate site is to be fortified, not repaired. */
let botFortify = false;

/**
 * The site the autopilot works at, or -1: the nearest running job it can help, else a broken barricade, else a free
 * tower spot when it has BUILD_TOWER_RESERVE to spare, else the nearest barricade below BUILD_REPAIR_BELOW it can pay for, else the nearest
 * free tower spot it can pay for, else a tower upgrade, else a barricade upgrade, both with gold to spare (the next
 * chest, while the castle is high enough for chests).
 */
function buildSite(run: Run): number {
  const b = run.build;
  const { hero } = run;
  let best = -1;
  let bestScore = Infinity;
  botFortify = false;
  // upgrades keep the next chest's price only while it would buy a chest (2026-12-05: it ended runs on ~10 000 gold
  // while the castle was too low for chests)
  const reserve = run.castle.hp >= run.castle.maxHp * CHEST_CASTLE_HP ? chestPrice(run) : 0;
  for (let s = 0; s < b.sites; s++) {
    const tower = s >= b.gates;
    const g = tower ? s - b.gates : s;
    let rank: number;
    let fortify = false;
    const free = tower && b.tower[g] === TowerKind.None;
    const price = free ? towerPrice(run, BOT_TOWERS[g % BOT_TOWERS.length]!) : 0;
    if (b.job[s] !== BuildJob.None) rank = 0;
    // a broken barricade first: the gate stands open
    else if (!tower && run.walls.hp[g]! <= 0 && run.gold >= repairPrice(run, g)) rank = 1;
    else if (free && run.gold >= price + BUILD_TOWER_RESERVE) rank = 1.5;
    else if (!tower && run.walls.hp[g]! < barricadeMaxHp(run, g) * BUILD_REPAIR_BELOW && run.gold >= repairPrice(run, g)) rank = 2;
    else if (free && run.gold >= price) rank = 3;
    // crisis step 8: an upgrade with gold to spare (the upgrade and the next chest)
    else if (tower && !free && botUpgrade(run, g) > 0 && run.gold >= upgradePrice(run, g) + reserve) rank = 4;
    else if (
      !tower && fortifyPrice(run, g) > 0 && run.walls.hp[g]! >= barricadeMaxHp(run, g) * BUILD_FORTIFY_ABOVE &&
      run.gold >= fortifyPrice(run, g) + reserve
    ) {
      rank = 5;
      fortify = true;
    } else continue;
    const dx = siteX(run, s) - hero.x;
    const dy = siteY(run, s) - hero.y;
    const score = rank * 1e8 + dx * dx + dy * dy;
    if (score < bestScore) {
      bestScore = score;
      best = s;
      botFortify = fortify;
    }
  }
  return best;
}

/** The fixed autopilot rules. Writes the input into `out` and returns it; allocates nothing. */
export function botInput(run: Run, out: TickInput): TickInput {
  out.moveX = 0;
  out.moveY = 0;
  out.card = -1;
  out.actions = 0;
  if (run.state === "levelUp") {
    out.card = run.offer ? botCard(run, run.offer) : 0;
    return out;
  }
  if (run.state === "chest") {
    out.card = botChestChoice(run);
    const card = run.chestOffer?.cards[out.card];
    if (card && botChestKeep(run, card)) out.actions = InputAction.KeepWorn;
    return out;
  }
  // co-op (step 5): an open offer or chest does not pause the run; the autopilot picks and goes on moving
  if (run.offer) out.card = botCard(run, run.offer);
  else if (run.chestOffer) {
    out.card = botChestChoice(run);
    const card = run.chestOffer.cards[out.card];
    if (card && botChestKeep(run, card)) out.actions = InputAction.KeepWorn;
  }
  const { hero, castle, enemies } = run;

  // One pass: the threat nearest to the castle, the enemy nearest to the hero, the nearest charge winding up
  // and a slam circle the hero stands in (or within SLAM_MARGIN of).
  let threat = -1;
  let threatScore = Infinity;
  let near = -1;
  let nearSq = Infinity;
  let charger = -1;
  let chargerSq = DODGE_DISTANCE * DODGE_DISTANCE;
  let slammer = -1;
  // a bloodcaller or a gravebinder near the hero goes first (spec 2026-11-20, 4.10)
  let priority = -1;
  let prioritySq = CHASE_DISTANCE * CHASE_DISTANCE;
  const defs = run.data.enemies;
  for (let i = 0; i < enemies.capacity; i++) {
    if (enemies.alive[i] === 0) continue;
    const cx = enemies.x[i] - castle.x;
    const cy = enemies.y[i] - castle.y;
    const castleSq = cx * cx + cy * cy;
    const hx = enemies.x[i] - hero.x;
    const hy = enemies.y[i] - hero.y;
    const heroSq = hx * hx + hy * hy;
    if (castleSq < DEFEND_RADIUS * DEFEND_RADIUS) {
      // nearest to the castle, but the hero's own side wins a near tie (two gates under attack: no running between)
      const score = Math.sqrt(castleSq) + THREAT_HERO_WEIGHT * Math.sqrt(heroSq);
      if (score < threatScore) {
        threatScore = score;
        threat = i;
      }
    }
    // an enemy beyond the wall is not near: the bot neither kites from it nor chases it there (crisis step 3)
    if (heroSq < nearSq && !crossesFeature(run.map, hero.x, hero.y, enemies.x[i], enemies.y[i], 0)) {
      nearSq = heroSq;
      near = i;
    }
    const kind = defs[enemies.type[i]];
    if ((kind.bloodlust !== undefined || kind.raise !== undefined) && heroSq <= prioritySq) {
      prioritySq = heroSq;
      priority = i;
    }
    if (enemies.chargeState[i] === Charge.Windup && heroSq < chargerSq) {
      chargerSq = heroSq;
      charger = i;
    }
    if (slammer < 0 && enemies.slamState[i] !== Slam.None) {
      const reach = windupRadius(run, i) + SLAM_MARGIN;
      const sx = hero.x - enemies.slamX[i];
      const sy = hero.y - enemies.slamY[i];
      if (sx * sx + sy * sy < reach * reach) slammer = i;
    }
  }

  // crisis step 5: a ram near its gate is the first target (it breaks the gate); with a choice the first player keeps
  // the wall (the ram) and the others go for the caravan
  const crises = run.crises;
  const ram = crises.ramSlot;
  if (ram >= 0) {
    const g = crises.ramGate;
    const rx = enemies.x[ram] - run.walls.x[g]!;
    const ry = enemies.y[ram] - run.walls.y[g]!;
    if (rx * rx + ry * ry <= RAM_ENGAGE * RAM_ENGAGE && (crises.caravanActive === 0 || run.current === 0)) priority = ram;
  }
  // crisis step 7: the nearest saboteur within RAM_ENGAGE of its gate is a target like the ram; in co-op the players
  // split: an even player takes the first group's gate, an odd one the second's (the other gate when his is clear)
  if (crises.sabActive === 1) {
    const mine = run.players.length > 1 ? (run.current % 2 === 0 ? crises.sabGateA : crises.sabGateB) : -1;
    const own = mine >= 0 && saboteurAt(run, mine);
    let best = RAM_ENGAGE * RAM_ENGAGE;
    for (let k = 0; k < crises.sabCount; k++) {
      const i = crises.sabSlots[k]!;
      if (i < 0 || enemies.alive[i] === 0 || enemies.spawnTick[i] !== crises.sabSpawn[k]) continue;
      const g = enemies.crisisGate[i]!;
      if (own && g !== mine) continue;
      const sx = enemies.x[i] - run.walls.x[g]!;
      const sy = enemies.y[i] - run.walls.y[g]!;
      if (sx * sx + sy * sy <= best) {
        best = sx * sx + sy * sy;
        priority = i;
      }
    }
  }

  // a storm bolt waiting over the hero is dodged like a slam (spec 2026-11-21 difficulties 4.7)
  let boltX = 0;
  let boltY = 0;
  let bolt = false;
  const storm = stormOf(run.data.worlds[run.world - 1]!);
  if (slammer < 0 && storm !== null) {
    const { hazard } = run;
    const reach = storm.radius + SLAM_MARGIN;
    for (let i = 0; i < hazard.ticks.length && !bolt; i++) {
      if (hazard.ticks[i] === 0) continue;
      const sx = hero.x - hazard.x[i]!;
      const sy = hero.y - hazard.y[i]!;
      if (sx * sx + sy * sy >= reach * reach) continue;
      bolt = true;
      boltX = hazard.x[i]!;
      boltY = hazard.y[i]!;
    }
  }

  // a boss spell's circle over the hero is dodged like a slam (sim/boss-spells.ts)
  if (slammer < 0 && !bolt) {
    const z = run.bossZones;
    for (let i = 0; i < z.ticks.length && !bolt; i++) {
      if (z.ticks[i] === 0) continue;
      const reach = z.radius[i]! + SLAM_MARGIN;
      const sx = hero.x - z.x[i]!;
      const sy = hero.y - z.y[i]!;
      if (sx * sx + sy * sy >= reach * reach) continue;
      bolt = true;
      boltX = z.x[i]!;
      boltY = z.y[i]!;
    }
  }

  // a pool of fire under the hero: walk out of it, away from its centre (no dash)
  if (slammer < 0 && !bolt) {
    const pool = poolAt(run, hero.x, hero.y, hero.stats.collision);
    if (pool >= 0) {
      const sx = hero.x - run.hazard.poolX[pool]!;
      const sy = hero.y - run.hazard.poolY[pool]!;
      const d = Math.sqrt(sx * sx + sy * sy);
      out.moveX = axis(d > 1e-6 ? sx / d : 1);
      out.moveY = axis(d > 1e-6 ? sy / d : 0);
      return out;
    }
  }

  if (slammer >= 0 || bolt) {
    // Straight out of the circle, away from its centre; the dash helps when it is ready.
    const sx = hero.x - (bolt ? boltX : enemies.slamX[slammer]);
    const sy = hero.y - (bolt ? boltY : enemies.slamY[slammer]);
    const d = Math.sqrt(sx * sx + sy * sy);
    out.moveX = axis(d > 1e-6 ? sx / d : 1);
    out.moveY = axis(d > 1e-6 ? sy / d : 0);
    if (hero.dashCooldown === 0 && hero.dashTicks === 0) out.actions |= InputAction.Dash;
    return out;
  }

  // co-op (step 6): walk to the nearest fallen teammate and stand by him until he is up again; before the charge
  // dodge (Petr 2026-12-05: the companion under attack left the circle and never revived): only circles move it
  if (run.players.length > 1) {
    let fx = 0;
    let fy = 0;
    let fallenSq = Infinity;
    for (let q = 0; q < run.players.length; q++) {
      if (q === run.current) continue;
      const mate = run.players[q]!.hero;
      if (mate.hp > 0) continue;
      const tx = mate.x - hero.x;
      const ty = mate.y - hero.y;
      const sq = tx * tx + ty * ty;
      if (sq < fallenSq) {
        fallenSq = sq;
        fx = mate.x;
        fy = mate.y;
      }
    }
    if (fallenSq < Infinity) {
      const stand = run.data.rules.coop.revive.radius * REVIVE_STAND_SHARE;
      if (fallenSq <= stand * stand) return out;
      return walkTo(run, out, fx, fy);
    }
  }

  if (charger >= 0) {
    // Step out of the line of the charge: perpendicular to the direction from the charger to the hero.
    const d = Math.sqrt(chargerSq);
    const ux = d > 1e-6 ? (hero.x - enemies.x[charger]) / d : 1;
    const uy = d > 1e-6 ? (hero.y - enemies.y[charger]) / d : 0;
    out.moveX = axis(-uy);
    out.moveY = axis(ux);
    if (hero.dashCooldown === 0 && hero.dashTicks === 0) out.actions |= InputAction.Dash;
    return out;
  }

  // solo companion: the human's last ping is its order (defend / come to a point, retreat, repair a gate)
  if (followOrder(run, out)) return out;

  // the fire's well, the lost knight, the golem's runes (Petr 2026-12-05, sim/bot-crises.ts): the sortie player goes
  // before any building (a captor at the knight or the cracked golem is fought as a sortie target below)
  if (
    sortiePlayer(run, threat >= 0 && isInside(run, enemies.x[threat], enemies.y[threat]), SORTIE_HERO_HP) &&
    crisisTarget(run) < 0 && crisisSpot(run)
  ) {
    const tx = spotX - hero.x;
    const ty = spotY - hero.y;
    if (tx * tx + ty * ty > spotStand * spotStand) return walkTo(run, out, spotX, spotY);
    return out;
  }
  // crisis step 4: towers, repairs and upgrades (buildSite)
  const site = buildSite(run);
  if (site >= 0) {
    const sx = siteX(run, site);
    const sy = siteY(run, site);
    const stand = siteReach(run, site) * BUILD_STAND_SHARE;
    const tx = sx - hero.x;
    const ty = sy - hero.y;
    if (tx * tx + ty * ty > stand * stand) return walkTo(run, out, sx, sy);
    const b = run.build;
    if (b.job[site] === BuildJob.None) {
      const g = site - b.gates;
      // key 1 at a gate fortifies it (Petr 2026-12-05)
      out.actions |= site < b.gates ? (botFortify ? towerBits(TowerKind.Frost) : InputAction.Repair)
        : towerBits(b.tower[g] !== TowerKind.None ? botUpgrade(run, g) : BOT_TOWERS[g % BOT_TOWERS.length]!);
    }
    return out;
  }

  // crisis step 5: escort a caravan worth saving while nothing is inside the wall (not the first player while a ram
  // comes in a choice)
  if (
    crises.caravanActive === 1 && crises.caravanHp >= crises.caravanMaxHp * CARAVAN_HP && hero.hp >= hero.stats.maxHp * CARAVAN_HERO_HP
    && (threat < 0 || !isInside(run, enemies.x[threat], enemies.y[threat])) && (ram < 0 || run.current !== 0)
  ) {
    const tx = crises.caravanX - hero.x;
    const ty = crises.caravanY - hero.y;
    const stand = run.data.rules.crises!.caravan.escortRange * ESCORT_STAND_SHARE;
    if (tx * tx + ty * ty > stand * stand) return walkTo(run, out, crises.caravanX, crises.caravanY);
  }

  // crisis steps 7 and 7c: a sortie (outside the wall) to the ritualist, a thief, a refugees' pursuer, the portal's keeper
  // or the nest's mother: in co-op the last player, solo
  // when nothing is inside and the hero has SORTIE_HERO_HP of his hp; within reach it is the target
  const sortie = sortieTarget(run, threat >= 0 && isInside(run, enemies.x[threat], enemies.y[threat]));
  if (sortie >= 0) {
    const tx = enemies.x[sortie] - hero.x;
    const ty = enemies.y[sortie] - hero.y;
    const def = run.data.heroes[run.heroIndex];
    const reach = def.baseAttack.kind === "melee" ? MELEE_STOP : def.baseAttack.range - RANGED_MARGIN;
    if (tx * tx + ty * ty > reach * reach) return walkTo(run, out, enemies.x[sortie], enemies.y[sortie]);
    priority = sortie;
  }
  // crisis step 7b: the nearest unlit rune stone of an obelisk, on the same terms as a sortie: walk there and stand
  if (sortie < 0) {
    const stone = obeliskStone(run, threat >= 0 && isInside(run, enemies.x[threat], enemies.y[threat]));
    if (stone >= 0) {
      const c = run.crises;
      const tx = c.stoneX[stone]! - hero.x;
      const ty = c.stoneY[stone]! - hero.y;
      const stand = run.data.rules.crises!.obelisk!.range * ESCORT_STAND_SHARE;
      if (tx * tx + ty * ty > stand * stand) return walkTo(run, out, c.stoneX[stone]!, c.stoneY[stone]!);
      return out;
    }
  }

  if (run.finalBossSlot < 0) {
    // The nearest orb worth the walk (spec 2026-11-19 sustain, 4.5): boots and berserk near, heal when hurt.
    const { orbs } = run;
    const hurt = hero.hp < hero.stats.maxHp * HEAL_ORB_HP;
    let ox = 0;
    let oy = 0;
    let orbSq = Infinity;
    for (let i = 0; i < orbs.alive.length; i++) {
      if (orbs.alive[i] === 0) continue;
      const heal = orbs.kind[i] === OrbKind.Heal;
      if (heal && !hurt) continue;
      const reach = heal ? HEAL_ORB_DISTANCE : ORB_DISTANCE;
      const tx = orbs.x[i]! - hero.x;
      const ty = orbs.y[i]! - hero.y;
      const sq = tx * tx + ty * ty;
      if (sq <= reach * reach && sq < orbSq) {
        orbSq = sq;
        ox = tx;
        oy = ty;
      }
    }
    if (orbSq < Infinity) return walkTo(run, out, hero.x + ox, hero.y + oy);
  }

  if (
    run.finalBossSlot < 0 && run.gold >= chestPrice(run)
    && hero.hp >= hero.stats.maxHp * CHEST_HERO_HP && castle.hp >= castle.maxHp * CHEST_CASTLE_HP
  ) {
    // Gold for a chest, a healthy hero and a safe castle: walk to the nearest chest (it may lie beyond the leash).
    const { chests } = run;
    let cx = 0;
    let cy = 0;
    let chestSq = Infinity;
    for (let i = 0; i < chests.x.length; i++) {
      const tx = chests.x[i]! - hero.x;
      const ty = chests.y[i]! - hero.y;
      const sq = tx * tx + ty * ty;
      if (sq < chestSq) {
        chestSq = sq;
        cx = tx;
        cy = ty;
      }
    }
    return walkTo(run, out, hero.x + cx, hero.y + cy);
  }

  const def = run.data.heroes[run.heroIndex];
  const melee = def.baseAttack.kind === "melee";
  let dx = 0;
  let dy = 0;
  let routed = false;
  const postX = castle.x - hero.x;
  const postY = castle.y + HOME_OFFSET - hero.y;
  if (postX * postX + postY * postY > LEASH_DISTANCE * LEASH_DISTANCE) {
    // Too far from the castle (a long retreat): walk back, whatever the enemies do.
    return walkTo(run, out, castle.x, castle.y + HOME_OFFSET);
  }
  // Outside the castle's defence circle the castle's attackers leave the hero: step back inside it first (a ranged
  // hero in reach of a target beyond the circle would otherwise stand and shoot from out there).
  const ox = hero.x - castle.x;
  const oy = hero.y - castle.y;
  const edge = DEFEND_RANGE - DEFEND_EDGE_MARGIN;
  const outside = Math.sqrt(ox * ox + oy * oy);
  if (outside > edge + HOME_TOLERANCE && sortie < 0) {
    return walkTo(run, out, castle.x + (ox / outside) * edge, castle.y + (oy / outside) * edge);
  }
  const nearDist = Math.sqrt(nearSq);
  const keep = melee ? 0
    : Math.min(KITE_KEEP_MAX, def.baseAttack.range * KITE_KEEP_SHARE) + (hero.hp < hero.stats.maxHp * LOW_HP ? LOW_HP_DISTANCE : 0);
  if (near >= 0 && nearDist < keep) {
    kite(run, out, keep, ox, oy, outside, edge);
    return out;
  } else {
    // In the finale the final boss is the target: the run is won when it falls.
    const target = run.finalBossSlot >= 0 ? run.finalBossSlot
      : priority >= 0 ? priority
      : threat >= 0 ? threat : near >= 0 && nearDist <= CHASE_DISTANCE ? near : -1;
    if (target >= 0) {
      const tx = enemies.x[target] - hero.x;
      const ty = enemies.y[target] - hero.y;
      const d = Math.sqrt(tx * tx + ty * ty);
      let stop = melee ? MELEE_STOP : def.baseAttack.range - RANGED_MARGIN;
      const cloud = defs[enemies.type[target]].cloud;
      if (cloud !== undefined && stop < cloud.radius + CLOUD_MARGIN) {
        // fight it from the edge of its cloud: spells reach it, the cloud does not reach the hero
        stop = cloud.radius + CLOUD_MARGIN;
        if (d < cloud.radius + CLOUD_INSIDE) {
          dx = d > 1e-6 ? -tx : 1;
          dy = d > 1e-6 ? -ty : 0;
        }
      }
      if (d > stop) {
        // Stay inside the castle's defence circle (DEFEND_RANGE): beyond it the bot would leave the
        // walls and the gates to the packs, so the bot walks only to the circle's edge towards a target beyond it.
        let gx = enemies.x[target];
        let gy = enemies.y[target];
        const ex = gx - castle.x;
        const ey = gy - castle.y;
        const edge = DEFEND_RANGE - DEFEND_EDGE_MARGIN;
        const far = Math.sqrt(ex * ex + ey * ey);
        if (far > edge && target !== sortie) {
          gx = castle.x + (ex / far) * edge;
          gy = castle.y + (ey / far) * edge;
        }
        const gdx = gx - hero.x;
        const gdy = gy - hero.y;
        if (gdx * gdx + gdy * gdy > HOME_TOLERANCE * HOME_TOLERANCE || far <= edge) {
          routeTo(run, gx, gy);
          dx = routeX;
          dy = routeY;
          routed = routeFlow;
        }
      }
    } else {
      const homeX = castle.x - hero.x;
      const homeY = castle.y + HOME_OFFSET - hero.y;
      if (Math.sqrt(homeX * homeX + homeY * homeY) > HOME_TOLERANCE) {
        routeTo(run, castle.x, castle.y + HOME_OFFSET);
        dx = routeX;
        dy = routeY;
        routed = routeFlow;
      }
    }
  }
  if (routed) {
    out.moveX = axis(dx);
    out.moveY = axis(dy);
    return out;
  }
  out.moveX = Math.abs(dx) > AXIS_DEADZONE ? Math.sign(dx) : 0;
  out.moveY = Math.abs(dy) > AXIS_DEADZONE ? Math.sign(dy) : 0;
  return out;
}

/**
 * The kite of a ranged hero: away from the weight of the enemies within KITE_REACH (1 / distance squared), plus a
 * sideways part towards the castle; near the edge of the defence circle the outward part goes. `ox`, `oy` is the
 * hero's offset from the castle, `outside` its length, `edge` the circle the bot keeps inside. Does not allocate.
 */
function kite(run: Run, out: TickInput, keep: number, ox: number, oy: number, outside: number, edge: number): void {
  const { hero, enemies } = run;
  const reach = KITE_REACH;
  let px = 0;
  let py = 0;
  let crowd = 0;
  for (let i = 0; i < enemies.capacity; i++) {
    if (enemies.alive[i] === 0) continue;
    const ex = hero.x - enemies.x[i];
    const ey = hero.y - enemies.y[i];
    const sq = ex * ex + ey * ey;
    if (sq >= reach * reach) continue;
    const d = Math.sqrt(sq);
    if (d < KITE_CROWD_RADIUS) crowd++;
    if (d < 1e-6) continue;
    const w = 1 / (sq * d);
    px += ex * w;
    py += ey * w;
  }
  let len = Math.sqrt(px * px + py * py);
  if (len < 1e-9) {
    px = 1;
    py = 0;
    len = 1;
  }
  px /= len;
  py /= len;
  // sideways: of the two perpendiculars the one that points more towards the castle
  let sx = -py;
  let sy = px;
  if (sx * ox + sy * oy > 0) {
    sx = -sx;
    sy = -sy;
  }
  let mx = px + sx * KITE_SIDE;
  let my = py + sy * KITE_SIDE;
  if (outside > edge - KITE_EDGE && outside > 1e-6) {
    const rx = ox / outside;
    const ry = oy / outside;
    const radial = mx * rx + my * ry;
    if (radial > 0) {
      mx -= rx * radial;
      my -= ry * radial;
    }
  }
  const m = Math.sqrt(mx * mx + my * my);
  out.moveX = axis(m > 1e-6 ? mx / m : px);
  out.moveY = axis(m > 1e-6 ? my / m : py);
  if (crowd >= KITE_CROWD && hero.dashCooldown === 0 && hero.dashTicks === 0) out.actions |= InputAction.Dash;
}

/** Result of routeTo: the walking direction (a unit vector when routeFlow, else the straight offset to the target). */
export let routeX = 0;
export let routeY = 0;
export let routeFlow = false;
/** The autopilot's flow field is recomputed at most every BOT_FLOW_EVERY steps, when its target cell changed. */
const BOT_FLOW_EVERY = 8;

/**
 * The way to (tx, ty) (spec 2026-11-21 difficulties 4.6): straight, or along the map's forBot flow field when the
 * straight line touches the wall or an island (the hero would stick to it).
 */
export function routeTo(run: Run, tx: number, ty: number): void {
  const { hero, map } = run;
  routeX = tx - hero.x;
  routeY = ty - hero.y;
  routeFlow = false;
  const r = hero.stats.collision;
  if (!crossesFeature(map, hero.x, hero.y, tx, ty, r) && !crossesIsland(map, hero.x, hero.y, tx, ty, r)) return;
  const field = map.forBot;
  if (cellOf(tx, ty) !== field.targetCell && run.tick - field.tick >= BOT_FLOW_EVERY) {
    computeFlow(map, field, tx, ty);
    field.tick = run.tick;
  }
  flowDir(field, hero.x, hero.y);
  if (flowX === 0 && flowY === 0) return;
  routeX = flowX;
  routeY = flowY;
  routeFlow = true;
}

/** Walks towards (tx, ty) along routeTo. */
function walkTo(run: Run, out: TickInput, tx: number, ty: number): TickInput {
  routeTo(run, tx, ty);
  if (routeFlow) {
    out.moveX = axis(routeX);
    out.moveY = axis(routeY);
  } else {
    out.moveX = Math.abs(routeX) > AXIS_DEADZONE ? Math.sign(routeX) : 0;
    out.moveY = Math.abs(routeY) > AXIS_DEADZONE ? Math.sign(routeY) : 0;
  }
  return out;
}

/** -1, 0 or 1 for a component of a unit vector. */
function axis(share: number): number {
  return share > AXIS_SHARE ? 1 : share < -AXIS_SHARE ? -1 : 0;
}

/**
 * The enemy the bot goes out for (crisis steps 7 and 7c), or -1: the ritualist, the nearest thief, the pursuer nearest
 * to a walking refugee, the portal's keeper, the nest's mother (in that order).
 */
function sortieTarget(run: Run, busyInside: boolean): number {
  const c = run.crises;
  const count = run.players.length;
  const hero = run.hero;
  if (count > 1 ? run.current !== count - 1 : busyInside || hero.hp < hero.stats.maxHp * SORTIE_HERO_HP) return -1;
  const e = run.enemies;
  if (c.ritualSlot >= 0 && e.alive[c.ritualSlot] === 1) return c.ritualSlot;
  if (c.thieves.active === 1) {
    const thief = nearestOfRole(run, CrisisRole.Thief, hero.x, hero.y);
    if (thief >= 0) return thief;
  }
  if (c.refActive === 1) {
    const k = nearestRefugee(run, hero.x, hero.y);
    if (k >= 0) {
      const pursuer = nearestOfRole(run, CrisisRole.Pursuer, c.refX[k]!, c.refY[k]!);
      if (pursuer >= 0) return pursuer;
    }
  }
  if (c.portalSlot >= 0 && e.alive[c.portalSlot] === 1) return c.portalSlot;
  if (c.nestSlot >= 0 && e.alive[c.nestSlot] === 1) return c.nestSlot;
  // the cracked golem, a captor at the walking knight (Petr 2026-12-05)
  return crisisTarget(run);
}

/** The living enemy of crisis role `role` nearest to (x, y), or -1. */
function nearestOfRole(run: Run, role: number, x: number, y: number): number {
  const e = run.enemies;
  let best = -1;
  let bestSq = Infinity;
  for (let i = 0; i < e.capacity; i++) {
    if (e.alive[i] === 0 || e.crisis[i] !== role) continue;
    const dx = e.x[i]! - x;
    const dy = e.y[i]! - y;
    if (dx * dx + dy * dy < bestSq) {
      bestSq = dx * dx + dy * dy;
      best = i;
    }
  }
  return best;
}

/** Is a saboteur of gate `g` still on the field (crisis step 7)? */
function saboteurAt(run: Run, g: number): boolean {
  const c = run.crises;
  const e = run.enemies;
  for (let k = 0; k < c.sabCount; k++) {
    const i = c.sabSlots[k]!;
    if (i >= 0 && e.alive[i] === 1 && e.spawnTick[i] === c.sabSpawn[k] && e.crisisGate[i] === g) return true;
  }
  return false;
}

/** The nearest unlit rune stone of a waiting obelisk the bot goes out to (crisis step 7b), or -1. */
function obeliskStone(run: Run, busyInside: boolean): number {
  const c = run.crises;
  if (c.obeliskActive === 0) return -1;
  const count = run.players.length;
  const hero = run.hero;
  if (count > 1 ? run.current !== count - 1 : busyInside || hero.hp < hero.stats.maxHp * SORTIE_HERO_HP) return -1;
  let best = -1;
  let bestSq = Infinity;
  for (let k = 0; k < c.stoneCount; k++) {
    if (c.stoneLit[k] === 1) continue;
    const dx = c.stoneX[k]! - hero.x;
    const dy = c.stoneY[k]! - hero.y;
    if (dx * dx + dy * dy < bestSq) {
      bestSq = dx * dx + dy * dy;
      best = k;
    }
  }
  return best;
}

/**
 * The autopilot's next upgrade of gate `g`'s tower (crisis step 8): the option with the lowest level, special before
 * power before speed on a tie (Petr 2026-12-05: up to 15 upgrades a tower); 0 when none is left.
 */
function botUpgrade(run: Run, g: number): number {
  if (upgradePrice(run, g) <= 0) return 0;
  const special = upgradeLevel(run, g, TowerUpgrade.Special);
  const power = upgradeLevel(run, g, TowerUpgrade.Power);
  const speed = upgradeLevel(run, g, TowerUpgrade.Speed);
  if (special <= power && special <= speed) return TowerUpgrade.Special;
  if (power <= speed) return TowerUpgrade.Power;
  return TowerUpgrade.Speed;
}

/**
 * A companion's order (solo companion, sim/companion.ts), while it lasts: Retreat walks to the castle and stays;
 * Repair walks to the gate nearest the point and repairs it (done when it misses nothing); Defend, Assist and On my
 * way walk to the point and fight what comes within the order's fight radius of it. Returns whether it steered.
 */
function followOrder(run: Run, out: TickInput): boolean {
  const player = run.players[run.current]!;
  if (!player.companion || player.orderKind === PingKind.None || run.tick >= player.orderUntil) return false;
  const rule = run.data.rules.companion!;
  const { hero, castle, enemies } = run;
  const kind = player.orderKind;
  if (kind === PingKind.Retreat) {
    const tx = castle.x - hero.x;
    const ty = castle.y + HOME_OFFSET - hero.y;
    if (tx * tx + ty * ty > HOME_TOLERANCE * HOME_TOLERANCE) walkTo(run, out, castle.x, castle.y + HOME_OFFSET);
    return true;
  }
  if (kind === PingKind.Repair) {
    const walls = run.walls;
    let gate = -1;
    let best = Infinity;
    for (let g = 0; g < walls.count; g++) {
      const d = barricadeDistance(run, g, player.orderX, player.orderY);
      if (d < best) {
        best = d;
        gate = g;
      }
    }
    if (gate < 0 || (run.build.job[gate] === BuildJob.None && repairPrice(run, gate) <= 0)) return false;
    const stand = siteReach(run, gate) * BUILD_STAND_SHARE;
    if (barricadeDistance(run, gate, hero.x, hero.y) > stand) {
      walkTo(run, out, siteX(run, gate), siteY(run, gate));
      return true;
    }
    if (run.build.job[gate] === BuildJob.None) out.actions |= InputAction.Repair;
    return true;
  }
  // defend / assist / on my way: hold the point and fight there
  const px = player.orderX;
  const py = player.orderY;
  const hx = px - hero.x;
  const hy = py - hero.y;
  let target = -1;
  let targetSq = rule.orders.fightRadius * rule.orders.fightRadius;
  for (let i = 0; i < enemies.capacity; i++) {
    if (enemies.alive[i] === 0) continue;
    const ex = enemies.x[i] - px;
    const ey = enemies.y[i] - py;
    const sq = ex * ex + ey * ey;
    if (sq < targetSq) {
      targetSq = sq;
      target = i;
    }
  }
  if (target < 0) {
    if (hx * hx + hy * hy > rule.orders.holdRadius * rule.orders.holdRadius) walkTo(run, out, px, py);
    return true;
  }
  const def = run.data.heroes[run.heroIndex];
  const reach = def.baseAttack.kind === "melee" ? MELEE_STOP : def.baseAttack.range - RANGED_MARGIN;
  const tx = enemies.x[target] - hero.x;
  const ty = enemies.y[target] - hero.y;
  if (tx * tx + ty * ty > reach * reach) walkTo(run, out, enemies.x[target], enemies.y[target]);
  return true;
}
