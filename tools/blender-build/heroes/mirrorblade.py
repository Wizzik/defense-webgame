"""Mirrorblade, blade dancer (Twin Shades, Flash Cut, Shuriken Lane, Steel Cyclone): a slim dancer in a mirror-silver
mask, a teal scarf, shuriken on the back and two short shining blades."""

from lib import kit

PAL = kit.palette({
    "cloth": 0x24323A, "cloth_dark": 0x161E24, "mirror": 0xDDE6EE, "steel": 0x9AA6B3, "teal": 0x3BC4B0,
    "teal_dark": 0x23857A, "skin": 0xD9B08C, "hair": 0xEDEFF2, "leather": 0x3A2E2A,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "skin")
    kit.hair_cap(b, "hair", 0.3)
    kit.braid(b, "hair")
    b.box((0, -0.45, 1.66), (0.84, 0.05, 0.5), "mirror", "head", bevel=0.06)  # mirror mask
    for sx in (1, -1):
        b.box((0.17 * sx, -0.48, 1.7), (0.16, 0.03, 0.05), "black", "head")
    kit.torso(b, "cloth", "teal", "mirror", width=0.62)
    kit.scarf(b, "teal")
    for x in (-0.16, 0.16):  # shuriken on the back
        b.cylinder((x, 0.29, 1.02), (x, 0.33, 1.02), 0.16, 0.16, "steel", "chest", segments=4)
    kit.apron(b, "teal_dark", "mirror", 0.34)
    kit.arms(b, "cloth", "leather", "teal")
    kit.legs(b, "cloth", "cloth_dark", "teal")
    kit.dagger(b, rig, -1, "steel", "leather", edge="mirror", gem_c="teal")
    kit.dagger(b, rig, 1, "steel", "leather", edge="mirror", gem_c="teal")
    return kit.finish(b, rig, "Mirrorblade", PAL, "Dualwield_Melee_Attack_Slice")
