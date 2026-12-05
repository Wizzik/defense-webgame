import { describe, expect, it } from "vitest";
import { siteReach } from "./build";
import { createRun, type Run } from "./run";
import { gameData } from "./testing/game-data";
import { silenceSpawns } from "./testing/silence";
import { barricadeDistance, isInside, updateWalls, wallReach } from "./walls";

/** The castles of worlds 2-5 (plan 2026-12-05-castles-worlds-2-5): every world's castle follows world 1's lessons. */
function worldRun(world: number): Run {
  const data = gameData();
  silenceSpawns(data);
  return createRun(data, { seed: 5, durationSeconds: 100000, world, players: [{}] });
}

const len = (x: number, y: number): number => Math.sqrt(x * x + y * y);
const WORLDS = [1, 2, 3, 4, 5];
/** Gates and tower spots of each world: shapes differ on purpose (Petr: "I dont want ... the same size of castle"). */
const SHAPES = { 1: [3, 4], 2: [2, 4], 3: [5, 5], 4: [3, 3], 5: [4, 6] } as Record<number, [number, number]>;

describe("the castles of the five worlds", () => {
  it.each(WORLDS)("world %i has its own count of gates and tower spots", (world) => {
    const run = worldRun(world);
    expect([run.walls.count, run.build.spots]).toEqual(SHAPES[world]);
  });

  it.each(WORLDS)("world %i: every gate within 1650 and covered by a tower 250 outside; no spot's ring touches a gate's", (world) => {
    const run = worldRun(world);
    const { walls, build } = run;
    const { towers } = run.data.rules.build;
    const shortest = Math.min(towers.frost.range, towers.lightning.range, towers.ballista.range);
    for (let g = 0; g < walls.count; g++) {
      const d = len(walls.x[g]!, walls.y[g]!);
      expect(d, `gate ${g}`).toBeLessThanOrEqual(1650);
      const ox = walls.x[g]! * (d + 250) / d;
      const oy = walls.y[g]! * (d + 250) / d;
      let best = Infinity;
      for (let s = 0; s < build.spots; s++) best = Math.min(best, len(build.spotX[s]! - ox, build.spotY[s]! - oy));
      expect(best, `gate ${g}`).toBeLessThan(shortest);
      for (let s = 0; s < build.spots; s++) {
        expect(barricadeDistance(run, g, build.spotX[s]!, build.spotY[s]!), `gate ${g} spot ${s}`)
          .toBeGreaterThan(siteReach(run, g) + siteReach(run, build.gates + s));
      }
    }
    for (let s = 0; s < build.spots; s++) expect(isInside(run, build.spotX[s]!, build.spotY[s]!), `spot ${s}`).toBe(true);
  });

  it.each(WORLDS)("world %i: the hero starts inside, the spawn ring is outside, a palisade spans its gate", (world) => {
    const run = worldRun(world);
    expect(isInside(run, run.hero.x, run.hero.y)).toBe(true);
    // 64 directions on the spawn ring (a rotation, no trigonometry in sim/ tests either)
    const c = 0.9951847266721969; // cos 5.625 degrees
    const s1 = 0.0980171403295606; // sin 5.625 degrees
    let ux = 1;
    let uy = 0;
    for (let k = 0; k < 64; k++) {
      expect(isInside(run, 2200 * ux, 2200 * uy)).toBe(false);
      expect(wallReach(run, ux, uy), `direction ${k}`).toBeLessThan(1900);
      expect(wallReach(run, ux, uy), `direction ${k}`).toBeGreaterThan(650);
      const nx = ux * c - uy * s1;
      uy = ux * s1 + uy * c;
      ux = nx;
    }
    const { walls } = run;
    for (let g = 0; g < walls.count; g++) {
      const span = len(walls.bx[g]! - walls.ax[g]!, walls.by[g]! - walls.ay[g]!);
      expect(span, `gate ${g}`).toBeGreaterThanOrEqual(400);
      // an outline's gate lies on the wall's line, not inside (world 1's chord middle is a little inside its ring)
      if (world > 1) expect(isInside(run, walls.x[g]!, walls.y[g]!)).toBe(false);
      const d = len(walls.x[g]!, walls.y[g]!);
      expect(isInside(run, walls.x[g]! * (d - 150) / d, walls.y[g]! * (d - 150) / d), `gate ${g} inside`).toBe(true);
    }
  });

  it("an outline castle's wall reach is the outline's distance along the ray (Red Waste: 1500 east, 700 north)", () => {
    const run = worldRun(2);
    expect(wallReach(run, 1, 0)).toBeCloseTo(1500, 6);
    expect(wallReach(run, 0, 1)).toBeCloseTo(700, 6);
    expect(wallReach(worldRun(1), 0, 1)).toBe(1500);
  });
});

describe("the inside count of an outline castle", () => {
  it("counts an enemy inside the Shattered Citadel", () => {
    const run = worldRun(5);
    run.enemies.spawn(0, 0, 0, 300, 1e6, 1, 0);
    updateWalls(run);
    expect(run.walls.inside).toBeGreaterThan(0);
  });
});

describe("the palisade's ends", () => {
  it.each(WORLDS)("world %i: from end a to end b clockwise round the castle (the build bar's inner side)", (world) => {
    const run = worldRun(world);
    const w = run.walls;
    for (let g = 0; g < w.count; g++) {
      // the cross product of the way out and a -> b is negative when a -> b runs clockwise
      expect(w.x[g]! * (w.by[g]! - w.ay[g]!) - w.y[g]! * (w.bx[g]! - w.ax[g]!), `gate ${g}`).toBeLessThan(0);
    }
  });
});
