/**
 * Models built in Blender from our own recipes (`tools/blender-build/heroes/<id>.py`) instead of cut from KayKit; an id
 * is either here or in `MODELS` of `tools/assets-build/manifest.ts`, never in both.
 */
export interface BlenderModel {
  id: string;
  /** Path under `assets/models/`. */
  out: string;
  /** The one skinned mesh of the model (the recipe names it). */
  mesh: string;
  /** The KayKit file whose rig and clips the model uses (`"<source key>:<path>"`, as in the KayKit manifest). */
  rig: string;
}

export const BLENDER_MODELS: BlenderModel[] = [
  { id: "stonehorn", out: "heroes/stonehorn.glb", mesh: "Stonehorn", rig: "adv:Characters/gltf/Knight.glb" },
];

export const blenderModel = (id: string): BlenderModel | undefined => BLENDER_MODELS.find((m) => m.id === id);
