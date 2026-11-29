import {
  BoxGeometry,
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  DynamicDrawUsage,
  IcosahedronGeometry,
  InstancedMesh,
  MeshStandardNodeMaterial,
  OctahedronGeometry,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/**
 * Looks of the summoned wards and pets (Petr, 2026-11-29: "basic models, so it shows who summons what"). Each look
 * is a few instanced parts of our own low-poly shapes; a summon with no look of its own is drawn as the totem.
 */
export type SummonLookId = "totem" | "sentry" | "wisp" | "wolf";

/** The look of each summon ability (our ids). */
export const SUMMON_LOOKS: Readonly<Record<string, SummonLookId>> = {
  "serpent-totem": "totem",
  "sentry-ward": "sentry",
  "wisp-ward": "wisp",
  "spirit-pack": "wolf",
};

export function summonLook(abilityId: string | undefined): SummonLookId {
  return (abilityId !== undefined ? SUMMON_LOOKS[abilityId] : undefined) ?? "totem";
}

interface PartSpec {
  geometry: BufferGeometry;
  color: number;
  emissive: number;
  emissiveIntensity: number;
  opacity?: number;
}

/** Parts of a look, in scene units, standing on y = 0 and facing +z. */
function parts(look: SummonLookId): PartSpec[] {
  switch (look) {
    case "totem": {
      const shaft = new CylinderGeometry(0.12, 0.12, 0.6, 12).translate(0, 0.3, 0);
      const head = new ConeGeometry(0.18, 0.25, 12).translate(0, 0.725, 0);
      return [
        { geometry: shaft, color: 0x2a5a52, emissive: 0x1fa38a, emissiveIntensity: 0.9 },
        { geometry: head, color: 0x2a5a52, emissive: 0x1fa38a, emissiveIntensity: 0.9 },
      ];
    }
    case "sentry": {
      // a dark wooden post with three prongs holding a glowing blue eye
      const post = new CylinderGeometry(0.05, 0.08, 0.7, 8).translate(0, 0.35, 0);
      const prongs = mergeGeometries([0, 1, 2].map((k) =>
        new BoxGeometry(0.03, 0.22, 0.03).translate(0, 0.08, 0.1).rotateX(0.5).rotateY((k * Math.PI * 2) / 3).translate(0, 0.7, 0)));
      const eye = new IcosahedronGeometry(0.13, 1).translate(0, 0.86, 0);
      return [
        { geometry: mergeGeometries([post, prongs]), color: 0x3b2c22, emissive: 0x000000, emissiveIntensity: 0 },
        { geometry: eye, color: 0x9fd8ff, emissive: 0x3aa0ff, emissiveIntensity: 1.6 },
      ];
    }
    case "wisp": {
      // a floating light over a small crystal
      const orb = new IcosahedronGeometry(0.16, 2).translate(0, 0.7, 0);
      const shard = new OctahedronGeometry(0.1, 0).scale(1, 1.8, 1).translate(0, 0.18, 0);
      return [
        { geometry: orb, color: 0xf4e8ff, emissive: 0xc79bff, emissiveIntensity: 1.8, opacity: 0.85 },
        { geometry: shard, color: 0x6a4c9c, emissive: 0x8a5cd8, emissiveIntensity: 0.6 },
      ];
    }
    case "wolf": {
      // a spirit wolf of boxes: body, head, snout, ears, four legs and a tail; nose towards +z
      const leg = (x: number, z: number): BufferGeometry => new BoxGeometry(0.07, 0.22, 0.07).translate(x, 0.11, z);
      const ear = (x: number): BufferGeometry => new ConeGeometry(0.04, 0.1, 4).translate(x, 0.5, 0.26);
      const body = mergeGeometries([
        new BoxGeometry(0.22, 0.2, 0.46).translate(0, 0.3, 0),
        new BoxGeometry(0.2, 0.18, 0.18).translate(0, 0.4, 0.27),
        new BoxGeometry(0.11, 0.09, 0.12).translate(0, 0.36, 0.41),
        ear(-0.06), ear(0.06),
        leg(-0.08, 0.16), leg(0.08, 0.16), leg(-0.08, -0.16), leg(0.08, -0.16),
        new BoxGeometry(0.06, 0.06, 0.24).rotateX(-0.6).translate(0, 0.38, -0.3),
      ]);
      return [{ geometry: body, color: 0xbfe6ff, emissive: 0x5fb4ff, emissiveIntensity: 0.9, opacity: 0.8 }];
    }
  }
}

/** One look's instanced parts; `write` places instance i, `finish` sets the count. Nothing allocates per frame. */
export class SummonMeshes {
  readonly meshes: InstancedMesh[];
  count = 0;

  constructor(look: SummonLookId, capacity: number) {
    this.meshes = parts(look).map((part) => {
      const material = new MeshStandardNodeMaterial({
        color: part.color, emissive: part.emissive, emissiveIntensity: part.emissiveIntensity, roughness: 0.6,
      });
      if (part.opacity !== undefined) {
        material.transparent = true;
        material.opacity = part.opacity;
      }
      const mesh = new InstancedMesh(part.geometry, material, capacity);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.count = 0;
      return mesh;
    });
  }

  /**
   * Instance `count` at (x, z) facing the world direction (fx, fy) (north is -z in the scene), lifted by `lift` and
   * stretched in height by `stretch`.
   */
  write(x: number, z: number, fx: number, fy: number, lift: number, stretch: number, scale: number): void {
    const cos = -fy * scale;
    const sin = fx * scale;
    const o = this.count * 16;
    for (const mesh of this.meshes) {
      const m = mesh.instanceMatrix.array as Float32Array;
      m[o] = cos;
      m[o + 1] = 0;
      m[o + 2] = -sin;
      m[o + 3] = 0;
      m[o + 4] = 0;
      m[o + 5] = stretch * scale;
      m[o + 6] = 0;
      m[o + 7] = 0;
      m[o + 8] = sin;
      m[o + 9] = 0;
      m[o + 10] = cos;
      m[o + 11] = 0;
      m[o + 12] = x;
      m[o + 13] = lift;
      m[o + 14] = z;
      m[o + 15] = 1;
    }
    this.count++;
  }

  finish(): void {
    for (const mesh of this.meshes) {
      mesh.count = this.count;
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.count = 0;
  }

  dispose(): void {
    for (const mesh of this.meshes) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      (mesh.material as MeshStandardNodeMaterial).dispose();
      mesh.dispose();
    }
  }
}
