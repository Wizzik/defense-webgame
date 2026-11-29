"""Builds one model inside Blender: `blender -b --factory-startup --python tools/blender-build/build.py -- <id> <out.glb>`.

`<id>` names a recipe in `heroes/` (its `build()` returns the rig and the clip map); `npm run blender:build` runs this
and trims the result. In a live Blender (the MCP connector) call `run(id, out)` after adding this folder to sys.path.
"""

import importlib
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

from lib import export, scene  # noqa: E402


def run(model_id: str, out: str, renders: str | None = None) -> dict:
    """Builds the recipe and exports it to `out`; with `renders` (a folder) also writes the review renders there."""
    importlib.invalidate_caches()
    scene.clear_scene()
    recipe = importlib.import_module(f"heroes.{model_id.replace('-', '_')}")
    importlib.reload(recipe)
    rig, clips = recipe.build()
    export.export_glb(rig, out)
    if renders:
        import render

        render.render(rig, renders, model_id)
    return {"id": model_id, "out": out, "clips": sorted(clips)}


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    renders = None
    if "--render" in argv:
        i = argv.index("--render")
        renders = os.path.abspath(argv[i + 1])
        del argv[i : i + 2]
    if len(argv) != 2:
        raise SystemExit("usage: blender -b --python build.py -- <id> <out.glb> [--render <folder>]")
    print("blender-build:", json.dumps(run(argv[0], os.path.abspath(argv[1]), renders)))


if __name__ == "__main__":
    main()
