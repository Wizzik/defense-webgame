import { describe, expect, it } from "vitest";
import type { GameData } from "../data/schema";
import { TICKS_PER_SECOND } from "./constants";
import { DirectorMode, directorHoldsCrisis, directorIntervalScale, directorPackScale } from "./director";
import { EventKind } from "./events";
import { NO_INPUT } from "./input";
import { createRun, type Run } from "./run";
import { gameData } from "./testing/game-data";
import { silenceSpawns } from "./testing/silence";

/** World 1 with no packs, rushes, bosses or crises; an immortal hero who casts nothing. */
function quietRun(tune?: (d: GameData) => void): Run {
  const data = gameData();
  silenceSpawns(data);
  data.rules.crises!.schedule = [];
  data.rules.crises!.pool = [];
  tune?.(data);
  const run = createRun(data, { seed: 4, durationSeconds: 100000 });
  run.nextEvent = run.timeline.length;
  for (let i = 0; i < run.orbs.alive.length; i++) run.orbs.timer[i] = 1_000_000;
  for (const slot of run.abilities) slot.cooldown = 1_000_000;
  run.hero.stats.maxHp = 1e9;
  run.hero.hp = 1e9;
  return run;
}

function seconds(run: Run, n: number, each?: () => void): void {
  for (let t = 0; t < n * TICKS_PER_SECOND; t++) {
    each?.();
    run.step(NO_INPUT);
  }
}

describe("the intensity director (crisis step 6)", () => {
  it("a badly hurt hero sends the director into a relax", () => {
    const run = quietRun();
    expect(run.director.mode).toBe(DirectorMode.Build);
    let at = -1;
    seconds(run, 20, () => {
      run.hero.hp = run.hero.stats.maxHp * 0.05;
      if (at < 0 && run.director.mode === DirectorMode.Relax) at = run.tick;
    });
    expect(at).toBeGreaterThan(0);
    expect(run.director.stress).toBeGreaterThan(run.data.rules.director!.relaxStress);
  });

  it("a team that kills nothing peaks only by the time rule, and a peak is followed by a relax of its length", () => {
    const run = quietRun();
    const rule = run.data.rules.director!;
    let peak = -1;
    let relax = -1;
    let back = -1;
    seconds(run, rule.peakEverySeconds + rule.peakSeconds.max + rule.relaxSeconds.max + 5, () => {
      const mode = run.director.mode;
      if (peak < 0 && mode === DirectorMode.Peak) peak = run.tick;
      if (peak >= 0 && relax < 0 && mode === DirectorMode.Relax) relax = run.tick;
      if (relax >= 0 && back < 0 && mode === DirectorMode.Build) back = run.tick;
    });
    expect(peak / TICKS_PER_SECOND).toBeCloseTo(rule.peakEverySeconds, 0);
    const peakSeconds = (relax - peak) / TICKS_PER_SECOND;
    expect(peakSeconds).toBeGreaterThanOrEqual(rule.peakSeconds.min);
    expect(peakSeconds).toBeLessThanOrEqual(rule.peakSeconds.max + 1);
    const relaxSeconds = (back - relax) / TICKS_PER_SECOND;
    expect(relaxSeconds).toBeGreaterThanOrEqual(rule.relaxSeconds.min);
    expect(relaxSeconds).toBeLessThanOrEqual(rule.relaxSeconds.max + 1);
  });

  it("a peak makes packs bigger, a relax sparser; a relax holds a crisis back", () => {
    const run = quietRun();
    const rule = run.data.rules.director!;
    run.director.mode = DirectorMode.Peak;
    expect(directorPackScale(run)).toBe(rule.peakPackScale);
    expect(directorIntervalScale(run)).toBe(1);
    run.director.mode = DirectorMode.Relax;
    expect(directorPackScale(run)).toBe(1);
    expect(directorIntervalScale(run)).toBe(rule.relaxIntervalScale);
    expect(directorHoldsCrisis(run)).toBe(true);
    const lab = createRun(gameData(), { seed: 1, lab: true });
    lab.director.mode = DirectorMode.Peak;
    expect(directorPackScale(lab)).toBe(1);
  });

  it("a crisis waits while the director relaxes, at most crisisMaxWaitSeconds", () => {
    const run = quietRun((d) => {
      d.rules.crises!.schedule = [{ atSeconds: 20, kind: "ram" }];
      d.rules.director!.relaxSeconds = { min: 200, max: 200 };
    });
    run.director.mode = DirectorMode.Relax;
    run.director.until = 1e9;
    let warned = -1;
    seconds(run, 100, () => {
      for (let k = 0; k < run.events.count; k++) if (run.events.kind[k] === EventKind.CrisisWarning && warned < 0) warned = run.tick;
    });
    const rule = run.data.rules;
    const warnAt = (20 - rule.crises!.warnSeconds) * TICKS_PER_SECOND;
    expect(warned).toBeGreaterThanOrEqual(warnAt + rule.director!.crisisMaxWaitSeconds * TICKS_PER_SECOND);
    expect(run.crises.ramSlot >= 0 || run.crises.ramsKilled + run.crises.ramsLost > 0).toBe(true);
  });

  it("the same seed gives the same director timeline", () => {
    const play = (): string => {
      const data = gameData();
      const run = createRun(data, { seed: 12, hero: "stonehorn" });
      const modes: number[] = [];
      for (let t = 0; t < 200 * TICKS_PER_SECOND && run.state === "playing"; t++) {
        run.step(NO_INPUT);
        if (t % TICKS_PER_SECOND === 0) modes.push(run.director.mode);
      }
      return modes.join("");
    };
    expect(play()).toBe(play());
  });

  it("a run started at a later phase counts its first peak from its start", () => {
    const run = createRun(gameData(), { seed: 2, startPhase: 6 });
    expect(run.director.lastPeakTick).toBe(run.tick);
  });
});

