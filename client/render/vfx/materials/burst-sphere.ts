import { clamp, float, max, mix, normalLocal, PI, positionLocal, sin, uv, vec2 } from "three/tsl";
import type { MeshBasicNodeMaterial } from "three/webgpu";
import { fxMaterial, noiseAt, seedOffset, TIME, type TslNode, type VfxInputs } from "./common";

/**
 * Port of Binbun3D `explosion_sphere` (Stylized Explosion FX, CC0): a sphere pushed out along its normals by
 * twisted scrolling noise, dissolving as `decay` rises; secondary colour in the hollows, primary on the crests.
 * Additive here, so the dissolve fades it instead of cutting holes. `emission` scales the brightness.
 */
export function burstSphereMaterial(inputs: VfxInputs, emission = 1.4): MeshBasicNodeMaterial {
  const decay = inputs.prim.w;
  const sample = (): TslNode => {
    const base = uv().mul(vec2(1, 1)).add(vec2(-0.2, 0.2).mul(TIME)).add(seedOffset(inputs));
    return noiseAt(vec2(base.x.add(base.y.mul(0.5)), base.y));
  };
  const material = fxMaterial(true);
  const mask = sin(uv().y.mul(PI));
  material.positionNode = positionLocal.add(normalLocal.mul(sample().mul(0.18).mul(mask).add(decay.mul(0.2))));
  const value = sample();
  const alpha = clamp(value.mul(1.3).sub(decay), 0, 1);
  const colorValue = max(value.sub(decay), 0);
  material.colorNode = mix(inputs.sec.xyz, inputs.prim.xyz, clamp(colorValue.mul(1.6), 0, 1)).mul(emission);
  material.opacityNode = alpha.mul(float(1).sub(decay.mul(decay)));
  return material;
}
