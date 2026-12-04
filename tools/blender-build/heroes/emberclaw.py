"""Emberclaw, molten hunter (Lava Rush, Magma Breath, Molten Growth, Molten Shell): a lizard-like hunter of dark basalt
with glowing magma cracks, a long snout, spines down the back, a stone shell, a tail and two molten ember hands
(Petr, 2026-12-04: ember hands, no crossbow): basalt fists split by magma, glowing claws and burning flames all round."""

from lib import kit
from lib.kit import ARM_Z, side

PAL = kit.palette({
    "basalt": 0x3A3030, "basalt_light": 0x5E4E48, "magma": 0xFF6A1F, "magma_tip": 0xFFC24D, "leather": 0x4A3224,
    "iron": 0x5E6570, "eye": 0xFFE14D,
})


def ember_hand(b, sx: int) -> None:
    """A molten fist: a cracked basalt hand, magma bands on the forearm, glowing claws and a ball of flames."""
    s, hand, arm = side(sx), f"hand.{side(sx)}", f"lowerarm.{side(sx)}"
    for x in (0.56, 0.66):
        b.cylinder((x * sx, 0, ARM_Z), ((x + 0.04) * sx, 0, ARM_Z), 0.13, 0.13, "magma", arm)
    b.box((0.84 * sx, 0, ARM_Z), (0.26, 0.28, 0.28), "basalt_light", hand, bevel=0.05, rounds=2)
    b.box((0.84 * sx, -0.145, ARM_Z), (0.2, 0.02, 0.05), "magma", hand)  # cracks
    b.box((0.8 * sx, -0.145, ARM_Z + 0.06), (0.04, 0.02, 0.14), "magma", hand)
    b.box((0.84 * sx, 0.0, ARM_Z + 0.145), (0.18, 0.12, 0.02), "magma", hand)
    for dz in (-0.08, 0.0, 0.08):  # claws, curving forward and down
        b.tube([((0.94 * sx, -0.06, ARM_Z + dz), 0.04), ((1.02 * sx, -0.14, ARM_Z + dz), 0.03),
                ((1.06 * sx, -0.24, ARM_Z + dz - 0.03), 0.004)], "magma_tip", hand, segments=4)
    b.sphere((0.93 * sx, 0, ARM_Z), 0.15, "magma", hand, segments=8, rings=5)  # the glowing knuckles
    tips = (((1, 0, 0), 0.38, "magma_tip"), ((0.4, 0, 1), 0.26, "magma_tip"), ((0.4, 0, -1), 0.24, "magma"),
            ((0.4, -1, 0), 0.24, "magma"), ((0.4, 1, 0), 0.26, "magma_tip"), ((0.7, 0.7, 0.7), 0.2, "magma"),
            ((0.7, -0.7, -0.7), 0.2, "magma_tip"))
    for (dx, dy, dz), h, c in tips:  # flames all round, so the fist burns in any pose
        n = (dx * dx + dy * dy + dz * dz) ** 0.5
        x0, y0, z0 = 0.95 * sx, 0.0, ARM_Z
        b.cylinder((x0, y0, z0), (x0 + dx / n * h * sx, y0 + dy / n * h, z0 + dz / n * h), 0.08, 0.0, c, hand,
                   segments=5)


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "basalt", "eye", size=0.86)
    kit.snout(b, "basalt_light", "magma", 0.36, 0.44)
    b.box((0, -0.67, 1.42), (0.38, 0.04, 0.04), "magma", "head")  # glowing mouth
    for z in (2.1, 1.95, 1.8):
        b.cylinder((0, 0.1 + (2.1 - z), z), (0, 0.24 + (2.1 - z), z + 0.22), 0.09, 0.0, "magma", "head", segments=4)
    kit.torso(b, "basalt", "leather", "magma", width=0.66)
    b.box((0.1, -0.28, 0.98), (0.06, 0.03, 0.3), "magma", "chest")  # cracks
    b.box((-0.12, -0.28, 0.92), (0.2, 0.03, 0.05), "magma", "chest")
    kit.shell(b, "basalt_light", "magma")
    kit.crystals(b, "magma_tip", "chest", (0, 0.44, 1.28), n=3, size=0.16)
    kit.apron(b, "leather", "iron", 0.3)
    kit.tail(b, "basalt", "magma", 0.05)
    kit.arms(b, "basalt", "basalt_light", "magma", thick=1.15, fist=0.1)  # the fists are the ember hands
    kit.legs(b, "basalt", "basalt_light", "magma")
    for sx in (1, -1):
        ember_hand(b, sx)
    return kit.finish(b, rig, "Emberclaw", PAL, "Spellcast_Shoot")
