"""Gravecaller, necromancer (Grave Grasp, Skull Ring, Soul Bolt, Bone Stampede): a black-green hooded robe, a bone
mask with green eyes, a collar of skulls and a staff topped by a skull."""

from lib import kit

PAL = kit.palette({
    "robe": 0x24302A, "robe_dark": 0x141A17, "green": 0x5CE07A, "bone": 0xE4DCC0, "bone_dark": 0x9E9478,
    "purple": 0x4A2A55, "wood": 0x3A2A1E,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "bone", "green")
    kit.hood(b, "robe", "robe_dark", peak=0.35)
    kit.hood_face(b, "green")
    b.box((0, -0.5, 1.5), (0.4, 0.04, 0.14), "bone_dark", "head")  # teeth of the mask
    kit.torso(b, "robe", "purple", "green", width=0.66)
    for x in (-0.24, 0.0, 0.24):
        b.box((x, -0.27, 1.2), (0.16, 0.12, 0.16), "bone", "chest", bevel=0.04)  # skulls on the collar
    kit.robe(b, "robe", "purple", 0.46)
    kit.cape(b, "robe_dark", 0.9)
    kit.pauldrons(b, "bone", "bone_dark", 0.85, spike="bone")
    kit.arms(b, "robe", "bone")
    kit.wide_sleeves(b, "robe", "purple")
    kit.legs(b, "robe_dark", "robe_dark")
    kit.staff(b, rig, -1, "wood", "bone", "skull", glow="green", length=1.15, tassel="purple")
    return kit.finish(b, rig, "Gravecaller", PAL, "Spellcast_Shoot")
