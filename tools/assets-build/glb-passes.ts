/** glTF passes shared by the KayKit cut (`build.ts`) and the Blender build (`tools/blender-build/`). */
import type { Animation, Document, Node } from "@gltf-transform/core";
import { dedup, prune, resample, simplify } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";

function meshNodes(doc: Document): Node[] {
  return doc
    .getRoot()
    .listNodes()
    .filter((n) => n.getMesh());
}

export function countTriangles(doc: Document): number {
  let total = 0;
  for (const node of meshNodes(doc)) {
    for (const prim of node.getMesh()!.listPrimitives()) {
      const indices = prim.getIndices();
      total += (indices ? indices.getCount() : prim.getAttribute("POSITION")!.getCount()) / 3;
    }
  }
  return total;
}

/** `Animation.dispose` leaves its channels and samplers (and their accessors) behind. */
function disposeAnimation(anim: Animation): void {
  for (const channel of anim.listChannels()) channel.dispose();
  for (const sampler of anim.listSamplers()) sampler.dispose();
  anim.dispose();
}

/** Keeps the clips named in `clips` (new name -> source name) under their new names and deletes the others. */
export function keepClips(doc: Document, clips: Record<string, string>, model: string): void {
  const bySource = new Map<string, string>();
  for (const [name, source] of Object.entries(clips)) bySource.set(source, name);
  for (const anim of doc.getRoot().listAnimations()) {
    const name = bySource.get(anim.getName());
    if (name === undefined) disposeAnimation(anim);
    else anim.setName(name);
  }
  const have = doc
    .getRoot()
    .listAnimations()
    .map((a) => a.getName());
  for (const name of Object.keys(clips)) {
    if (!have.includes(name)) throw new Error(`${model}: clip ${clips[name]} not found in source`);
  }
}

/** Drops tracks of nodes that are no joint and no hand slot (IK and control helpers): they only cost bytes. */
export function dropHelperTracks(doc: Document): void {
  const needed = new Set<Node>();
  for (const skin of doc.getRoot().listSkins()) for (const joint of skin.listJoints()) needed.add(joint);
  for (const node of doc.getRoot().listNodes()) if (node.getName().startsWith("handslot.")) needed.add(node);
  for (const anim of doc.getRoot().listAnimations()) {
    for (const channel of anim.listChannels()) {
      const target = channel.getTargetNode();
      if (!target || !needed.has(target)) channel.dispose();
    }
  }
}

const STATIC_EPSILON = 1e-4;

/** Drops tracks that hold the node's rest value for the whole clip: playing them changes nothing. */
export function dropStaticTracks(doc: Document): void {
  for (const anim of doc.getRoot().listAnimations()) {
    for (const channel of anim.listChannels()) {
      const target = channel.getTargetNode();
      const output = channel.getSampler()?.getOutput();
      if (!target || !output) continue;
      const rest =
        channel.getTargetPath() === "translation"
          ? target.getTranslation()
          : channel.getTargetPath() === "rotation"
            ? target.getRotation()
            : channel.getTargetPath() === "scale"
              ? target.getScale()
              : null;
      if (!rest) continue;
      const size = output.getElementSize();
      const values = output.getArray()!;
      let isRest = true;
      for (let i = 0; i < values.length && isRest; i++) {
        isRest = Math.abs(values[i]! - rest[i % size]!) <= STATIC_EPSILON;
      }
      if (isRest) channel.dispose();
    }
    for (const sampler of anim.listSamplers()) {
      if (!anim.listChannels().some((c) => c.getSampler() === sampler)) sampler.dispose();
    }
  }
}

/** The last passes of a model: fewer keys, no static tracks, no unused data (resample does nothing without clips). */
export async function trimAnimated(doc: Document): Promise<void> {
  await doc.transform(resample());
  dropStaticTracks(doc);
  await doc.transform(dedup());
  await doc.transform(prune({ keepLeaves: true }));
}

const MAX_SIMPLIFY_PASSES = 4;
const BASE_ERROR = 0.02;

/** Simplifies the meshes until they fit `max` triangles (no limit when undefined); throws when they cannot. */
export async function limitTriangles(doc: Document, max: number | undefined, model: string): Promise<void> {
  if (max === undefined) return;
  await MeshoptSimplifier.ready;
  let error = BASE_ERROR;
  for (let pass = 0; pass < MAX_SIMPLIFY_PASSES && countTriangles(doc) > max; pass++) {
    await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: max / countTriangles(doc), error }));
    error *= 2;
  }
  const triangles = countTriangles(doc);
  if (triangles > max) throw new Error(`${model}: ${triangles} triangles, limit ${max}`);
}
