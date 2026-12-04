"""Galestrider, storm walker (Haymaker, Quake Steps, Tireless Stride, Twister Rampage): a broad brawler with a shaved
head and a long braid, wind-blue wraps fluttering from the arms, huge iron-banded fists and heavy boots."""

from lib import kit

PAL = kit.palette({
    "skin": 0xC98F6A, "skin_dark": 0x9A6A4E, "wrap": 0x6FC2C9, "wrap_dark": 0x3E8A96, "iron": 0x5E6570,
    "iron_light": 0x9AA3AF, "leather": 0x4A3224, "pants": 0x3E5A4A, "hair": 0x2A1E18, "gold": 0xD1A24A,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "skin", size=0.9)
    b.box((0, -0.36, 1.48), (0.64, 0.24, 0.18), "skin_dark", "head", bevel=0.05)  # jaw
    kit.braid(b, "hair")
    b.box((0, -0.02, 1.84), (0.94, 0.9, 0.1), "wrap", "head")  # headband
    kit.torso(b, "skin", "leather", "gold", width=0.8)
    kit.sash(b, "wrap")
    kit.scarf(b, "wrap_dark")
    kit.apron(b, "pants", "gold", 0.32)
    kit.arms(b, "skin", "iron", "wrap", thick=1.35)
    for sx in (1, -1):
        kit.gauntlet(b, sx, "iron", "iron_light", 1.9, spike="wrap")
        b.tube([((0.62 * sx, 0.08, kit.ARM_Z), 0.05), ((0.6 * sx, 0.3, kit.ARM_Z - 0.06), 0.04),
                ((0.56 * sx, 0.48, kit.ARM_Z - 0.1), 0.01)], "wrap", f"lowerarm.{kit.side(sx)}", segments=4)
    kit.legs(b, "pants", "leather", "iron", thick=1.25)
    return kit.finish(b, rig, "Galestrider", PAL, "Unarmed_Melee_Attack_Punch_A")
