"""Mistwarden, caster of wards and mist (Soul Burst, Wisp Ward, Mist Surge, Wailing Wave): a pale grey-blue veiled
robe, a high hood, wisps on the shoulders and a lantern staff holding a wisp."""

from lib import kit

PAL = kit.palette({
    "robe": 0x8A9BB0, "robe_dark": 0x4D5A6B, "veil": 0xC6D4E3, "wisp": 0x9EFFF0, "silver": 0xD7DEE8,
    "wood": 0x4A3A2E, "skin": 0xD9C2B0,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "skin", "wisp")
    kit.hood(b, "robe", "robe_dark", peak=0.45)
    kit.hood_face(b, "wisp")
    kit.mask(b, "veil", low=True)
    kit.torso(b, "robe", "robe_dark", "silver", width=0.64)
    kit.robe(b, "robe", "veil", 0.46, 1.3)
    kit.cape(b, "robe_dark", 0.9)
    for sx in (1, -1):
        b.sphere((0.38 * sx, 0.05, 1.42), 0.1, "wisp", f"upperarm.{kit.side(sx)}", segments=6, rings=4)
    kit.arms(b, "robe", "skin")
    kit.wide_sleeves(b, "robe", "veil")
    kit.legs(b, "robe_dark", "robe_dark")
    kit.staff(b, rig, -1, "wood", "silver", "lantern", glow="wisp", length=1.15, tassel="veil")
    kit.book(b, rig, 1, "robe_dark", "veil", "silver", "wisp")
    return kit.finish(b, rig, "Mistwarden", PAL, "Spellcasting")
