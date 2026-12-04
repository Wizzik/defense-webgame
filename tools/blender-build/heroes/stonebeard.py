"""Stonebeard, mountain fighter (Hammer Wave, Rolling Thunder, Skull Crack, Titan Form): a stout mountain dwarf with a
huge braided grey beard, a horned iron helm, a fur collar, a round shield and a stone-headed hammer."""

from lib import kit

PAL = kit.palette({
    "beard": 0x9A9690, "beard_dark": 0x6E6A64, "iron": 0x5E6570, "iron_light": 0x9AA3AF, "fur": 0x7A5A3A,
    "leather": 0x4A3224, "wood": 0x7A4E2A, "skin": 0xDCA680, "gold": 0xD1A24A, "rune": 0x6FD0FF,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "skin", size=0.9)
    kit.helm(b, "iron", "gold")
    kit.horns(b, "white", "beard_dark", spread=0.85, up=0.7)
    kit.beard(b, "beard", 0.55)
    kit.torso(b, "iron", "leather", "gold", width=0.82)
    kit.fur_shoulders(b, "fur")
    kit.apron(b, "leather", "gold", 0.3)
    kit.arms(b, "leather", "skin", "iron", thick=1.25, fist=1.15)
    kit.legs(b, "leather", "iron", "gold", thick=1.2)
    kit.hammer(b, rig, -1, "iron_light", "wood", "gold", length=0.6, size=1.05, glow="rune", tassel="beard")
    kit.shield(b, rig, 1, "wood", "iron", "gold", round_=True, size=1.0, emblem="iron")
    return kit.finish(b, rig, "Stonebeard", PAL, "1H_Melee_Attack_Chop")
