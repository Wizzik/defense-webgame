"""Skyweaver, storm mage of the sky (Tempest Bolt, Seraph Hymn, Soothing Aura, Phoenix Flock): white feathered wings
on the back and the head, a sky-blue robe with gold, a tall hat and a staff with a crystal and a spellbook."""

from lib import kit

PAL = kit.palette({
    "robe": 0x6FA8DC, "robe_dark": 0x3F6FA8, "feather": 0xF6F2E8, "feather_tip": 0xF2A23A, "gold": 0xE2B54A,
    "crystal": 0xC9F2FF, "skin": 0xE8C2A8, "hair": 0x3A2A55, "wood": 0x5C3D26,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "skin", "robe_dark")
    kit.hair_cap(b, "hair", 0.45)
    kit.wizard_hat(b, "robe", "gold", 0.7, 0.15)
    kit.wings_head(b, "feather")
    kit.torso(b, "robe", "gold", "crystal", width=0.62)
    kit.robe(b, "robe", "gold", 0.46, 1.3)
    kit.wings_back(b, "feather", "feather_tip")
    kit.arms(b, "robe", "skin")
    kit.wide_sleeves(b, "robe", "feather")
    kit.legs(b, "robe_dark", "gold")
    kit.staff(b, rig, -1, "wood", "gold", "crystal", glow="crystal", length=1.15, tassel="feather_tip")
    kit.book(b, rig, 1, "robe_dark", "feather", "gold", "crystal")
    return kit.finish(b, rig, "Skyweaver", PAL, "Spellcast_Raise")
