"""Loads a KayKit character (rig, body parts, clips) from `assets-source/` as data: nothing in it is run."""

import os

import bpy

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
SOURCE_DIR = os.path.join(ROOT, "assets-source")


def source_path(ref: str) -> str:
    """`"adv:Characters/gltf/Knight.glb"` -> its file under `assets-source/`, as `tools/assets-build` lays it out."""
    key, path = ref.split(":", 1)
    file = os.path.join(SOURCE_DIR, key, *path.split("/"))
    if not os.path.exists(file):
        raise FileNotFoundError(f"missing {file}; run npm run assets:fetch")
    return file


def import_character(ref: str) -> bpy.types.Object:
    """Imports a KayKit character and returns its rig; the importer's bone-shape helper is deleted."""
    bpy.ops.import_scene.gltf(filepath=source_path(ref))
    rigs = [o for o in bpy.data.objects if o.type == "ARMATURE"]
    if len(rigs) != 1:
        raise RuntimeError(f"{ref}: expected one rig, found {len(rigs)}")
    rig = rigs[0]
    for obj in list(bpy.data.objects):
        if obj.type == "MESH" and obj.parent is None:
            bpy.data.objects.remove(obj)
    return rig


def keep_meshes(rig: bpy.types.Object, names: list[str]) -> None:
    """Deletes every mesh of the rig but `names` (body parts, helmet, weapon); throws for a missing name."""
    have = {o.name for o in rig.children if o.type == "MESH"}
    missing = [n for n in names if n not in have]
    if missing:
        raise RuntimeError(f"meshes not found: {missing}")
    for obj in list(rig.children):
        if obj.type == "MESH" and obj.name not in names:
            bpy.data.objects.remove(obj)


def keep_clips(rig: bpy.types.Object, clips: dict[str, str]) -> None:
    """Keeps the clips named in `clips` (new name -> KayKit name) under their new names and deletes the others."""
    if rig.animation_data:
        for track in list(rig.animation_data.nla_tracks):
            rig.animation_data.nla_tracks.remove(track)
        rig.animation_data.action = None
    wanted = {source: name for name, source in clips.items()}
    missing = [s for s in wanted if s not in bpy.data.actions]
    if missing:
        raise RuntimeError(f"clips not found: {missing}")
    kept = []
    for action in list(bpy.data.actions):
        if action.name in wanted:
            kept.append(action)
        else:
            bpy.data.actions.remove(action)
    for action in kept:
        action.name = "~" + action.name
    for action in kept:
        action.name = wanted[action.name[1:]]
        action.use_fake_user = True
