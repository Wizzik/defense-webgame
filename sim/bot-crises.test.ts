import { describe, expect, it } from "vitest";
import { botInput } from "./bot";
import { TICKS_PER_SECOND } from "./constants";
import { KnightState } from "./crisis-knight";
import type { TickInput } from "./input";
import { createRun, type Run } from "./run";
import { gameData } from "./testing/game-data";
import { silenceSpawns } from "./testing/silence";

/** World 1 with no packs and one crisis at 20 s; an unhurt autopilot hero. */
function crisisRun(kind: "fire" | "knight" | "golem"): Run {
  const data = gameData();
  silenceSpawns(data);
  data.rules.crises!.schedule = [{ atSeconds: 20, kind }];
  if (kind === "fire") data.rules.crises!.fire!.pack = 0;
  if (kind === "knight") data.rules.crises!.knight!.captors = 0;
  const run = createRun(data, { seed: 3, durationSeconds: 100000 });
  run.nextEvent = run.timeline.length;
  run.hero.stats.maxHp = 1e9;
  run.hero.hp = 1e9;
  return run;
}

function play(run: Run, seconds: number, done: () => boolean): void {
  const input: TickInput = { moveX: 0, moveY: 0, card: -1, actions: 0 };
  for (let t = 0; t < seconds * TICKS_PER_SECOND && !done(); t++) {
    botInput(run, input);
    run.step(input);
    run.hero.hp = run.hero.stats.maxHp;
  }
}

describe("the autopilot in the newer crises (Petr 2026-12-05)", () => {
  it("fills the fire's well before a patch reaches the wall", () => {
    const run = crisisRun("fire");
    play(run, 200, () => run.crises.firesDone + run.crises.firesFailed > 0);
    expect(run.crises.firesDone).toBe(1);
  });

  it("frees the knight and brings him to his gate", () => {
    const run = crisisRun("knight");
    play(run, 240, () => run.crises.knightState === KnightState.Guard || run.crises.knightsLost > 0);
    expect(run.crises.knightState).toBe(KnightState.Guard);
  });

  it("lights the golem's runes", () => {
    const run = crisisRun("golem");
    let cracked = false;
    play(run, 200, () => {
      cracked ||= run.tick < run.crises.crackUntil;
      return cracked;
    });
    expect(cracked).toBe(true);
  });
});
