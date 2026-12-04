"""Deadeye, gunslinger (Fan Fire, Blasting Powder, Hot Blood, Doubles): a wide-brimmed hat, a red bandana over the
face, a striped poncho, bandoliers with powder flasks and a pistol in each hand."""

from lib import kit

PAL = kit.palette({
    "hat": 0x5A3A22, "hat_band": 0x2A1A10, "poncho": 0xC2793A, "stripe": 0xE8D9A8, "bandana": 0xA82E2E,
    "leather": 0x4A3224, "steel": 0x6B7380, "wood": 0x7A4E2A, "skin": 0xDCA680, "pants": 0x3A4A5E, "brass": 0xD1A24A,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "skin")
    kit.wide_hat(b, "hat", "hat_band")
    kit.mask(b, "bandana", low=True)
    kit.torso(b, "pants", "leather", "brass", width=0.64)
    b.box((0, 0, 1.06), (0.84, 0.64, 0.4), "poncho", "chest", top=0.7, bevel=0.05)  # poncho
    b.box((0, 0, 0.9), (0.86, 0.66, 0.06), "stripe", "chest")
    kit.sash(b, "leather")
    for x in (-0.22, 0.22):
        b.box((x, -0.28, 0.56), (0.1, 0.08, 0.14), "brass", "hips", bevel=0.02)  # powder flasks
    kit.arms(b, "poncho", "leather", "stripe")
    kit.legs(b, "pants", "leather", "brass")
    kit.gun(b, rig, -1, "steel", "wood", 0.5, brass="brass")
    kit.gun(b, rig, 1, "steel", "wood", 0.5, brass="brass")
    return kit.finish(b, rig, "Deadeye", PAL, "1H_Ranged_Shoot")
