"""Weapons of the hero kit, built in the item frame of a hand slot: +Z along the weapon (forward in the rest pose), +Y
up, the grip at the origin. Flat parts (blades, axe heads, shields) are `plate`s: an outline in the item's X-Z plane
pushed out along Y, with a lighter `edge` plate behind a thicker core so every blade shows a bright cutting edge.

Weapons are drawn bigger than life on purpose, like the KayKit ones: they must read at game distance."""

import math

from mathutils import Matrix, Vector

from .shapes import Builder

Pt = tuple[float, float]

# Petr, 2026-12-04: weapons more striking and showy rather than bigger, at most 20 % bigger: every weapon is scaled
# up 1.2 around its grip; the show comes from glowing runes, sparks around staff tops, gems and ribbons.
SCALE = 1.2


def item(rig, sx: int) -> tuple[Matrix, str]:
    """The item frame and bone of the right (`sx` -1) or left (`sx` 1) hand slot."""
    from .kit import GRIP, side

    slot = rig.data.bones[f"handslot.{side(sx)}"]
    m = slot.matrix_local @ Matrix.Translation((0, slot.length, 0)) @ GRIP @ Matrix.Scale(SCALE, 4)
    return m, f"handslot.{side(sx)}"


def plate(b: Builder, outline: list[Pt], thick: float, colour: str, bone: str, m: Matrix, y: float = 0.0) -> None:
    """A flat prism: `outline` ((x, z) points, counter-clockwise seen from +Y, may be concave) pushed out along Y."""
    front = [b.bm.verts.new(m @ Vector((x, y + thick / 2, z))) for x, z in outline]
    back = [b.bm.verts.new(m @ Vector((x, y - thick / 2, z))) for x, z in outline]
    n = len(outline)
    b.bm.faces.new(front)
    b.bm.faces.new(list(reversed(back)))
    for i in range(n):
        j = (i + 1) % n
        b.bm.faces.new((back[i], back[j], front[j], front[i]))
    b._finish(front + back, colour, bone, smooth=False)


def edged(b: Builder, outline: list[Pt], core: list[Pt], thick: float, colour: str, edge: str, bone: str,
          m: Matrix) -> None:
    """A blade: a thin `edge` plate of the full outline and a thicker core plate of the inner outline."""
    plate(b, outline, thick * 0.45, edge, bone, m)
    plate(b, core, thick, colour, bone, m)


def inset(outline: list[Pt], k: float, cx: float = 0.0, cz: float | None = None) -> list[Pt]:
    """The outline shrunk towards (cx, cz) (its mean when cz is None) by the factor `k`."""
    if cz is None:
        cz = sum(z for _, z in outline) / len(outline)
    return [(cx + (x - cx) * k, cz + (z - cz) * k) for x, z in outline]


def wrap(b: Builder, m: Matrix, bone: str, z0: float, z1: float, r: float, colour: str, band: str,
         n: int = 3) -> None:
    """A wrapped grip: a core with `n` raised bands."""
    b.cylinder((0, 0, z0), (0, 0, z1), r, r, colour, bone, segments=6, matrix=m)
    step = (z1 - z0) / n
    for i in range(n):
        z = z0 + step * (i + 0.5)
        b.cylinder((0, 0, z - step * 0.18), (0, 0, z + step * 0.18), r * 1.25, r * 1.25, band, bone, segments=6,
                   matrix=m)


def gem(b: Builder, m: Matrix, bone: str, at: tuple[float, float, float], size: float, colour: str,
        axis: str = "y") -> None:
    """A cut gem: a flat diamond facing +Y (or `axis` x or z)."""
    x, y, z = at
    rot = {"y": Matrix.Rotation(-math.pi / 2, 4, "X"), "x": Matrix.Rotation(math.pi / 2, 4, "Y"), "z": Matrix()}[axis]
    g = m @ Matrix.Translation((x, y, z)) @ rot @ Matrix.Rotation(math.pi / 4, 4, "Z")
    b.cylinder((0, 0, -size * 0.45), (0, 0, size * 0.45), size, size * 0.6, colour, bone, segments=4, matrix=g)


def ring(b: Builder, m: Matrix, bone: str, z: float, r: float, colour: str, h: float = 0.04) -> None:
    b.cylinder((0, 0, z - h / 2), (0, 0, z + h / 2), r, r, colour, bone, segments=8, matrix=m)


def sparks(b: Builder, m: Matrix, bone: str, z: float, r: float, colour: str, n: int = 6, size: float = 0.045,
           tilt: float = 0.35) -> None:
    """A tilted ring of small floating diamonds around the weapon's axis at height `z` (magic around a staff top)."""
    for i in range(n):
        a = i / n * 2 * math.pi
        x, y = r * math.cos(a), r * math.sin(a)
        gem(b, m, bone, (x, y, z + math.sin(a) * r * tilt), size, colour, axis="z")


def ribbon(b: Builder, m: Matrix, bone: str, z: float, colour: str, length: float = 0.34) -> None:
    """A ribbon tied at height `z` that hangs down (item -Y) and flutters back."""
    b.tube([((0, 0, z), 0.035), ((0.02, -0.1, z - 0.04), 0.04), ((0.05, -0.2, z - 0.12), 0.035),
            ((0.03, -length, z - 0.16), 0.008)], colour, bone, segments=4)
    _bake_last(b, m)
    b.sphere((0, 0, z), 0.045, colour, bone, segments=6, rings=4, matrix=m)


# --- blades ---------------------------------------------------------------------------------------------------------


def sword(b: Builder, rig, sx: int, blade: str, guard: str, grip: str, length: float = 0.8, width: float = 0.14,
          curved: bool = False, gem_c: str | None = None, edge: str = "edge") -> None:
    """A broad sword with a curled guard and a gem, or (`curved`) a curved sabre with a round guard."""
    m, bone = item(rig, sx)
    w, L = width * 1.25, length * 1.15
    if curved:
        pts_out, pts_in = [], []
        n = 6
        for i in range(n + 1):
            t = i / n
            bend = 0.32 * L * t * t
            z = 0.12 + L * t
            half = w * 0.55 * (1 - 0.75 * t * t)
            pts_out.append((bend - half, z))
            pts_in.append((bend + half, z))
        tip = (0.32 * L + w * 0.35, 0.12 + L + w * 0.5)
        outline = pts_out + [tip] + list(reversed(pts_in))
        core = [(x + w * 0.12, z - 0.02) for x, z in pts_out[:-1]] + [(x - w * 0.02, z) for x, z in
                                                                         reversed(pts_in[:-1])]
        edged(b, outline, core, 0.06, blade, edge, bone, m)
        b.cylinder((0, 0, 0.07), (0, 0, 0.11), w * 0.75, w * 0.75, guard, bone, segments=8, matrix=m)  # round guard
        wrap(b, m, bone, -0.24, 0.06, 0.042, grip, guard, 4)
        b.sphere((0, 0, -0.27), 0.05, guard, bone, segments=6, rings=4, matrix=m)
        return
    outline = [(-w / 2, 0.12), (w / 2, 0.12), (w * 0.62, 0.12 + L * 0.55), (w * 0.4, 0.12 + L * 0.88),
               (0, 0.12 + L + w * 0.7), (-w * 0.4, 0.12 + L * 0.88), (-w * 0.62, 0.12 + L * 0.55)]
    core = [(-w * 0.18, 0.14), (w * 0.18, 0.14), (w * 0.2, 0.12 + L * 0.78), (0, 0.12 + L * 0.9),
            (-w * 0.2, 0.12 + L * 0.78)]
    plate(b, outline, 0.045, edge, bone, m)
    plate(b, core, 0.07, blade, bone, m)  # the fuller
    if gem_c:  # a glowing rune line down the fuller
        plate(b, [(-w * 0.06, 0.2), (w * 0.06, 0.2), (w * 0.06, 0.12 + L * 0.72), (-w * 0.06, 0.12 + L * 0.72)], 0.08,
              gem_c, bone, m)
    gw = w * 2.6
    b.box((0, 0, 0.09), (gw, 0.08, 0.07), guard, bone, bevel=0.02, matrix=m)
    for d in (1, -1):  # curled ends
        b.sphere((d * gw / 2, 0, 0.13), 0.055, guard, bone, segments=6, rings=4, matrix=m)
    gem(b, m, bone, (0, 0.05, 0.1), 0.05, gem_c or blade)
    wrap(b, m, bone, -0.2, 0.06, 0.042, grip, guard, 3)
    b.sphere((0, 0, -0.25), 0.065, guard, bone, segments=6, rings=4, matrix=m)  # pommel


def greatsword(b: Builder, rig, sx: int, blade: str, guard: str, grip: str, gem_c: str, edge: str = "edge",
               length: float = 1.3, width: float = 0.3) -> None:
    """A huge two-handed blade with a jagged back and spikes on the guard (ice, rune swords)."""
    m, bone = item(rig, sx)
    w, L = width, length
    outline = [(-w / 2, 0.14), (w / 2, 0.14), (w * 0.55, 0.14 + L * 0.3), (w * 0.42, 0.14 + L * 0.36),
               (w * 0.58, 0.14 + L * 0.62), (w * 0.4, 0.14 + L * 0.7), (w * 0.45, 0.14 + L * 0.86),
               (0, 0.14 + L + w * 0.5), (-w * 0.5, 0.14 + L * 0.86), (-w * 0.55, 0.14 + L * 0.3)]
    edged(b, outline, inset(outline, 0.72, 0, 0.14 + L * 0.5), 0.08, blade, edge, bone, m)
    for z0 in (0.3, 0.55, 0.8):  # rune marks
        plate(b, [(-0.04, 0.14 + L * z0 - 0.05), (0.04, 0.14 + L * z0 - 0.05), (0.06, 0.14 + L * z0 + 0.05),
                  (-0.02, 0.14 + L * z0 + 0.05)], 0.095, gem_c, bone, m)
    b.box((0, 0, 0.1), (w * 2.0, 0.12, 0.1), guard, bone, bevel=0.03, matrix=m)
    for d in (1, -1):
        b.cylinder((d * w * 0.9, 0, 0.12), (d * w * 1.35, 0, 0.32), 0.05, 0.0, guard, bone, segments=4, matrix=m)
    gem(b, m, bone, (0, 0.07, 0.1), 0.07, gem_c)
    wrap(b, m, bone, -0.42, 0.06, 0.045, grip, guard, 4)
    gem(b, m, bone, (0, 0, -0.47), 0.07, gem_c)


def dagger(b: Builder, rig, sx: int, blade: str, grip: str, edge: str = "edge", gem_c: str | None = None) -> None:
    """A curved dagger with a hooked guard."""
    m, bone = item(rig, sx)
    outline = [(-0.045, 0.08), (0.05, 0.08), (0.08, 0.24), (0.07, 0.4), (0.02, 0.54), (-0.07, 0.64), (-0.03, 0.46),
               (-0.04, 0.3)]
    core = [(-0.02, 0.1), (0.03, 0.1), (0.05, 0.24), (0.04, 0.38), (0.0, 0.46), (-0.02, 0.3)]
    edged(b, outline, core, 0.04, blade, edge, bone, m)
    b.box((0, 0, 0.06), (0.24, 0.06, 0.05), grip, bone, bevel=0.015, matrix=m)
    for d in (1, -1):
        b.cylinder((d * 0.12, 0, 0.06), (d * 0.15, 0, 0.14), 0.03, 0.0, grip, bone, segments=4, matrix=m)
    wrap(b, m, bone, -0.12, 0.04, 0.034, grip, edge, 2)
    if gem_c:
        gem(b, m, bone, (0, 0, -0.15), 0.04, gem_c)


def glaive(b: Builder, rig, sx: int, blade: str, grip: str, edge: str = "edge", gem_c: str | None = None) -> None:
    """A moon glaive: three crescent blades around a hub with a gem, held at the hub."""
    m, bone = item(rig, sx)
    crescent = [(0.06, 0.1), (0.22, 0.2), (0.4, 0.26), (0.56, 0.22), (0.66, 0.12), (0.5, 0.17), (0.34, 0.17),
                (0.18, 0.12)]
    core = [(0.1, 0.12), (0.25, 0.18), (0.4, 0.22), (0.54, 0.19), (0.4, 0.18), (0.24, 0.15)]
    for i in range(3):
        r = m @ Matrix.Translation((0, 0, 0.2)) @ Matrix.Rotation(i / 3 * 2 * math.pi, 4, "Y") \
            @ Matrix.Translation((0, 0, -0.2))
        edged(b, crescent, core, 0.05, blade, edge, bone, r @ Matrix.Translation((0, 0, 0.08)))
    b.cylinder((0, -0.05, 0.2), (0, 0.05, 0.2), 0.13, 0.13, grip, bone, segments=8,
               matrix=m @ Matrix.Translation((0, 0, 0.2)) @ Matrix.Rotation(math.pi / 2, 4, "X")
               @ Matrix.Translation((0, 0, -0.2)))
    gem(b, m, bone, (0, 0.06, 0.2), 0.07, gem_c or blade)


def axe(b: Builder, rig, sx: int, head_c: str, haft: str, length: float = 0.7, size: float = 1.0,
        double: bool = False, edge: str = "edge", trim: str | None = None, gem_c: str | None = None,
        tassel: str | None = None) -> None:
    """A bearded axe with a crescent edge, a back spike (single) or a second blade (double) and a spiked top."""
    m, bone = item(rig, sx)
    m = m @ Matrix.Diagonal((-1, 1, 1, 1))  # the edge on the item's -X, like the KayKit axes (else it is upside down)
    L, s = length * 1.1, size * 1.15
    trim = trim or head_c
    wrap(b, m, bone, -0.24, L + 0.02, 0.04, haft, trim, 4)
    b.cylinder((0, 0, L + 0.02), (0, 0, L + 0.18), 0.045, 0.0, trim, bone, segments=4, matrix=m)
    head = [(0.04, L - 0.24 * s), (0.18 * s, L - 0.3 * s), (0.36 * s, L - 0.42 * s), (0.46 * s, L - 0.2 * s),
            (0.48 * s, L + 0.02), (0.44 * s, L + 0.2 * s), (0.32 * s, L + 0.16 * s), (0.18 * s, L + 0.06 * s),
            (0.04, L + 0.06 * s)]
    core = [(0.04, L - 0.18 * s), (0.18 * s, L - 0.22 * s), (0.3 * s, L - 0.28 * s), (0.36 * s, L - 0.1 * s),
            (0.37 * s, L + 0.06 * s), (0.3 * s, L + 0.1 * s), (0.16 * s, L + 0.03 * s), (0.04, L + 0.03 * s)]
    sides = (1, -1) if double else (1,)
    for d in sides:
        f = m @ Matrix.Diagonal((d, 1, 1, 1))
        plate(b, head if d > 0 else list(reversed(head)), 0.05, edge, bone, f)
        plate(b, core if d > 0 else list(reversed(core)), 0.09, head_c, bone, f)
    if not double:
        b.cylinder((-0.04, 0, L - 0.02), (-0.26 * s, 0, L - 0.08), 0.07 * s, 0.0, head_c, bone, segments=4, matrix=m)
    b.box((0, 0, L - 0.06), (0.12, 0.12, 0.24 * s), trim, bone, bevel=0.02, matrix=m)  # socket
    if gem_c:
        gem(b, m, bone, (0.22 * s, 0.05, L - 0.04), 0.06, gem_c)
    if tassel:
        ribbon(b, m, bone, L - 0.24 * s, tassel)


def cleaver(b: Builder, rig, sx: int, blade: str, handle: str, edge: str = "edge", stain: str | None = None) -> None:
    """A butcher's cleaver: a wide slab with a bright edge, a notch, rivets and a stain."""
    m, bone = item(rig, sx)
    m = m @ Matrix.Diagonal((-1, 1, 1, 1))  # the edge on the item's -X, like an axe
    outline = [(-0.06, 0.1), (0.08, 0.06), (0.46, 0.08), (0.5, 0.74), (0.32, 0.8), (0.3, 0.72), (0.2, 0.74),
               (-0.06, 0.72)]
    plate(b, outline, 0.045, edge, bone, m)
    plate(b, [(-0.06, 0.1), (0.38, 0.1), (0.4, 0.7), (-0.06, 0.7)], 0.07, blade, bone, m)
    for z in (0.18, 0.3):
        b.cylinder((0.0, -0.05, z), (0.0, 0.05, z), 0.025, 0.025, handle, bone, segments=4,
                   matrix=m @ Matrix.Translation((0, 0, z)) @ Matrix.Rotation(math.pi / 2, 4, "X")
                   @ Matrix.Translation((0, 0, -z)))
    if stain:
        plate(b, [(0.12, 0.4), (0.3, 0.46), (0.26, 0.6), (0.14, 0.56)], 0.075, stain, bone, m)
    wrap(b, m, bone, -0.2, 0.1, 0.045, handle, blade, 3)


def hammer(b: Builder, rig, sx: int, head_c: str, haft: str, trim: str, length: float = 0.75,
           size: float = 1.0, glow: str | None = None, tassel: str | None = None) -> None:
    """A banded war hammer: a big head with glowing faces, corner studs and a top spike."""
    m, bone = item(rig, sx)
    L, s = length * 1.1, size * 1.2
    wrap(b, m, bone, -0.26, L, 0.042, haft, trim, 4)
    b.box((0, 0, L), (0.52 * s, 0.3 * s, 0.3 * s), head_c, bone, bevel=0.05, rounds=2, matrix=m)
    for d in (1, -1):
        b.box((d * 0.2 * s, 0, L), (0.05, 0.33 * s, 0.33 * s), trim, bone, bevel=0.01, matrix=m)  # bands
        b.box((d * 0.265 * s, 0, L), (0.03, 0.2 * s, 0.2 * s), glow or trim, bone, matrix=m)  # faces
    b.box((0, 0, L), (0.12, 0.33 * s, 0.33 * s), trim, bone, matrix=m)
    b.cylinder((0, 0, L + 0.15 * s), (0, 0, L + 0.36 * s), 0.07 * s, 0.0, trim, bone, segments=4, matrix=m)
    b.sphere((0, 0, -0.29), 0.06, trim, bone, segments=6, rings=4, matrix=m)
    if tassel:
        ribbon(b, m, bone, L - 0.2 * s, tassel)


# --- casters --------------------------------------------------------------------------------------------------------


def staff(b: Builder, rig, sx: int, wood: str, top: str, kind: str = "orb", glow: str | None = None,
          length: float = 1.2, tassel: str | None = None) -> None:
    """A staff with wraps and a top: `orb` (held in three claws), `skull`, `crystal` (floating in a fork), `crook`,
    `trident`, `sun`, `lantern`, `antlers` or `serpent`."""
    m, bone = item(rig, sx)
    t = length * 0.9  # the shaft stays about as long as before the scale-up; the top grows
    g = glow or top
    b.cylinder((0, 0, -0.48), (0, 0, t), 0.042, 0.036, wood, bone, segments=6, matrix=m)
    for z in (-0.05, 0.12):
        ring(b, m, bone, z, 0.052, top)
    b.cylinder((0, 0, -0.54), (0, 0, -0.48), 0.02, 0.05, top, bone, segments=6, matrix=m)  # foot cap
    ring(b, m, bone, t - 0.06, 0.06, top, 0.06)
    if tassel:
        ribbon(b, m, bone, t - 0.1, tassel, 0.4)
    if kind in ("orb", "crystal", "sun", "antlers", "skull"):
        sparks(b, m, bone, t + 0.2, 0.3, g, n=6, size=0.065)
    if kind == "orb":
        for i in range(3):
            a = i / 3 * 2 * math.pi
            r = m @ Matrix.Rotation(a, 4, "Z")
            b.tube([((0.04, 0, t - 0.04), 0.03), ((0.15, 0, t + 0.12), 0.026), ((0.12, 0, t + 0.3), 0.018),
                    ((0.04, 0, t + 0.36), 0.004)], top, bone, segments=4)
            _bake_last(b, r)
        b.sphere((0, 0, t + 0.2), 0.16, g, bone, segments=8, rings=6, matrix=m)
    elif kind == "skull":
        b.box((0, 0, t + 0.16), (0.26, 0.28, 0.26), top, bone, bevel=0.06, rounds=2, matrix=m)
        b.box((0, 0.04, t + 0.03), (0.17, 0.2, 0.09), top, bone, bevel=0.02, matrix=m)  # jaw
        for d in (1, -1):
            b.box((0.065 * d, 0.13, t + 0.18), (0.07, 0.04, 0.07), g, bone, matrix=m)
            b.tube([((0.12 * d, 0, t + 0.24), 0.04), ((0.22 * d, -0.02, t + 0.34), 0.03),
                    ((0.24 * d, -0.06, t + 0.46), 0.004)], top, bone, segments=4)  # horns
            _bake_last(b, m)
    elif kind == "crystal":
        for d in (1, -1):
            b.tube([((0.03 * d, 0, t - 0.04), 0.03), ((0.16 * d, 0, t + 0.12), 0.025),
                    ((0.12 * d, 0, t + 0.36), 0.004)], top, bone, segments=4)
            _bake_last(b, m)
        c = m @ Matrix.Translation((0, 0, t + 0.24))
        b.cylinder((0, 0, 0), (0, 0, 0.26), 0.11, 0.0, g, bone, segments=5, matrix=c)
        b.cylinder((0, 0, 0), (0, 0, -0.14), 0.11, 0.0, g, bone, segments=5, matrix=c)
        for d in (1, -1):
            b.cylinder((0.2 * d, 0, 0.06), (0.24 * d, 0, 0.2), 0.04, 0.0, g, bone, segments=4, matrix=c)
    elif kind == "crook":
        b.tube([((0, 0, t), 0.042), ((0, 0.14, t + 0.18), 0.04), ((0, 0.3, t + 0.12), 0.036),
                ((0, 0.32, t - 0.04), 0.03)], top, bone, segments=6)
        _bake_last(b, m)
        b.sphere((0, 0.32, t - 0.12), 0.08, g, bone, segments=6, rings=4, matrix=m)
    elif kind == "trident":
        b.box((0, 0, t + 0.03), (0.4, 0.07, 0.07), top, bone, bevel=0.02, matrix=m)
        for d in (-1, 0, 1):
            h, x = (0.44 if d == 0 else 0.32), 0.17 * d
            plate(b, [(x - 0.035, t + 0.04), (x + 0.035, t + 0.04), (x + 0.03, t + h * 0.72), (x + 0.075, t + h * 0.66),
                      (x, t + h), (x - 0.075, t + h * 0.66), (x - 0.03, t + h * 0.72)], 0.05, top, bone, m)
        gem(b, m, bone, (0, 0.05, t + 0.03), 0.05, g)
    elif kind == "sun":
        c = m @ Matrix.Translation((0, 0, t + 0.22)) @ Matrix.Rotation(math.pi / 2, 4, "X")
        b.cylinder((0, 0, -0.03), (0, 0, 0.03), 0.17, 0.17, top, bone, segments=10, matrix=c)
        for i in range(8):
            a = i / 8 * 2 * math.pi
            ca, sa = math.cos(a), math.sin(a)
            b.cylinder((ca * 0.15, sa * 0.15, 0), (ca * 0.3, sa * 0.3, 0), 0.05, 0.0, top, bone, segments=4,
                       matrix=c)
        b.sphere((0, 0, 0), 0.11, g, bone, segments=6, rings=4, matrix=c)
    elif kind == "lantern":
        b.tube([((0, 0, t), 0.035), ((0, 0.14, t + 0.12), 0.032), ((0, 0.3, t + 0.06), 0.028)], top, bone,
               segments=5)
        _bake_last(b, m)
        b.box((0, 0.3, t - 0.13), (0.2, 0.2, 0.26), g, bone, bevel=0.04, matrix=m)
        b.box((0, 0.3, t), (0.24, 0.24, 0.05), top, bone, bevel=0.01, matrix=m)
        b.box((0, 0.3, t - 0.27), (0.24, 0.24, 0.05), top, bone, bevel=0.01, matrix=m)
        b.cylinder((0, 0.3, t + 0.02), (0, 0.3, t + 0.12), 0.06, 0.0, top, bone, segments=4, matrix=m)
    elif kind == "antlers":
        for d in (1, -1):
            b.tube([((0, 0, t - 0.05), 0.042), ((0.14 * d, 0, t + 0.12), 0.036), ((0.24 * d, 0, t + 0.32), 0.022),
                    ((0.22 * d, 0, t + 0.46), 0.004)], top, bone, segments=4)
            _bake_last(b, m)
            b.tube([((0.18 * d, 0, t + 0.2), 0.025), ((0.32 * d, 0, t + 0.24), 0.016),
                    ((0.38 * d, 0, t + 0.34), 0.003)], top, bone, segments=4)
            _bake_last(b, m)
        b.sphere((0, 0, t + 0.2), 0.1, g, bone, segments=6, rings=4, matrix=m)
        for z, d in ((t + 0.36, 1), (t + 0.05, -1)):
            b.cylinder((0.02 * d, 0, z), (0.1 * d, 0, z - 0.1), 0.03, 0.0, g, bone, segments=4, matrix=m)  # sparks
    elif kind == "serpent":
        b.tube([((0.06, 0, t - 0.4), 0.05), ((-0.08, 0, t - 0.26), 0.055), ((0.08, 0, t - 0.1), 0.055),
                ((0.0, 0, t + 0.06), 0.055), ((0.0, 0.1, t + 0.2), 0.045)], top, bone, segments=6)
        _bake_last(b, m)
        b.box((0, 0.14, t + 0.22), (0.16, 0.2, 0.1), top, bone, bevel=0.03, matrix=m)
        for d in (1, -1):
            b.box((0.05 * d, 0.2, t + 0.27), (0.04, 0.04, 0.03), g, bone, matrix=m)
        b.box((0, 0.27, t + 0.2), (0.03, 0.08, 0.015), "edge", bone, matrix=m)  # tongue
    else:
        raise ValueError(kind)


def wand(b: Builder, rig, sx: int, wood: str, tip: str) -> None:
    """A wand with a spiral of rings, a guard and a crystal tip."""
    m, bone = item(rig, sx)
    b.cylinder((0, 0, -0.14), (0, 0, 0.5), 0.036, 0.024, wood, bone, segments=6, matrix=m)
    for i, z in enumerate((0.16, 0.26, 0.36)):
        ring(b, m, bone, z, 0.04 - i * 0.004, tip, 0.03)
    b.box((0, 0, 0.04), (0.14, 0.05, 0.04), tip, bone, matrix=m)
    b.sphere((0, 0, -0.16), 0.045, tip, bone, segments=6, rings=4, matrix=m)
    c = m @ Matrix.Translation((0, 0, 0.5))
    b.cylinder((0, 0, 0), (0, 0, 0.22), 0.07, 0.0, tip, bone, segments=4, matrix=c)
    b.cylinder((0, 0, 0), (0, 0, -0.07), 0.07, 0.0, tip, bone, segments=4, matrix=c)


def book(b: Builder, rig, sx: int, cover: str, pages: str = "white", trim: str | None = None,
         gem_c: str | None = None) -> None:
    """A thick tome: pages, a cover with metal corners and clasp, a gem and a bookmark ribbon."""
    m, bone = item(rig, sx)
    trim = trim or "edge"
    b.box((0, 0.05, 0.14), (0.36, 0.16, 0.44), cover, bone, bevel=0.025, matrix=m)
    b.box((0.02, 0.05, 0.14), (0.34, 0.17, 0.4), pages, bone, matrix=m @ Matrix.Translation((0.01, 0, 0)))
    for dx in (1, -1):
        for dz in (1, -1):
            b.box((0.15 * dx, 0.05, 0.14 + 0.19 * dz), (0.08, 0.18, 0.08), trim, bone, matrix=m)
    b.box((0.19, 0.05, 0.14), (0.04, 0.12, 0.1), trim, bone, matrix=m)  # clasp
    gem(b, m, bone, (0, 0.14, 0.14), 0.06, gem_c or trim)
    b.box((-0.05, 0.05, -0.12), (0.04, 0.02, 0.14), "black", bone, matrix=m)  # ribbon


def orb(b: Builder, rig, sx: int, colour: str, rim: str) -> None:
    """An orb floating over the open hand."""
    m, bone = item(rig, sx)
    b.sphere((0, 0.2, 0.08), 0.13, colour, bone, segments=8, rings=5, matrix=m)
    b.cylinder((0, 0.04, 0.08), (0, 0.07, 0.08), 0.1, 0.1, rim, bone, segments=8, matrix=m)


def shield(b: Builder, rig, sx: int, face: str, rim: str, boss: str, round_: bool = True,
           size: float = 1.0, emblem: str | None = None) -> None:
    """A shield held on the hand, its face forward (item +Z): round with a studded rim, or a kite with a cross."""
    m, bone = item(rig, sx)
    f = m @ Matrix.Translation((0, 0.05, 0.1))
    s = size * 1.1
    if round_:
        b.cylinder((0, 0, -0.03), (0, 0, 0.03), 0.36 * s, 0.36 * s, face, bone, segments=12, matrix=f)
        b.cylinder((0, 0, -0.045), (0, 0, 0.0), 0.4 * s, 0.4 * s, rim, bone, segments=12, matrix=f)
        for i in range(8):
            a = i / 8 * 2 * math.pi
            b.sphere((0.33 * s * math.cos(a), 0.33 * s * math.sin(a), 0.035), 0.035, rim, bone, segments=4,
                     rings=3, matrix=f)
        if emblem:
            for a in (0, math.pi / 2):
                b.box((0, 0, 0.035), (0.5 * s, 0.07, 0.02), emblem, bone, matrix=f @ Matrix.Rotation(a, 4, "Z"))
        b.sphere((0, 0, 0.05), 0.11 * s, boss, bone, segments=8, rings=4, cut_below=0.0, matrix=f)
    else:
        kite = [(-0.32 * s, 0.34 * s), (0.32 * s, 0.34 * s), (0.3 * s, -0.06 * s), (0.0, -0.5 * s),
                (-0.3 * s, -0.06 * s)]
        q = f @ Matrix.Rotation(-math.pi / 2, 4, "X")  # outline (x, z) -> the face plane, plate y -> item -Z
        plate(b, [(x * 1.12, z * 1.1 + 0.01) for x, z in kite], 0.05, rim, bone, q, y=0.03)
        plate(b, kite, 0.08, face, bone, q)
        e = emblem or rim
        plate(b, [(-0.045, 0.26 * s), (0.045, 0.26 * s), (0.045, -0.38 * s), (-0.045, -0.38 * s)], 0.06, e, bone,
              q, y=-0.03)
        plate(b, [(-0.22 * s, 0.11), (0.22 * s, 0.11), (0.22 * s, 0.02), (-0.22 * s, 0.02)], 0.06, e, bone, q,
              y=-0.03)
        gem(b, f, bone, (0, 0.065, 0.07), 0.07, boss, axis="z")


# --- ranged and fists -------------------------------------------------------------------------------------------------


def crossbow(b: Builder, rig, sx: int, wood: str, metal: str, size: float = 1.0, bolt: str | None = None) -> None:
    """A crossbow with recurved limbs, a string and a loaded bolt."""
    m, bone = item(rig, sx)
    s = size * 1.1
    b.box((0, 0.02, 0.22 * s), (0.09, 0.11, 0.74 * s), wood, bone, bevel=0.025, matrix=m)
    b.box((0, -0.08, -0.04), (0.08, 0.2, 0.09), wood, bone, bevel=0.02, matrix=m)  # grip
    z = 0.52 * s
    for d in (1, -1):
        b.tube([((0.02 * d, 0.05, z), 0.04), ((0.2 * d, 0.05, z + 0.02), 0.035), ((0.36 * d, 0.05, z - 0.06), 0.03),
                ((0.44 * d, 0.05, z - 0.02), 0.02)], metal, bone, segments=4)
        _bake_last(b, m)
    b.box((0, 0.05, z - 0.14), (0.86 * s, 0.015, 0.015), "white", bone, matrix=m)  # string
    b.cylinder((0, 0.1, z - 0.16), (0, 0.1, z + 0.14), 0.016, 0.016, wood, bone, segments=4, matrix=m)  # bolt
    b.cylinder((0, 0.1, z + 0.14), (0, 0.1, z + 0.24), 0.04, 0.0, bolt or metal, bone, segments=4, matrix=m)
    ring(b, m, bone, z, 0.07, metal, 0.06)


def gun(b: Builder, rig, sx: int, metal: str, wood: str, length: float = 0.55, bore: float = 0.06,
        flare: float = 0.0, brass: str | None = None) -> None:
    """A revolver: a curved grip, a drum, brass bands and a muzzle ring (`flare` opens a blunderbuss)."""
    m, bone = item(rig, sx)
    brass = brass or metal
    b.box((0, -0.08, -0.04), (0.09, 0.22, 0.11), wood, bone, bevel=0.03, matrix=m @ Matrix.Rotation(-0.35, 4, "X"))
    b.box((0, 0.06, 0.06), (0.1, 0.13, 0.22), metal, bone, bevel=0.02, matrix=m)  # frame
    b.cylinder((0, 0.08, 0.12), (0, 0.08, 0.26), 0.085, 0.085, brass, bone, segments=6, matrix=m)  # drum
    b.cylinder((0, 0.1, 0.2), (0, 0.1, length * 1.1), bore, bore + flare, metal, bone, segments=8, matrix=m)
    ring(b, m, bone, length * 1.1 - 0.02, bore + flare + 0.02, brass, 0.05)
    b.box((0, 0.16, length * 1.05), (0.02, 0.04, 0.04), brass, bone, matrix=m)  # sight
    b.box((0, 0.14, -0.02), (0.03, 0.08, 0.05), metal, bone, matrix=m)  # hammer
    b.box((0, -0.02, 0.06), (0.025, 0.06, 0.08), metal, bone, matrix=m)  # trigger guard


def blaster(b: Builder, rig, sx: int, body: str, metal: str, glow: str) -> None:
    """A chunky two-handed spark rifle: a tank, cooling fins, glowing coils and a forked muzzle."""
    m, bone = item(rig, sx)
    b.box((0, -0.06, -0.02), (0.09, 0.22, 0.11), metal, bone, bevel=0.02, matrix=m)
    b.box((0, 0.08, 0.22), (0.18, 0.22, 0.66), body, bone, bevel=0.05, rounds=2, matrix=m)
    b.cylinder((0, 0.22, 0.02), (0, 0.22, 0.36), 0.07, 0.07, glow, bone, segments=8, matrix=m)  # tank
    for z in (0.06, 0.32):
        ring(b, m, bone, z, 0.08, metal, 0.03)
    b.cylinder((0, 0.1, 0.52), (0, 0.1, 0.92), 0.06, 0.075, metal, bone, segments=8, matrix=m)
    for z in (0.58, 0.68, 0.78):
        ring(b, m, bone, z, 0.1, glow, 0.04)
    for d in (1, -1):
        b.box((0.13 * d, 0.08, 0.24), (0.08, 0.04, 0.4), metal, bone, matrix=m)  # fins
        b.cylinder((0.05 * d, 0.1, 0.9), (0.06 * d, 0.1, 1.02), 0.03, 0.0, metal, bone, segments=4, matrix=m)
    b.sphere((0, 0.1, 0.96), 0.05, glow, bone, segments=6, rings=4, matrix=m)


def gauntlet(b: Builder, sx: int, colour: str, trim: str, size: float = 1.6, spike: str | None = None) -> None:
    """A huge fist (on the hand bone) with a knuckle plate and spikes."""
    from .kit import ARM_Z, side

    s = side(sx)
    k = size / 1.6 * 1.3
    b.box((0.83 * sx, 0, ARM_Z), (0.24 * k, 0.26 * k, 0.26 * k), colour, f"hand.{s}", bevel=0.05, rounds=2)
    b.box((0.83 * sx, -0.15 * k, ARM_Z), (0.2 * k, 0.06, 0.28 * k), trim, f"hand.{s}", bevel=0.02)
    for dz in (-0.09, 0.0, 0.09):
        b.cylinder((0.83 * sx, -0.17 * k, ARM_Z + dz * k), (0.83 * sx, -0.3 * k, ARM_Z + dz * k), 0.04, 0.0,
                   spike or trim, f"hand.{s}", segments=4)
    b.cylinder((0.66 * sx, 0, ARM_Z), (0.74 * sx, 0, ARM_Z), 0.17, 0.17, trim, f"lowerarm.{s}")


def _bake_last(b: Builder, m: Matrix) -> None:
    """Moves the shape built last (a `tube`, which has no `matrix` argument) into the item frame `m`."""
    import bmesh

    verts = [v for v in b.bm.verts if v[b.shape] == b.shapes]
    bmesh.ops.transform(b.bm, matrix=m, verts=verts)
