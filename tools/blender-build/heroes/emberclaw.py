"""Emberclaw, molten hunter (Lava Rush, Magma Breath, Molten Growth, Molten Shell): a lizard-like hunter of dark basalt
with glowing magma cracks, a long snout, spines down the back, a stone shell, a tail and a heavy crossbow."""

from lib import kit

PAL = kit.palette({
    "basalt": 0x3A3030, "basalt_light": 0x5E4E48, "magma": 0xFF6A1F, "magma_tip": 0xFFC24D, "leather": 0x4A3224,
    "iron": 0x5E6570, "wood": 0x6B4226, "eye": 0xFFE14D,
})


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
    kit.arms(b, "basalt", "basalt_light", "magma")
    kit.claws(b, "magma_tip")
    kit.legs(b, "basalt", "basalt_light", "magma")
    kit.crossbow(b, rig, -1, "wood", "iron", 1.1, bolt="magma")
    return kit.finish(b, rig, "Emberclaw", PAL, "1H_Ranged_Shoot")
