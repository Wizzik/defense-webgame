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


def run(model_id: str, out: str) -> dict:
    scene.clear_scene()
    recipe = importlib.import_module(f"heroes.{model_id.replace('-', '_')}")
    importlib.reload(recipe)
    rig, clips = recipe.build()
    export.export_glb(rig, out)
    return {"id": model_id, "out": out, "clips": sorted(clips)}


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    if len(argv) != 2:
        raise SystemExit("usage: blender -b --python build.py -- <id> <out.glb>")
    print("blender-build:", json.dumps(run(argv[0], os.path.abspath(argv[1]))))


if __name__ == "__main__":
    main()
