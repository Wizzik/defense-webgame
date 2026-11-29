import { abs, float, max, mix, uv, vec2 } from "three/tsl";
import type { MeshBasicNodeMaterial } from "three/webgpu";
import { fxMaterial, noiseAt, seedOffset, TIME, type VfxInputs } from "./common";

/**
 * Port of Binbun3D `explosion_rings` (Stylized Explosion FX, CC0): a band (uv.y across it, uv.x around it) whose
 * middle glows through scrolling noise and thins out as `decay` rises. Additive, both sides.
 */
export function shockRingMaterial(inputs: VfxInputs): MeshBasicNodeMaterial {
  const decay = inputs.prim.w;
  const mask = float(1).sub(abs(uv().y.mul(2).sub(1)));
  const noise = noiseAt(uv().mul(vec2(4, 0.5)).add(vec2(0, 0.2).mul(TIME)).add(seedOffset(inputs)));
  const value = max(mask.sub(float(1).sub(noise)).mul(1.8).sub(decay), 0);
  const material = fxMaterial(true, true);
  material.colorNode = mix(inputs.sec.xyz, inputs.prim.xyz, value).mul(2.2);
  material.opacityNode = value.min(1);
  return material;
}
