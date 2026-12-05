import { describe, expect, it } from "vitest";
import { buildWorldMap, Rng } from "../../sim";
import { gameData } from "../../sim/testing/game-data";
import { featureInstances, RIDGE_STEP, TREE_STEP } from "./feature-view";
import { lookOf } from "./world-look";
import { WALL_PIECE } from "./world-view";

const data = gameData();
const near = (a: { x: number; y: number }, x: number, y: number, d: number): boolean =>
  (a.x - x) * (a.x - x) + (a.y - y) * (a.y - y) <= d * d;

describe("featureInstances", () => {
  it("a river has water on every segment and a bridge across a gap between two free ends", () => {
    // no world has a river since the castles of worlds 2-5 (2026-12-05); the style stays
    const river = gameData();
    river.worlds[1]!.map.feature.segments = [[-1000, 300, -200, 300], [200, 300, 1000, 300]];
    delete river.worlds[1]!.map.castleWall;
    const map = buildWorldMap(river, 2, new Rng(1));
    const list = featureInstances(map, "river", lookOf("red-waste").islands.trees);
    expect(list.filter((i) => i.model === "water")).toHaveLength(map.segCount);
    const bridges = list.filter((i) => i.model === "bridge");
    expect(bridges).toHaveLength(1);
    expect(near(bridges[0]!, 0, 300, 10)).toBe(true);
    expect(list.filter((i) => i.model !== "water" && i.model !== "bridge")).toHaveLength(0);
  });

  it("the Clan Longhall of world 2 is a wall with a post at each end of its two gates", () => {
    const map = buildWorldMap(data, 2, new Rng(1));
    const list = featureInstances(map, "wall", []);
    expect(list.filter((i) => i.model === "gate-post")).toHaveLength(4);
  });

  it("the Thorn Crown of world 3 has trees along every segment and none in its gates", () => {
    const map = buildWorldMap(data, 3, new Rng(1));
    const trees = lookOf("shadewood").islands.trees;
    const list = featureInstances(map, "trees", trees);
    const standing = list.filter((i) => trees.includes(i.model));
    expect(standing.length).toBeGreaterThanOrEqual(map.segCount * 4);
    for (const [x, y] of data.worlds[2]!.map.castleWall!.gates) {
      for (const t of standing) expect(near(t, x, y, 120), `${t.x},${t.y}`).toBe(false);
    }
    expect(list.filter((i) => i.model === "roots")).toHaveLength(map.segCount);
    expect(TREE_STEP).toBe(90);
  });

  it("world 1 keeps today's wall pieces and posts", () => {
    const map = buildWorldMap(data, 1, new Rng(5));
    const list = featureInstances(map, "wall", []);
    let pieces = 0;
    for (let s = 0; s < map.segCount; s++) {
      const dx = map.segX2[s]! - map.segX1[s]!;
      const dy = map.segY2[s]! - map.segY1[s]!;
      pieces += Math.ceil(Math.sqrt(dx * dx + dy * dy) / WALL_PIECE);
    }
    expect(list.filter((i) => i.model === "wall")).toHaveLength(pieces);
    // one wall since crisis step 5, the big ring: three gates, six ends
    expect(list.filter((i) => i.model === "gate-post")).toHaveLength(6);
    expect(list).toHaveLength(pieces + 6);
  });
});

describe("featureInstances of worlds 4 and 5", () => {
  it("the ice ridge has crystals along every segment and none in the gates", () => {
    const map = buildWorldMap(data, 4, new Rng(1));
    const items = featureInstances(map, "ridge", []);
    const crystals = items.filter((i) => i.model === "crystal");
    let length = 0;
    for (let s = 0; s < map.segCount; s++) length += Math.hypot(map.segX2[s]! - map.segX1[s]!, map.segY2[s]! - map.segY1[s]!);
    expect(crystals.length).toBeGreaterThanOrEqual(Math.floor(length / RIDGE_STEP));
    for (const [x, y] of data.worlds[3]!.map.castleWall!.gates) expect(crystals.filter((c) => near(c, x, y, 150))).toEqual([]);
    expect(items.filter((i) => i.model === "ridge-base")).toHaveLength(map.segCount);
    for (const c of crystals) {
      expect(c.scale).toBeGreaterThanOrEqual(0.8);
      expect(c.scale).toBeLessThanOrEqual(1.8);
    }
  });

  it("the broken wall has pieces, low pieces and rubble at every breach", () => {
    const map = buildWorldMap(data, 5, new Rng(1));
    const items = featureInstances(map, "broken", []);
    // four breaches, two free ends each
    expect(items.filter((i) => i.model === "rubble")).toHaveLength(8 * 3);
    expect(items.filter((i) => i.model === "wall-low").length).toBeGreaterThan(0);
    expect(items.filter((i) => i.model === "gate-post")).toEqual([]);
    const pieces = items.filter((i) => i.model === "wall" || i.model === "wall-low");
    for (const [x, y] of data.worlds[4]!.map.castleWall!.gates) {
      expect(pieces.filter((p) => near(p, x, y, 150)), `${x},${y}`).toEqual([]);
    }
  });
});
