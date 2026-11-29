"""Scene helpers that work the same in headless Blender and in a live session (no read_homefile: it breaks the
context of a live session)."""

import bpy


def clear_scene() -> None:
    """Deletes every object, mesh, armature, action, material and image, so a build starts from nothing."""
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj)
    for blocks in (
        bpy.data.meshes,
        bpy.data.armatures,
        bpy.data.actions,
        bpy.data.materials,
        bpy.data.images,
        bpy.data.collections,
    ):
        for block in list(blocks):
            blocks.remove(block)
