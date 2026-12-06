import type { GameData } from "../data/schema";
import { CrisisKind, gateDir, gateDirX as dirXOf, gateDirY as dirYOf, payAll } from "./crisis-common";
import { startPortal, updatePortal } from "./crisis-portal";
import { startRitual, updateRitual } from "./crisis-ritual";
import { startGolem, updateGolem } from "./crisis-golem";
import { drawFire, FIRE_PATCHES, fireStartX, fireStartY, startFire, updateFire } from "./crisis-fire";
import { knightBusy, KnightState, startKnight, updateKnight } from "./crisis-knight";
import { OBELISK_STONES, startObelisk, updateObelisk } from "./crisis-obelisk";
import { REFUGEE_SLOTS, startRefugees, updateRefugees } from "./crisis-refugees";
import { nestBusy, startNest, updateNest } from "./crisis-nest";
import { startThieves, ThiefState, updateThieves } from "./crisis-thieves";
import { followSaboteurs, SABOTEUR_SLOTS, startSaboteurs } from "./crisis-saboteurs";
import { TICKS_PER_SECOND } from "./constants";
import { enemyDamageScale, enemyHp } from "./difficulty";
import { CrisisRole, Role } from "./enemies";
import { DirectorMode, directorHoldsCrisis } from "./director";
import { EventKind } from "./events";
import type { Run } from "./run";
import { packHalf, scatterMember, timeScale } from "./spawner";

export { CrisisKind } from "./crisis-common";
const KIND_IDS = {
  caravan: CrisisKind.Caravan, ram: CrisisKind.Ram, choice: CrisisKind.Choice,
  saboteurs: CrisisKind.Saboteurs, portal: CrisisKind.Portal, ritual: CrisisKind.Ritual, obelisk: CrisisKind.Obelisk,
  refugees: CrisisKind.Refugees, nest: CrisisKind.Nest, thieves: CrisisKind.Thieves, golem: CrisisKind.Golem,
  fire: CrisisKind.Fire, knight: CrisisKind.Captive,
} as const;

/**
 * The choice's pair of gates (map.castleWall.gates): 1 and 2 (world 1's east and west); a castle of two gates (Red
 * Waste) takes 0 and 1.
 */
function choiceGate(run: Run, second: boolean): number {
  return (run.walls.count > 2 ? 1 : 0) + (second ? 1 : 0);
}

/**
 * The crises of a run (crisis steps 5 and 7, rules.crises): the director picks the next one from `rules.crises.pool`
 * (crisis step 7), or a fixed `schedule` (tests, debug) gives them; each is announced `warnSeconds` ahead with its
 * gate. Only in a world with a ring wall and outside the Lab. One crisis at a time (a choice is two at once). Typed
 * fields, so a step does not allocate.
 */
export class CrisisState {
  /** A fixed schedule (when `rules.crises.schedule` is given): the tick each crisis starts and its CrisisKind. */
  readonly ticks: Int32Array;
  readonly kinds: Uint8Array;
  /** The next crisis of the schedule (ticks.length when none is left). */
  next = 0;
  /** The pool the director picks from (empty with a schedule or without crises): kind, weight, first tick. */
  readonly poolKinds: Uint8Array;
  readonly poolWeights: Float64Array;
  readonly poolFrom: Int32Array;
  /** The crisis on its way (CrisisKind, 0 none) and the tick it starts. */
  pendingKind = 0;
  pendingTick = 0;
  /** The gates of the pending crisis, drawn at its warning: the ram's or the first (-1 none), the caravan's or the second. */
  warnedRamGate = -1;
  warnedCaravanGate = -1;
  warned = false;
  /** Steps the director has held back the pending crisis's warning (crisis step 6). */
  held = 0;
  /** The tick the last crisis started (0 before the first), the last kind picked, 1 once the choice came. */
  lastStartTick = 0;
  lastKind = 0;
  choiceDone = 0;

  /** The ram on the field: its slot (-1 none), the step it spawned (a slot is reused after death) and its gate. */
  ramSlot = -1;
  ramSpawnTick = -1;
  ramGate = -1;

  /** The caravan: 1 while it stands or rolls outside. */
  caravanActive = 0;
  caravanGate = -1;
  caravanX = 0;
  caravanY = 0;
  caravanHp = 0;
  caravanMaxHp = 0;
  caravanStartTick = 0;
  /** Raider packs sent so far. */
  caravanPacks = 0;
  /** 1 while a living hero escorts it (the client shows it). */
  caravanEscorted = 0;

  /** Saboteurs (crisis step 7): 1 while any is on the field; their slots, spawn ticks, gates and how many blew up. */
  sabActive = 0;
  readonly sabSlots = new Int32Array(SABOTEUR_SLOTS);
  readonly sabSpawn = new Int32Array(SABOTEUR_SLOTS);
  sabCount = 0;
  sabBlown = 0;
  sabGateA = -1;
  sabGateB = -1;

  /** The portal (crisis step 7): its keeper's slot (-1 none) and spawn tick, gate, place and the packs sent. */
  portalSlot = -1;
  portalSpawn = -1;
  portalGate = -1;
  portalX = 0;
  portalY = 0;
  portalPacks = 0;

  /** The ritual (crisis step 7): its ritualist's slot (-1 none) and spawn tick, gate and place. */
  ritualSlot = -1;
  ritualSpawn = -1;
  ritualGate = -1;
  ritualX = 0;
  ritualY = 0;

  /** The obelisk (crisis step 7b): 1 while its stones wait; its start, the stones (place, fill 0..1, lit) and the
   *  tick its blessing ends (-1 none). */
  obeliskActive = 0;
  obeliskStart = 0;
  stoneCount = 0;
  readonly stoneX = new Float64Array(OBELISK_STONES);
  readonly stoneY = new Float64Array(OBELISK_STONES);
  readonly stoneFill = new Float64Array(OBELISK_STONES);
  readonly stoneLit = new Uint8Array(OBELISK_STONES);
  blessUntil = -1;
  /** The tick the next pack may come at a held crisis circle, per CrisisKind (sim/crisis-channel.ts, 2026-12-06). */
  readonly channelNext = new Int32Array(16);

  /** Refugees (crisis step 7c): 1 while any walks; their gate, places, hp and RefugeeState; 1 once workers came. */
  refActive = 0;
  refGate = -1;
  refCount = 0;
  readonly refX = new Float64Array(REFUGEE_SLOTS);
  readonly refY = new Float64Array(REFUGEE_SLOTS);
  readonly refHp = new Float64Array(REFUGEE_SLOTS);
  readonly refState = new Uint8Array(REFUGEE_SLOTS);
  workers = 0;

  /** The golem (Petr 2026-12-05): its slot (-1 none), spawn tick, gate, place and the tick its crack closes (-1 none). */
  golemSlot = -1;
  golemSpawn = -1;
  golemGate = -1;
  golemX = 0;
  golemY = 0;
  crackUntil = -1;
  golemsKilled = 0;
  /** The forest fire (Petr 2026-12-05): 1 while a patch burns; its gate, the patches (place, fill 0..1 of beating it
   *  out, burning) and how many reached the wall. Its well is the obelisk's stone 0. */
  fireActive = 0;
  fireGate = -1;
  fireCount = 0;
  readonly fireX = new Float64Array(FIRE_PATCHES);
  readonly fireY = new Float64Array(FIRE_PATCHES);
  readonly fireFill = new Float64Array(FIRE_PATCHES);
  readonly fireOn = new Uint8Array(FIRE_PATCHES);
  fireReached = 0;
  /** Drawn at its warning: the direction from the castle, the start's distance and the well's side (+-1). */
  fireDirX = 0;
  fireDirY = 1;
  fireStart = 0;
  fireSide = 1;
  firesDone = 0;
  firesFailed = 0;
  /** The lost knight (Petr 2026-12-05): his KnightState, gate, place, hp, start, next strike's tick, 1 while escorted;
   *  as a guard he stays for the rest of the run. */
  knightState: number = KnightState.None;
  knightGate = -1;
  knightX = 0;
  knightY = 0;
  knightHp = 0;
  knightMaxHp = 1;
  knightStart = 0;
  knightNext = 0;
  knightEscorted = 0;
  knightStrikes = 0;
  /** The humans' last ping for the saved knight (2026-12-06, as a companion's order): PingKind, point, end tick. */
  knightOrderKind = 0;
  knightOrderX = 0;
  knightOrderY = 0;
  knightOrderUntil = 0;
  knightsSaved = 0;
  knightsLost = 0;
  /** The nest (crisis step 7c): its mother's slot (-1 none), spawn tick, gate, place, broods and next brood's tick. */
  nestSlot = -1;
  nestSpawn = -1;
  nestGate = -1;
  nestX = 0;
  nestY = 0;
  nestBroods = 0;
  nestNext = 0;

  /** Thieves (crisis step 7c). */
  readonly thieves = new ThiefState();

  /** Outcomes of the run (sim:run reports them). */
  refugeesDone = 0;
  refugeesFailed = 0;
  nestsDone = 0;
  thievesDone = 0;
  thievesFailed = 0;
  obelisksDone = 0;
  obelisksFailed = 0;
  saboteursStopped = 0;
  saboteursFailed = 0;
  portalsClosed = 0;
  portalsFailed = 0;
  ritualsStopped = 0;
  ritualsFailed = 0;
  ramsKilled = 0;
  ramsLost = 0;
  caravansSaved = 0;
  caravansLost = 0;

  constructor(data: GameData, world: number, lab: boolean) {
    const rule = data.rules.crises;
    const walled = data.worlds[world - 1]!.map.castleWall !== undefined;
    const on = rule !== undefined && walled && !lab;
    const schedule = on ? rule.schedule ?? [] : [];
    this.ticks = Int32Array.from(schedule, (c) => Math.round(c.atSeconds * TICKS_PER_SECOND));
    this.kinds = Uint8Array.from(schedule, (c) => KIND_IDS[c.kind]);
    const pool = on && schedule.length === 0 ? rule.pool : [];
    this.poolKinds = Uint8Array.from(pool, (c) => KIND_IDS[c.kind]);
    this.poolWeights = Float64Array.from(pool, (c) => c.weight);
    this.poolFrom = Int32Array.from(pool, (c) => Math.round(c.fromSeconds * TICKS_PER_SECOND));
  }
}

/** Is a crisis on its way or on the field? */
export function crisisBusy(run: Run): boolean {
  return run.crises.pendingKind !== 0 || activeCrises(run) > 0;
}

/** Is a crisis of this kind on the field now (a choice: its ram or its caravan)? */
function kindBusy(run: Run, kind: number): boolean {
  const c = run.crises;
  switch (kind) {
    case CrisisKind.Ram: return c.ramSlot >= 0;
    case CrisisKind.Caravan: return c.caravanActive === 1;
    case CrisisKind.Choice: return c.ramSlot >= 0 || c.caravanActive === 1;
    case CrisisKind.Saboteurs: return c.sabActive === 1;
    case CrisisKind.Portal: return c.portalSlot >= 0;
    case CrisisKind.Ritual: return c.ritualSlot >= 0;
    case CrisisKind.Obelisk: return c.obeliskActive === 1;
    case CrisisKind.Refugees: return c.refActive === 1;
    case CrisisKind.Nest: return nestBusy(run);
    case CrisisKind.Thieves: return c.thieves.active === 1;
    case CrisisKind.Golem: return c.golemSlot >= 0;
    case CrisisKind.Fire: return c.fireActive === 1;
    case CrisisKind.Captive: return knightBusy(run);
    default: return false;
  }
}

/** Crises on the field now (the ram and the caravan of a choice count as two). */
function activeCrises(run: Run): number {
  let n = 0;
  for (let kind: number = CrisisKind.Caravan; kind <= CrisisKind.Captive; kind++) {
    if (kind !== CrisisKind.Choice && kindBusy(run, kind)) n++;
  }
  return n;
}

/**
 * Picks, warns of and starts the crises (called after updateTimeline). The gates are drawn from the run's rng at
 * the warning: a ram or a caravan at any gate; a choice brings the ram to east or west and the caravan to the other.
 * Then follows the ram (paid once when killed).
 */
export function updateCrises(run: Run): void {
  const c = run.crises;
  const rule = run.data.rules.crises;
  if (!rule) return;
  const warnTicks = Math.round(rule.warnSeconds * TICKS_PER_SECOND);
  if (c.pendingKind === 0) {
    if (c.next < c.ticks.length) {
      if (run.tick >= c.ticks[c.next]! - warnTicks) {
        c.pendingKind = c.kinds[c.next]!;
        c.pendingTick = c.ticks[c.next]!;
        c.next++;
      }
    } else if (c.poolKinds.length > 0) {
      pickFromPool(run, warnTicks);
    }
  }
  if (c.pendingKind !== 0) {
    // the director (crisis step 6) holds a warning back in a relax or under stress, at most crisisMaxWaitSeconds
    const hold = run.data.rules.director?.crisisMaxWaitSeconds ?? 0;
    if (!c.warned && directorHoldsCrisis(run) && c.held < Math.round(hold * TICKS_PER_SECOND)) {
      // the start moves with the held warning
      c.pendingTick++;
      c.held++;
      followCrises(run);
      return;
    }
    if (!c.warned) {
      drawGates(run, c.pendingKind);
      c.warned = true;
      // an obelisk has no gate: its warning stands at the castle
      const g = c.warnedRamGate >= 0 ? c.warnedRamGate : c.warnedCaravanGate;
      // a fire's warning stands where it breaks out
      const fire = c.pendingKind === CrisisKind.Fire;
      run.events.push(
        EventKind.CrisisWarning, c.pendingKind, (c.pendingTick - run.tick) / TICKS_PER_SECOND,
        fire ? fireStartX(run) : g >= 0 ? run.walls.x[g]! : run.castle.x,
        fire ? fireStartY(run) : g >= 0 ? run.walls.y[g]! : run.castle.y, c.warnedRamGate, c.warnedCaravanGate,
      );
    }
    if (run.tick >= c.pendingTick) {
      startCrisis(run, c.pendingKind, c.warnedRamGate, c.warnedCaravanGate);
      c.lastStartTick = run.tick;
      c.pendingKind = 0;
      c.held = 0;
      c.warned = false;
      c.warnedRamGate = -1;
      c.warnedCaravanGate = -1;
    }
  }
  followCrises(run);
}

/** Starts a crisis of `kind` at its gates: a (the ram's, or the first) and b (the caravan's, or the second). */
function startCrisis(run: Run, kind: number, a: number, b: number): void {
  const c = run.crises;
  if (kind === CrisisKind.Saboteurs) startSaboteurs(run, a, b);
  else if (kind === CrisisKind.Portal) startPortal(run, a);
  else if (kind === CrisisKind.Ritual) startRitual(run, a);
  else if (kind === CrisisKind.Obelisk) startObelisk(run);
  else if (kind === CrisisKind.Refugees) startRefugees(run, a);
  else if (kind === CrisisKind.Nest) startNest(run, a);
  else if (kind === CrisisKind.Thieves) startThieves(run, a);
  else if (kind === CrisisKind.Golem) startGolem(run, a);
  else if (kind === CrisisKind.Fire) startFire(run, a);
  else if (kind === CrisisKind.Captive) startKnight(run, a);
  else {
    if (a >= 0 && c.ramSlot < 0) spawnRam(run, a);
    if (b >= 0 && c.caravanActive === 0) startCaravan(run, b);
  }
}

/** Follows the crises on the field: the ram, the saboteurs, the portal and the ritual (each ends itself). */
function followCrises(run: Run): void {
  followRam(run);
  followSaboteurs(run);
  updatePortal(run);
  updateRitual(run);
  updateObelisk(run);
  updateRefugees(run);
  updateNest(run);
  updateThieves(run);
  updateGolem(run);
  updateFire(run);
  updateKnight(run);
}

/**
 * The director's pick (crisis step 7): with nothing on its way or on the field, from `firstSeconds` to `lastSeconds`
 * and `gapSeconds` after the last start, a crisis comes in a peak, or once `overdueSeconds` passed since the last
 * start; the director may hold it back (relax, stress) at most `crisisMaxWaitSeconds` past that. The first pick after
 * `choiceSeconds` is the choice (once a run); else a kind of the pool by weight, not the last kind again.
 */
function pickFromPool(run: Run, warnTicks: number): void {
  const c = run.crises;
  const rule = run.data.rules.crises!;
  // Petr 2026-12-06 ("2x víc eventů"): up to maxActive crises of different kinds on the field at once
  if (c.pendingKind !== 0 || activeCrises(run) >= (rule.maxActive ?? 1)) return;
  const now = run.tick;
  const first = Math.round(rule.firstSeconds * TICKS_PER_SECOND);
  if (now < first || now > Math.round(rule.lastSeconds * TICKS_PER_SECOND)) return;
  if (now - c.lastStartTick < Math.round(rule.gapSeconds * TICKS_PER_SECOND)) return;
  const due = Math.max(first, c.lastStartTick + Math.round(rule.overdueSeconds * TICKS_PER_SECOND));
  const peak = run.data.rules.director !== undefined && run.director.mode === DirectorMode.Peak;
  if (!peak && now < due) return;
  const wait = Math.round((run.data.rules.director?.crisisMaxWaitSeconds ?? 0) * TICKS_PER_SECOND);
  if (directorHoldsCrisis(run) && now < due + wait) return;
  const kind = pickKind(run);
  if (kind === CrisisKind.None) return;
  c.pendingKind = kind;
  c.pendingTick = now + warnTicks;
  c.lastKind = kind;
  // picked when the director let it (or after the longest wait): the warning does not wait again
  c.held = wait;
}

function pickKind(run: Run): number {
  const c = run.crises;
  const rule = run.data.rules.crises!;
  const now = run.tick;
  if (c.choiceDone === 0 && now >= Math.round(rule.choiceSeconds * TICKS_PER_SECOND) && run.walls.count >= 2 &&
    !kindBusy(run, CrisisKind.Choice)) {
    c.choiceDone = 1;
    return CrisisKind.Choice;
  }
  let total = 0;
  for (let k = 0; k < c.poolKinds.length; k++) {
    if (allowed(run, k)) total += c.poolWeights[k]!;
  }
  if (total <= 0) return CrisisKind.None;
  let roll = run.rng.next() * total;
  for (let k = 0; k < c.poolKinds.length; k++) {
    if (!allowed(run, k)) continue;
    roll -= c.poolWeights[k]!;
    if (roll < 0) return c.poolKinds[k]!;
  }
  // rounding: the last allowed kind
  for (let k = c.poolKinds.length - 1; k >= 0; k--) {
    if (allowed(run, k)) return c.poolKinds[k]!;
  }
  return CrisisKind.None;
}

/** May pool row `k` come now: its time came, not the last kind again, not one of its kind on the field, not a second nest while one stands, no knight
 *  once one guards a gate? */
function allowed(run: Run, k: number): boolean {
  const c = run.crises;
  const kind = c.poolKinds[k]!;
  return run.tick >= c.poolFrom[k]! && kind !== c.lastKind && !kindBusy(run, kind) && !(kind === CrisisKind.Nest && c.nestSlot >= 0) &&
    !(kind === CrisisKind.Captive && c.knightState !== KnightState.None);
}

function drawGates(run: Run, kind: number): void {
  const c = run.crises;
  const gates = run.walls.count;
  if (kind === CrisisKind.Choice) {
    const ramEast = run.rng.next() < 0.5;
    c.warnedRamGate = choiceGate(run, !ramEast);
    c.warnedCaravanGate = choiceGate(run, ramEast);
  } else if (
    kind === CrisisKind.Ram || kind === CrisisKind.Portal || kind === CrisisKind.Ritual || kind === CrisisKind.Refugees ||
    kind === CrisisKind.Nest || kind === CrisisKind.Thieves || kind === CrisisKind.Golem ||
    kind === CrisisKind.Captive
  ) {
    c.warnedRamGate = run.rng.int(gates);
  } else if (kind === CrisisKind.Fire) {
    c.warnedRamGate = drawFire(run);
  } else if (kind === CrisisKind.Saboteurs) {
    c.warnedRamGate = run.rng.int(gates);
    c.warnedCaravanGate = gates > 1 ? (c.warnedRamGate + 1 + run.rng.int(gates - 1)) % gates : c.warnedRamGate;
  } else if (kind === CrisisKind.Caravan) {
    c.warnedCaravanGate = run.rng.int(gates);
  }
}

/** The ram: the phase's elite, much tougher and slower, at the spawn ring on its gate's axis, with heavy escorts. */
function spawnRam(run: Run, gate: number): void {
  const c = run.crises;
  const { rules } = run.data;
  const ram = rules.crises!.ram;
  const store = run.enemies;
  if (store.aliveCount >= store.capacity) return;
  gateDir(run, gate);
  const x = run.castle.x + dirXOf * rules.arena.spawn.radius;
  const y = run.castle.y + dirYOf * rules.arena.spawn.radius;
  const faction = run.phaseFaction[run.phaseIndex]!;
  const type = run.eliteTypes[faction]!;
  const scale = timeScale(rules, run.tick);
  const slot = store.spawn(type, Role.Sieger, x, y, enemyHp(run, type, scale) * ram.hpScale, enemyDamageScale(run, scale), run.tick);
  if (slot < 0) return;
  store.crisis[slot] = CrisisRole.Ram;
  run.stats.spawned++;
  c.ramSlot = slot;
  c.ramSpawnTick = run.tick;
  c.ramGate = gate;
  const half = packHalf(rules, ram.escorts);
  for (let k = 0; k < ram.escorts && store.aliveCount < store.capacity; k++) {
    scatterMember(run, run.heavyTypes[faction]!, Role.Sieger, x, y, half, scale);
  }
  run.events.push(EventKind.CrisisStart, CrisisKind.Ram, slot, x, y, gate, 0);
}

/** Ends the ram when its slot is free or reused: killed (hp 0) pays every player once; else it is gone unpaid. */
function followRam(run: Run): void {
  const c = run.crises;
  const slot = c.ramSlot;
  if (slot < 0) return;
  const e = run.enemies;
  if (e.alive[slot] === 1 && e.spawnTick[slot] === c.ramSpawnTick) return;
  const killed = e.hp[slot]! <= 0;
  const x = e.x[slot]!;
  const y = e.y[slot]!;
  const gold = killed ? run.data.rules.crises!.ram.gold : 0;
  if (killed) {
    c.ramsKilled++;
    payAll(run, gold);
  } else {
    c.ramsLost++;
  }
  c.ramSlot = -1;
  c.ramSpawnTick = -1;
  run.events.push(EventKind.CrisisDone, CrisisKind.Ram, killed ? 1 : 0, x, y, c.ramGate, gold);
  c.ramGate = -1;
}


/** The caravan stands on its gate's axis at `distance` from the castle, under attack from its first raider pack. */
function startCaravan(run: Run, gate: number): void {
  const c = run.crises;
  const rule = run.data.rules.crises!.caravan;
  gateDir(run, gate);
  c.caravanActive = 1;
  c.caravanGate = gate;
  c.caravanX = run.castle.x + dirXOf * rule.distance;
  c.caravanY = run.castle.y + dirYOf * rule.distance;
  c.caravanMaxHp = rule.hp;
  c.caravanHp = rule.hp;
  c.caravanStartTick = run.tick;
  c.caravanPacks = 0;
  c.caravanEscorted = 0;
  run.events.push(EventKind.CrisisStart, CrisisKind.Caravan, 0, c.caravanX, c.caravanY, gate, 0);
}

/** Raiders hit the caravan (no armor, nothing while a player's shield runs); at 0 hp it is lost. */
export function damageCaravan(run: Run, amount: number): void {
  const c = run.crises;
  if (c.caravanActive === 0) return;
  for (let p = 0; p < run.players.length; p++) if (run.players[p]!.shieldTicks > 0) return;
  c.caravanHp = Math.max(0, c.caravanHp - amount);
}

/**
 * Called after updateBuild: sends the raider packs, rolls the caravan towards its gate while a living hero is within
 * `escortRange`, and ends it saved at the gate (gold to every player) or lost at 0 hp or after `leaveSeconds`. When it
 * ends, its raiders become common siegers.
 */
export function updateCaravan(run: Run): void {
  const c = run.crises;
  if (c.caravanActive === 0) return;
  const rule = run.data.rules.crises!.caravan;
  const { raiders } = rule;
  const age = run.tick - c.caravanStartTick;
  if (c.caravanPacks < raiders.packs && age >= Math.round(c.caravanPacks * raiders.everySeconds * TICKS_PER_SECOND)) {
    sendRaiders(run, c.caravanPacks % 2 === 0 ? 1 : -1);
    c.caravanPacks++;
  }
  let escorted = 0;
  for (let p = 0; p < run.players.length; p++) {
    const hero = run.players[p]!.hero;
    const dx = hero.x - c.caravanX;
    const dy = hero.y - c.caravanY;
    if (hero.hp > 0 && dx * dx + dy * dy <= rule.escortRange * rule.escortRange) escorted = 1;
  }
  c.caravanEscorted = escorted;
  const gx = run.walls.x[c.caravanGate]!;
  const gy = run.walls.y[c.caravanGate]!;
  let dx = gx - c.caravanX;
  let dy = gy - c.caravanY;
  let d = Math.sqrt(dx * dx + dy * dy);
  if (escorted === 1 && c.caravanHp > 0 && d > rule.arriveRange) {
    const step = Math.min(d - rule.arriveRange, rule.speed / TICKS_PER_SECOND);
    c.caravanX += (dx / d) * step;
    c.caravanY += (dy / d) * step;
    dx = gx - c.caravanX;
    dy = gy - c.caravanY;
    d = Math.sqrt(dx * dx + dy * dy);
  }
  if (c.caravanHp > 0 && d <= rule.arriveRange + 1e-6) endCaravan(run, true);
  else if (c.caravanHp <= 0 || age >= Math.round(rule.leaveSeconds * TICKS_PER_SECOND)) endCaravan(run, false);
}

/** A raider pack of the phase's heavies at the cart's distance, `angle` degrees to one side of its gate's axis. */
function sendRaiders(run: Run, side: number): void {
  const c = run.crises;
  const { rules } = run.data;
  const { raiders, distance } = rules.crises!.caravan;
  gateDir(run, c.caravanGate);
  // rotate the gate's direction by +-angle: cos and sin from a unit vector, no trig (sim rule)
  const a = (raiders.angle * Math.PI) / 180;
  const cos = 1 - (a * a) / 2 + (a * a * a * a) / 24 - (a * a * a * a * a * a) / 720;
  const sin = side * (a - (a * a * a) / 6 + (a * a * a * a * a) / 120 - (a * a * a * a * a * a * a) / 5040);
  const rx = dirXOf * cos - dirYOf * sin;
  const ry = dirXOf * sin + dirYOf * cos;
  const cx = run.castle.x + rx * distance;
  const cy = run.castle.y + ry * distance;
  const faction = run.phaseFaction[run.phaseIndex]!;
  const type = run.heavyTypes[faction]!;
  const half = packHalf(rules, raiders.size);
  const scale = timeScale(rules, run.tick);
  const store = run.enemies;
  let spawned = 0;
  for (let k = 0; k < raiders.size && store.aliveCount < store.capacity; k++) {
    const slot = scatterMember(run, type, Role.Sieger, cx, cy, half, scale);
    if (slot >= 0) {
      store.crisis[slot] = CrisisRole.Raider;
      spawned++;
    }
  }
  if (spawned > 0) run.events.push(EventKind.PackSpawn, Role.Sieger, spawned, cx, cy, 0, 0);
}

function endCaravan(run: Run, saved: boolean): void {
  const c = run.crises;
  const gold = saved ? run.data.rules.crises!.caravan.gold : 0;
  if (saved) {
    c.caravansSaved++;
    payAll(run, gold);
  } else {
    c.caravansLost++;
  }
  c.caravanActive = 0;
  c.caravanEscorted = 0;
  const e = run.enemies;
  for (let i = 0; i < e.capacity; i++) if (e.crisis[i] === CrisisRole.Raider) e.crisis[i] = CrisisRole.None;
  run.events.push(EventKind.CrisisDone, CrisisKind.Caravan, saved ? 1 : 0, c.caravanX, c.caravanY, c.caravanGate, gold);
}
