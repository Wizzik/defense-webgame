"""Sparkshot, gunner (Rocket Fan, Searing Rounds, Quickstep, Beam Swarm): a tinkerer in an orange suit with goggles on
a leather cap, a rocket pack on the back and a chunky spark rifle with glowing coils."""

from lib import kit

PAL = kit.palette({
    "suit": 0xD9782B, "suit_dark": 0x9A4F1C, "leather": 0x5C3D26, "brass": 0xD1A24A, "steel": 0x5D6573,
    "glow": 0x7FE9FF, "skin": 0xE8B894, "lens": 0x3FA9D6, "red": 0xB8342E, "hair": 0x7A3B1E,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "skin")
    kit.hair_cap(b, "leather", 0.25)
    b.box((0, -0.02, 1.86), (0.96, 0.9, 0.12), "brass", "head", bevel=0.03)  # goggle strap
    for sx in (1, -1):
        b.cylinder((0.18 * sx, -0.44, 1.86), (0.18 * sx, -0.52, 1.86), 0.12, 0.12, "brass", "head", segments=8)
        b.cylinder((0.18 * sx, -0.5, 1.86), (0.18 * sx, -0.53, 1.86), 0.09, 0.09, "lens", "head", segments=8)
    kit.torso(b, "suit", "leather", "brass", width=0.68)
    kit.sash(b, "leather")
    kit.rocket_pack(b, "steel", "red")
    kit.arms(b, "suit", "leather", "suit_dark")
    kit.legs(b, "suit_dark", "leather", "brass")
    kit.blaster(b, rig, -1, "suit_dark", "steel", "glow")
    return kit.finish(b, rig, "Sparkshot", PAL, "2H_Ranged_Shoot")
