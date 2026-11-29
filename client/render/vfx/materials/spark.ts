import { clamp, float, max, mix, uv } from "three/tsl";
import type { MeshBasicNodeMaterial } from "three/webgpu";
import { fxMaterial, noiseAt, seedOffset, TIME, type VfxInputs } from "./common";

/**
 * After Binbun3D `void_particles` / `electric_particle` (Dark Magic, Electric FX, CC0): a small glowing mote that
 * flickers with the noise and burns from `prim` to `sec` as `decay` rises. Additive.
 */
export function sparkMaterial(inputs: VfxInputs): MeshBasicNodeMaterial {
  const decay = inputs.prim.w;
  const noise = noiseAt(uv().mul(0.3).add(seedOffset(inputs)).add(TIME.mul(0.5)));
  const value = max(noise.add(0.6).sub(decay), 0);
  const material = fxMaterial(true);
  material.colorNode = mix(inputs.sec.xyz, inputs.prim.xyz, clamp(float(1).sub(decay.mul(1.4)), 0, 1)).mul(2.5);
  material.opacityNode = clamp(value, 0, 1).mul(float(1).sub(decay));
  return material;
}
