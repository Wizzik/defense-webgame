"""Rimebreaker, frost brawler (Rime Wave, Frost Stomp, Glacial Cleave, Frost Colossus): a big northern brute in white
fur, ice crystals growing from the shoulders and back, pale blue skin, a frosted beard and a huge ice greatsword."""

from lib import kit

PAL = kit.palette({
    "skin": 0x6E9CBC, "fur": 0xE8EEF2, "fur_dark": 0xB8C4CC, "ice": 0xA8E9FF, "ice_dark": 0x5FB8E0,
    "leather": 0x3E4A5A, "steel": 0x6B7A8C, "beard": 0xDDEFF8,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "skin", "ice_dark", size=0.9)
    kit.hair_cap(b, "beard", 0.4)
    kit.beard(b, "beard", 0.35)
    kit.crystals(b, "ice", "head", (0, 0.1, 2.08), n=3, size=0.2)
    kit.torso(b, "leather", "fur_dark", "ice", width=0.8)
    kit.fur_shoulders(b, "fur")
    for sx in (1, -1):
        kit.crystals(b, "ice", f"upperarm.{kit.side(sx)}", (0.4 * sx, 0.05, 1.3), n=3, size=0.22)
    kit.crystals(b, "ice_dark", "chest", (0, 0.36, 1.1), n=3, size=0.24)
    kit.apron(b, "fur_dark", "ice", 0.34)
    kit.arms(b, "skin", "fur", "fur", thick=1.3, fist=1.2)
    kit.legs(b, "leather", "fur", thick=1.2, knee="fur")
    kit.sword(b, rig, -1, "ice", "steel", "leather", length=1.25, width=0.26)
    return kit.finish(b, rig, "Rimebreaker", PAL, "2H_Melee_Attack_Slice")
