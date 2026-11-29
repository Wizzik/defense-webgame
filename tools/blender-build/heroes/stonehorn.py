"""Stonehorn (pilot of docs/superpowers/plans/2026-11-29-blender-heroes.md): a plated tank in gold with a horned great
helm, huge pauldrons, a red tabard and cape and a two-handed sword. KayKit proportions (big head, short limbs) on the
KayKit adventurer rig and clips; the mesh is ours.

Blender coordinates in the rig's rest pose (T-pose): Z up, the hero faces -Y, its left is +X."""

from mathutils import Matrix

from lib import kaykit, skin
from lib.palette import Palette
from lib.shapes import Builder

RIG = "adv:Characters/gltf/Knight.glb"
CLIPS = {"Idle": "Idle", "Running": "Running_A", "Death": "Death_A", "Punch": "2H_Melee_Attack_Chop"}

PALETTE = Palette(
    {
        "gold": 0xD9A441,
        "gold_dark": 0xA0732A,
        "steel_dark": 0x3A3F4B,
        "steel": 0x7C8494,
        "steel_light": 0xC9CFD8,
        "red": 0xA3302B,
        "red_dark": 0x72201D,
        "leather": 0x5C3D26,
        "horn": 0xECE2C6,
        "horn_tip": 0x8F7F5E,
        "black": 0x15161A,
    }
)

# How a weapon sits in `handslot.r` (blade along the item's +Z), measured from the KayKit Knight's two-handed sword.
GRIP = Matrix(((-1, 0, 0, 0), (0, 0, 1, -0.079), (0, 1, 0, 0), (0, 0, 0, 1)))


def helmet(b: Builder) -> None:
    b.box((0, -0.01, 1.68), (0.98, 0.9, 0.9), "gold", "head", bevel=0.2, top=0.92, rounds=2)
    b.box((0, -0.02, 2.14), (0.16, 0.84, 0.12), "gold_dark", "head", bevel=0.03)  # crest
    b.box((0, -0.46, 1.66), (0.76, 0.05, 0.12), "black", "head")  # eye slit
    b.box((0, -0.465, 1.48), (0.1, 0.05, 0.26), "black", "head")  # breath slit
    b.box((0, 0.0, 1.25), (1.02, 0.94, 0.12), "gold_dark", "head", bevel=0.03)  # rim
    for sx in (1, -1):
        base = (0.47 * sx, -0.02, 1.86)
        pts = [
            (base, 0.13),
            ((0.64 * sx, -0.04, 1.93), 0.115),
            ((0.8 * sx, -0.08, 2.05), 0.09),
            ((0.89 * sx, -0.13, 2.2), 0.065),
            ((0.89 * sx, -0.2, 2.33), 0.04),
            ((0.84 * sx, -0.25, 2.41), 0.005),
        ]
        b.tube(pts[:4], "horn", "head")
        b.tube(pts[3:], "horn_tip", "head")
        b.cylinder((0.44 * sx, -0.02, 1.86), (0.52 * sx, -0.02, 1.86), 0.16, 0.16, "gold_dark", "head")  # horn socket


def torso(b: Builder) -> None:
    b.box((0, 0, 1.0), (0.74, 0.56, 0.52), "gold", "chest", bevel=0.1, top=1.08, rounds=2)  # breastplate
    b.box((0, -0.27, 1.02), (0.12, 0.06, 0.36), "gold_dark", "chest", bevel=0.02)  # ridge
    b.box((0, 0.3, 0.8), (0.64, 0.05, 0.84), "red", "chest", top=1.1)  # cape
    b.box((0, 0, 0.7), (0.6, 0.46, 0.24), "steel_dark", "spine", bevel=0.04)  # waist
    b.box((0, 0, 0.6), (0.7, 0.52, 0.1), "leather", "hips", bevel=0.02)  # belt
    b.box((0, -0.27, 0.6), (0.14, 0.04, 0.12), "gold", "hips")  # buckle
    b.box((0, 0, 0.48), (0.62, 0.48, 0.16), "steel_dark", "hips", bevel=0.04)  # pelvis
    b.box((0, -0.25, 0.38), (0.3, 0.04, 0.3), "red", "hips", top=1.15)  # tabard
    b.box((0, -0.27, 0.25), (0.3, 0.04, 0.05), "red_dark", "hips")  # tabard hem


def arm(b: Builder, sx: int) -> None:
    s = "l" if sx > 0 else "r"
    z = 1.107
    pauldron = f"upperarm.{s}"
    b.sphere((0.42 * sx, 0.0, 1.2), 0.3, "gold", pauldron, scale=(1.0, 1.0, 0.8), segments=10, cut_below=-0.3)
    b.cylinder((0.42 * sx, 0, 1.1), (0.42 * sx, 0, 1.16), 0.31, 0.31, "gold_dark", pauldron, segments=10)  # rim
    b.cylinder((0.46 * sx, 0, 1.0), (0.46 * sx, 0, 1.1), 0.22, 0.25, "gold_dark", pauldron, segments=10)  # lame
    b.tube([((0.5 * sx, 0, 1.38), 0.075), ((0.58 * sx, 0, 1.5), 0.045), ((0.6 * sx, 0, 1.58), 0.004)], "horn",
           pauldron)  # spike
    b.cylinder((0.22 * sx, 0, z), (0.47 * sx, 0, z), 0.085, 0.085, "steel_dark", f"upperarm.{s}")
    b.sphere((0.47 * sx, 0, z), 0.105, "gold_dark", f"lowerarm.{s}")  # elbow cop
    b.cylinder((0.47 * sx, 0, z), (0.73 * sx, 0, z), 0.1, 0.13, "gold", f"lowerarm.{s}")  # gauntlet
    b.box((0.8 * sx, 0, z - 0.01), (0.15, 0.17, 0.17), "steel_dark", f"hand.{s}", bevel=0.03)  # fist


def leg(b: Builder, sx: int) -> None:
    s = "l" if sx > 0 else "r"
    x = 0.171 * sx
    b.cylinder((x, 0, 0.53), (x, 0, 0.29), 0.125, 0.115, "steel_dark", f"upperleg.{s}")
    b.sphere((x, -0.03, 0.29), 0.11, "gold_dark", f"lowerleg.{s}", scale=(1, 0.9, 1))  # knee cop
    b.cylinder((x, 0.005, 0.29), (x, 0.015, 0.11), 0.115, 0.135, "gold", f"lowerleg.{s}")  # greave
    b.box((x, -0.05, 0.075), (0.21, 0.32, 0.15), "steel_dark", f"foot.{s}", bevel=0.03)  # boot
    b.box((x, -0.2, 0.07), (0.2, 0.06, 0.12), "gold_dark", f"foot.{s}", bevel=0.02)  # toe cap


def sword(b: Builder, rig) -> None:
    slot = rig.data.bones["handslot.r"]
    m = slot.matrix_local @ Matrix.Translation((0, slot.length, 0)) @ GRIP
    bone = "handslot.r"
    b.sphere((0, 0, -0.42), 0.07, "gold", bone, matrix=m)  # pommel
    b.cylinder((0, 0, -0.38), (0, 0, 0.06), 0.045, 0.045, "leather", bone, segments=6, matrix=m)  # grip
    b.box((0, 0, 0.1), (0.46, 0.12, 0.1), "gold", bone, bevel=0.02, matrix=m)  # guard
    b.box((0, 0, 0.88), (0.26, 0.07, 1.5), "steel_light", bone, top=0.85, matrix=m)  # blade
    b.box((0, 0, 0.8), (0.06, 0.08, 1.3), "steel", bone, matrix=m)  # fuller
    flat = m @ Matrix.Diagonal((1.0, 0.3, 1.0, 1.0)) @ Matrix.Rotation(0.785398, 4, "Z")  # a flat diamond point
    b.cylinder((0, 0, 1.63), (0, 0, 1.98), 0.157, 0.0, "steel_light", bone, segments=4, matrix=flat)  # tip


def build():
    rig = kaykit.import_character(RIG)
    kaykit.keep_meshes(rig, [])
    kaykit.keep_clips(rig, CLIPS)
    b = Builder(PALETTE)
    helmet(b)
    torso(b)
    for sx in (1, -1):
        arm(b, sx)
        leg(b, sx)
    sword(b, rig)
    skin.skinned_mesh(b, rig, "Stonehorn", PALETTE.material("stonehorn"))
    return rig, CLIPS
