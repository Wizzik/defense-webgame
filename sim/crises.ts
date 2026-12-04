import type { GameData } from "../data/schema";
import { TICKS_PER_SECOND } from "./constants";
import { enemyDamageScale, enemyHp } from "./difficulty";
import { CrisisRole, Role } from "./enemies";
import { DirectorMode, directorHoldsCrisis } from "./director";
import { EventKind } from "./events";
import type { Run } from "./run";
import { packHalf, scatterMember, timeScale } from "./spawner";

/** The kinds of a crisis (`rules.crises`); a choice is a ram and a caravan at once. */
export const CrisisKind = { None: 0, Caravan: 1, Ram: 2, Choice: 3, Saboteurs: 4, Portal: 5, Ritual: 6 } as const;
const KIND_IDS = {
  caravan: CrisisKind.Caravan, ram: CrisisKind.Ram, choice: CrisisKind.Choice,
  saboteurs: CrisisKind.Saboteurs, portal: CrisisKind.Portal, ritual: CrisisKind.Ritual,
} as const;

/** Gate indices of world 1 (map.castleWall.gates): north, east, west. A choice brings its two at east and west. */
const EAST = 1;
const WEST = 2;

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

  /** Outcomes of the run (sim:run reports them). */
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
  const c = run.crises;
  return c.pendingKind !== 0 || c.ramSlot >= 0 || c.caravanActive === 1;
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
      followRam(run);
      return;
    }
    if (!c.warned) {
      drawGates(run, c.pendingKind);
      c.warned = true;
      const g = c.warnedRamGate >= 0 ? c.warnedRamGate : c.warnedCaravanGate;
      run.events.push(
        EventKind.CrisisWarning, c.pendingKind, (c.pendingTick - run.tick) / TICKS_PER_SECOND, run.walls.x[g]!,
        run.walls.y[g]!, c.warnedRamGate, c.warnedCaravanGate,
      );
    }
    if (run.tick >= c.pendingTick) {
      if (c.warnedRamGate >= 0 && c.ramSlot < 0) spawnRam(run, c.warnedRamGate);
      if (c.warnedCaravanGate >= 0 && c.caravanActive === 0) startCaravan(run, c.warnedCaravanGate);
      c.lastStartTick = run.tick;
      c.pendingKind = 0;
      c.held = 0;
      c.warned = false;
      c.warnedRamGate = -1;
      c.warnedCaravanGate = -1;
    }
  }
  followRam(run);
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
  if (crisisBusy(run)) return;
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
  if (c.choiceDone === 0 && now >= Math.round(rule.choiceSeconds * TICKS_PER_SECOND) && run.walls.count > WEST) {
    c.choiceDone = 1;
    return CrisisKind.Choice;
  }
  let total = 0;
  for (let k = 0; k < c.poolKinds.length; k++) {
    if (now >= c.poolFrom[k]! && c.poolKinds[k] !== c.lastKind) total += c.poolWeights[k]!;
  }
  if (total <= 0) return CrisisKind.None;
  let roll = run.rng.next() * total;
  for (let k = 0; k < c.poolKinds.length; k++) {
    if (now < c.poolFrom[k]! || c.poolKinds[k] === c.lastKind) continue;
    roll -= c.poolWeights[k]!;
    if (roll < 0) return c.poolKinds[k]!;
  }
  // rounding: the last allowed kind
  for (let k = c.poolKinds.length - 1; k >= 0; k--) {
    if (now >= c.poolFrom[k]! && c.poolKinds[k] !== c.lastKind) return c.poolKinds[k]!;
  }
  return CrisisKind.None;
}

function drawGates(run: Run, kind: number): void {
  const c = run.crises;
  const gates = run.walls.count;
  if (kind === CrisisKind.Choice) {
    const ramEast = run.rng.next() < 0.5;
    c.warnedRamGate = ramEast ? EAST : WEST;
    c.warnedCaravanGate = ramEast ? WEST : EAST;
  } else if (kind === CrisisKind.Ram) {
    c.warnedRamGate = run.rng.int(gates);
  } else {
    c.warnedCaravanGate = run.rng.int(gates);
  }
}

/** A unit vector from the castle to gate `g`, in dirX / dirY. */
let dirX = 0;
let dirY = 0;
function gateDir(run: Run, g: number): void {
  const dx = run.walls.x[g]! - run.castle.x;
  const dy = run.walls.y[g]! - run.castle.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  dirX = dx / d;
  dirY = dy / d;
}

/** The ram: the phase's elite, much tougher and slower, at the spawn ring on its gate's axis, with heavy escorts. */
function spawnRam(run: Run, gate: number): void {
  const c = run.crises;
  const { rules } = run.data;
  const ram = rules.crises!.ram;
  const store = run.enemies;
  if (store.aliveCount >= store.capacity) return;
  gateDir(run, gate);
  const x = run.castle.x + dirX * rules.arena.spawn.radius;
  const y = run.castle.y + dirY * rules.arena.spawn.radius;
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

function payAll(run: Run, gold: number): void {
  for (let p = 0; p < run.players.length; p++) run.players[p]!.gold += gold;
  run.stats.goldGained += gold * run.players.length;
}

/** The caravan stands on its gate's axis at `distance` from the castle, under attack from its first raider pack. */
function startCaravan(run: Run, gate: number): void {
  const c = run.crises;
  const rule = run.data.rules.crises!.caravan;
  gateDir(run, gate);
  c.caravanActive = 1;
  c.caravanGate = gate;
  c.caravanX = run.castle.x + dirX * rule.distance;
  c.caravanY = run.castle.y + dirY * rule.distance;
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
  const rx = dirX * cos - dirY * sin;
  const ry = dirX * sin + dirY * cos;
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
