import { atan, clamp, float, max, pow, sin, smoothstep, sqrt, uv, vec2 } from "three/tsl";
import type { MeshBasicNodeMaterial } from "three/webgpu";
import { fxMaterial, noiseAt, TIME, type VfxInputs } from "./common";

/**
 * After Binbun3D `area_dark` (Dark Magic FX, CC0): a dark blotch on the floor, solid in the middle and frayed by
 * noise and five slow streaks at the rim; it shrinks away as `decay` rises. Alpha blended in the `sec` colour.
 */
export function groundScorchMaterial(inputs: VfxInputs): MeshBasicNodeMaterial {
  const decay = inputs.prim.w;
  const c = uv().mul(2).sub(1);
  const radius = c.length();
  const angle = atan(c.x, c.y);
  const streaks = sin(angle.mul(5).add(inputs.sec.w.mul(6.3))).mul(0.5).add(0.5);
  const noise = noiseAt(vec2(angle.div(Math.PI * 2), radius.mul(0.5)).add(vec2(inputs.sec.w, 0)).sub(vec2(0, 0.02).mul(TIME)));
  let value = noise.add(pow(float(1).sub(radius.min(1)), 4).mul(2));
  value = value.mul(sqrt(max(float(1).sub(radius), 0))).sub(streaks.mul(0.2));
  value = smoothstep(0, 1, value);
  value = clamp(max(value.sub(0.05), 0).sub(decay), 0, 1);
  const material = fxMaterial(false);
  material.colorNode = inputs.sec.xyz;
  material.opacityNode = value.mul(0.75);
  material.polygonOffset = true;
  material.polygonOffsetFactor = -1;
  material.polygonOffsetUnits = -1;
  return material;
}
