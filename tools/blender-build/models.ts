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

const RIG = "adv:Characters/gltf/Knight.glb";

/** Every hero: the pilot Stonehorn (2026-11-29) and the rest from the shared kit `lib/kit.py` (2026-12-04). */
const HEROES: [id: string, mesh: string][] = [
  ["stonehorn", "Stonehorn"],
  ["nightglaive", "Nightglaive"],
  ["gravecaller", "Gravecaller"],
  ["serpent-shaman", "SerpentShaman"],
  ["mistwarden", "Mistwarden"],
  ["sparkshot", "Sparkshot"],
  ["redcleaver", "Redcleaver"],
  ["tidecaller", "Tidecaller"],
  ["razorwind", "Razorwind"],
  ["dawnhammer", "Dawnhammer"],
  ["frostweaver", "Frostweaver"],
  ["deadeye", "Deadeye"],
  ["ashsinger", "Ashsinger"],
  ["thunderhoof", "Thunderhoof"],
  ["stormseer", "Stormseer"],
  ["mirrorblade", "Mirrorblade"],
  ["lightbinder", "Lightbinder"],
  ["skyweaver", "Skyweaver"],
  ["ironroar", "Ironroar"],
  ["stonebeard", "Stonebeard"],
  ["rimebreaker", "Rimebreaker"],
  ["arcfang", "Arcfang"],
  ["emberclaw", "Emberclaw"],
  ["galestrider", "Galestrider"],
];

export const BLENDER_MODELS: BlenderModel[] = HEROES.map(([id, mesh]) => ({
  id,
  out: `heroes/${id}.glb`,
  mesh,
  rig: RIG,
}));

export const blenderModel = (id: string): BlenderModel | undefined =>
  BLENDER_MODELS.find((m) => m.id === id);
