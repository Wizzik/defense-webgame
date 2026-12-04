"""Razorwind, melee duelist (Sweeping Blades, Keen Edge, Blade Frenzy, Crossing Strike): a masked swordsman with a
topknot, a long red scarf in the wind, light lacquered armour and two curved blades."""

from lib import kit

PAL = kit.palette({
    "lacquer": 0x8E1F3A, "lacquer_dark": 0x5A1225, "cloth": 0x2E2A36, "scarf": 0xD94A3A, "steel": 0xD3DAE3,
    "gold": 0xD9B04A, "skin": 0xE0B08C, "hair": 0x1E1A1A, "leather": 0x4A3224,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "skin")
    kit.hair_cap(b, "hair", 0.3)
    kit.topknot(b, "hair", "scarf")
    kit.mask(b, "cloth", low=True)
    b.box((0, -0.02, 1.88), (0.95, 0.9, 0.08), "scarf", "head")  # headband
    kit.torso(b, "lacquer", "cloth", "gold", width=0.66)
    kit.scarf(b, "scarf")
    kit.apron(b, "lacquer_dark", "gold", 0.36)
    kit.pauldrons(b, "lacquer", "gold", 0.8)
    kit.arms(b, "cloth", "leather", "lacquer")
    kit.legs(b, "cloth", "leather", "lacquer")
    kit.sword(b, rig, -1, "steel", "gold", "leather", length=0.75, width=0.13, curved=True)
    kit.sword(b, rig, 1, "steel", "gold", "leather", length=0.75, width=0.13, curved=True)
    return kit.finish(b, rig, "Razorwind", PAL, "Dualwield_Melee_Attack_Slice")
