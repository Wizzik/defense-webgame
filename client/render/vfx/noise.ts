import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, UnsignedByteType } from "three/webgpu";

/** Side of the noise texture in texels. */
export const NOISE_SIZE = 256;
const OCTAVES = 5;
/** Lattice cells along a side in the first octave; every further octave doubles them. */
const BASE_CELLS = 4;

/** A 32-bit integer hash of a lattice point and the seed, in [0, 1). */
function hash(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1) ^ Math.imul(seed + 1, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Value noise of one octave at (u, v) in [0, 1), periodic with `cells` lattice cells per side. */
function valueNoise(u: number, v: number, cells: number, seed: number): number {
  const x = u * cells;
  const y = v * cells;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  // smootherstep keeps the octaves free of grid creases
  const sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const xa = x0 % cells;
  const ya = y0 % cells;
  const xb = (x0 + 1) % cells;
  const yb = (y0 + 1) % cells;
  const a = hash(xa, ya, seed);
  const b = hash(xb, ya, seed);
  const c = hash(xa, yb, seed);
  const d = hash(xb, yb, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

/**
 * Tileable fbm value noise in [0, 1] (`size` x `size`, row-major), the stand-in for Godot's NoiseTexture2D of the
 * Binbun effects: the same seed gives the same texture; the contrast is stretched so the values fill [0, 1].
 */
export function fbmNoise(size: number, seed: number): Float32Array {
  const out = new Float32Array(size * size);
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      let sum = 0;
      let amp = 0.5;
      let cells = BASE_CELLS;
      for (let o = 0; o < OCTAVES; o++) {
        sum += amp * valueNoise(i / size, j / size, cells, seed + o * 101);
        amp *= 0.5;
        cells *= 2;
      }
      out[j * size + i] = sum;
      if (sum < min) min = sum;
      if (sum > max) max = sum;
    }
  }
  const range = max - min || 1;
  for (let k = 0; k < out.length; k++) out[k] = (out[k]! - min) / range;
  return out;
}

let shared: DataTexture | null = null;

/** The one noise texture every effect samples (red channel = fbm, green = a second seed); made on first use. */
export function noiseTexture(): DataTexture {
  if (shared) return shared;
  const a = fbmNoise(NOISE_SIZE, 7);
  const b = fbmNoise(NOISE_SIZE, 31);
  const data = new Uint8Array(NOISE_SIZE * NOISE_SIZE * 4);
  for (let k = 0; k < a.length; k++) {
    data[k * 4] = Math.round(a[k]! * 255);
    data[k * 4 + 1] = Math.round(b[k]! * 255);
    data[k * 4 + 2] = 0;
    data[k * 4 + 3] = 255;
  }
  const texture = new DataTexture(data, NOISE_SIZE, NOISE_SIZE, RGBAFormat, UnsignedByteType);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  shared = texture;
  return texture;
}
