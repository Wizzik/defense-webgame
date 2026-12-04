"""Serpent Shaman, summoner (Serpent Totem, Forked Bolt, Mending Tide, Spirit Ward): teal skin, a wooden spirit mask
with a feather crown, bone beads, a grass skirt and a staff with a coiled serpent."""

from lib import kit

PAL = kit.palette({
    "skin": 0x3F8C83, "skin_dark": 0x2A615B, "mask": 0xB9733A, "mask_dark": 0x7A4521, "feather": 0xE65A3C,
    "feather_b": 0xF2C14E, "bone": 0xE4DCC0, "grass": 0x8A9B3E, "wood": 0x5C3D26, "glow": 0x9CF6FF,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "skin", "black")
    b.box((0, -0.45, 1.66), (0.84, 0.06, 0.74), "mask", "head", bevel=0.05)  # mask
    for sx in (1, -1):
        b.box((0.18 * sx, -0.49, 1.72), (0.16, 0.04, 0.1), "glow", "head")
    b.box((0, -0.49, 1.48), (0.36, 0.04, 0.08), "mask_dark", "head")
    for i, x in enumerate((-0.32, -0.16, 0.0, 0.16, 0.32)):
        c = "feather" if i % 2 == 0 else "feather_b"
        b.box((x, 0.05, 2.22), (0.12, 0.05, 0.5 - abs(x) * 0.6), c, "head", top=0.4)
    kit.tusks(b, "bone")
    kit.torso(b, "skin", "wood", "bone", width=0.66)
    b.box((0, -0.27, 1.12), (0.5, 0.06, 0.08), "bone", "chest")  # bead string
    kit.apron(b, "grass", None, 0.38)
    b.box((0, 0.27, 0.38), (0.5, 0.04, 0.36), "grass", "hips", top=1.15)
    kit.fur_shoulders(b, "skin_dark")
    kit.arms(b, "skin", "skin", "bone")
    kit.legs(b, "skin", "skin_dark", knee="bone")
    kit.staff(b, rig, -1, "wood", "skin", "serpent", glow="glow", length=1.15, tassel="feather")
    return kit.finish(b, rig, "SerpentShaman", PAL, "Spellcast_Raise")
