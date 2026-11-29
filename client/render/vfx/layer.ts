import { type BufferGeometry, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, type MeshBasicNodeMaterial } from "three/webgpu";
import type { Rgb } from "../fx/instances";
import { PRIM_ATTRIBUTE, SEC_ATTRIBUTE } from "./materials/common";

/** How an instance's matrix is built from its stored numbers. */
export const enum Mount {
  /** A ball: uniform size around (x, y, z). */
  Ball,
  /** Flat on the floor at (x, y, z): size across, turned about y by the stored angle. */
  Flat,
  /** From (x, y, z) to (bx, by, bz), `size` thick. */
  Beam,
  /** Standing on the floor: size wide, size x aspect tall, growing in fast and sinking out at the end. */
  Upright,
}

/** Rises from 0 at t = 0 to 1 at t = 1, fast at first. */
function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

/**
 * One instanced mesh of an effect material: `capacity` timed instances in a ring (the oldest is overwritten) and
 * `immediate` slots rewritten every frame (`put`, for effects that follow live state: projectiles, a running
 * area, a shield). Each write packs what shows into the front and draws only that; per instance it uploads the
 * matrix and two vec4 (primary rgb + decay, secondary rgb + seed); nothing is uploaded while nothing shows, and
 * nothing is allocated after construction.
 */
export class VfxLayer {
  readonly mesh: InstancedMesh;
  readonly capacity: number;
  private readonly immediate: number;
  private readonly mount: Mount;
  private readonly maxLife: number;
  private readonly prim: Float32Array;
  private readonly sec: Float32Array;
  private readonly primAttr: InstancedBufferAttribute;
  private readonly secAttr: InstancedBufferAttribute;
  // timed instances
  private readonly start: Float64Array;
  private readonly life: Float32Array;
  private readonly pos: Float32Array; // x, y, z
  private readonly vel: Float32Array; // vx, vy, vz (scene units per second)
  private readonly end: Float32Array; // bx, by, bz of a beam
  private readonly size0: Float32Array;
  private readonly size1: Float32Array;
  private readonly aux: Float32Array; // cos, sin of the turn (Flat), aspect (Upright)
  private readonly gravity: Float32Array;
  private readonly colors: Float32Array; // r, g, b, r2, g2, b2 (brightness folded in)
  private readonly seed: Float32Array;
  // this frame's immediate instances, copied behind the timed ones by `write`
  private readonly immMatrix: Float32Array;
  private readonly immPrim: Float32Array;
  private readonly immSec: Float32Array;
  private next = 0;
  private used = 0;
  /** Instances drawn by the last write that uploaded. */
  private drawn = 0;
  /** Instances drawn by the last write. */
  live = 0;

  constructor(geometry: BufferGeometry, material: MeshBasicNodeMaterial, mount: Mount, capacity: number, maxLife: number, immediate = 0) {
    this.capacity = capacity;
    this.immediate = immediate;
    this.mount = mount;
    this.maxLife = maxLife;
    const total = capacity + immediate;
    this.prim = new Float32Array(total * 4);
    this.sec = new Float32Array(total * 4);
    this.primAttr = new InstancedBufferAttribute(this.prim, 4);
    this.secAttr = new InstancedBufferAttribute(this.sec, 4);
    this.primAttr.setUsage(DynamicDrawUsage);
    this.secAttr.setUsage(DynamicDrawUsage);
    geometry.setAttribute(PRIM_ATTRIBUTE, this.primAttr);
    geometry.setAttribute(SEC_ATTRIBUTE, this.secAttr);
    this.mesh = new InstancedMesh(geometry, material, total);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.start = new Float64Array(capacity).fill(Number.NEGATIVE_INFINITY);
    this.life = new Float32Array(capacity);
    this.pos = new Float32Array(capacity * 3);
    this.vel = new Float32Array(capacity * 3);
    this.end = new Float32Array(capacity * 3);
    this.size0 = new Float32Array(capacity);
    this.size1 = new Float32Array(capacity);
    this.aux = new Float32Array(capacity * 2);
    this.gravity = new Float32Array(capacity);
    this.colors = new Float32Array(capacity * 6);
    this.seed = new Float32Array(capacity);
    this.immMatrix = new Float32Array(Math.max(1, immediate) * 16);
    this.immPrim = new Float32Array(Math.max(1, immediate) * 4);
    this.immSec = new Float32Array(Math.max(1, immediate) * 4);
    this.mesh.count = 0;
  }

  /**
   * A timed instance born at `start` (it may lie in the future: a delayed effect), living `life` seconds; it grows
   * from `size0` to `size1`. Returns its index for `setVelocity`, `setBeamEnd`, `setTurn` or `setAspect`.
   */
  add(start: number, life: number, x: number, y: number, z: number, size0: number, size1: number, a: Rgb, b: Rgb, k: number, seed: number): number {
    const i = this.next;
    this.next = (i + 1) % this.capacity;
    this.start[i] = start;
    this.life[i] = Math.min(life, this.maxLife);
    this.pos[i * 3] = x;
    this.pos[i * 3 + 1] = y;
    this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = this.vel[i * 3 + 1] = this.vel[i * 3 + 2] = 0;
    this.gravity[i] = 0;
    this.size0[i] = size0;
    this.size1[i] = size1;
    this.aux[i * 2] = 1;
    this.aux[i * 2 + 1] = 0;
    const o = i * 6;
    this.colors[o] = a[0] * k;
    this.colors[o + 1] = a[1] * k;
    this.colors[o + 2] = a[2] * k;
    this.colors[o + 3] = b[0] * k;
    this.colors[o + 4] = b[1] * k;
    this.colors[o + 5] = b[2] * k;
    this.seed[i] = seed;
    return i;
  }

  setVelocity(i: number, vx: number, vy: number, vz: number, gravity = 0): void {
    this.vel[i * 3] = vx;
    this.vel[i * 3 + 1] = vy;
    this.vel[i * 3 + 2] = vz;
    this.gravity[i] = gravity;
  }

  setBeamEnd(i: number, bx: number, by: number, bz: number): void {
    this.end[i * 3] = bx;
    this.end[i * 3 + 1] = by;
    this.end[i * 3 + 2] = bz;
  }

  /** Turns a Flat instance so its local +x points along (dx, dz) (need not be unit length). */
  setTurn(i: number, dx: number, dz: number): void {
    const l = Math.sqrt(dx * dx + dz * dz);
    if (l < 1e-6) return;
    this.aux[i * 2] = dx / l;
    this.aux[i * 2 + 1] = dz / l;
  }

  setAspect(i: number, aspect: number): void {
    this.aux[i * 2] = aspect;
  }

  /** Starts the frame's immediate instances. */
  begin(): void {
    this.used = 0;
  }

  /** One immediate instance for this frame (a ball of `size`); beyond the slots it is dropped. */
  put(x: number, y: number, z: number, size: number, a: Rgb, b: Rgb, k: number, decay: number, seed: number): void {
    if (this.used >= this.immediate) return;
    const i = this.used++;
    writeScale(this.immMatrix, i, x, y, z, size, size, size);
    const o = i * 4;
    const p = this.immPrim;
    const q = this.immSec;
    p[o] = a[0] * k;
    p[o + 1] = a[1] * k;
    p[o + 2] = a[2] * k;
    p[o + 3] = decay;
    q[o] = b[0] * k;
    q[o + 1] = b[1] * k;
    q[o + 2] = b[2] * k;
    q[o + 3] = seed;
  }

  /**
   * Packs the live timed instances at `now` and this frame's immediate ones into the front of the buffers and
   * draws only those (`mesh.count`); uploads only when something shows or just vanished.
   */
  write(now: number): void {
    const m = this.mesh.instanceMatrix.array as Float32Array;
    let n = 0;
    for (let i = 0; i < this.capacity; i++) {
      const age = now - this.start[i]!;
      const life = this.life[i]!;
      if (age < 0 || age > life) continue;
      const t = age / life;
      const size = this.size0[i]! + (this.size1[i]! - this.size0[i]!) * easeOut(t);
      const p = i * 3;
      const x = this.pos[p]! + this.vel[p]! * age;
      const y = this.pos[p + 1]! + this.vel[p + 1]! * age - 0.5 * this.gravity[i]! * age * age;
      const z = this.pos[p + 2]! + this.vel[p + 2]! * age;
      switch (this.mount) {
        case Mount.Ball:
          writeScale(m, n, x, y, z, size, size, size);
          break;
        case Mount.Flat:
          writeFlat(m, n, x, y, z, size, this.aux[i * 2]!, this.aux[i * 2 + 1]!);
          break;
        case Mount.Beam:
          if (!writeBeam3(m, n, x, y, z, this.end[p]!, this.end[p + 1]!, this.end[p + 2]!, size)) continue;
          break;
        case Mount.Upright: {
          const rise = Math.min(1, t / 0.15) * Math.min(1, (1 - t) / 0.3);
          writeScale(m, n, x, y, z, size, size * this.aux[i * 2]! * rise, size);
          break;
        }
      }
      const o = i * 6;
      const c = this.colors;
      this.writeColors(n, c[o]!, c[o + 1]!, c[o + 2]!, c[o + 3]!, c[o + 4]!, c[o + 5]!, t, this.seed[i]!);
      n++;
    }
    if (this.used > 0) {
      m.set(this.immMatrix.subarray(0, this.used * 16), n * 16);
      this.prim.set(this.immPrim.subarray(0, this.used * 4), n * 4);
      this.sec.set(this.immSec.subarray(0, this.used * 4), n * 4);
      n += this.used;
    }
    this.live = n;
    if (n === 0 && this.drawn === 0) return;
    this.drawn = n;
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.primAttr.needsUpdate = true;
    this.secAttr.needsUpdate = true;
  }

  reset(): void {
    this.start.fill(Number.NEGATIVE_INFINITY);
    this.next = 0;
    this.used = 0;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as MeshBasicNodeMaterial).dispose();
    this.mesh.dispose();
  }

  private writeColors(i: number, r: number, g: number, b: number, r2: number, g2: number, b2: number, decay: number, seed: number): void {
    const o = i * 4;
    this.prim[o] = r;
    this.prim[o + 1] = g;
    this.prim[o + 2] = b;
    this.prim[o + 3] = decay;
    this.sec[o] = r2;
    this.sec[o + 1] = g2;
    this.sec[o + 2] = b2;
    this.sec[o + 3] = seed;
  }
}

function writeScale(m: Float32Array, i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number): void {
  const o = i * 16;
  m.fill(0, o, o + 16);
  m[o] = sx;
  m[o + 5] = sy;
  m[o + 10] = sz;
  m[o + 12] = x;
  m[o + 13] = y;
  m[o + 14] = z;
  m[o + 15] = 1;
}

/** Flat on the floor, local +x turned onto (c, s) in (x, z). */
function writeFlat(m: Float32Array, i: number, x: number, y: number, z: number, size: number, c: number, s: number): void {
  const o = i * 16;
  m.fill(0, o, o + 16);
  m[o] = c * size;
  m[o + 2] = s * size;
  m[o + 5] = 1;
  m[o + 8] = -s * size;
  m[o + 10] = c * size;
  m[o + 12] = x;
  m[o + 13] = y;
  m[o + 14] = z;
  m[o + 15] = 1;
}

/** Local z from A to B, local x and y `thickness` wide across it; false for a zero length. */
export function writeBeam3(
  m: Float32Array, i: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, thickness: number,
): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (length < 1e-4) return false;
  const ux = dx / length;
  const uy = dy / length;
  const uz = dz / length;
  // e1 = up x d (or x-axis x d for a vertical beam), e2 = d x e1
  let px = 0;
  let py = 1;
  let pz = 0;
  if (Math.abs(uy) > 0.9) {
    px = 1;
    py = 0;
  }
  let e1x = py * uz - pz * uy;
  let e1y = pz * ux - px * uz;
  let e1z = px * uy - py * ux;
  const l1 = Math.sqrt(e1x * e1x + e1y * e1y + e1z * e1z);
  e1x /= l1;
  e1y /= l1;
  e1z /= l1;
  const e2x = uy * e1z - uz * e1y;
  const e2y = uz * e1x - ux * e1z;
  const e2z = ux * e1y - uy * e1x;
  const o = i * 16;
  m[o] = e1x * thickness;
  m[o + 1] = e1y * thickness;
  m[o + 2] = e1z * thickness;
  m[o + 3] = 0;
  m[o + 4] = e2x * thickness;
  m[o + 5] = e2y * thickness;
  m[o + 6] = e2z * thickness;
  m[o + 7] = 0;
  m[o + 8] = ux * length;
  m[o + 9] = uy * length;
  m[o + 10] = uz * length;
  m[o + 11] = 0;
  m[o + 12] = (ax + bx) * 0.5;
  m[o + 13] = (ay + by) * 0.5;
  m[o + 14] = (az + bz) * 0.5;
  m[o + 15] = 1;
  return true;
}
