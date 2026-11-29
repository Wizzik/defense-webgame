/**
 * `npm run blender:build -- <id> [--out file.glb] [--raw file.glb] [--render]`: builds the recipe `tools/blender-build/heroes/<id>.py`
 * in headless Blender (`BLENDER` env var, else `blender` on the PATH), then trims the GLB with the passes of the KayKit
 * cut (simplified to the triangle budget like the cut) and checks the hero contract (clips, size). `--raw` skips Blender
 * and trims a GLB exported elsewhere (a live Blender through the MCP connector). The default output is
 * `test-results/blender/<id>.glb`; `--render` also writes the review renders of `render.py` (rest pose, clip frames and
 * two contact sheets) into `test-results/blender/`.
 */
import { spawnSync } from "node:child_process";
import { mkdir, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Logger, NodeIO } from "@gltf-transform/core";
import { weld } from "@gltf-transform/functions";
import { countTriangles, dropHelperTracks, limitTriangles, trimAnimated } from "../assets-build/glb-passes";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const HERO_CLIPS = ["Idle", "Running", "Punch", "Death"];
export const HERO_MAX_TRIANGLES = 5000;
export const HERO_MAX_BYTES = 700_000;

export interface Args {
  id: string;
  out: string;
  raw: string | null;
  render: boolean;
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
  return {
    id,
    out: resolve(out || join(ROOT, "test-results", "blender", `${id}.glb`)),
    raw: raw === null ? null : resolve(raw),
    render,
  };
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
  console.log(`blender:build ${args.id}: ${args.out} (${triangles} triangles, ${Math.round(bytes / 1000)} kB)`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
