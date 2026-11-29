"""Writes a rig, its meshes and its clips as one GLB (no Draco, as the KayKit cut). `tools/blender-build/run.ts` then
trims it with the passes of `tools/assets-build/glb-passes.ts`."""

import os

import bpy


def export_glb(rig: bpy.types.Object, path: str) -> None:
    """Exports the rig with its child meshes and every action in the file as a clip."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    for obj in bpy.data.objects:
        obj.select_set(False)
    rig.select_set(True)
    for child in rig.children_recursive:
        child.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_force_sampling=True,
        export_optimize_animation_size=True,
        export_reset_pose_bones=True,
        export_anim_slide_to_zero=True,
        export_skins=True,
        export_morph=False,
        export_cameras=False,
        export_lights=False,
        export_draco_mesh_compression_enable=False,
        export_yup=True,
        export_apply=False,
    )
