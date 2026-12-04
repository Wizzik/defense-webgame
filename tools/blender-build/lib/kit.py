"""Shared body parts and weapons for hero recipes (stage 5 of docs/superpowers/plans/2026-11-29-blender-heroes.md).

A recipe picks parts and colours; every part is a few low-poly shapes, each rigid on one bone (see `shapes.py`).
KayKit proportions: a big head (centre about z 1.68), a short torso (chest about z 1.0), arms straight out in the rest
pose at z 1.107, legs at x +-0.171 down to the feet at z 0. The hero faces -Y, its left is +X.

Colour arguments are palette names. Weapons are built in the item frame of a hand slot: +Z along the weapon (forward
in the rest pose), +Y up, the grip at the origin (`hand_matrix`)."""

import math

from mathutils import Matrix

from . import kaykit, skin
from .palette import Palette
from .shapes import Builder

RIG = "adv:Characters/gltf/Knight.glb"
ARM_Z = 1.107

# How an item sits in a hand slot (its +Z along the weapon), measured from the KayKit Knight's two-handed sword.
GRIP = Matrix(((-1, 0, 0, 0), (0, 0, 1, -0.079), (0, 1, 0, 0), (0, 0, 0, 1)))

# Colours every hero palette has (recipes add at most 16 - len(BASE)).
BASE = {"black": 0x15161A, "white": 0xF2EEE4}


def palette(colours: dict[str, int]) -> Palette:
    return Palette({**BASE, **colours})


def clips(punch: str) -> dict[str, str]:
    return {"Idle": "Idle", "Running": "Running_A", "Death": "Death_A", "Punch": punch}


def side(sx: int) -> str:
    return "l" if sx > 0 else "r"


def hand_matrix(rig, sx: int) -> Matrix:
    """The item frame of the right (`sx` -1) or left (`sx` 1) hand slot."""
    slot = rig.data.bones[f"handslot.{side(sx)}"]
    return slot.matrix_local @ Matrix.Translation((0, slot.length, 0)) @ GRIP


def finish(b: Builder, rig, name: str, pal: Palette, punch: str):
    """Keeps the rig's clips, turns the builder into the hero's one skinned mesh and returns what `build()` returns."""
    cl = clips(punch)
    kaykit.keep_clips(rig, cl)
    skin.skinned_mesh(b, rig, name, pal.material(name.lower()))
    return rig, cl


def start(pal: Palette):
    rig = kaykit.import_character(RIG)
    kaykit.keep_meshes(rig, [])
    return rig, Builder(pal)


# --- head -----------------------------------------------------------------------------------------------------------


def head(b: Builder, skin_c: str, eyes: str = "black", size: float = 0.88, face_z: float = 1.66) -> None:
    """A big rounded head with two dark eyes."""
    b.box((0, 0, 1.68), (size, size * 0.95, size * 0.95), skin_c, "head", bevel=0.18, rounds=2)
    for sx in (1, -1):
        b.box((0.17 * sx, -size * 0.475, face_z), (0.09, 0.04, 0.15), eyes, "head")


def mask(b: Builder, colour: str, low: bool = True) -> None:
    """A cloth mask over the lower face (`low`) or a visor band over the eyes."""
    if low:
        b.box((0, -0.03, 1.47), (0.92, 0.88, 0.3), colour, "head", bevel=0.06)
    else:
        b.box((0, -0.02, 1.68), (0.93, 0.88, 0.24), colour, "head", bevel=0.05)


def hair_cap(b: Builder, colour: str, back: float = 0.35) -> None:
    """Short hair: a cap over the top and back of the head."""
    b.box((0, 0.06, 2.0), (0.94, 0.86, 0.3), colour, "head", bevel=0.12, rounds=2)
    b.box((0, 0.36, 1.78), (0.92, 0.22, back * 1.6), colour, "head", bevel=0.08)


def topknot(b: Builder, colour: str, tie: str) -> None:
    b.cylinder((0, 0.1, 2.08), (0, 0.12, 2.18), 0.07, 0.07, tie, "head", segments=6)
    b.sphere((0, 0.12, 2.27), 0.14, colour, "head", segments=6, rings=4)


def braid(b: Builder, colour: str) -> None:
    b.tube([((0, 0.42, 1.9), 0.1), ((0, 0.55, 1.6), 0.09), ((0, 0.58, 1.3), 0.07), ((0, 0.55, 1.1), 0.04)], colour,
           "head")


def flame_hair(b: Builder, colour: str, tip: str) -> None:
    """Hair that rises like flames: tall cones leaning back."""
    for x, h, lean in ((0, 0.62, 0.22), (0.26, 0.48, 0.18), (-0.26, 0.48, 0.18), (0.13, 0.55, 0.3),
                       (-0.13, 0.55, 0.3)):
        b.tube([((x, 0.05, 2.0), 0.17), ((x * 1.1, 0.05 + lean * 0.6, 2.0 + h * 0.6), 0.1),
                ((x * 1.2, 0.05 + lean, 2.0 + h), 0.005)], colour if h < 0.6 else tip, "head", segments=5)
    b.box((0, 0.36, 1.78), (0.92, 0.22, 0.5), colour, "head", bevel=0.08)


def beard(b: Builder, colour: str, length: float = 0.45) -> None:
    """A full beard from the cheeks down over the chest (a forked tip for long ones)."""
    b.box((0, -0.36, 1.43), (0.86, 0.3, 0.42), colour, "head", bevel=0.08)
    b.box((0, -0.46, 1.32 - length / 2), (0.62, 0.2, length), colour, "head", top=1.2, bevel=0.06)
    b.box((0, -0.5, 1.56), (0.5, 0.06, 0.1), colour, "head")  # moustache
    if length > 0.4:
        for sx in (1, -1):
            b.box((0.13 * sx, -0.48, 1.32 - length - 0.06), (0.18, 0.16, 0.16), colour, "head", top=0.4)


def ears(b: Builder, colour: str, long: bool = True) -> None:
    """Pointed ears sticking out sideways."""
    ln = 0.5 if long else 0.28
    for sx in (1, -1):
        b.tube([((0.42 * sx, 0.02, 1.66), 0.1), ((0.42 * sx + ln * 0.6 * sx, 0.06, 1.78), 0.06),
                ((0.42 * sx + ln * sx, 0.1, 1.92), 0.005)], colour, "head", segments=4)


def beast_ears(b: Builder, colour: str, inner: str) -> None:
    """Upright animal ears on top of the head (fox, wolf)."""
    for sx in (1, -1):
        b.cylinder((0.27 * sx, 0.05, 2.05), (0.32 * sx, 0.08, 2.45), 0.15, 0.0, colour, "head", segments=4)
        b.cylinder((0.27 * sx, -0.02, 2.07), (0.31 * sx, 0.02, 2.36), 0.08, 0.0, inner, "head", segments=4)


def horns(b: Builder, colour: str, tip: str, spread: float = 1.0, up: float = 1.0) -> None:
    """Curved horns out of the sides of the head, bending up (bull, demon)."""
    for sx in (1, -1):
        pts = [((0.42 * sx, -0.02, 1.9), 0.12), ((0.62 * spread * sx, -0.05, 1.98), 0.1),
               ((0.8 * spread * sx, -0.1, 2.0 + 0.12 * up), 0.075), ((0.88 * spread * sx, -0.16, 2.0 + 0.3 * up), 0.05),
               ((0.86 * spread * sx, -0.22, 2.0 + 0.45 * up), 0.005)]
        b.tube(pts[:4], colour, "head")
        b.tube(pts[3:], tip, "head")


def tusks(b: Builder, colour: str) -> None:
    for sx in (1, -1):
        b.tube([((0.2 * sx, -0.44, 1.42), 0.05), ((0.24 * sx, -0.5, 1.56), 0.03), ((0.22 * sx, -0.48, 1.66), 0.003)],
               colour, "head", segments=5)


def snout(b: Builder, colour: str, nose: str, long: float = 0.3, width: float = 0.46) -> None:
    """A muzzle in front of the face (bull, lion, lizard, fox) with a dark nose."""
    b.box((0, -0.42 - long / 2, 1.5), (width, long + 0.1, 0.32), colour, "head", bevel=0.06, top=0.9)
    b.box((0, -0.47 - long, 1.6), (width * 0.5, 0.06, 0.1), nose, "head")


def mane(b: Builder, colour: str, dark: str) -> None:
    """A big mane around the head (lion)."""
    b.sphere((0, 0.12, 1.7), 0.66, colour, "head", scale=(1.05, 0.7, 1.0), segments=10, rings=6)
    for sx in (1, -1):
        b.box((0.46 * sx, -0.1, 1.42), (0.18, 0.3, 0.42), dark, "head", bevel=0.05)


def hood(b: Builder, colour: str, inner: str = "black", peak: float = 0.3) -> None:
    """A hood over the head that leaves the face open; `peak` lifts its tip back."""
    b.box((0, 0.05, 1.74), (1.02, 0.96, 1.0), colour, "head", bevel=0.2, rounds=2)
    b.box((0, -0.47, 1.64), (0.7, 0.04, 0.6), inner, "head", bevel=0.05)  # the shadow of the face
    if peak > 0:
        b.cylinder((0, 0.2, 2.15), (0, 0.48, 2.15 + peak), 0.3, 0.02, colour, "head", segments=6)


def hood_face(b: Builder, eyes: str) -> None:
    """Glowing eyes in the hood's shadow."""
    for sx in (1, -1):
        b.box((0.15 * sx, -0.5, 1.68), (0.12, 0.04, 0.07), eyes, "head")


def wizard_hat(b: Builder, colour: str, band: str, height: float = 0.9, bend: float = 0.25) -> None:
    b.cylinder((0, 0.02, 2.06), (0, 0.02, 2.1), 0.72, 0.72, colour, "head", segments=10)  # brim
    b.cylinder((0, 0.02, 2.1), (0, 0.02, 2.2), 0.42, 0.4, band, "head", segments=10)
    b.tube([((0, 0.02, 2.2), 0.4), ((0, 0.06 + bend * 0.3, 2.2 + height * 0.45), 0.25),
            ((0, 0.1 + bend, 2.2 + height * 0.8), 0.1), ((0, 0.2 + bend * 1.6, 2.2 + height), 0.01)], colour, "head",
           segments=8)


def wide_hat(b: Builder, colour: str, band: str) -> None:
    """A wide-brimmed hat with a round crown (gunslinger)."""
    b.cylinder((0, 0.02, 2.04), (0, 0.02, 2.09), 0.86, 0.86, colour, "head", segments=12)
    b.cylinder((0, 0.02, 2.09), (0, 0.02, 2.17), 0.44, 0.43, band, "head", segments=10)
    b.box((0, 0.02, 2.3), (0.82, 0.78, 0.3), colour, "head", bevel=0.12, rounds=2, top=0.85)


def helm(b: Builder, colour: str, trim: str, open_face: bool = True) -> None:
    """A round helm over the top of the head; `open_face` leaves the face free (else a visor)."""
    b.sphere((0, 0.02, 1.84), 0.53, colour, "head", scale=(1.0, 1.0, 0.82), segments=10, rings=6, cut_below=-0.05)
    b.cylinder((0, 0.02, 1.8), (0, 0.02, 1.88), 0.54, 0.54, trim, "head", segments=10)
    if not open_face:
        b.box((0, -0.43, 1.6), (0.8, 0.1, 0.5), colour, "head", bevel=0.05)
        b.box((0, -0.49, 1.66), (0.6, 0.04, 0.07), "black", "head")


def crest(b: Builder, colour: str, height: float = 0.3) -> None:
    b.box((0, 0.02, 2.2 + height / 2), (0.1, 0.8, height), colour, "head", bevel=0.03, top=0.8)


def halo(b: Builder, colour: str) -> None:
    """A thin ring above the head (built of a flat cylinder with a hole look: two discs)."""
    for i in range(10):


        a0, a1 = i / 10 * 2 * math.pi, (i + 1) / 10 * 2 * math.pi
        r = 0.42
        b.cylinder((r * math.cos(a0), r * math.sin(a0), 2.42), (r * math.cos(a1), r * math.sin(a1), 2.42), 0.045,
                   0.045, colour, "head", segments=4)


def crown(b: Builder, colour: str, gem: str, spikes: int = 5, radius: float = 0.42, z: float = 2.06) -> None:


    b.cylinder((0, 0, z), (0, 0, z + 0.12), radius, radius, colour, "head", segments=10)
    for i in range(spikes):
        a = (i / spikes - 0.25) * 2 * math.pi
        x, y = radius * 0.9 * math.cos(a), radius * 0.9 * math.sin(a)
        b.cylinder((x, y, z + 0.1), (x * 1.08, y * 1.08, z + 0.34), 0.08, 0.0, colour, "head", segments=4)
    b.box((0, -radius, z + 0.07), (0.1, 0.06, 0.1), gem, "head")


def wings_head(b: Builder, colour: str) -> None:
    """Small wings on the sides of a helm or head."""
    for sx in (1, -1):
        for i, (dz, ln) in enumerate(((0.0, 0.5), (-0.1, 0.4), (-0.2, 0.3))):
            b.box((sx * (0.5 + ln / 2), 0.08 + i * 0.03, 1.88 + dz + ln * 0.2), (ln, 0.05, 0.1), colour, "head",
                  top=0.6)


# --- body -----------------------------------------------------------------------------------------------------------


def torso(b: Builder, top: str, belt: str, buckle: str | None = None, width: float = 0.7,
          belly: float = 0.0) -> None:
    """Chest, waist, belt and pelvis; `belly` pushes the stomach forward (a butcher)."""
    b.box((0, 0, 1.0), (width, 0.54 + belly, 0.5), top, "chest", bevel=0.1, top=1.06, rounds=2)
    b.box((0, -belly / 2, 0.72), (width * 0.88, 0.48 + belly, 0.26), top, "spine", bevel=0.08)
    b.box((0, -belly / 2, 0.6), (width * 0.98, 0.52 + belly, 0.1), belt, "hips", bevel=0.02)
    if buckle:
        b.box((0, -0.27 - belly, 0.6), (0.14, 0.04, 0.12), buckle, "hips")
    b.box((0, 0, 0.48), (width * 0.88, 0.48, 0.16), belt, "hips", bevel=0.04)


def robe(b: Builder, colour: str, trim: str, length: float = 0.42, flare: float = 1.25) -> None:
    """A robe skirt from the belt down over the legs (it follows the hips; the legs swing inside it)."""
    b.box((0, 0, 0.56 - length / 2), (0.62 * flare, 0.5 * flare, length), colour, "hips", top=1 / flare, bevel=0.04)
    b.box((0, 0, 0.56 - length + 0.03), (0.64 * flare, 0.52 * flare, 0.06), trim, "hips")


def apron(b: Builder, colour: str, hem: str | None = None, length: float = 0.36) -> None:
    """A cloth hanging in front (tabard, apron, loincloth)."""
    b.box((0, -0.27, 0.56 - length / 2), (0.34, 0.04, length), colour, "hips", top=1.15)
    if hem:
        b.box((0, -0.29, 0.56 - length + 0.03), (0.34, 0.04, 0.05), hem, "hips")


def cape(b: Builder, colour: str, length: float = 0.86, width: float = 0.64) -> None:
    b.box((0, 0.3, 1.22 - length / 2), (width, 0.05, length), colour, "chest", top=1.1)


def sash(b: Builder, colour: str) -> None:
    """A strap across the chest from the right shoulder to the left hip."""
    b.box((0, -0.28, 0.98), (0.14, 0.04, 0.64), colour, "chest", matrix=Matrix.Rotation(0.6, 4, "Y"))


def scarf(b: Builder, colour: str, tail: bool = True) -> None:
    b.cylinder((0, 0, 1.2), (0, 0, 1.32), 0.36, 0.34, colour, "chest", segments=8)
    if tail:
        b.tube([((0.1, 0.3, 1.24), 0.08), ((0.16, 0.5, 1.1), 0.07), ((0.2, 0.62, 0.92), 0.04)], colour, "chest",
               segments=4)


def wings_back(b: Builder, colour: str, tip: str) -> None:
    """Small feathered wings on the back."""
    for sx in (1, -1):
        for i, (ln, dz) in enumerate(((0.75, 0.15), (0.6, 0.0), (0.45, -0.15))):
            b.box((sx * (0.16 + ln / 2), 0.36 + i * 0.03, 1.1 + dz + ln * 0.25), (ln, 0.05, 0.14),
                  colour if i < 2 else tip, "chest", top=0.7, matrix=None)


def shell(b: Builder, colour: str, rim: str) -> None:
    """A carapace on the back (a turtle-like shell)."""
    b.sphere((0, 0.34, 0.98), 0.44, colour, "chest", scale=(1.0, 0.55, 1.1), segments=8, rings=5)
    b.box((0, 0.5, 0.98), (0.12, 0.08, 0.6), rim, "chest")


def tail(b: Builder, colour: str, tip: str, curl: float = 0.3) -> None:
    b.tube([((0, 0.25, 0.5), 0.13), ((0, 0.5, 0.42), 0.14), ((0, 0.72, 0.5 + curl * 0.5), 0.11),
            ((0, 0.82, 0.6 + curl), 0.06)], colour, "hips")
    b.sphere((0, 0.84, 0.66 + curl), 0.09, tip, "hips", segments=6, rings=4)


def quiver(b: Builder, colour: str, fletch: str) -> None:
    m = Matrix.Rotation(-0.5, 4, "Y")
    b.cylinder((0.0, 0.36, 0.8), (0.0, 0.36, 1.3), 0.1, 0.11, colour, "chest", segments=6, matrix=m)
    b.box((0.0, 0.36, 1.36), (0.18, 0.12, 0.12), fletch, "chest", matrix=m)


def backpack(b: Builder, colour: str, trim: str) -> None:
    b.box((0, 0.38, 0.98), (0.5, 0.26, 0.5), colour, "chest", bevel=0.05)
    b.box((0, 0.52, 0.98), (0.52, 0.04, 0.12), trim, "chest")


def rocket_pack(b: Builder, tube: str, tip: str) -> None:
    for sx in (1, -1):
        b.cylinder((0.17 * sx, 0.42, 0.78), (0.17 * sx, 0.42, 1.34), 0.11, 0.11, tube, "chest", segments=6)
        b.cylinder((0.17 * sx, 0.42, 1.34), (0.17 * sx, 0.42, 1.52), 0.11, 0.0, tip, "chest", segments=6)


def crystals(b: Builder, colour: str, bone: str, at: tuple[float, float, float], n: int = 3, size: float = 0.2) -> None:
    """A cluster of pointed crystals (ice, magma) at `at`."""
    x, y, z = at
    for i in range(n):
        dx, dy = (i - (n - 1) / 2) * size * 0.7, (i % 2) * size * 0.4
        h = size * (1.6 if i == n // 2 else 1.1)
        b.cylinder((x + dx, y + dy, z), (x + dx * 1.4, y + dy, z + h), size * 0.35, 0.0, colour, bone, segments=4)


# --- limbs ----------------------------------------------------------------------------------------------------------


def arms(b: Builder, sleeve: str, hand: str, cuff: str | None = None, thick: float = 1.0,
         fist: float = 1.0) -> None:
    """Both arms: upper sleeve, forearm, a cuff at the wrist and a hand (`fist` scales big gauntlets)."""
    for sx in (1, -1):
        s = side(sx)
        b.cylinder((0.22 * sx, 0, ARM_Z), (0.48 * sx, 0, ARM_Z), 0.1 * thick, 0.09 * thick, sleeve, f"upperarm.{s}")
        b.sphere((0.48 * sx, 0, ARM_Z), 0.095 * thick, sleeve, f"lowerarm.{s}", segments=6, rings=4)
        b.cylinder((0.48 * sx, 0, ARM_Z), (0.72 * sx, 0, ARM_Z), 0.09 * thick, 0.1 * thick, sleeve, f"lowerarm.{s}")
        if cuff:
            b.cylinder((0.66 * sx, 0, ARM_Z), (0.74 * sx, 0, ARM_Z), 0.12 * thick, 0.12 * thick, cuff,
                       f"lowerarm.{s}")
        f = 0.15 * fist
        b.box((0.8 * sx, 0, ARM_Z - 0.01), (f, f * 1.1, f * 1.1), hand, f"hand.{s}", bevel=0.03)


def wide_sleeves(b: Builder, colour: str, trim: str) -> None:
    """Bell sleeves of a robe over the forearms."""
    for sx in (1, -1):
        s = side(sx)
        b.cylinder((0.5 * sx, 0, ARM_Z), (0.74 * sx, 0, ARM_Z), 0.11, 0.17, colour, f"lowerarm.{s}")
        b.cylinder((0.72 * sx, 0, ARM_Z), (0.75 * sx, 0, ARM_Z), 0.18, 0.18, trim, f"lowerarm.{s}")


def pauldrons(b: Builder, colour: str, rim: str, size: float = 1.0, spike: str | None = None) -> None:
    for sx in (1, -1):
        bone = f"upperarm.{side(sx)}"
        b.sphere((0.4 * sx, 0, 1.18), 0.25 * size, colour, bone, scale=(1.0, 1.0, 0.8), segments=10,
                 cut_below=-0.3)
        b.cylinder((0.4 * sx, 0, 1.1), (0.4 * sx, 0, 1.15), 0.26 * size, 0.26 * size, rim, bone, segments=10)
        if spike:
            b.tube([((0.46 * sx, 0, 1.3), 0.07 * size), ((0.54 * sx, 0, 1.44), 0.04 * size),
                    ((0.56 * sx, 0, 1.54), 0.004)], spike, bone)


def fur_shoulders(b: Builder, colour: str) -> None:
    """A fur collar over both shoulders."""
    b.box((0, 0.02, 1.22), (1.0, 0.62, 0.2), colour, "chest", bevel=0.09, rounds=2)
    for sx in (1, -1):
        b.sphere((0.4 * sx, 0, 1.2), 0.22, colour, f"upperarm.{side(sx)}", scale=(1.1, 1.1, 0.7), segments=8)


def legs(b: Builder, pants: str, boot: str, toe: str | None = None, thick: float = 1.0, knee: str | None = None,
         hoof: bool = False) -> None:
    for sx in (1, -1):
        s, x = side(sx), 0.171 * sx
        b.cylinder((x, 0, 0.53), (x, 0, 0.28), 0.12 * thick, 0.11 * thick, pants, f"upperleg.{s}")
        b.cylinder((x, 0, 0.3), (x, 0.01, 0.11), 0.11 * thick, 0.12 * thick, pants if not knee else boot,
                   f"lowerleg.{s}")
        if knee:
            b.sphere((x, -0.03, 0.29), 0.11 * thick, knee, f"lowerleg.{s}", scale=(1, 0.9, 1), segments=6)
        if hoof:
            b.cylinder((x, -0.02, 0.0), (x, -0.02, 0.16), 0.13, 0.11, boot, f"foot.{s}", segments=6)
            b.box((x, -0.15, 0.04), (0.04, 0.06, 0.08), "black", f"foot.{s}")
        else:
            b.box((x, -0.05, 0.075), (0.2, 0.32, 0.15), boot, f"foot.{s}", bevel=0.03)
            if toe:
                b.box((x, -0.2, 0.07), (0.19, 0.06, 0.12), toe, f"foot.{s}", bevel=0.02)


def claws(b: Builder, colour: str) -> None:
    for sx in (1, -1):
        for dz in (-0.05, 0.0, 0.05):
            b.cylinder((0.86 * sx, -0.04, ARM_Z + dz), (0.98 * sx, -0.08, ARM_Z + dz), 0.025, 0.0, colour,
                       f"hand.{side(sx)}", segments=4)


# --- weapons (item frame: +Z along the weapon, +Y up, grip at 0) ---------------------------------------------------


def sword(b: Builder, rig, sx: int, blade: str, guard: str, grip: str, length: float = 0.8, width: float = 0.14,
          curved: bool = False) -> None:
    m, bone = hand_matrix(rig, sx), f"handslot.{side(sx)}"
    b.cylinder((0, 0, -0.16), (0, 0, 0.06), 0.04, 0.04, grip, bone, segments=6, matrix=m)
    b.box((0, 0, 0.08), (0.3, 0.08, 0.07), guard, bone, bevel=0.02, matrix=m)
    if curved:
        b.tube([((0, 0, 0.1), width * 0.5), ((0, width * 0.3, 0.1 + length * 0.5), width * 0.45),
                ((0, width * 1.1, 0.1 + length), 0.005)], blade, bone, segments=4)
        _bake_last(b, m)
    else:
        b.box((0, 0, 0.1 + length / 2), (width, 0.05, length), blade, bone, top=0.75, matrix=m)
        b.cylinder((0, 0, 0.1 + length), (0, 0, 0.22 + length), width * 0.75 * 0.7, 0.0, blade, bone, segments=4,
                   matrix=m @ Matrix.Diagonal((1.0, 0.3, 1.0, 1.0)) @ Matrix.Rotation(0.785398, 4, "Z"))


def _bake_last(b: Builder, m: Matrix) -> None:
    """Moves the shape built last (a `tube`, which has no `matrix` argument) into the item frame `m`."""
    import bmesh

    verts = [v for v in b.bm.verts if v[b.shape] == b.shapes]
    bmesh.ops.transform(b.bm, matrix=m, verts=verts)


def axe(b: Builder, rig, sx: int, head_c: str, haft: str, length: float = 0.7, size: float = 1.0,
        double: bool = False) -> None:
    m, bone = hand_matrix(rig, sx), f"handslot.{side(sx)}"
    b.cylinder((0, 0, -0.2), (0, 0, length), 0.04, 0.035, haft, bone, segments=6, matrix=m)
    for d in ((1, -1) if double else (1,)):
        b.box((0.17 * size * d, 0, length - 0.1), (0.3 * size, 0.06, 0.34 * size), head_c, bone, bevel=0.03,
              matrix=m)
        b.box((0.33 * size * d, 0, length - 0.1), (0.06, 0.07, 0.46 * size), head_c, bone, matrix=m)


def cleaver(b: Builder, rig, sx: int, blade: str, handle: str) -> None:
    m, bone = hand_matrix(rig, sx), f"handslot.{side(sx)}"
    b.cylinder((0, 0, -0.12), (0, 0, 0.12), 0.045, 0.045, handle, bone, segments=6, matrix=m)
    b.box((0.12, 0, 0.42), (0.36, 0.05, 0.6), blade, bone, bevel=0.02, matrix=m)
    b.box((0.29, 0, 0.42), (0.04, 0.06, 0.6), "white", bone, matrix=m)


def hammer(b: Builder, rig, sx: int, head_c: str, haft: str, trim: str, length: float = 0.75,
           size: float = 1.0) -> None:
    m, bone = hand_matrix(rig, sx), f"handslot.{side(sx)}"
    b.cylinder((0, 0, -0.22), (0, 0, length), 0.04, 0.04, haft, bone, segments=6, matrix=m)
    b.box((0, 0, length), (0.5 * size, 0.28 * size, 0.28 * size), head_c, bone, bevel=0.04, matrix=m)
    for d in (1, -1):
        b.box((0.24 * size * d, 0, length), (0.05, 0.3 * size, 0.3 * size), trim, bone, matrix=m)


def staff(b: Builder, rig, sx: int, wood: str, top: str, kind: str = "orb", glow: str | None = None,
          length: float = 1.2) -> None:
    """A staff with a top: `orb`, `skull`, `crystal`, `crook` (a hook), `trident`, `sun`, `lantern` or `antlers`."""
    m, bone = hand_matrix(rig, sx), f"handslot.{side(sx)}"
    b.cylinder((0, 0, -0.55), (0, 0, length), 0.04, 0.035, wood, bone, segments=6, matrix=m)
    t = length
    g = glow or top
    if kind == "orb":
        b.cylinder((0, 0, t - 0.04), (0, 0, t + 0.06), 0.06, 0.12, top, bone, segments=6, matrix=m)
        b.sphere((0, 0, t + 0.17), 0.13, g, bone, segments=8, rings=5, matrix=m)
    elif kind == "skull":
        b.box((0, 0, t + 0.14), (0.24, 0.26, 0.24), top, bone, bevel=0.05, matrix=m)
        b.box((0, 0.02, t + 0.02), (0.16, 0.2, 0.08), top, bone, matrix=m)
        for d in (1, -1):
            b.box((0.06 * d, 0.06, t + 0.14), (0.06, 0.04, 0.06), g, bone, matrix=m @ Matrix.Translation((0, 0.08, 0)))
    elif kind == "crystal":
        b.cylinder((0, 0, t), (0, 0, t + 0.15), 0.06, 0.12, top, bone, segments=4, matrix=m)
        b.cylinder((0, 0, t + 0.15), (0, 0, t + 0.45), 0.12, 0.0, g, bone, segments=4, matrix=m)
        b.cylinder((0, 0, t + 0.15), (0, 0, t + 0.08), 0.12, 0.0, g, bone, segments=4, matrix=m)
    elif kind == "crook":
        b.tube([((0, 0, t), 0.04), ((0, 0.12, t + 0.14), 0.04), ((0, 0.26, t + 0.08), 0.035),
                ((0, 0.26, t - 0.06), 0.03)], top, bone, segments=5)
        _bake_last(b, m)
        b.sphere((0, 0.26, t - 0.12), 0.07, g, bone, segments=6, rings=4, matrix=m)
    elif kind == "trident":
        b.box((0, 0, t + 0.02), (0.36, 0.06, 0.06), top, bone, matrix=m)
        for d in (-0.15, 0.0, 0.15):
            h = 0.36 if d == 0 else 0.26
            b.cylinder((d, 0, t), (d, 0, t + h), 0.035, 0.0, top, bone, segments=4, matrix=m)
    elif kind == "sun":
        b.cylinder((0, -0.03, t + 0.18), (0, 0.03, t + 0.18), 0.2, 0.2, top, bone, segments=10,
                   matrix=m @ Matrix.Translation((0, 0, t + 0.18)) @ Matrix.Rotation(1.5708, 4, "X")
                   @ Matrix.Translation((0, 0, -(t + 0.18))))
        b.sphere((0, 0, t + 0.18), 0.11, g, bone, segments=6, rings=4, matrix=m)
    elif kind == "lantern":
        b.box((0, 0.12, t), (0.06, 0.3, 0.06), top, bone, matrix=m)
        b.box((0, 0.26, t - 0.16), (0.18, 0.18, 0.22), g, bone, bevel=0.03, matrix=m)
        b.box((0, 0.26, t - 0.03), (0.2, 0.2, 0.04), top, bone, matrix=m)
    elif kind == "antlers":
        for d in (1, -1):
            b.tube([((0, 0, t - 0.05), 0.04), ((0.12 * d, 0, t + 0.12), 0.035), ((0.2 * d, 0, t + 0.3), 0.02),
                    ((0.18 * d, 0, t + 0.42), 0.004)], top, bone, segments=4)
            _bake_last(b, m)
        b.sphere((0, 0, t + 0.15), 0.08, g, bone, segments=6, rings=4, matrix=m)
    elif kind == "serpent":
        b.tube([((0.05, 0, t - 0.3), 0.05), ((-0.07, 0, t - 0.18), 0.05), ((0.07, 0, t - 0.05), 0.05),
                ((0.0, 0, t + 0.08), 0.05), ((0.0, 0.08, t + 0.18), 0.04)], top, bone, segments=5)
        _bake_last(b, m)
        b.box((0, 0.12, t + 0.2), (0.12, 0.16, 0.09), top, bone, bevel=0.02, matrix=m)
        b.box((0, 0.21, t + 0.22), (0.1, 0.04, 0.03), g, bone, matrix=m)
    else:
        raise ValueError(kind)


def wand(b: Builder, rig, sx: int, wood: str, tip: str) -> None:
    m, bone = hand_matrix(rig, sx), f"handslot.{side(sx)}"
    b.cylinder((0, 0, -0.1), (0, 0, 0.45), 0.035, 0.022, wood, bone, segments=6, matrix=m)
    b.cylinder((0, 0, 0.42), (0, 0, 0.62), 0.06, 0.0, tip, bone, segments=4, matrix=m)


def book(b: Builder, rig, sx: int, cover: str, pages: str = "white") -> None:
    m, bone = hand_matrix(rig, sx), f"handslot.{side(sx)}"
    b.box((0, 0.05, 0.12), (0.32, 0.12, 0.4), cover, bone, bevel=0.02, matrix=m)
    b.box((0.02, 0.05, 0.12), (0.3, 0.13, 0.36), pages, bone, matrix=m @ Matrix.Translation((0.01, 0, 0)))


def orb(b: Builder, rig, sx: int, colour: str, rim: str) -> None:
    """An orb floating over the open hand."""
    m, bone = hand_matrix(rig, sx), f"handslot.{side(sx)}"
    b.sphere((0, 0.2, 0.08), 0.13, colour, bone, segments=8, rings=5, matrix=m)
    b.cylinder((0, 0.04, 0.08), (0, 0.07, 0.08), 0.1, 0.1, rim, bone, segments=8, matrix=m)


def dagger(b: Builder, rig, sx: int, blade: str, grip: str) -> None:
    m, bone = hand_matrix(rig, sx), f"handslot.{side(sx)}"
    b.cylinder((0, 0, -0.1), (0, 0, 0.05), 0.035, 0.035, grip, bone, segments=6, matrix=m)
    b.box((0, 0, 0.06), (0.18, 0.06, 0.05), grip, bone, matrix=m)
    b.box((0, 0, 0.28), (0.09, 0.035, 0.42), blade, bone, top=0.3, matrix=m)


def glaive(b: Builder, rig, sx: int, blade: str, grip: str) -> None:
    """A moon glaive: a crescent of three blades around the hand."""


    m, bone = hand_matrix(rig, sx), f"handslot.{side(sx)}"
    b.box((0, 0, 0.0), (0.08, 0.08, 0.22), grip, bone, matrix=m)
    for i in range(3):
        a = (i / 3) * 2 * math.pi
        r = Matrix.Rotation(a, 4, "Y")
        b.tube([((0, 0, 0.12), 0.06), ((0.18, 0, 0.3), 0.06), ((0.4, 0, 0.32), 0.035), ((0.56, 0, 0.2), 0.005)],
               blade, bone, segments=4)
        _bake_last(b, m @ r)


def shield(b: Builder, rig, sx: int, face: str, rim: str, boss: str, round_: bool = True,
           size: float = 1.0) -> None:
    """A shield held on the hand, its face forward (item +Z), like the KayKit shields."""
    m, bone = hand_matrix(rig, sx), f"handslot.{side(sx)}"
    f = m @ Matrix.Translation((0, 0.05, 0.1))
    if round_:
        b.cylinder((0, 0, -0.03), (0, 0, 0.03), 0.36 * size, 0.36 * size, face, bone, segments=10, matrix=f)
        b.cylinder((0, 0, -0.04), (0, 0, 0.0), 0.39 * size, 0.39 * size, rim, bone, segments=10, matrix=f)
        b.sphere((0, 0, 0.05), 0.1 * size, boss, bone, segments=6, rings=4, matrix=f)
    else:
        b.box((0, 0, 0), (0.6 * size, 0.76 * size, 0.06), face, bone, bevel=0.03, matrix=f)
        b.box((0, 0, 0.02), (0.64 * size, 0.1, 0.05), rim, bone, matrix=f)
        b.box((0, 0, 0.02), (0.1, 0.8 * size, 0.05), rim, bone, matrix=f)
        b.sphere((0, 0, 0.05), 0.08, boss, bone, segments=6, rings=4, matrix=f)


def crossbow(b: Builder, rig, sx: int, wood: str, metal: str, size: float = 1.0) -> None:
    m, bone = hand_matrix(rig, sx), f"handslot.{side(sx)}"
    b.box((0, 0.02, 0.2), (0.08, 0.1, 0.7 * size), wood, bone, bevel=0.02, matrix=m)
    b.box((0, 0.04, 0.5 * size), (0.7 * size, 0.05, 0.08), metal, bone, top=1.0, matrix=m)
    b.box((0, -0.08, -0.02), (0.07, 0.18, 0.08), wood, bone, matrix=m)


def gun(b: Builder, rig, sx: int, metal: str, wood: str, length: float = 0.55, bore: float = 0.06,
        flare: float = 0.0) -> None:
    """A pistol (short) or a long gun; `flare` opens the muzzle (a blunderbuss)."""
    m, bone = hand_matrix(rig, sx), f"handslot.{side(sx)}"
    b.box((0, -0.06, -0.02), (0.08, 0.2, 0.1), wood, bone, bevel=0.02, matrix=m)  # grip
    b.box((0, 0.06, 0.08), (0.12, 0.12, 0.3), wood, bone, bevel=0.02, matrix=m)  # body
    b.cylinder((0, 0.08, 0.1), (0, 0.08, length), bore, bore + flare, metal, bone, segments=8, matrix=m)


def blaster(b: Builder, rig, sx: int, body: str, metal: str, glow: str) -> None:
    """A chunky two-handed spark rifle with coils and a glowing muzzle."""
    m, bone = hand_matrix(rig, sx), f"handslot.{side(sx)}"
    b.box((0, -0.06, -0.02), (0.08, 0.2, 0.1), metal, bone, bevel=0.02, matrix=m)
    b.box((0, 0.08, 0.2), (0.16, 0.2, 0.62), body, bone, bevel=0.04, matrix=m)
    b.cylinder((0, 0.1, 0.5), (0, 0.1, 0.85), 0.06, 0.07, metal, bone, segments=8, matrix=m)
    for z in (0.58, 0.68, 0.78):
        b.cylinder((0, 0.1, z), (0, 0.1, z + 0.04), 0.09, 0.09, glow, bone, segments=8, matrix=m)
    b.box((0, 0.2, 0.15), (0.06, 0.1, 0.2), glow, bone, matrix=m)


def gauntlet(b: Builder, sx: int, colour: str, trim: str, size: float = 1.6) -> None:
    """A huge fist (on the hand bone, no item)."""
    s = side(sx)
    b.box((0.83 * sx, 0, ARM_Z), (0.24 * size / 1.6 * 1.3, 0.26 * size / 1.6 * 1.3, 0.26 * size / 1.6 * 1.3),
          colour, f"hand.{s}", bevel=0.05)
    b.cylinder((0.68 * sx, 0, ARM_Z), (0.74 * sx, 0, ARM_Z), 0.16, 0.16, trim, f"lowerarm.{s}")
