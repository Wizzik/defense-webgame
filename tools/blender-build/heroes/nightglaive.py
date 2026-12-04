"""Nightglaive, ranged hunter of the night (Falling Stars, Hunter's Focus, Swift Pace, Shadow Sisters): a violet hood
with long pointed ears, silver moon marks, a quiver and a three-bladed moon glaive."""

from lib import kit

PAL = kit.palette({
    "violet": 0x4B2E83, "violet_dark": 0x2A1A4F, "silver": 0xC9D3E6, "teal": 0x4FB7B3, "skin": 0x9C8FD6,
    "leather": 0x3B2B45, "glow": 0xB8F4FF,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "skin", "glow")
    kit.hair_cap(b, "silver")
    kit.ears(b, "skin")
    b.box((0, -0.43, 1.94), (0.14, 0.04, 0.14), "silver", "head", matrix=None)  # moon mark
    kit.torso(b, "violet", "leather", "silver", width=0.64)
    kit.sash(b, "teal")
    kit.apron(b, "violet_dark", "silver", 0.38)
    kit.cape(b, "violet_dark", 0.8, 0.56)
    kit.quiver(b, "leather", "teal")
    kit.pauldrons(b, "silver", "violet_dark", 0.8)
    kit.arms(b, "violet_dark", "skin", "silver")
    kit.legs(b, "violet_dark", "leather", "silver")
    kit.glaive(b, rig, -1, "silver", "leather", gem_c="glow")
    return kit.finish(b, rig, "Nightglaive", PAL, "Throw")
