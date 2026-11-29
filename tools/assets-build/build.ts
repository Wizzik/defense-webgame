/** Cuts the game models out of the pinned KayKit sources and rewrites the model rows of `assets/LICENSES.md`. */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { type Document, Logger, type Node, NodeIO } from "@gltf-transform/core";
import { dedup, mergeDocuments, prune, weld } from "@gltf-transform/functions";
import { SOURCE_DIR } from "./fetch";
import { countTriangles, dropHelperTracks, keepClips, limitTriangles, trimAnimated } from "./glb-passes";
import { mergeModelRows } from "./license-rows";
import { MODELS, type ModelSpec, SOURCES, splitRef } from "./manifest";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const MODELS_DIR = join(ROOT, "assets", "models");
const LICENSES = join(ROOT, "assets", "LICENSES.md");

const io = new NodeIO();
io.setLogger(new Logger(Logger.Verbosity.WARN));

function sourcePath(ref: string): string {
  const { key, path } = splitRef(ref);
  const file = join(SOURCE_DIR, key, path);
  if (!existsSync(file)) throw new Error(`missing ${file}; run npm run assets:fetch`);
  return file;
}

function meshNodes(doc: Document): Node[] {
  return doc
    .getRoot()
    .listNodes()
    .filter((n) => n.getMesh());
}

function findNode(doc: Document, name: string, model: string): Node {
  const node = doc
    .getRoot()
    .listNodes()
    .find((n) => n.getName() === name);
  if (!node) throw new Error(`${model}: node ${name} not found`);
  return node;
}

function removeNodes(doc: Document, spec: ModelSpec): void {
  for (const name of spec.removeNodes ?? []) findNode(doc, name, spec.out).dispose();
  if (!spec.keepNodes) return;
  const keep = new Set(spec.keepNodes);
  for (const name of keep) findNode(doc, name, spec.out);
  for (const node of meshNodes(doc)) if (!keep.has(node.getName())) node.dispose();
}

async function attachAll(doc: Document, spec: ModelSpec): Promise<void> {
  for (const { file, slot } of spec.attach ?? []) {
    const part = await io.read(sourcePath(file));
    const scene = part.getRoot().listScenes()[0]!;
    const roots = scene.listChildren();
    const map = mergeDocuments(doc, part);
    const target = findNode(doc, slot, spec.out);
    for (const root of roots) target.addChild(map.get(root) as Node);
    for (const s of doc.getRoot().listScenes()) if (s.listChildren().length === 0) s.dispose();
  }
  singleBuffer(doc);
}

/** A GLB holds one buffer; merging documents brings one per source file. */
function singleBuffer(doc: Document): void {
  const [first, ...rest] = doc.getRoot().listBuffers();
  for (const accessor of doc.getRoot().listAccessors()) accessor.setBuffer(first!);
  for (const buffer of rest) buffer.dispose();
}

async function buildModel(spec: ModelSpec): Promise<{ triangles: number }> {
  const doc = await io.read(sourcePath(spec.source));
  removeNodes(doc, spec);
  await attachAll(doc, spec);
  keepClips(doc, spec.clips, spec.out);
  dropHelperTracks(doc);
  await doc.transform(dedup(), prune({ keepLeaves: true }), weld());
  await limitTriangles(doc, spec.maxTriangles, spec.out);
  await trimAnimated(doc);
  const out = join(MODELS_DIR, spec.out);
  await mkdir(dirname(out), { recursive: true });
  await io.write(out, doc);
  return { triangles: countTriangles(doc) };
}

function sourceUrl(ref: string): string {
  const { key, path } = splitRef(ref);
  const s = SOURCES[key];
  return `https://raw.githubusercontent.com/KayKit-Game-Assets/${s.repo}/${s.commit}/${s.root}/${path}`;
}

async function licenseRow(spec: ModelSpec): Promise<string> {
  const sha = createHash("sha256")
    .update(await readFile(join(MODELS_DIR, spec.out)))
    .digest("hex");
  const urls = [spec.source, ...(spec.attach ?? []).map((a) => a.file)].map(sourceUrl).join(" + ");
  const author = "Kay Lousberg (KayKit); modified: parts removed or merged, clips renamed, simplified";
  const date = new Date().toISOString().slice(0, 10);
  return `| ${spec.out.replace(/\.glb$/, "")} (\`models/${spec.out}\`) | ${author} | CC0 1.0 | ${urls} | ${date} | \`${sha}\` |`;
}

async function writeLicenses(rows: string[]): Promise<void> {
  await writeFile(LICENSES, mergeModelRows(await readFile(LICENSES, "utf8"), rows));
}

async function main(): Promise<void> {
  const rows: string[] = [];
  for (const spec of MODELS) {
    const { triangles } = await buildModel(spec);
    console.log(`${spec.out}: ${triangles} triangles`);
    rows.push(await licenseRow(spec));
  }
  await writeLicenses(rows);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
