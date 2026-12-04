"""Frostweaver, frost mage (Frost Slice, Frost Slap, Chill Field, Ice Fall): an ice-blue robe with white fur trim, a
tall hat tipped with an ice crystal, ice shards on the shoulders, a crystal wand and a frosted spellbook."""

from lib import kit

PAL = kit.palette({
    "robe": 0x3D8DC4, "robe_dark": 0x245E8C, "fur": 0xEEF4F8, "ice": 0xA8E9FF, "ice_dark": 0x6CC3E8,
    "silver": 0xC9D3E6, "skin": 0xE8C2A8, "hair": 0xDDE8F0, "wood": 0x4A3A2E,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "skin", "robe_dark")
    kit.hair_cap(b, "hair", 0.4)
    kit.wizard_hat(b, "robe", "fur", 0.85, 0.2)
    kit.crystals(b, "ice", "head", (0, 0.36, 3.02), n=1, size=0.16)
    kit.torso(b, "robe", "fur", "ice", width=0.64)
    kit.robe(b, "robe", "fur", 0.46, 1.3)
    kit.cape(b, "robe_dark", 0.9)
    for sx in (1, -1):
        kit.crystals(b, "ice", f"upperarm.{kit.side(sx)}", (0.38 * sx, 0.0, 1.2), n=3, size=0.17)
    kit.arms(b, "robe", "skin")
    kit.wide_sleeves(b, "robe", "fur")
    kit.legs(b, "robe_dark", "fur")
    kit.wand(b, rig, -1, "silver", "ice")
    kit.book(b, rig, 1, "ice_dark", "fur", "silver", "ice")
    return kit.finish(b, rig, "Frostweaver", PAL, "Spellcast_Shoot")
