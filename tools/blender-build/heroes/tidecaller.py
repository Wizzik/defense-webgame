"""Tidecaller, tide mage (Crushing Wave, Stunning Tide, Riptide, Drowned Lake): sea-blue skin, a fin crest and a coral
crown, a robe like a breaking wave with foam trim, shell pauldrons and a trident staff."""

from lib import kit

PAL = kit.palette({
    "skin": 0x5BA7C7, "skin_dark": 0x3A7896, "robe": 0x1F4E8C, "robe_dark": 0x143566, "foam": 0xDFF6FA,
    "coral": 0xE8735A, "shell": 0xF0D9B5, "gold": 0xD9B04A, "wood": 0x4A3A2E,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "skin", "foam")
    kit.crest(b, "skin_dark", 0.34)
    kit.crown(b, "coral", "foam", spikes=5, radius=0.44, z=2.02)
    for sx in (1, -1):  # fins in place of ears
        b.box((0.47 * sx, 0.05, 1.7), (0.06, 0.3, 0.32), "skin_dark", "head", top=0.4)
    kit.torso(b, "robe", "gold", "foam", width=0.64)
    kit.robe(b, "robe", "foam", 0.46, 1.3)
    kit.cape(b, "robe_dark", 0.9)
    kit.pauldrons(b, "shell", "coral", 0.85)
    kit.arms(b, "robe", "skin")
    kit.wide_sleeves(b, "robe", "foam")
    kit.legs(b, "robe_dark", "skin_dark")
    kit.staff(b, rig, -1, "wood", "gold", "trident", glow="foam", length=1.15, tassel="coral")
    return kit.finish(b, rig, "Tidecaller", PAL, "Spellcast_Shoot")
