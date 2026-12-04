"""Ashsinger, fire sorceress (Cinder Wave, Pyre Mantle, Ember Comet, Phoenix Wrath): hair of rising flames, a red and
gold robe with a burning mantle on the shoulders, ember eyes and a staff with a fire orb."""

from lib import kit

PAL = kit.palette({
    "robe": 0xB3261E, "robe_dark": 0x6E1612, "gold": 0xE2B54A, "flame": 0xFF8A1F, "flame_tip": 0xFFE14D,
    "ember": 0xFFB347, "skin": 0xE8B894, "ash": 0x3A3232, "wood": 0x3A2A1E,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "skin", "ember")
    kit.flame_hair(b, "flame", "flame_tip")
    kit.crown(b, "gold", "ember", spikes=3, radius=0.46, z=1.96)
    kit.torso(b, "robe", "gold", "ember", width=0.62)
    kit.robe(b, "robe", "gold", 0.46, 1.3)
    kit.cape(b, "robe_dark", 0.88)
    for sx in (1, -1):  # the burning mantle
        bone = f"upperarm.{kit.side(sx)}"
        b.sphere((0.38 * sx, 0, 1.18), 0.22, "ash", bone, scale=(1, 1, 0.7), segments=8, cut_below=-0.3)
        kit.crystals(b, "flame", bone, (0.38 * sx, 0.0, 1.26), n=3, size=0.15)
    kit.arms(b, "robe", "skin")
    kit.wide_sleeves(b, "robe", "gold")
    kit.legs(b, "robe_dark", "ash")
    kit.staff(b, rig, -1, "wood", "gold", "orb", glow="flame", length=1.15, tassel="flame_tip")
    return kit.finish(b, rig, "Ashsinger", PAL, "Spellcast_Raise")
