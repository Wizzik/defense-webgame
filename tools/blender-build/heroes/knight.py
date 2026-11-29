"""Toolchain check (stage 1 of docs/superpowers/plans/2026-11-29-blender-heroes.md): the unchanged KayKit Knight with
Stonehorn's parts and clips, through the Blender path. Its GLB must play in the game like the KayKit cut."""

from lib import kaykit

SOURCE = "adv:Characters/gltf/Knight.glb"
BODY = ["Knight_Body", "Knight_Head", "Knight_ArmLeft", "Knight_ArmRight", "Knight_LegLeft", "Knight_LegRight"]
PARTS = ["2H_Sword", "Knight_Helmet", "Knight_Cape"]
CLIPS = {"Idle": "Idle", "Running": "Running_A", "Death": "Death_A", "Punch": "2H_Melee_Attack_Chop"}


def build():
    rig = kaykit.import_character(SOURCE)
    kaykit.keep_meshes(rig, BODY + PARTS)
    kaykit.keep_clips(rig, CLIPS)
    return rig, CLIPS
