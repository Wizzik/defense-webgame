"""Turns a `shapes.Builder` into one skinned mesh of the rig (one draw call, one material)."""

import bmesh
import bpy

from .shapes import Builder


def skinned_mesh(builder: Builder, rig: bpy.types.Object, name: str, material: bpy.types.Material) -> bpy.types.Object:
    missing = [b for b in builder.bones if b not in rig.data.bones]
    if missing:
        raise RuntimeError(f"{name}: bones not in the rig: {missing}")
    bmesh.ops.recalc_face_normals(builder.bm, faces=builder.bm.faces)
    bm = builder.canonical()
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(material)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    for bone in builder.bones:  # same order as the deform layer's group indices
        obj.vertex_groups.new(name=bone)
    obj.parent = rig
    mod = obj.modifiers.new("Armature", "ARMATURE")
    mod.object = rig
    return obj


def triangles(obj: bpy.types.Object) -> int:
    return sum(len(p.vertices) - 2 for p in obj.data.polygons)
