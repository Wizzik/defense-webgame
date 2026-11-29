"""A palette texture like KayKit's flat colours: one small image of colour cells, every face maps to one cell centre."""

import bpy

CELL = 8
GRID = 4  # 4 x 4 cells in a 32 x 32 image: up to 16 colours, a cell stays one pixel down to the 4 x 4 mip level


class Palette:
    def __init__(self, colours: dict[str, int]):
        if len(colours) > GRID * GRID:
            raise ValueError(f"at most {GRID * GRID} colours, got {len(colours)}")
        self.colours = dict(colours)
        self.index = {name: i for i, name in enumerate(self.colours)}

    def uv(self, name: str) -> tuple[float, float]:
        """The UV of the centre of the colour's cell."""
        if name not in self.index:
            raise KeyError(f"unknown colour {name}")
        i = self.index[name]
        return ((i % GRID + 0.5) / GRID, (i // GRID + 0.5) / GRID)

    def image(self, name: str) -> bpy.types.Image:
        size = CELL * GRID
        img = bpy.data.images.new(name, size, size, alpha=False)
        px = [0.0] * (size * size * 4)
        for colour, i in self.index.items():
            value = self.colours[colour]
            rgb = ((value >> 16) & 255, (value >> 8) & 255, value & 255)
            cx, cy = (i % GRID) * CELL, (i // GRID) * CELL
            for y in range(cy, cy + CELL):
                for x in range(cx, cx + CELL):
                    o = (y * size + x) * 4
                    px[o : o + 4] = [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, 1.0]
        img.pixels[:] = px
        img.file_format = "PNG"
        img.pack()
        return img

    def material(self, name: str, roughness: float = 0.5) -> bpy.types.Material:
        """A Principled material (metallic 0, like KayKit) that reads the palette with no filtering between cells."""
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        nodes = mat.node_tree.nodes
        bsdf = nodes.get("Principled BSDF")
        bsdf.inputs["Metallic"].default_value = 0.0
        bsdf.inputs["Roughness"].default_value = roughness
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = self.image(f"{name}_palette")
        tex.interpolation = "Closest"
        mat.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        return mat
