"""Thunderhoof, earth-shaking brawler (Ground Surge, Hoofstomp, Long March, Aftershock): a bull-headed giant with big
horns, a nose ring, brown fur, hooves, a war-paint strap and a two-handed stone maul."""

from lib import kit

PAL = kit.palette({
    "fur": 0x7A4E2E, "fur_dark": 0x4E301B, "muzzle": 0xC9A27E, "horn": 0xECE2C6, "horn_tip": 0x8F7F5E,
    "stone": 0x8C8A84, "stone_dark": 0x5E5C58, "leather": 0x3E2A1C, "paint": 0x3FA0D8, "gold": 0xD1A24A,
    "hoof": 0x2E2620,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "fur", "black", size=0.9)
    kit.snout(b, "muzzle", "black", 0.26, 0.56)
    b.cylinder((0, -0.76, 1.42), (0, -0.74, 1.46), 0.09, 0.09, "gold", "head", segments=8)  # nose ring
    kit.horns(b, "horn", "horn_tip", spread=1.15, up=1.0)
    b.box((0, -0.46, 1.84), (0.5, 0.04, 0.08), "paint", "head")
    kit.torso(b, "fur", "leather", "gold", width=0.8)
    kit.sash(b, "paint")
    kit.apron(b, "leather", "gold", 0.34)
    kit.fur_shoulders(b, "fur_dark")
    kit.arms(b, "fur", "fur_dark", "leather", thick=1.3, fist=1.2)
    kit.legs(b, "fur_dark", "hoof", thick=1.2, hoof=True)
    kit.hammer(b, rig, -1, "stone", "leather", "gold", length=0.9, size=1.25, glow="paint", tassel="paint")
    return kit.finish(b, rig, "Thunderhoof", PAL, "2H_Melee_Attack_Chop")
