import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parseArgs } from "./run";

describe("blender:build arguments", () => {
  it("defaults the output to test-results/blender/<id>.glb and runs Blender", () => {
    const a = parseArgs(["stonehorn"]);
    expect(a.id).toBe("stonehorn");
    expect(a.out.replace(/\\/g, "/")).toMatch(/test-results\/blender\/stonehorn\.glb$/);
    expect(a.raw).toBeNull();
    expect(a.render).toBe(false);
  });

  it("takes --out and --raw", () => {
    const a = parseArgs(["knight", "--out", "x.glb", "--raw", "y.glb"]);
    expect(a.out).toBe(resolve("x.glb"));
    expect(a.raw).toBe(resolve("y.glb"));
    expect(parseArgs(["stonehorn", "--render"]).render).toBe(true);
  });

  it("refuses a bad id, a missing file and unknown flags", () => {
    expect(() => parseArgs([])).toThrow();
    expect(() => parseArgs(["../evil"])).toThrow();
    expect(() => parseArgs(["knight", "--out"])).toThrow();
    expect(() => parseArgs(["knight", "--raw", "--out", "a.glb"])).toThrow();
    expect(() => parseArgs(["knight", "--draco"])).toThrow();
  });
});
