"""Redcleaver, melee butcher (Cleaver Toss, Blood Fan, Swift Pace, Rot Field): a big bald brute with a belly, a stitched
bloody apron, rot-green stains, a hook on the belt and a heavy cleaver in each hand."""

from lib import kit

PAL = kit.palette({
    "skin": 0xC98F72, "skin_dark": 0x8F5E48, "apron": 0xB5A88E, "blood": 0x8E1E1E, "rot": 0x7DA33A,
    "leather": 0x4A3224, "steel": 0xA7AFBA, "wood": 0x5C3D26,
})


def build():
    rig, b = kit.start(PAL)
    kit.head(b, "skin", "black", size=0.92)
    b.box((0, -0.36, 1.5), (0.7, 0.24, 0.2), "skin_dark", "head", bevel=0.05)  # jaw
    b.box((0.2, -0.45, 1.86), (0.3, 0.04, 0.05), "blood", "head")  # scar
    kit.torso(b, "skin", "leather", "steel", width=0.78, belly=0.14)
    b.box((0, -0.36, 0.86), (0.6, 0.05, 0.64), "apron", "chest", top=1.1)  # apron
    b.box((-0.12, -0.39, 0.82), (0.16, 0.03, 0.3), "blood", "chest")
    b.box((0.16, -0.39, 0.96), (0.12, 0.03, 0.12), "rot", "chest")
    kit.apron(b, "apron", "blood", 0.3)
    b.tube([((0.34, -0.1, 0.56), 0.03), ((0.38, -0.12, 0.42), 0.03), ((0.3, -0.16, 0.36), 0.02)], "steel", "hips")
    kit.arms(b, "skin", "skin", "leather", thick=1.25)
    kit.legs(b, "leather", "leather", "steel", thick=1.15)
    kit.cleaver(b, rig, -1, "steel", "wood", stain="blood")
    kit.cleaver(b, rig, 1, "steel", "wood", stain="rot")
    return kit.finish(b, rig, "Redcleaver", PAL, "Dualwield_Melee_Attack_Chop")
