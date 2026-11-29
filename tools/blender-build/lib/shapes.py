"""Low-poly shapes built into one bmesh. Every shape has one palette colour and follows one bone rigidly (weight 1),
so hard armour never bends; joints hide behind overlapping parts (elbow and knee cops, pauldrons).

Coordinates are Blender's (Z up, the character faces -Y, its left is +X) in the rig's rest pose."""

import math

import bmesh
from mathutils import Matrix, Vector

from .palette import Palette

Vec = tuple[float, float, float]


def _align_z(direction: Vector) -> Matrix:
    return Vector((0, 0, 1)).rotation_difference(direction.normalized()).to_matrix().to_4x4()


class Builder:
    def __init__(self, palette: Palette):
        self.palette = palette
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.verify()
        self.deform = self.bm.verts.layers.deform.verify()
        self.shape = self.bm.verts.layers.int.new("shape")
        self.shapes = 0
        self.bones: list[str] = []

    def _group(self, bone: str) -> int:
        if bone not in self.bones:
            self.bones.append(bone)
        return self.bones.index(bone)

    def _finish(self, verts, colour: str, bone: str, smooth: bool) -> None:
        """Colours, weights, shading and the shape number (for `canonical`) of the verts of a new shape."""
        group = self._group(bone)
        uv = self.palette.uv(colour)
        vset = _ordered(verts)
        faces = _ordered(f for v in vset for f in v.link_faces)
        for f in faces:
            f.smooth = smooth
            for loop in f.loops:
                loop[self.uv].uv = uv
        self.shapes += 1
        for v in vset:
            v[self.deform][group] = 1.0
            v[self.shape] = self.shapes

    def canonical(self) -> bmesh.types.BMesh:
        """The mesh rebuilt in a fixed order: verts by shape and position, faces by their verts, each face starting at
        its lowest vert. bmesh operators (bevel) order new elements by memory address, so without this the GLB bytes
        change from build to build."""

        def vkey(v):
            return (v[self.shape], *(round(c, 5) for c in v.co), *v.co)

        verts = sorted(self.bm.verts, key=vkey)
        out = bmesh.new()
        uv = out.loops.layers.uv.verify()
        deform = out.verts.layers.deform.verify()
        new = {}
        for v in verts:
            nv = out.verts.new(v.co)
            for g, w in v[self.deform].items():
                nv[deform][g] = w
            new[v] = nv
        index = {v: i for i, v in enumerate(verts)}
        faces = []
        for f in self.bm.faces:
            loops = list(f.loops)
            start = min(range(len(loops)), key=lambda i: index[loops[i].vert])
            loops = loops[start:] + loops[:start]
            faces.append((tuple(index[lp.vert] for lp in loops), loops, f.smooth))
        faces.sort(key=lambda x: x[0])
        for _, loops, smooth in faces:
            nf = out.faces.new([new[lp.vert] for lp in loops])
            nf.smooth = smooth
            for nl, lp in zip(nf.loops, loops):
                nl[uv].uv = lp[self.uv].uv
        self.bm.free()
        return out

    def box(self, center: Vec, size: Vec, colour: str, bone: str, bevel: float = 0.0, top: float = 1.0,
            rounds: int = 1, matrix: Matrix | None = None) -> None:
        """A box; `top` scales the +Z face (a taper), `bevel` chamfers every edge (an absolute width) in `rounds`
        segments (1 = a flat chamfer, 2-3 = rounded)."""
        geom = bmesh.ops.create_cube(self.bm, size=1.0)
        verts = geom["verts"]
        for v in verts:
            k = top if v.co.z > 0 else 1.0
            v.co = Vector((v.co.x * size[0] * k, v.co.y * size[1] * k, v.co.z * size[2]))
        if bevel > 0:
            edges = _ordered(e for v in verts for e in v.link_edges)
            res = bmesh.ops.bevel(self.bm, geom=verts + edges, offset=bevel, segments=rounds, affect="EDGES",
                                  profile=0.5, clamp_overlap=True)
            verts = _ordered(verts + list(res["verts"]))
            verts = [v for v in verts if v.is_valid]
        bmesh.ops.transform(self.bm, matrix=(matrix or Matrix()) @ Matrix.Translation(center), verts=verts)
        self._finish(verts, colour, bone, smooth=False)

    def cylinder(self, p0: Vec, p1: Vec, r0: float, r1: float, colour: str, bone: str, segments: int = 8,
                 smooth: bool = True, matrix: Matrix | None = None) -> None:
        """A capped (tapered) cylinder from `p0` to `p1`; `r1` 0 makes a cone."""
        a, b = Vector(p0), Vector(p1)
        d = b - a
        geom = bmesh.ops.create_cone(self.bm, cap_ends=True, cap_tris=False, segments=segments, radius1=r0,
                                     radius2=r1, depth=d.length)
        m = Matrix.Translation((a + b) / 2) @ _align_z(d)
        bmesh.ops.transform(self.bm, matrix=(matrix or Matrix()) @ m, verts=geom["verts"])
        self._finish(geom["verts"], colour, bone, smooth)

    def sphere(self, center: Vec, radius: float, colour: str, bone: str, scale: Vec = (1, 1, 1), segments: int = 8,
               rings: int = 5, cut_below: float | None = None, matrix: Matrix | None = None) -> None:
        """A UV sphere scaled per axis; `cut_below` (in -1..1 of the radius) drops the verts below it (a dome)."""
        geom = bmesh.ops.create_uvsphere(self.bm, u_segments=segments, v_segments=rings, radius=radius)
        verts = geom["verts"]
        if cut_below is not None:
            low = [v for v in verts if v.co.z < cut_below * radius - 1e-6]
            bmesh.ops.delete(self.bm, geom=low, context="VERTS")
            verts = [v for v in verts if v.is_valid]
            rim = [e for e in _ordered(e for v in verts for e in v.link_edges) if e.is_boundary]
            if rim:
                bmesh.ops.holes_fill(self.bm, edges=rim, sides=0)
        for v in verts:
            v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
        bmesh.ops.transform(self.bm, matrix=(matrix or Matrix()) @ Matrix.Translation(center), verts=verts)
        self._finish(verts, colour, bone, smooth=True)

    def tube(self, points: list[tuple[Vec, float]], colour: str, bone: str, segments: int = 6) -> None:
        """A tapering tube along `points` ((position, radius) pairs), closed at both ends: horns, plumes."""
        rings = []
        ref = Vector((0, 0, 1))
        for i, (p, r) in enumerate(points):
            pos = Vector(p)
            nxt = Vector(points[min(i + 1, len(points) - 1)][0])
            prv = Vector(points[max(i - 1, 0)][0])
            t = (nxt - prv).normalized()
            side = t.cross(ref)
            if side.length < 1e-4:
                side = t.cross(Vector((1, 0, 0)))
            side.normalize()
            up = side.cross(t).normalized()
            ring = []
            for s in range(segments):
                ang = s / segments
                c, sn = _cos_sin(ang)
                ring.append(self.bm.verts.new(pos + (side * c + up * sn) * max(r, 1e-4)))
            rings.append(ring)
        verts = [v for ring in rings for v in ring]
        for a, b in zip(rings, rings[1:]):
            for s in range(segments):
                self.bm.faces.new((a[s], a[(s + 1) % segments], b[(s + 1) % segments], b[s]))
        self.bm.faces.new(list(reversed(rings[0])))
        self.bm.faces.new(rings[-1])
        self._finish(verts, colour, bone, smooth=True)


def _ordered(items) -> list:
    """Unique items in first-seen order: a set would order bmesh elements by memory address, and the exported vertex
    order (so the GLB bytes) would change from build to build."""
    return list(dict.fromkeys(items))


def _cos_sin(turn: float) -> tuple[float, float]:
    a = turn * 2 * math.pi
    return math.cos(a), math.sin(a)
