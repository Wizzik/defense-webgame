import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { BLENDER_MODELS } from "./models";
import { licenseRow, parseArgs } from "./run";

const slash = (p: string): string => p.replace(/\\/g, "/");

describe("blender:build arguments", () => {
  it("installs a model of models.ts into assets/, anything else into test-results/blender/", () => {
    const hero = parseArgs(["stonehorn"]);
    expect(slash(hero.out)).toMatch(/assets\/models\/heroes\/stonehorn\.glb$/);
    expect(hero.install?.mesh).toBe("Stonehorn");
    const check = parseArgs(["knight"]);
    expect(check.install).toBeNull();
    expect(slash(check.out)).toMatch(/test-results\/blender\/knight\.glb$/);
    expect(check.raw).toBeNull();
    expect(check.render).toBe(false);
  });

  it("takes --out (no install), --raw and --render", () => {
    const a = parseArgs(["stonehorn", "--out", "x.glb", "--raw", "y.glb", "--render"]);
    expect(a.out).toBe(resolve("x.glb"));
    expect(a.install).toBeNull();
    expect(a.raw).toBe(resolve("y.glb"));
    expect(a.render).toBe(true);
  });

  it("refuses a bad id, a missing file and unknown flags", () => {
    expect(() => parseArgs([])).toThrow();
    expect(() => parseArgs(["../evil"])).toThrow();
    expect(() => parseArgs(["knight", "--out"])).toThrow();
    expect(() => parseArgs(["knight", "--raw", "--out", "a.glb"])).toThrow();
    expect(() => parseArgs(["knight", "--draco"])).toThrow();
  });
});

describe("blender:build license row", () => {
  it("names the file, our mesh and the KayKit rig, with the sha256", () => {
    const row = licenseRow(BLENDER_MODELS[0]!, "a".repeat(64), "2026-11-29");
    expect(row.startsWith("| heroes/stonehorn (`models/heroes/stonehorn.glb`) | ")).toBe(true);
    expect(row).toContain("tools/blender-build/heroes/stonehorn.py");
    expect(row).toContain("Characters/gltf/Knight.glb");
    expect(row).toContain(`\`${"a".repeat(64)}\``);
  });
});
