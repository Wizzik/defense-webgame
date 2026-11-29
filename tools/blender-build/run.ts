/**
 * `npm run blender:build -- <id> [--out file.glb] [--raw file.glb] [--render]`: builds the recipe `tools/blender-build/heroes/<id>.py`
 * in headless Blender (`BLENDER` env var, else `blender` on the PATH), then trims the GLB with the passes of the KayKit
 * cut (simplified to the triangle budget like the cut) and checks the hero contract (clips, size). `--raw` skips Blender
 * and trims a GLB exported elsewhere (a live Blender through the MCP connector). A model of `models.ts` goes to
 * `assets/models/` with its row in `assets/LICENSES.md` (kept as it is when the file did not change); any other id
 * (the `knight` check) goes to `test-results/blender/<id>.glb`, and `--out` to that file. `--render` also writes the review renders of `render.py` (rest pose, clip frames and
 * two contact sheets) into `test-results/blender/`.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Logger, NodeIO } from "@gltf-transform/core";
import { weld } from "@gltf-transform/functions";
import { countTriangles, dropHelperTracks, limitTriangles, trimAnimated } from "../assets-build/glb-passes";
import { mergeRows } from "../assets-build/license-rows";
import { sourceUrl } from "../assets-build/manifest";
import { type BlenderModel, blenderModel } from "./models";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const HERO_CLIPS = ["Idle", "Running", "Punch", "Death"];
export const HERO_MAX_TRIANGLES = 5000;
export const HERO_MAX_BYTES = 700_000;

export interface Args {
  id: string;
  out: string;
  raw: string | null;
  render: boolean;
  /** The model of `models.ts` this build installs into `assets/` (none with `--out`). */
  install: BlenderModel | null;
}

export function parseArgs(argv: string[]): Args {
  let id = "";
  let out = "";
  let raw: string | null = null;
  let render = false;
  const file = (i: number): string => {
    const f = argv[i];
    if (!f || f.startsWith("--")) throw new Error(`${argv[i - 1]} needs a file`);
    return f;
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === "--out") out = file(++i);
    else if (a === "--raw") raw = file(++i);
    else if (a === "--render") render = true;
    else if (!a.startsWith("--") && !id) id = a;
    else throw new Error(`unknown argument ${a}`);
  }
  if (!/^[a-z][a-z0-9-]*$/.test(id))
    throw new Error("usage: blender:build -- <id> [--out file.glb] [--raw file.glb] [--render]");
  const install = out ? null : (blenderModel(id) ?? null);
  const fallback = install
    ? join(ROOT, "assets", "models", install.out)
    : join(ROOT, "test-results", "blender", `${id}.glb`);
  return {
    id,
    out: resolve(out || fallback),
    raw: raw === null ? null : resolve(raw),
    render,
    install,
  };
}

/** The license row of an own model: our mesh on the KayKit rig and clips. */
export function licenseRow(model: BlenderModel, sha: string, date: string): string {
  const author = `Defense Webgame (own mesh: tools/blender-build/heroes/${model.id}.py); rig and clips: Kay Lousberg (KayKit), clips renamed`;
  const name = model.out.replace(/\.glb$/, "");
  return `| ${name} (\`models/${model.out}\`) | ${author} | own work; rig and clips CC0 1.0 | ${sourceUrl(model.rig)} | ${date} | \`${sha}\` |`;
}

/** Writes the model's row into `assets/LICENSES.md`; a row with the same sha256 stays as it is (its date too). */
async function writeLicenseRow(model: BlenderModel, file: string): Promise<void> {
  const licenses = join(ROOT, "assets", "LICENSES.md");
  const table = await readFile(licenses, "utf8");
  const sha = createHash("sha256")
    .update(await readFile(file))
    .digest("hex");
  const path = `models/${model.out}`;
  const old = table.split("\n").find((l) => l.includes(`(\`${path}\`)`));
  if (old?.includes(sha)) return;
  const row = licenseRow(model, sha, new Date().toISOString().slice(0, 10));
  await writeFile(licenses, mergeRows(table, [path], [row]));
}

function runBlender(id: string, raw: string, renders: string | null): void {
  const blender = process.env.BLENDER || "blender";
  const script = join(ROOT, "tools", "blender-build", "build.py");
  const res = spawnSync(
    blender,
    [
      "-b",
      "--factory-startup",
      "--python-exit-code",
      "1",
      "--python",
      script,
      "--",
      id,
      raw,
      ...(renders ? ["--render", renders] : []),
    ],
    {
      stdio: ["ignore", "inherit", "inherit"],
    },
  );
  if (res.error) throw new Error(`cannot run ${blender} (set BLENDER to blender.exe): ${res.error.message}`);
  if (res.status !== 0) throw new Error(`blender exited with ${res.status}`);
}

async function trim(raw: string, out: string, id: string): Promise<{ triangles: number; bytes: number }> {
  const io = new NodeIO();
  io.setLogger(new Logger(Logger.Verbosity.WARN));
  const doc = await io.read(raw);
  const clips = doc
    .getRoot()
    .listAnimations()
    .map((a) => a.getName());
  const missing = HERO_CLIPS.filter((c) => !clips.includes(c));
  if (missing.length > 0) throw new Error(`${id}: missing clips ${missing.join(", ")}`);
  dropHelperTracks(doc);
  await doc.transform(weld());
  await limitTriangles(doc, HERO_MAX_TRIANGLES, id);
  await trimAnimated(doc);
  const triangles = countTriangles(doc);
  await mkdir(dirname(out), { recursive: true });
  await io.write(out, doc);
  const bytes = (await stat(out)).size;
  if (bytes > HERO_MAX_BYTES) throw new Error(`${id}: ${bytes} bytes, limit ${HERO_MAX_BYTES}`);
  return { triangles, bytes };
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  let raw = args.raw;
  if (raw === null) {
    raw = join(ROOT, "test-results", "blender", `${args.id}.raw.glb`);
    runBlender(args.id, raw, args.render ? join(ROOT, "test-results", "blender") : null);
  }
  const { triangles, bytes } = await trim(raw, args.out, args.id);
  if (args.install) await writeLicenseRow(args.install, args.out);
  console.log(`blender:build ${args.id}: ${args.out} (${triangles} triangles, ${Math.round(bytes / 1000)} kB)`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
