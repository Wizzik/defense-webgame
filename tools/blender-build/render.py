"""Review renders of a built model: rest pose front / side / three-quarter / game view, and frames of each clip.

`render(rig, out_dir, model_id)` writes `<id>-<view>.png` (Workbench, palette colours, orthographic) into `out_dir`
(`test-results/blender/` by default); `build.py --render` calls it after the export."""

import math
import os

import bpy
from mathutils import Vector

VIEWS = {
    "front": (0, 0),
    "side": (90, 0),
    "three-quarter": (35, 0),
    "back": (180, 0),
    "game": (20, 55),  # about the game's camera: from above and in front
}
CLIP_FRAMES = (0.0, 0.25, 0.5, 0.75)


def _setup(size: int) -> bpy.types.Object:
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.resolution_x = size
    scene.render.resolution_y = size
    scene.render.film_transparent = False
    shading = scene.display.shading
    shading.light = "STUDIO"
    shading.color_type = "TEXTURE"
    shading.show_object_outline = True
    shading.background_type = "WORLD"
    scene.world = scene.world or bpy.data.worlds.new("World")
    scene.world.color = (0.18, 0.2, 0.24)
    cam = bpy.data.objects.get("ReviewCamera")
    if cam is None:
        cam = bpy.data.objects.new("ReviewCamera", bpy.data.cameras.new("ReviewCamera"))
        scene.collection.objects.link(cam)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 3.2
    scene.camera = cam
    return cam


def _aim(cam: bpy.types.Object, yaw: float, pitch: float, target: Vector) -> None:
    """Camera on a circle around `target`: yaw 0 looks at the hero's face (from -Y), pitch tilts down from above."""
    y, p = math.radians(yaw), math.radians(pitch)
    d = 8.0
    cam.location = target + Vector((math.sin(y) * math.cos(p) * d, -math.cos(y) * math.cos(p) * d, math.sin(p) * d))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()


def _shot(path: str) -> None:
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def render(rig: bpy.types.Object, out_dir: str, model_id: str, size: int = 512) -> list[str]:
    os.makedirs(out_dir, exist_ok=True)
    cam = _setup(size)
    target = Vector((0, 0, 1.15))
    written = []
    rig.data.pose_position = "REST"
    for view, (yaw, pitch) in VIEWS.items():
        _aim(cam, yaw, pitch, target)
        path = os.path.join(out_dir, f"{model_id}-{view}.png")
        _shot(path)
        written.append(path)
    rig.data.pose_position = "POSE"
    rig.animation_data_create()
    scene = bpy.context.scene
    for action in bpy.data.actions:
        rig.animation_data.action = action
        if hasattr(rig.animation_data, "action_slot") and action.slots:
            rig.animation_data.action_slot = action.slots[0]
        start, end = action.frame_range
        for i, t in enumerate(CLIP_FRAMES):
            scene.frame_set(int(round(start + (end - start) * t)))
            _aim(cam, 35, 10, target)
            path = os.path.join(out_dir, f"{model_id}-{action.name.lower()}-{i}.png")
            _shot(path)
            written.append(path)
    rig.animation_data.action = None
    scene.frame_set(0)
    sheet(written[: len(VIEWS)], os.path.join(out_dir, f"{model_id}-sheet-rest.png"), cols=len(VIEWS))
    sheet(written[len(VIEWS) :], os.path.join(out_dir, f"{model_id}-sheet-clips.png"), cols=len(CLIP_FRAMES))
    return written


def sheet(paths: list[str], out: str, cols: int) -> None:
    """Puts renders of one size side by side, `cols` per row (top row first), into one PNG."""
    import numpy as np

    tiles = []
    for p in paths:
        img = bpy.data.images.load(p)
        w, h = img.size
        tiles.append(np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4))
        bpy.data.images.remove(img)
    rows = (len(tiles) + cols - 1) // cols
    h, w = tiles[0].shape[:2]
    grid = np.zeros((rows * h, cols * w, 4), dtype=np.float32)
    for i, t in enumerate(tiles):
        r, c = i // cols, i % cols
        grid[(rows - 1 - r) * h : (rows - r) * h, c * w : (c + 1) * w] = t  # Blender images start at the bottom
    img = bpy.data.images.new("sheet", cols * w, rows * h, alpha=True)
    img.pixels[:] = grid.ravel()
    img.filepath_raw = out
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)

