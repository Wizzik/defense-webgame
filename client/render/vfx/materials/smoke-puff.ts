import { clamp, float, max, mix, normalLocal, PI, positionLocal, sin, smoothstep, uv, vec2 } from "three/tsl";
import type { MeshBasicNodeMaterial } from "three/webgpu";
import { fxMaterial, noiseAt, seedOffset, TIME, type VfxInputs } from "./common";

/**
 * Port of Binbun3D `explosion_smoke` (Stylized Explosion FX, CC0) without the lit pass: a lumpy ball whose noise
 * eats it away from the hollows as `decay` rises; `sec` is the shadow tone, `prim` the lit tone. Alpha blended.
 */
export function smokePuffMaterial(inputs: VfxInputs): MeshBasicNodeMaterial {
  const decay = inputs.prim.w;
  const noiseUv = uv().add(seedOffset(inputs)).add(vec2(0, 0.2).mul(TIME));
  const material = fxMaterial(false);
  const mask = sin(uv().y.mul(PI));
  material.positionNode = positionLocal.add(normalLocal.mul(noiseAt(noiseUv).mul(0.35).mul(mask)));
  const noise = noiseAt(noiseUv.mul(1.5));
  const noiseValue = smoothstep(0, 0.5, max(float(1).sub(noise).sub(clamp(decay.mul(2), 0, 1)), 0));
  // the lit side faces up: a cheap stand-in for the stepped light of the original
  const lit = clamp(normalLocal.y.mul(0.5).add(0.5), 0, 1);
  material.colorNode = mix(inputs.sec.xyz, inputs.prim.xyz, max(noiseValue, lit.mul(0.6)));
  const alpha = clamp(float(1).add(noise).sub(decay.mul(2)), 0, 1);
  material.opacityNode = smoothstep(0.35, 0.65, alpha).mul(0.6);
  return material;
}
