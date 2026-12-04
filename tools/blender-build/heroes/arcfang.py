"""Arcfang, sly storm mage (Forking Arc, Storm Canopy, Jolt Strike, Storm Giant): a fox-like trickster with tall ears,
a snout and a bushy tail, a violet coat with lightning trim, a crackling wand and an open book."""

from lib import kit

PAL = kit.palette({
    "fox": 0xE07B2E, "fox_light": 0xF6E6D0, "coat": 0x4A2E8C, "coat_dark": 0x2C1A58, "bolt": 0x9CE8FF,
    "gold": 0xE2B54A, "leather": 0x3B2B45, "wood": 0x4A3A2E, "paper": 0xEDE4CC,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "fox", "black", size=0.86)
    kit.snout(b, "fox_light", "black", 0.26, 0.4)
    kit.beast_ears(b, "fox", "fox_light")
    b.box((0, -0.46, 1.46), (0.6, 0.04, 0.14), "fox_light", "head")  # cheeks
    kit.torso(b, "coat", "gold", "bolt", width=0.62)
    kit.robe(b, "coat", "bolt", 0.4, 1.2)
    kit.tail(b, "fox", "fox_light", 0.4)
    kit.pauldrons(b, "coat_dark", "bolt", 0.75)
    kit.arms(b, "coat", "fox", "bolt")
    kit.legs(b, "coat_dark", "leather")
    kit.wand(b, rig, -1, "wood", "bolt")
    kit.book(b, rig, 1, "coat_dark", "paper", "gold", "bolt")
    return kit.finish(b, rig, "Arcfang", PAL, "Spellcast_Shoot")
