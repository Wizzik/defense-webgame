import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { MODELS } from "../tools/assets-build/manifest";
import { BLENDER_MODELS, blenderModel } from "../tools/blender-build/models";
import { readGlbInfo } from "../tools/assets-build/glb-info";
import { parse } from "yaml";
import { COMMON_ENV, lookOf, worldModelIds } from "../client/render/world-look";
import { ITEM_ICONS, iconFile } from "../client/ui/item-icon-names";

const ASSETS = "assets";
const ids = (file: string): string[] =>
  (JSON.parse(readFileSync(`data/generated/${file}.json`, "utf8")) as { id: string }[]).map((x) => x.id);

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });
}

const sorted = (xs: string[]): string[] => [...xs].sort();

describe("license table", () => {
  const rows = readFileSync(join(ASSETS, "LICENSES.md"), "utf8")
    .split("\n")
    .filter((l) => l.startsWith("| ") && l.includes("(`"));
  const rowPath = (row: string): string => /\(`([^`]+)`\)/.exec(row)![1]!;
  const files = listFiles(ASSETS)
    .map((f) => relative(ASSETS, f))
    .filter((f) => f !== "LICENSES.md");

  it("has exactly one row per asset file, with a matching sha256", () => {
    for (const file of files) {
      const matching = rows.filter((r) => rowPath(r) === file);
      expect(matching, file).toHaveLength(1);
      const sha = /`([0-9a-f]{64})`/.exec(matching[0]!)![1];
      expect(createHash("sha256").update(readFileSync(join(ASSETS, file))).digest("hex"), file).toBe(sha);
    }
  });

  it("has no row for a missing file", () => {
    for (const row of rows) expect(files, rowPath(row)).toContain(rowPath(row));
  });
});

describe("hero models", () => {
  for (const id of ids("heroes")) {
    it(id, () => {
      const info = readGlbInfo(`${ASSETS}/models/heroes/${id}.glb`);
      expect(sorted(info.clips)).toEqual(["Death", "Idle", "Punch", "Running"]);
      expect(info.triangles).toBeLessThanOrEqual(5000);
      expect(info.bytes).toBeLessThanOrEqual(700_000);
      expect(info.hasTexture).toBe(true);
      const own = blenderModel(id);
      if (own) {
        expect(info.meshNodes, `${id}: one skinned mesh of our own`).toEqual([own.mesh]);
        return;
      }
      const spec = MODELS.find((m) => m.out === `heroes/${id}.glb`)!;
      const allowed = new Set([...spec.keepNodes!, ...(spec.attach ?? []).map((a) => basename(a.file, ".gltf"))]);
      for (const node of info.meshNodes) expect(allowed.has(node), `${id}: unexpected mesh node ${node}`).toBe(true);
    });
  }

  it("every hero model comes from exactly one source: the KayKit manifest or a Blender recipe", () => {
    for (const id of ids("heroes")) {
      const kaykit = MODELS.some((m) => m.out === `heroes/${id}.glb`);
      expect(kaykit !== (blenderModel(id) !== undefined), id).toBe(true);
    }
    for (const m of BLENDER_MODELS) expect(ids("heroes"), m.id).toContain(m.id);
  });

  it("stonehorn carries no shield", () => {
    expect(readGlbInfo(`${ASSETS}/models/heroes/stonehorn.glb`).meshNodes).not.toContain("Round_Shield");
  });
});

describe("enemy models", () => {
  const enemies = JSON.parse(readFileSync("data/generated/enemies.json", "utf8")) as { id: string; model?: string }[];
  // the same rule as enemyModelId in client/render/models.ts (client code is outside this TypeScript project)
  for (const id of new Set(enemies.map((e) => e.model ?? e.id))) {
    it(id, () => {
      const info = readGlbInfo(`${ASSETS}/models/enemies/${id}.glb`);
      expect(sorted(info.clips)).toEqual(["Idle", "Punch", "Walking"]);
      expect(info.triangles).toBeLessThanOrEqual(3000);
      expect(info.bytes).toBeLessThanOrEqual(700_000);
      expect(info.hasTexture).toBe(true);
    });
  }
});

describe("faction models", () => {
  const enemies = JSON.parse(readFileSync("data/generated/enemies.json", "utf8")) as { id: string; model?: string; boss?: true }[];

  it("every common enemy type has a model of its own", () => {
    expect(enemies.filter((e) => !e.boss && e.model !== undefined).map((e) => e.id)).toEqual([]);
  });

  it("the human types wear adventurer bodies, the undead skeletons", () => {
    const body = (id: string) => MODELS.find((m) => m.out === `enemies/${id}.glb`)!.source;
    for (const id of ["shieldbearer", "scout", "musketeer", "chaplain", "lancer", "captain"]) expect(body(id), id).toMatch(/^adv:/);
    for (const id of ["ghoul", "webcrawler", "rotgut", "gravebinder", "risen", "bone-tyrant"]) expect(body(id), id).toMatch(/^skel:/);
  });

  it("no enemy wears exactly the parts of a hero", () => {
    const parts = (out: string) => {
      const m = MODELS.find((x) => x.out === out)!;
      return [m.source, ...(m.keepNodes ?? []), ...(m.attach ?? []).map((a) => a.file)].sort().join("|");
    };
    const kaykitHeroes = ids("heroes").filter((id) => blenderModel(id) === undefined);
    const heroes = new Set(kaykitHeroes.map((id) => parts(`heroes/${id}.glb`)));
    for (const e of enemies.filter((x) => x.model === undefined)) expect(heroes.has(parts(`enemies/${e.id}.glb`)), e.id).toBe(false);
  });
});

const worldIds = (parse(readFileSync("design/worlds.yaml", "utf8")) as { id: string }[]).map((w) => w.id);

describe("environment models", () => {
  const names = sorted([...new Set([...COMMON_ENV, ...worldIds.flatMap((id) => worldModelIds(lookOf(id)))])]);
  for (const name of names) {
    it(name, () => {
      const info = readGlbInfo(`${ASSETS}/models/env/${name}.glb`);
      expect(info.hasTexture).toBe(true);
      if (name === "castle") expect(info.triangles).toBeLessThanOrEqual(6000);
    });
  }

  it("has exactly the listed files", () => {
    expect(sorted(readdirSync(`${ASSETS}/models/env`))).toEqual(sorted(names.map((n) => `${n}.glb`)));
  });
});

describe("model budget", () => {
  const env = (id: string): number => statSync(`${ASSETS}/models/env/${id}.glb`).size;
  const worldBytes = (id: string): number => worldModelIds(lookOf(id)).reduce((n, m) => n + env(m), 0);

  it("each world's env models stay within 1.5 MB", () => {
    for (const id of worldIds) expect(worldBytes(id), id).toBeLessThanOrEqual(1_500_000);
  });

  // A run loads only the heroes in it (at most four in co-op), so the budget counts the four heaviest hero models,
  // every enemy model and the common env models (new heroes, 2026-11-28: the map's 44 heroes would not fit otherwise).
  it("common models, the four heaviest heroes and one world stay within 11 MB", () => {
    const glbs = listFiles(`${ASSETS}/models`).filter((f) => f.endsWith(".glb") && !f.includes(`${join("models", "env")}`));
    const heroDir = join("models", "heroes");
    const heroes = glbs.filter((f) => f.includes(heroDir)).map((f) => statSync(f).size).sort((a, b) => b - a);
    const common = glbs.filter((f) => !f.includes(heroDir)).reduce((sum, f) => sum + statSync(f).size, 0)
      + heroes.slice(0, 4).reduce((sum, n) => sum + n, 0)
      + COMMON_ENV.reduce((n, m) => n + env(m), 0);
    const heaviest = Math.max(...worldIds.map(worldBytes));
    expect(common + heaviest).toBeLessThanOrEqual(11_000_000);
  });

  it("every env model belongs to a world or the common set", () => {
    const used = new Set([...COMMON_ENV, ...worldIds.flatMap((id) => worldModelIds(lookOf(id)))]);
    for (const file of readdirSync(`${ASSETS}/models/env`)) expect(used.has(basename(file, ".glb")), file).toBe(true);
  });
});

describe("audio", () => {
  const dir = join(ASSETS, "audio");
  const files = (sub: string): string[] => {
    try {
      return listFiles(join(dir, sub));
    } catch {
      return [];
    }
  };
  const size = (list: string[]): number => list.reduce((n, f) => n + statSync(f).size, 0);

  it("audio budgets", () => {
    const sfx = files("sfx");
    const music = files("music");
    expect(size(sfx)).toBeLessThanOrEqual(3 * 1024 * 1024);
    expect(size(music)).toBeLessThanOrEqual(15 * 1024 * 1024);
    for (const f of [...sfx, ...music]) expect(f.endsWith(".ogg"), f).toBe(true);
  });

  it("every audio file is used by audio.json and every used file exists", () => {
    const audio = JSON.parse(readFileSync("data/generated/audio.json", "utf8")) as {
      cues: { files: string[] }[];
      tracks: { file: string }[];
    };
    const used = new Set([...audio.cues.flatMap((c) => c.files), ...audio.tracks.map((t) => t.file)]);
    const present = [...files("sfx"), ...files("music")].map((f) => relative(ASSETS, f));
    expect(sorted(present)).toEqual(sorted([...used]));
  });
});

describe("item icons", () => {
  const icons = readdirSync(`${ASSETS}/icons`);
  const bases = (JSON.parse(readFileSync("data/generated/loot.json", "utf8")) as { bases: { id: string }[] }).bases;

  it("every base and named item has an icon, and every icon file is used", () => {
    for (const id of [...ids("items"), ...bases.map((b) => b.id)]) expect(ITEM_ICONS[id], id).toBeDefined();
    const used = new Set(Object.values(ITEM_ICONS).map((ref) => `${iconFile(ref)}.svg`));
    expect(sorted(icons)).toEqual(sorted([...used]));
  });

  it("are optimized single-path svgs filled with currentColor, under 600 kB in all", () => {
    let bytes = 0;
    for (const file of icons) {
      const text = readFileSync(`${ASSETS}/icons/${file}`, "utf8");
      expect(text, file).toMatch(
        /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 512 512" fill="currentColor"><path d="[MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+"\/><\/svg>\n$/,
      );
      bytes += statSync(`${ASSETS}/icons/${file}`).size;
    }
    expect(bytes).toBeLessThan(600_000);
  });
});
