import { BufferGeometry, ConeGeometry, Float32BufferAttribute, IcosahedronGeometry, PlaneGeometry, SphereGeometry } from "three/webgpu";

/** A unit quad flat on the floor (x, z in [-0.5, 0.5]); uv (0.5, 0.5) is its middle. */
export function flatQuad(): BufferGeometry {
  return new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
}

/** A flat band on the floor from radius `inner` to 1: uv.x runs around it (0..1), uv.y across it (inner 0, outer 1). */
export function bandRing(inner: number, segments = 64): BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  for (let s = 0; s <= segments; s++) {
    const a = (s / segments) * Math.PI * 2;
    const c = Math.cos(a);
    const n = Math.sin(a);
    positions.push(c * inner, 0, n * inner, c, 0, n);
    uvs.push(s / segments, 0, s / segments, 1);
    if (s < segments) {
      const k = s * 2;
      index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  g.setIndex(index);
  return g;
}

/**
 * Two crossed strips along z from -0.5 to 0.5, `segments` long, one spanning x and one spanning y: a bolt that reads
 * from any side. Each strip is `core` wide around a jagged centre line (zigzag of the band [-0.5, 0.5], fixed per
 * build, tapered to the ends). The jag lives in the geometry: a TSL `positionNode` would run after the instance
 * matrix and lose the strip's own frame. uv.x runs across a strip, uv.y along it.
 */
export function crossStrip(segments = 24, core = 0.3): BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  // a fixed zigzag: a small integer hash, so every build is the same
  let h = 0x9e3779b9;
  const next = (): number => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) / 4294967296) - 0.5;
  };
  const ox: number[] = [];
  const oy: number[] = [];
  for (let s = 0; s <= segments; s++) {
    const taper = Math.sqrt(Math.sin((s / segments) * Math.PI));
    ox.push(next() * 0.8 * taper);
    oy.push(next() * 0.8 * taper);
  }
  const half = core / 2;
  for (let plane = 0; plane < 2; plane++) {
    const base = positions.length / 3;
    for (let s = 0; s <= segments; s++) {
      const z = s / segments - 0.5;
      if (plane === 0) positions.push(ox[s]! - half, oy[s]!, z, ox[s]! + half, oy[s]!, z);
      else positions.push(ox[s]!, oy[s]! - half, z, ox[s]!, oy[s]! + half, z);
      uvs.push(0, s / segments, 1, s / segments);
      if (s < segments) {
        const k = base + s * 2;
        index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  g.setIndex(index);
  return g;
}

export function ball(detailW = 20, detailH = 14): BufferGeometry {
  return new SphereGeometry(0.5, detailW, detailH);
}

/** A cheap mote for sparks. */
export function mote(): BufferGeometry {
  return new IcosahedronGeometry(0.5, 0);
}

/** A cone with its foot at y = 0 and its tip at y = 1, radius 0.5. */
export function spike(): BufferGeometry {
  return new ConeGeometry(0.5, 1, 6).translate(0, 0.5, 0);
}
