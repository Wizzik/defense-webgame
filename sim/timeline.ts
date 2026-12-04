import { bossModifiersOn, rollBossModifier } from "./boss-modifiers";
import { directorHoldsRush } from "./director";
import type { DifficultyId, GameData } from "../data/schema";
import { enemyDamageScale, enemyHp } from "./difficulty";
import { TICKS_PER_SECOND } from "./constants";
import { Role } from "./enemies";
import { EventKind } from "./events";
import type { Run } from "./run";
import { dirX, dirY, randomDirection } from "./spawn-direction";
import { enemyType } from "./spawn-tables";
import { packHalf, scatterMember, timeScale } from "./spawner";

/** One entry of `rules.events`, prepared so that a step does not allocate. */
export interface TimedEvent {
  tick: number;
  /** Type index of the boss; -1 for a rush. */
  boss: number;
  /** A rush: its elites and heavy types; the types come from the faction of the phase it comes in. */
  elites: number;
  heavies: number;
}

/**
 * Built once, when the run is created: `rules.events` plus the difficulty's extra rushes, sorted stably by tick
 * (an event of `rules.events` comes before an extra rush at the same tick).
 */
export function buildTimeline(data: GameData, difficulty: DifficultyId = "normal"): TimedEvent[] {
  const events: TimedEvent[] = data.rules.events.map((event, i) => {
    const tick = Math.round(event.atSeconds * TICKS_PER_SECOND);
    if (event.kind === "boss") {
      const boss = enemyType(data, event.enemy, `event ${i}`);
      return { tick, boss, elites: 0, heavies: 0 };
    }
    return { tick, boss: -1, elites: event.elites, heavies: event.heavies };
  });
  for (const rush of data.rules.difficulty.levels[difficulty].extraRushes) {
    events.push({ tick: Math.round(rush.atSeconds * TICKS_PER_SECOND), boss: -1, elites: rush.elites, heavies: rush.heavies });
  }
  return events
    .map((event, order) => ({ event, order }))
    .sort((a, b) => a.event.tick - b.event.tick || a.order - b.order)
    .map(({ event }) => event);
}

/**
 * Fires the timed events of the run (`rules.events`): elite rushes and minibosses, and runs the finale. A rush is announced
 * `rushWarningSeconds` ahead with the side it will come from; only the next rush on the list is announced,
 * and a run that starts after the warning step draws the side when the rush comes. Events of one step fire
 * in the order of the list. The order of the rng draws is part of the determinism.
 */
export function updateTimeline(run: Run): void {
  const timeline = run.timeline;
  const { rules } = run.data;
  updateFinale(run);
  if (run.nextEvent >= timeline.length) return;
  if (!run.rushWarned) {
    for (let i = run.nextEvent; i < timeline.length; i++) {
      const event = timeline[i];
      if (event.boss >= 0) continue;
      const warnTicks = Math.round(rules.run.rushWarningSeconds * TICKS_PER_SECOND);
      if (warnTicks > 0 && run.tick === event.tick - warnTicks) {
        randomDirection(run.rng);
        run.rushWarned = true;
        run.rushDirX = dirX;
        run.rushDirY = dirY;
        run.events.push(
          EventKind.RushWarning, 0, rules.run.rushWarningSeconds,
          rules.arena.castle.x + dirX * rules.arena.spawn.radius,
          rules.arena.castle.y + dirY * rules.arena.spawn.radius, 0, 0,
        );
      }
      break;
    }
  }
  while (run.nextEvent < timeline.length && run.tick >= timeline[run.nextEvent].tick) {
    // a rush waits while the director relaxes (crisis step 6); a boss comes on time
    if (timeline[run.nextEvent].boss < 0 && directorHoldsRush(run)) break;
    const event = timeline[run.nextEvent++];
    if (event.boss >= 0) {
      spawnBoss(run, event.boss, Role.Hunter);
    } else {
      spawnRush(run, event);
    }
  }
}

/** Brings the final boss at `durationTicks` as a hunter and enrages it `finale.enrageAfterSeconds` later. */
function updateFinale(run: Run): void {
  if (run.tick < run.durationTicks || run.finalBossDead) return;
  const { finale } = run.data.rules.run;
  if (run.finalBossSlot < 0) {
    run.finalBossSlot = spawnBoss(run, run.finalBossType, Role.Hunter);
    return;
  }
  if (run.enraged || run.tick < run.durationTicks + Math.round(finale.enrageAfterSeconds * TICKS_PER_SECOND)) return;
  run.enraged = true;
  run.enemies.damageScale[run.finalBossSlot] *= finale.enrage.damage;
  run.slamCooldownScale = finale.enrage.slamCooldown;
  const slot = run.finalBossSlot;
  run.events.push(EventKind.Enrage, slot, 0, run.enemies.x[slot], run.enemies.y[slot], 0, 0);
}

function spawnRush(run: Run, event: TimedEvent): void {
  const { rules } = run.data;
  if (!run.rushWarned) {
    randomDirection(run.rng);
    run.rushDirX = dirX;
    run.rushDirY = dirY;
  }
  run.rushWarned = false;
  const cx = rules.arena.castle.x + run.rushDirX * rules.arena.spawn.radius;
  const cy = rules.arena.castle.y + run.rushDirY * rules.arena.spawn.radius;
  const members = event.elites + event.heavies;
  const half = packHalf(rules, members);
  const scale = timeScale(rules, run.tick);
  const store = run.enemies;
  const faction = run.phaseFaction[run.phaseIndex]!;
  let spawned = 0;
  for (let k = 0; k < members; k++) {
    if (store.aliveCount >= store.capacity) break;
    const type = k < event.elites ? run.eliteTypes[faction]! : run.heavyTypes[faction]!;
    scatterMember(run, type, Role.Sieger, cx, cy, half, scale);
    spawned++;
  }
  if (spawned > 0) run.events.push(EventKind.PackSpawn, Role.Sieger, spawned, cx, cy, 0, 0);
}

/**
 * A boss comes alone at a random point of the spawn ring. It always gets a slot: in a full store the oldest
 * common enemy leaves without a death event and without XP. Returns the slot (-1 only when every slot holds a boss).
 */
export function spawnBoss(run: Run, type: number, role: number): number {
  const { rules } = run.data;
  const store = run.enemies;
  const def = run.data.enemies[type];
  randomDirection(run.rng);
  const limitX = rules.arena.width / 2 - def.collision;
  const limitY = rules.arena.height / 2 - def.collision;
  const x = Math.max(-limitX, Math.min(limitX, rules.arena.castle.x + dirX * rules.arena.spawn.radius));
  const y = Math.max(-limitY, Math.min(limitY, rules.arena.castle.y + dirY * rules.arena.spawn.radius));
  if (store.aliveCount >= store.capacity) {
    const oldest = store.oldestWhere(run.isBoss);
    if (oldest < 0) return -1;
    store.kill(oldest);
  }
  const scale = timeScale(rules, run.tick);
  const slot = store.spawn(type, role, x, y, enemyHp(run, type, scale), enemyDamageScale(run, scale), run.tick);
  if (def.slam) store.slamCooldown[slot] = Math.round(def.slam.cooldownSeconds[0] * TICKS_PER_SECOND);
  if (def.strike) store.strikeCooldown[slot] = Math.round(def.strike.cooldownSeconds * TICKS_PER_SECOND);
  if (def.boss) store.spellTicks[slot] = Math.round(run.data.rules.bossSpells.firstSeconds * TICKS_PER_SECOND);
  run.stats.spawned++;
  run.bossCount++;
  if (run.bossLogCount < run.bossLog.length) {
    const record = run.bossLog[run.bossLogCount++];
    record.type = type;
    record.spawnTick = run.tick;
    record.deathTick = -1;
  }
  // crisis step 7: a modifier when the team's gear is high (or on Hell)
  if (bossModifiersOn(run)) rollBossModifier(run, slot);
  run.events.push(EventKind.BossSpawn, slot, type, x, y, 0, 0);
  return slot;
}
