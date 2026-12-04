# Blender heroes: our own hero models (pilot Stonehorn), 2026-11-29

Petr, 2026-11-29: build one hero in Blender, then the others after the same recipe. Answers: pilot **Stonehorn**,
**KayKit proportions** (chibi: big head, short limbs, so heroes still match the KayKit enemies), work **through
Petr's own Blender** (MCP connector on his computer) where it helps.

## Goal

A hero model of our own that drops into the existing pipeline unchanged: same file
(`assets/models/heroes/<id>.glb`), same clips (`Idle`, `Punch`, `Running`, `Death`), same budgets (5000 triangles,
700 kB), so `client/render/figure.ts`, the e2e tests and `tests/assets.test.ts` need no change.

## Key decision: new mesh, KayKit skeleton and animations

- The new body is skinned to the KayKit adventurer skeleton (`Rig_Medium`, the same bones as Knight / Mage / Rogue /
  Barbarian), so every KayKit clip plays on it. No rigging or animating from scratch: hand animation by script is the
  weakest and slowest part and gains nothing.
- The mesh is our own work (license: ours, a row in `assets/LICENSES.md`); the skeleton and clips stay KayKit CC0
  (credited as now).
- Modelling is done by **Python scripts** (`bpy`), not by hand: the model is rebuilt from the repo at any time, and the
  next hero is mostly a new parameter file. Petr's Blender (connector) is for live viewing and hand touch-ups of the
  pilot; anything kept must end up in the script.

## Where it runs

- Build: headless Blender in the cloud container (`pip install bpy`, 5.3) or on Petr's computer, same scripts.
- Petr's Blender via the connector: needs this work in a session attached to his computer (Remote Control folder of
  the repo, or a local Claude Code session with the Blender MCP). Until then the cloud builds and shows renders.
- Inputs: KayKit sources in `assets-source/` (untracked, untrusted data, read only as data, as now:
  `npm run assets:fetch`).

## Layout

- `tools/blender-build/lib/`: shapes (bevelled boxes, tapered cylinders, mirrored limbs), a palette texture material
  (one small atlas like KayKit's flat colours), skinning (parent with automatic weights, then rigid weights for hard
  armour parts: each part follows one bone), clip import from the KayKit rig, GLB export (Draco off, as now).
- `tools/blender-build/heroes/stonehorn.py`: the hero's recipe (silhouette, parts, colours).
- `tools/blender-build/render.py`: front / side / three-quarter renders and a frame of each clip to
  `test-results/blender/` for review.
- `npm run blender:build -- <id>`: writes the GLB and the license row; `tools/assets-build/manifest.ts` drops the hero
  from `HEROES` once its own model exists (one source per id).

## Stonehorn's look (pilot)

- Tank: wide shoulders, heavy plate, horned helmet (the name), gold body colour `0xd9a441` with dark steel and a red
  cloth accent; two-handed sword as now (KayKit `2H_Sword`, or our own blade if time allows).
- Silhouette must read at game distance (camera from above, about 60 px tall): big horns and pauldrons, no thin detail.

## Stages

1. **Toolchain** (cloud): `bpy` in the container, load the KayKit rig and clips, export a GLB of the unchanged Knight
   through our script and check it plays in the game (proves the rig and clip path). Commit the lib.
   **DONE 2026-11-29** on Petr's computer (Blender 5.3, official MCP extension of Blender Lab):
   `npm run blender:build -- knight` (4993 triangles, 362 kB, 4 clips, 41 joints); swapped in as Stonehorn it stands,
   runs and attacks with no console error.
2. **Stonehorn body**: mesh from the recipe, palette material, skinning; renders of the rest pose and each clip.
   Check deformation (shoulders, knees in `Running`, the swing in `Punch`).
   **DONE 2026-11-29**: `heroes/stonehorn.py` (great helm with horns, pauldrons with spikes, red tabard and cape, our
   own two-handed sword), every part rigid on one bone, one skinned mesh, a 32 x 32 palette of 11 colours; 1946
   triangles, 225 kB; `npm run blender:build -- stonehorn --render` writes the renders and two contact sheets. No
   tearing in any clip (rigid parts overlap at the joints). The build is byte for byte repeatable (`Builder.canonical`).
3. **Into the game**: GLB within the budgets, `tests/assets.test.ts` green, `npm run shots` (`hero-stonehorn`,
   `fight`), `npm run check`, e2e for the hero clips. Petr plays it:
   `https://wizzik.github.io/defense-webgame/?debug=1&hero=stonehorn`.
   **DONE 2026-11-29**: the GLB and its license row are in, `tests/assets.test.ts` checks a Blender hero for one mesh
   of our own and every hero for exactly one source; local game check (all four clips, no console error). e2e and
   shots run in CI (no Playwright browsers on Petr's computer).
4. **Petr's verdict**: keep / change / drop. If he drops it, nothing else changes (the KayKit model stays).
5. **Recipe**: shared body parts and parameters (build, armour set, head, weapon, colours) pulled out of Stonehorn, so a
   hero is a small file.
6. **Other heroes in batches of 4**, Petr plays each batch (like new heroes and spell graphics).
   **Stages 5-6 DONE 2026-12-04** at once (Petr: all heroes, roughly): `lib/kit.py` and 23 recipes in `heroes/`, built
   in the cloud with `pip install bpy`; Petr plays them together.

## Risks

- Scripted modelling looks like shaped primitives: stylized low-poly, KayKit-like, not a sculpt. The pilot shows
  whether that is good enough before any other hero.
- Automatic weights on low-poly armour bend badly; hard parts get rigid one-bone weights.
- Budget: KayKit heroes are about 330 kB; a palette texture of our own and no extra bones keep us there.
