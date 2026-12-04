"""Lightbinder, healer of light (Radiant Pulse, Mending Wave, Inner Flame, Heaven's Rain): a white and gold robe, a halo
over the head, long golden hair, a sun staff and an open book of prayers."""

from lib import kit

PAL = kit.palette({
    "robe": 0xF0ECE0, "robe_dark": 0xC9C2AE, "gold": 0xE2B54A, "gold_dark": 0xA87F2A, "sun": 0xFFE98A,
    "skin": 0xEAC2A0, "hair": 0xF0C25A, "blue": 0x5A8FD8, "wood": 0x7A5A36,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "skin", "blue")
    kit.hair_cap(b, "hair", 0.6)
    kit.halo(b, "sun")
    b.box((0, -0.43, 1.94), (0.12, 0.04, 0.12), "gold", "head")  # circlet gem
    b.box((0, -0.02, 1.94), (0.95, 0.9, 0.06), "gold", "head")
    kit.torso(b, "robe", "gold", "sun", width=0.62)
    kit.robe(b, "robe", "gold", 0.46, 1.3)
    kit.cape(b, "robe_dark", 0.9)
    b.box((0, -0.28, 0.4), (0.18, 0.04, 0.3), "gold_dark", "hips")
    kit.pauldrons(b, "gold", "robe", 0.75)
    kit.arms(b, "robe", "skin")
    kit.wide_sleeves(b, "robe", "gold")
    kit.legs(b, "robe_dark", "gold_dark")
    kit.staff(b, rig, -1, "wood", "gold", "sun", glow="sun", length=1.15, tassel="blue")
    kit.book(b, rig, 1, "gold_dark", "robe", "gold", "sun")
    return kit.finish(b, rig, "Lightbinder", PAL, "Spellcasting")
