"""Dawnhammer, holy knight (Holy Burst, Judgement, Fan of Light, Dominion): white plate with gold trim, a winged helm
with a sun crest, a warhammer and a kite shield with a sun."""

from lib import kit

PAL = kit.palette({
    "plate": 0xD8DCE4, "plate_dark": 0x8C93A3, "gold": 0xE2B54A, "gold_dark": 0xA87F2A, "blue": 0x2F4F9E,
    "leather": 0x5C3D26, "skin": 0xE8B894, "glow": 0xFFF1A8,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "skin")
    kit.helm(b, "plate", "gold")
    kit.wings_head(b, "gold")
    kit.crest(b, "gold_dark", 0.2)
    kit.torso(b, "plate", "leather", "gold")
    b.box((0, -0.28, 1.0), (0.22, 0.04, 0.22), "gold", "chest", bevel=0.03)  # sun on the chest
    kit.apron(b, "blue", "gold", 0.34)
    kit.cape(b, "blue")
    kit.pauldrons(b, "plate", "gold", 1.05)
    kit.arms(b, "plate_dark", "plate", "gold")
    kit.legs(b, "plate_dark", "plate", "gold", knee="gold")
    kit.hammer(b, rig, -1, "plate", "leather", "gold", 0.7, 1.0, glow="glow", tassel="blue")
    kit.shield(b, rig, 1, "blue", "gold", "glow", round_=False, size=1.0, emblem="gold")
    return kit.finish(b, rig, "Dawnhammer", PAL, "1H_Melee_Attack_Chop")
