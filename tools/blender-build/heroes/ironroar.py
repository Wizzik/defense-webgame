"""Ironroar, beast warrior (Thunder Spikes, Earthhurl, Iron Ward, Roaring Axe): a lion-headed fighter with a big mane
and fangs, iron armour with spikes, a red war cloth and a broad axe."""

from lib import kit

PAL = kit.palette({
    "fur": 0xD99A45, "mane": 0x8E4E1E, "mane_dark": 0x5E3212, "muzzle": 0xF0D2A0, "iron": 0x5E6570,
    "iron_light": 0x9AA3AF, "red": 0xA3302B, "leather": 0x4A3224, "fang": 0xF2EEE4,
})


def build():
    rig, b = kit.start(PAL)
    kit.mane(b, "mane", "mane_dark")
    kit.head(b, "fur", "black", size=0.84)
    kit.snout(b, "muzzle", "black", 0.2, 0.48)
    kit.tusks(b, "fang")
    kit.torso(b, "iron", "leather", "iron_light", width=0.78)
    kit.apron(b, "red", "iron_light", 0.36)
    kit.pauldrons(b, "iron", "iron_light", 1.05, spike="iron_light")
    kit.arms(b, "fur", "iron", "iron_light", thick=1.2, fist=1.1)
    kit.claws(b, "fang")
    kit.legs(b, "fur", "iron", "iron_light", thick=1.1, knee="iron_light")
    kit.tail(b, "fur", "mane", 0.1)
    kit.axe(b, rig, -1, "iron", "leather", 0.75, 1.15, trim="iron_light", gem_c="red", tassel="red")
    return kit.finish(b, rig, "Ironroar", PAL, "1H_Melee_Attack_Chop")
