import { describe, expect, it } from "vitest";
import type { GameData } from "../../data/schema";
import { Action, Role } from "../enemies";
import { NO_INPUT } from "../input";
import { createRun } from "../run";
import { Rng } from "../rng";
import { spawnAt } from "../spawner";
import { gameData } from "../testing/game-data";
import { silenceSpawns } from "../testing/silence";
import { isFree } from "./geometry";
import { blockedReachable, cellOf } from "./grid";
import { buildWorldMap } from "./map";

const data: GameData = gameData();
/** The gates of a world's castle (castles of worlds 2-5, 2026-12-05). */
const gatesOf = (world: number): [number, number][] => data.worlds[world - 1]!.map.castleWall!.gates;

describe("the castles of worlds 2-5 on the grid", () => {
  it("worlds 2-5 keep every free cell reachable from the castle on 200 seeds", () => {
    for (const world of [2, 3, 4, 5]) {
      const { count } = data.worlds[world - 1]!.map.islands;
      for (let seed = 1; seed <= 200; seed++) {
        const map = buildWorldMap(data, world, new Rng(seed));
        const { free, reached } = blockedReachable(map);
        expect(reached, `world ${world} seed ${seed}`).toBe(free);
        expect(map.islandCount, `world ${world} seed ${seed}`).toBeGreaterThanOrEqual(count.min);
        expect(map.islandCount, `world ${world} seed ${seed}`).toBeLessThanOrEqual(count.max);
      }
    }
  }, 120_000);

  it("the wall blocks the middle of each of its segments and leaves every gate open", () => {
    for (const world of [2, 3, 4, 5]) {
      const map = buildWorldMap(data, world, new Rng(1));
      for (const [x1, y1, x2, y2] of data.worlds[world - 1]!.map.feature.segments) {
        const x = (x1 + x2) / 2;
        const y = (y1 + y2) / 2;
        expect(map.blocked[cellOf(x, y)], `world ${world} ${x},${y}`).toBe(1);
      }
      for (const [x, y] of gatesOf(world)) expect(map.blocked[cellOf(x, y)], `world ${world} gate ${x},${y}`).toBe(0);
    }
  });

  it("no island lands in a gate", () => {
    const bad: string[] = [];
    for (const world of [2, 3, 4, 5]) {
      const gap = data.worlds[world - 1]!.map.islands.gap;
      for (let seed = 1; seed <= 200; seed++) {
        const map = buildWorldMap(data, world, new Rng(seed));
        for (let i = 0; i < map.islandCount; i++) {
          for (const [x, y] of gatesOf(world)) {
            const dx = map.islandX[i]! - x;
            const dy = map.islandY[i]! - y;
            const need = map.islandR[i]! + gap;
            if (dx * dx + dy * dy < need * need) bad.push(`world ${world} seed ${seed} island ${i} at ${x},${y}`);
          }
        }
      }
    }
    expect(bad).toEqual([]);
  }, 120_000);

  // from the north the Clan Longhall's enemies walk round to its east or west gate
  for (const [world, x, y] of [[2, 0, 2400], [3, 0, 2400], [4, 0, 2400], [4, -2400, 600], [5, 0, 2400], [5, 2400, 0]] as const) {
    it(`an enemy from (${x}, ${y}) reaches the castle of world ${world}`, () => {
      const d = gameData();
      silenceSpawns(d);
      const run = createRun(d, { seed: 1, world, durationSeconds: 100000 });
      run.hero.x = -2500;
      run.hero.y = -2500;
      const s = spawnAt(run, 0, Role.Sieger, x, y);
      expect(s).toBeGreaterThanOrEqual(0);
      const r = d.enemies[0]!.collision;
      let attacked = -1;
      for (let t = 0; t < 2700 && attacked < 0; t++) {
        run.step(NO_INPUT);
        expect(run.enemies.alive[s]).toBe(1);
        expect(isFree(run.map, run.enemies.x[s]!, run.enemies.y[s]!, r - 1), `tick ${t}`).toBe(true);
        if (run.enemies.action[s] === Action.Attack) attacked = t;
      }
      expect(attacked).toBeGreaterThan(0);
    });
  }
});
