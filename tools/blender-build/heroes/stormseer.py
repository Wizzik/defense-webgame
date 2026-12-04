"""Stormseer, storm shaman (Spirit Pack, Squall, Dread Call, Last Rites): a wolf pelt worn as a hood with ears and a
snout, a grey fur cloak, blue lightning paint, bone charms and a staff with antlers holding a storm spark."""

from lib import kit

PAL = kit.palette({
    "wolf": 0x8F959E, "wolf_dark": 0x5A5F68, "inner": 0xD9B8A8, "cloth": 0x2E3F6E, "cloth_dark": 0x1C2848,
    "bolt": 0x8FD8FF, "bone": 0xE4DCC0, "skin": 0xD9A882, "wood": 0x4A3A2E,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "skin", "bolt")
    kit.hair_cap(b, "wolf", 0.5)
    kit.beast_ears(b, "wolf", "inner")
    b.box((0, -0.42, 2.08), (0.44, 0.34, 0.2), "wolf", "head", bevel=0.05)  # the pelt's snout over the brow
    b.box((0, -0.61, 2.1), (0.14, 0.06, 0.08), "black", "head")
    b.box((0.3, -0.44, 1.56), (0.06, 0.04, 0.2), "bolt", "head")  # paint
    kit.torso(b, "cloth", "wolf_dark", "bone", width=0.64)
    b.box((0, -0.27, 1.14), (0.46, 0.06, 0.08), "bone", "chest")
    kit.robe(b, "cloth", "bolt", 0.4, 1.2)
    kit.cape(b, "wolf_dark", 0.9, 0.7)
    kit.fur_shoulders(b, "wolf")
    kit.arms(b, "cloth", "skin", "wolf")
    kit.legs(b, "cloth_dark", "wolf_dark")
    kit.staff(b, rig, -1, "wood", "bone", "antlers", glow="bolt", length=1.15, tassel="cloth")
    return kit.finish(b, rig, "Stormseer", PAL, "Spellcasting")
