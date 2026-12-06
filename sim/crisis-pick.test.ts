import { describe, expect, it } from "vitest";
import type { GameData } from "../data/schema";
import { damageEnemy } from "./combat";
import { TICKS_PER_SECOND } from "./constants";
import { CrisisKind } from "./crises";
import { DirectorMode } from "./director";
import { CrisisRole } from "./enemies";
import { EventKind } from "./events";
import { NO_INPUT } from "./input";
import { createRun, type Run } from "./run";
import { gameData } from "./testing/game-data";
import { silenceSpawns } from "./testing/silence";

/** World 1 with no packs, rushes or bosses; an immortal hero parked inside who casts nothing. */
function quietRun(seed = 5, tune?: (d: GameData) => void): Run {
  const data = gameData();
  silenceSpawns(data);
  tune?.(data);
  const run = createRun(data, { seed, durationSeconds: 100000 });
  run.nextEvent = run.timeline.length;
  for (let i = 0; i < run.orbs.alive.length; i++) run.orbs.timer[i] = 1_000_000;
  for (const slot of run.abilities) slot.cooldown = 1_000_000;
  run.hero.stats.maxHp = 1e9;
  run.hero.hp = 1e9;
  // twice the crises (2026-12-06) bring the castle down here: it stands
  run.castle.maxHp = 1e12;
  run.castle.hp = 1e12;
  return run;
}

interface Warning { kind: number; tick: number }

const PICK_FIRST = { ...NO_INPUT, card: 0 };

/** Steps `seconds`, ends every crisis at once (its units killed, the caravan lost) and returns the warnings. */
function play(run: Run, seconds: number): Warning[] {
  const warnings: Warning[] = [];
  for (let t = 0; t < seconds * TICKS_PER_SECOND; t++) {
    run.hero.x = 0;
    run.hero.y = -900;
    // a card offer is taken (it resets the hero's stats: he stays immortal)
    run.hero.stats.maxHp = 1e9;
    run.hero.hp = 1e9;
    run.step(run.state === "levelUp" ? PICK_FIRST : NO_INPUT);
    for (let k = 0; k < run.events.count; k++) {
      if (run.events.kind[k] === EventKind.CrisisWarning) warnings.push({ kind: run.events.a[k]!, tick: run.tick - 1 });
    }
    const c = run.crises;
    const e = run.enemies;
    for (let i = 0; i < e.capacity; i++) {
      if (e.alive[i] === 1 && e.crisis[i] !== CrisisRole.None && e.crisis[i] !== CrisisRole.Raider) damageEnemy(run, i, 1e12, 0);
    }
    if (c.caravanActive === 1) c.caravanHp = 0;
  }
  return warnings;
}

describe("the director picks the crises (crisis step 7)", () => {
  it("none before firstSeconds; the first within the longest wait after it", () => {
    const run = quietRun();
    const rule = run.data.rules.crises!;
    const warnings = play(run, rule.firstSeconds + 70);
    expect(warnings.length).toBeGreaterThanOrEqual(1);
    expect(warnings[0]!.tick).toBeGreaterThanOrEqual(rule.firstSeconds * TICKS_PER_SECOND);
    const wait = run.data.rules.director!.crisisMaxWaitSeconds;
    expect(warnings[0]!.tick).toBeLessThanOrEqual((rule.firstSeconds + wait) * TICKS_PER_SECOND);
  });

  it("keeps the gap, never the same kind twice in a row, one choice after choiceSeconds, none after lastSeconds", () => {
    for (const seed of [1, 2, 3]) {
      const run = quietRun(seed);
      const rule = run.data.rules.crises!;
      const warnings = play(run, 1000);
      expect(warnings.length).toBeGreaterThanOrEqual(4);
      const choices = warnings.filter((w) => w.kind === CrisisKind.Choice);
      expect(choices.length).toBe(1);
      expect(choices[0]!.tick).toBeGreaterThanOrEqual(rule.choiceSeconds * TICKS_PER_SECOND);
      for (let k = 1; k < warnings.length; k++) {
        const [a, b] = [warnings[k - 1]!, warnings[k]!];
        expect(b.tick - a.tick).toBeGreaterThanOrEqual(rule.gapSeconds * TICKS_PER_SECOND);
        if (a.kind !== CrisisKind.Choice && b.kind !== CrisisKind.Choice) expect(b.kind).not.toBe(a.kind);
      }
      for (const w of warnings) expect(w.tick).toBeLessThanOrEqual(rule.lastSeconds * TICKS_PER_SECOND);
    }
  });

  it("a peak brings the crisis early; a relax holds it back", () => {
    const run = quietRun();
    const rule = run.data.rules.crises!;
    play(run, rule.firstSeconds - 1);
    run.crises.lastStartTick = run.tick - rule.gapSeconds * TICKS_PER_SECOND;
    // a crisis just started: the next is not due for overdueSeconds, but a peak brings it after the gap
    run.director.mode = DirectorMode.Relax;
    run.director.until = 1e9;
    expect(play(run, 5).length).toBe(0);
    run.director.mode = DirectorMode.Peak;
    run.director.stress = 0;
    expect(play(run, 2).length).toBe(1);
  });

  it("with a crisis on the field a second of another kind comes, never a third (maxActive 2, Petr 2026-12-06)", () => {
    const run = quietRun();
    const rule = run.data.rules.crises!;
    expect(rule.maxActive).toBe(2);
    // the units of every crisis live on: nothing ends them
    let most = 0;
    const kinds: number[] = [];
    for (let t = 0; t < 700 * TICKS_PER_SECOND; t++) {
      run.hero.x = 0;
      run.hero.y = -900;
      run.hero.stats.maxHp = 1e9;
      run.hero.hp = 1e9;
      run.step(run.state === "levelUp" ? PICK_FIRST : NO_INPUT);
      for (let k = 0; k < run.events.count; k++) {
        if (run.events.kind[k] === EventKind.CrisisWarning) kinds.push(run.events.a[k]!);
      }
      const c = run.crises;
      const on = (c.ramSlot >= 0 ? 1 : 0) + c.caravanActive + c.sabActive + (c.portalSlot >= 0 ? 1 : 0) +
        (c.ritualSlot >= 0 ? 1 : 0) + c.obeliskActive + c.refActive + c.thieves.active + (c.golemSlot >= 0 ? 1 : 0) + c.fireActive;
      most = Math.max(most, on);
    }
    expect(kinds.length).toBeGreaterThanOrEqual(2);
    expect(most).toBeLessThanOrEqual(2);
  });

  it("is deterministic", () => {
    const once = (): Warning[] => play(quietRun(9), 700);
    expect(once()).toEqual(once());
  });
});
